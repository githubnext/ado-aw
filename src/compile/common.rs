//! Common helper functions shared across all compile targets.

use anyhow::{Context, Result};
use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};

use super::extensions::{
    CompilerExtension, ContainerRuntimeConfig, ContainerUser, Declarations, McpgConfig,
    McpgGatewayConfig, McpgServerConfig, Mount, Network, Tmpfs,
};
use super::shell::{Binding, ShellScript};
use super::types::{
    CheckoutFetchOpts, CompileTarget, FrontMatter, PipelineParameter, PoolConfig, ReposItem,
    Repository, SELF_CHECKOUT_ALIAS,
};
use crate::ado_proxy::catalog::Capability;
use crate::allowed_hosts::{CORE_ALLOWED_HOSTS, mcp_required_hosts};
use crate::compile::types::McpConfig;
use crate::ecosystem_domains::{
    get_ecosystem_domains, is_ecosystem_identifier, is_known_ecosystem,
};
use crate::shell_script;
use crate::validate;

/// Atomically write `contents` to `path`.
///
/// Uses [`tempfile::NamedTempFile`] in the destination's parent
/// directory so the final `persist` is a same-filesystem rename. This
/// guarantees readers either see the old file or the new file in full —
/// never a half-written state.
///
/// Behavior:
///
/// - Creates the tempfile in `path.parent()` (falls back to `.` when
///   the parent is empty, matching `tokio::fs::write` semantics).
/// - On Unix, preserves the existing file's mode if the target exists.
///   Otherwise the tempfile keeps its default mode (0o600 from
///   `tempfile`'s implementation).
/// - When the destination is a symlink, the rename replaces the
///   symlink with a regular file (matches `tokio::fs::write`; the
///   symlink target is *not* followed).
pub async fn atomic_write(path: &Path, contents: &str) -> Result<()> {
    let path = path.to_path_buf();
    let owned_contents = contents.to_string();
    // tempfile is sync; do the whole thing on a blocking task so we
    // don't block the async runtime on large writes / fsync.
    tokio::task::spawn_blocking(move || atomic_write_blocking(&path, &owned_contents))
        .await
        .context("atomic_write task panicked")?
}

#[test]
fn test_validate_permissions_read_policy_requires_token_source_when_proxied() {
    let (missing, _) = parse_markdown(
        "---\nname: test\ndescription: test\ntools:\n  azure-devops:\n    org: contoso\n---\n",
    )
    .unwrap();

    let error = validate_permissions_read_policy(&missing)
        .unwrap_err()
        .to_string();
    assert!(
        error.contains("tools.azure-devops requires `permissions.read`"),
        "message must name the missing configuration: {error}"
    );
    assert!(
        error.contains("agent and Azure DevOps MCP receive no real credential"),
        "message must explain custody rather than asking the author to expose a token: {error}"
    );
}

#[test]
fn test_validate_permissions_read_policy_ignores_explicitly_disabled_tool() {
    let (disabled, _) =
        parse_markdown("---\nname: test\ndescription: test\ntools:\n  azure-devops: false\n---\n")
            .unwrap();

    validate_permissions_read_policy(&disabled).unwrap();
    assert!(!ado_proxy_enabled(&disabled));
}

#[test]
fn test_ado_proxy_activation_follows_permissions_read_not_mcp_tool() {
    for (source, expected) in [
        ("---\nname: t\ndescription: x\n---\n", false),
        (
            "---\nname: t\ndescription: x\ntools:\n  azure-devops: true\n---\n",
            false,
        ),
        (
            "---\nname: t\ndescription: x\npermissions:\n  read: my-read-sc\n---\n",
            true,
        ),
        (
            "---\nname: t\ndescription: x\ntools:\n  azure-devops: false\npermissions:\n  read:\n    service-connection: my-read-sc\n    capabilities: [core]\n---\n",
            true,
        ),
    ] {
        let (front_matter, _) = parse_markdown(source).unwrap();
        assert_eq!(
            ado_proxy_enabled(&front_matter),
            expected,
            "unexpected activation for:\n{source}"
        );
    }
}

#[test]
fn test_ado_mcp_version_uses_override_or_compiler_default() {
    let (defaulted, _) =
        parse_markdown("---\nname: t\ndescription: x\ntools:\n  azure-devops: true\n---\n")
            .unwrap();
    assert_eq!(ado_mcp_version(&defaulted), ADO_MCP_VERSION);

    let (overridden, _) = parse_markdown(
        "---\nname: t\ndescription: x\ntools:\n  azure-devops:\n    version: 2.9.0\n---\n",
    )
    .unwrap();
    assert_eq!(ado_mcp_version(&overridden), "2.9.0");
}

/// Returns the directory in which the atomic tempfile should be created for a
/// write to `path`.  The tempfile must live on the same filesystem as `path`
/// so that the final `persist()` rename is atomic (EXDEV guard).
///
/// - `path.parent() == Some(non-empty)` → use that parent directory.
/// - `path.parent() == Some("")` (bare filename like `"agent.md"`) or `None`
///   → use `"."` (current directory), which is on the same filesystem as a
///   bare-filename destination.
pub(crate) fn atomic_write_parent_dir(path: &Path) -> PathBuf {
    let parent = path.parent().filter(|p| !p.as_os_str().is_empty());
    parent
        .map(|p| p.to_owned())
        .unwrap_or_else(|| PathBuf::from("."))
}

fn atomic_write_blocking(path: &Path, contents: &str) -> Result<()> {
    use std::io::Write;

    let parent_dir = atomic_write_parent_dir(path);
    let mut tmp = tempfile::NamedTempFile::new_in(&parent_dir).with_context(|| {
        format!(
            "failed to create temporary file in {}",
            parent_dir.display()
        )
    })?;

    tmp.write_all(contents.as_bytes())
        .with_context(|| format!("failed to write temporary file for {}", path.display()))?;
    tmp.as_file()
        .sync_all()
        .with_context(|| format!("failed to fsync temporary file for {}", path.display()))?;

    // On Unix, copy the existing file's mode onto the tempfile so
    // permissions are preserved across the atomic rename.
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        if let Ok(meta) = std::fs::metadata(path) {
            let mode = meta.permissions().mode();
            std::fs::set_permissions(tmp.path(), std::fs::Permissions::from_mode(mode))
                .with_context(|| {
                    format!(
                        "failed to copy permissions from {} to temp file",
                        path.display()
                    )
                })?;
        }
    }

    tmp.persist(path)
        .with_context(|| format!("failed to atomically rename into {}", path.display()))?;
    Ok(())
}

/// Detailed parse result. Holds enough information to rewrite the
/// source on disk byte-faithfully when codemods apply.
///
/// See [`parse_markdown_detailed`].
#[derive(Debug)]
pub struct ParsedSource {
    /// Typed front matter, after codemods have been applied to the
    /// underlying mapping.
    pub front_matter: FrontMatter,
    /// Body for compilation, with leading/trailing whitespace trimmed
    /// (matches the legacy `parse_markdown` second tuple element).
    pub markdown_body: String,
    /// Codemod outcome.
    pub codemods: super::codemods::CodemodReport,
    /// The codemod-rewritten front-matter mapping. Used to
    /// reconstruct the source for the on-disk rewrite.
    pub front_matter_mapping: serde_yaml::Mapping,
    /// Whitespace bytes that appeared before the opening `---` fence,
    /// preserved verbatim so that source rewrite is byte-faithful.
    /// Empty in the typical case where the file starts with `---`.
    pub leading_whitespace: String,
    /// The body region exactly as it appeared after the closing `---`,
    /// byte-for-byte (no trim). Includes any leading newline.
    pub body_raw: String,
    /// SHA-256 of the original source bytes (lost-update protection).
    pub source_sha256: [u8; 32],
}

/// Raw markdown split result used by both the typed workflow parser and
/// import resolution for component manifests that may omit typed fields.
pub(crate) struct MarkdownFrontMatterParts {
    pub leading_whitespace: String,
    pub yaml_raw: Option<String>,
    pub body_raw: String,
    pub markdown_body: String,
}

/// Split optional YAML front matter from a markdown document.
///
/// When `require_front_matter` is true this preserves the historical workflow
/// parser behavior and errors unless the file starts (modulo leading
/// whitespace) with `---`.
pub(crate) fn split_markdown_front_matter(
    content: &str,
    require_front_matter: bool,
) -> Result<MarkdownFrontMatterParts> {
    // Allow leading whitespace before the opening fence (preserves
    // historical leniency). We compute a byte offset into `content` so
    // that `body_raw` extraction is purely byte-faithful, and we keep
    // the whitespace prefix around so that source rewrites preserve
    // anything the user (or their editor) put before the opening
    // fence.
    let leading_ws = content
        .bytes()
        .take_while(|b| b.is_ascii_whitespace())
        .count();
    let leading_whitespace = content[..leading_ws].to_string();
    let after_lead = &content[leading_ws..];
    if !after_lead.starts_with("---") {
        if require_front_matter {
            anyhow::bail!("Markdown file must start with YAML front matter (---)");
        }
        return Ok(MarkdownFrontMatterParts {
            leading_whitespace,
            yaml_raw: None,
            body_raw: content.to_string(),
            markdown_body: content.trim().to_string(),
        });
    }

    let after_open = &after_lead[3..];
    let end_idx = after_open
        .find("\n---")
        .context("Could not find closing --- for front matter")?;

    let yaml_raw = after_open[..end_idx].to_string();
    let body_raw_slice = &after_open[end_idx + 4..];
    let body_raw = body_raw_slice.to_string();
    let markdown_body = body_raw_slice.trim().to_string();

    Ok(MarkdownFrontMatterParts {
        leading_whitespace,
        yaml_raw: Some(yaml_raw),
        body_raw,
        markdown_body,
    })
}

/// Parse the markdown file, run the codemod registry on the front
/// matter in memory, and return both the typed `FrontMatter` and the
/// raw fragments needed to rewrite the source on disk byte-faithfully.
///
/// Use this from callers that may rewrite the source (the `compile`
/// command). Callers that only want the typed view of the front matter
/// should use the backward-compatible [`parse_markdown`] wrapper.
pub fn parse_markdown_detailed(content: &str) -> Result<ParsedSource> {
    parse_markdown_detailed_with_registry(content, super::codemods::CODEMODS, None)
}

/// Variant of [`parse_markdown_detailed`] that supplies the compiler
/// version recorded in the source's existing `.lock.yml` header.
///
/// Codemods that migrate a *changed default* (as opposed to a renamed
/// key) can only tell an old source from a newly authored one by this
/// value, so every caller that has the compiled output at hand should
/// use this entry point rather than [`parse_markdown_detailed`].
pub fn parse_markdown_detailed_for_source(
    content: &str,
    source_compiler_version: Option<&str>,
) -> Result<ParsedSource> {
    parse_markdown_detailed_with_registry(
        content,
        super::codemods::CODEMODS,
        source_compiler_version,
    )
}

/// Variant of [`parse_markdown_detailed`] that allows injecting an
/// explicit codemod registry. Used by tests; production callers go
/// through the no-arg version that reads the global
/// [`super::codemods::CODEMODS`].
pub(crate) fn parse_markdown_detailed_with_registry(
    content: &str,
    registry: &[&'static super::codemods::Codemod],
    source_compiler_version: Option<&str>,
) -> Result<ParsedSource> {
    use sha2::Digest;

    // Lost-update protection: hash the raw input as it was provided, so
    // a rewrite path can later re-read the file and compare.
    let mut hasher = sha2::Sha256::new();
    hasher.update(content.as_bytes());
    let source_sha256: [u8; 32] = hasher.finalize().into();

    let parts = split_markdown_front_matter(content, true)?;
    let yaml_str = parts
        .yaml_raw
        .as_deref()
        .expect("required front matter split must return YAML");

    // Stage 1: parse to untyped Value, reject non-mapping at top level.
    let parsed_value: serde_yaml::Value =
        serde_yaml::from_str(yaml_str).context("Failed to parse YAML front matter")?;
    let mut mapping = match parsed_value {
        serde_yaml::Value::Mapping(m) => m,
        other => {
            anyhow::bail!(
                "YAML front matter must be a mapping/object, got {}",
                yaml_value_kind(&other)
            );
        }
    };

    // Stage 2: run the codemod registry against the untyped mapping.
    let report =
        super::codemods::apply_codemods_with(&mut mapping, registry, source_compiler_version)
            .context("Failed to apply codemods")?;

    // Stage 3: deserialize the (possibly modified) mapping into the
    // typed FrontMatter. Errors here mean either the user wrote an
    // unsupported shape or a codemod produced invalid output. The
    // error context differs by case so the user can tell which.
    let front_matter: FrontMatter =
        serde_yaml::from_value(serde_yaml::Value::Mapping(mapping.clone())).with_context(|| {
            if report.changed() {
                let ids = report.applied_ids().join(", ");
                format!(
                    "Failed to parse YAML front matter after applying codemods ({}); \
                 a codemod likely produced an invalid shape",
                    ids
                )
            } else {
                "Failed to parse YAML front matter".to_string()
            }
        })?;

    Ok(ParsedSource {
        front_matter,
        markdown_body: parts.markdown_body,
        codemods: report,
        front_matter_mapping: mapping,
        leading_whitespace: parts.leading_whitespace,
        body_raw: parts.body_raw,
        source_sha256,
    })
}

/// Reconstruct full source content from codemod outputs.
///
/// Takes the individual fragments rather than the full
/// [`ParsedSource`] so callers that have already destructured the
/// parse don't have to round-trip a fresh `front_matter` through
/// serde just to satisfy the typed field.
///
/// Output shape:
/// - `leading_whitespace` (typically empty)
/// - `---\n`
/// - the codemod-rewritten YAML mapping (`serde_yaml::to_string`
///   always ends with `\n`); the mapping's existing key order is
///   preserved so user-authored keys keep their original positions
/// - `---`
/// - the original body region byte-for-byte (`body_raw`)
pub fn reconstruct_source(
    leading_whitespace: &str,
    front_matter_mapping: &serde_yaml::Mapping,
    body_raw: &str,
) -> Result<String> {
    let yaml_serialized = serde_yaml::to_string(front_matter_mapping)
        .context("Failed to serialize codemod-rewritten front matter")?;
    // Defensive: the format string assumes the serialized YAML ends
    // with `\n` so the closing `---` lands on a new line. This is
    // serde_yaml's documented behavior for non-empty mappings, but
    // hard-fail loudly if a future version breaks the assumption
    // rather than silently producing malformed YAML.
    anyhow::ensure!(
        yaml_serialized.ends_with('\n'),
        "serde_yaml::to_string produced output without trailing newline; \
         cannot reconstruct front-matter block safely"
    );
    Ok(format!(
        "{}---\n{}---{}",
        leading_whitespace, yaml_serialized, body_raw
    ))
}

fn yaml_value_kind(v: &serde_yaml::Value) -> &'static str {
    match v {
        serde_yaml::Value::Null => "null",
        serde_yaml::Value::Bool(_) => "bool",
        serde_yaml::Value::Number(_) => "number",
        serde_yaml::Value::String(_) => "string",
        serde_yaml::Value::Sequence(_) => "sequence",
        serde_yaml::Value::Mapping(_) => "mapping",
        serde_yaml::Value::Tagged(_) => "tagged",
    }
}

/// Backward-compatible parse: returns the typed front matter and the
/// trimmed body. New callers that may rewrite the source on disk
/// should use [`parse_markdown_detailed`] instead.
#[allow(dead_code)]
pub fn parse_markdown(content: &str) -> Result<(FrontMatter, String)> {
    let parsed = parse_markdown_detailed(content)?;
    Ok((parsed.front_matter, parsed.markdown_body))
}

/// Construct a guaranteed-unique heredoc sentinel for shell content.
///
/// Returns `<base>_<12-hex-chars-of-sha256(content)>`. The SHA suffix
/// makes the sentinel deterministic per content (so lock files stay
/// stable across recompiles) and astronomically unlikely to appear
/// inside the content (a random 48-bit prefix collision has ~2^-48
/// probability).
///
/// As defense in depth, validates that the content does not contain
/// the resulting sentinel as a standalone line and returns `Err` if
/// it does — converting a worst-case bash-injection silent failure
/// into a typed compile error. In practice the error branch is
/// unreachable without a deliberate SHA-256 prefix-collision attack
/// on the content body.
///
/// # Why
///
/// Bash heredocs (`cat > file <<'EOF' ... EOF`) are terminated by a
/// line whose entire content equals the sentinel. If `content`
/// contains such a line, everything after it executes as bash
/// instead of being captured into the file. With user-controlled
/// content (e.g. resolved agent markdown, front-matter description),
/// a fixed sentinel like `EOF` or `AGENT_PROMPT_EOF` is a latent
/// shell-injection vector: a malicious agent file can break out of
/// the heredoc and execute arbitrary commands in the Detection /
/// Agent jobs.
pub(crate) fn heredoc_sentinel(base: &str, content: &str) -> Result<String> {
    let hash = crate::hash::sha256_hex(content.as_bytes());
    let sentinel = format!("{base}_{}", &hash[..12]);
    if content.lines().any(|line| line == sentinel) {
        anyhow::bail!(
            "heredoc sentinel '{sentinel}' would terminate the heredoc early — \
             the content contains the sentinel as a standalone line. This requires \
             a SHA-256 prefix collision on the content body; investigate if seen."
        );
    }
    Ok(sentinel)
}

/// Round-trip a YAML body through `serde_yaml::from_str` ➜ `to_string` to
/// produce a canonical form (deterministic key order via `Mapping`'s preserved
/// insertion order, normalised quoting, normalised indentation).
///
/// This is the **prep-PR normalisation pass** that the IR refactor (see
/// `docs/ir.md` once it lands) relies on: by establishing a canonical
/// serde_yaml-formatted baseline *before* the IR work, the IR PR's diff
/// becomes purely structural — every line of churn after this point is a
/// real change, not a cosmetic re-quoting.
///
/// Behaviour:
///
/// - Input must be a single top-level YAML document. Multi-document streams
///   (`---` separated) are rejected.
/// - Leading `#` comment lines and blank lines are preserved verbatim and
///   prepended back onto the normalised body. This keeps the per-file
///   `# This file is auto-generated …` / `# @ado-aw …` header intact while
///   normalising everything below it.
/// - YAML comments *between* mapping keys (e.g. the `# Disable PR triggers`
///   line emitted by the PR trigger builder) are dropped — serde_yaml does
///   not preserve them. This is intentional and accepted as part of the
///   canonical-form definition.
/// - Comments *inside* literal block scalars (e.g. bash `#` comments inside
///   `script: |` blocks) are not affected, because they are string content
///   from the YAML parser's perspective.
///
/// Used by IR emitters just before the leading header comment is prepended.
pub fn normalize_yaml(input: &str) -> Result<String> {
    // Split off any leading comment / blank lines and preserve them
    // verbatim. The first non-comment, non-blank line marks the start of
    // the YAML body. Anything before it round-trips through `serde_yaml`
    // would be lost (comments are not preserved); we put them back
    // unchanged after the normalisation pass.
    let mut header_end = 0usize;
    for line in input.split_inclusive('\n') {
        let trimmed = line.trim_start();
        if trimmed.is_empty() || trimmed.starts_with('#') {
            header_end += line.len();
        } else {
            break;
        }
    }
    let header = &input[..header_end];
    let body = &input[header_end..];

    if body.trim().is_empty() {
        // No body to normalise — return input unchanged.
        return Ok(input.to_string());
    }

    let value: serde_yaml::Value =
        serde_yaml::from_str(body).context("normalize_yaml: failed to parse YAML body")?;
    let mut normalised = serde_yaml::to_string(&value)
        .context("normalize_yaml: failed to serialise canonical YAML")?;
    if !normalised.ends_with('\n') {
        normalised.push('\n');
    }

    Ok(format!("{header}{normalised}"))
}

/// Validate front matter `name` and `description` fields.
///
/// These values are substituted directly into the pipeline YAML template and must not
/// contain ADO expressions (`${{`, `$(`, `$[`), the compiler's own template marker
/// delimiter (`{{`), or newlines — any of which could disclose secrets or manipulate
/// pipeline logic via second-order injection.
pub fn validate_front_matter_identity(front_matter: &FrontMatter) -> Result<()> {
    for (field, value) in [
        ("name", &front_matter.name),
        ("description", &front_matter.description),
    ] {
        validate::reject_pipeline_injection(value, field)?;
    }
    if let Some(workspace) = &front_matter.workspace {
        validate::reject_pipeline_injection(workspace, "workspace")?;
    }

    // Validate trigger.pipeline fields for newlines and ADO expressions
    if let Some(trigger_config) = &front_matter.on_config {
        if let Some(pipeline) = &trigger_config.pipeline {
            validate::reject_pipeline_injection(&pipeline.name, "on.pipeline.name")?;
            if let Some(project) = &pipeline.project {
                validate::reject_pipeline_injection(project, "on.pipeline.project")?;
            }
            for branch in &pipeline.branches {
                validate::reject_pipeline_injection(
                    branch,
                    &format!("on.pipeline.branches entry {:?}", branch),
                )?;
            }
        }

        // Validate on.pr branch/path filters for newlines and ADO expressions
        if let Some(pr) = &trigger_config.pr {
            if let Some(branches) = &pr.branches {
                for b in &branches.include {
                    validate::reject_pipeline_injection(
                        b,
                        &format!("on.pr.branches.include entry {:?}", b),
                    )?;
                }
                for b in &branches.exclude {
                    validate::reject_pipeline_injection(
                        b,
                        &format!("on.pr.branches.exclude entry {:?}", b),
                    )?;
                }
            }
            if let Some(paths) = &pr.paths {
                for p in &paths.include {
                    validate::reject_pipeline_injection(
                        p,
                        &format!("on.pr.paths.include entry {:?}", p),
                    )?;
                }
                for p in &paths.exclude {
                    validate::reject_pipeline_injection(
                        p,
                        &format!("on.pr.paths.exclude entry {:?}", p),
                    )?;
                }
            }
        }

        // Validate on.push branch/path filters for newlines and ADO expressions
        if let Some(crate::compile::types::PushTriggerConfig::Filtered(push)) = &trigger_config.push
        {
            if let Some(branches) = &push.branches {
                for b in &branches.include {
                    validate::reject_pipeline_injection(
                        b,
                        &format!("on.push.branches.include entry {:?}", b),
                    )?;
                }
                for b in &branches.exclude {
                    validate::reject_pipeline_injection(
                        b,
                        &format!("on.push.branches.exclude entry {:?}", b),
                    )?;
                }
            }
            if let Some(paths) = &push.paths {
                for p in &paths.include {
                    validate::reject_pipeline_injection(
                        p,
                        &format!("on.push.paths.include entry {:?}", p),
                    )?;
                }
                for p in &paths.exclude {
                    validate::reject_pipeline_injection(
                        p,
                        &format!("on.push.paths.exclude entry {:?}", p),
                    )?;
                }
            }
        }
    }

    Ok(())
}

/// Longest `timeout-minutes` a proxied workflow may declare.
///
/// The engine receives one Azure DevOps bearer on stdin and cannot rotate it,
/// so a run must not outlive the token. Azure DevOps access tokens are
/// typically valid for about an hour; 50 minutes leaves headroom for the token
/// being minted before the Agent job starts and for clock skew.
///
/// This is a *compile-time* bound on purpose. Without it the failure surfaces
/// mid-run as opaque `502`s from the engine — worse than today's behaviour,
/// because the agent cannot tell an expired credential from a policy denial.
/// Raising it requires a rotating delivery mechanism, not a bigger number.
pub const MAX_PROXIED_TIMEOUT_MINUTES: u32 = 50;

/// Reject a `timeout-minutes` that could outlive the proxy's bearer.
///
/// Only applies once a workflow opts into the proxied read path; unproxied
/// workflows are unaffected, since their agent holds no Azure DevOps
/// credential to expire.
pub fn validate_proxied_timeout(front_matter: &FrontMatter, timeout_minutes: u32) -> Result<()> {
    if timeout_minutes <= MAX_PROXIED_TIMEOUT_MINUTES {
        return Ok(());
    }
    // The REST read token and a minted (WIF) package token both have the
    // same ~1h lifetime and no renewal. The build identity's
    // `System.AccessToken` lives as long as the job, so it imposes no cap.
    let uses_proxy = ado_proxy_enabled(front_matter)
        || packages_permission(front_matter)
            .is_some_and(crate::compile::types::PackagesPermissionConfig::uses_service_connection);
    if !uses_proxy {
        return Ok(());
    }
    anyhow::bail!(
        "timeout-minutes: {timeout_minutes} exceeds the maximum of \
         {MAX_PROXIED_TIMEOUT_MINUTES} for workflows using the credential-isolated Azure \
         DevOps proxy. The proxy holds a single Azure DevOps token that it cannot renew, so \
         a longer run would start failing Azure DevOps reads partway through. Lower \
         timeout-minutes, or split the work across runs."
    )
}

/// Validate explicit Stage 1 read-policy options before policy emission.
///
/// The object form is now consumed by [`crate::ado_proxy::policy::PolicyDocument`]:
/// capabilities narrow the operation catalog and `allow:` lowers into the
/// bundle's organization-relative scope tree. Structural validation remains on
/// the compile path so a widening produced by omission — such as naming an
/// organization with no projects — fails before any pipeline is emitted.
pub fn validate_permissions_read_policy(front_matter: &FrontMatter) -> Result<()> {
    if ado_mcp_enabled(front_matter)
        && front_matter
            .permissions
            .as_ref()
            .and_then(|permissions| permissions.read.as_ref())
            .is_none()
    {
        anyhow::bail!(
            "tools.azure-devops requires `permissions.read` so the trusted ado-proxy \
             process can acquire an Azure DevOps token. Add either \
             `permissions:\\n  read: <arm-service-connection>` or the object form \
             with `service-connection:`. The token is delivered only to the proxy; \
             the agent and Azure DevOps MCP receive no real credential."
        );
    }

    let Some(options) = front_matter
        .permissions
        .as_ref()
        .and_then(|permissions| permissions.read.as_ref())
        .and_then(crate::compile::types::ReadPermissionConfig::options)
    else {
        return Ok(());
    };

    options.validate()
}

/// Validate `permissions.packages` and every `runtimes.<x>.feed` reference to
/// it.
pub fn validate_permissions_packages_policy(front_matter: &FrontMatter) -> Result<()> {
    let packages = front_matter
        .permissions
        .as_ref()
        .and_then(|permissions| permissions.packages.as_ref());
    if let Some(packages) = packages {
        packages.validate()?;
    }

    for selection in crate::runtimes::package_feed_selections(front_matter) {
        let field = format!("runtimes.{}.feed", selection.runtime);
        let Some(packages) = packages else {
            anyhow::bail!(
                "{field} refers to feed '{}', but `permissions.packages` is not configured. \
                 Declare the feed under `permissions.packages.feeds`.",
                selection.handle
            );
        };
        let Some(feed) = packages.feed(selection.handle) else {
            anyhow::bail!(
                "{field} refers to feed '{}', which `permissions.packages.feeds` does not \
                 declare",
                selection.handle
            );
        };
        if !feed.allows(selection.protocol) {
            anyhow::bail!(
                "{field} refers to feed '{}', which does not grant the {} protocol. Add \
                 `{}` to that feed's `protocols`.",
                selection.handle,
                selection.protocol.as_str(),
                selection.protocol.as_str(),
            );
        }
    }
    Ok(())
}

/// Validate the expanded Stage 3 write credential and its additional scopes.
pub fn validate_permissions_write_policy(front_matter: &FrontMatter) -> Result<()> {
    let Some(options) = front_matter
        .permissions
        .as_ref()
        .and_then(|permissions| permissions.write.as_ref())
        .and_then(crate::compile::types::WritePermissionConfig::options)
    else {
        return Ok(());
    };
    options.validate()
}

pub fn repository_write_readiness_warnings(front_matter: &FrontMatter) -> Vec<String> {
    let configured_tools: Vec<&str> = ["create-pull-request", "create-branch", "create-git-tag"]
        .into_iter()
        .filter(|tool| front_matter.safe_outputs.contains_key(*tool))
        .collect();
    if configured_tools.is_empty() {
        return Vec::new();
    }
    let write = front_matter
        .permissions
        .as_ref()
        .and_then(|permissions| permissions.write.as_ref());
    let mut warnings = Vec::new();
    for repository in front_matter.repositories.iter().filter(|repository| {
        repository.repo_type.eq_ignore_ascii_case("git")
            && repository.endpoint.is_some()
            && front_matter
                .checkout
                .iter()
                .any(|alias| alias == &repository.repository)
    }) {
        let alias = &repository.repository;
        let tools = configured_tools.join(", ");
        let Some(organization) = repository.organization.as_ref() else {
            warnings.push(format!(
                "repository-write safe output(s) {tools} may target checkout alias '{alias}', \
                 but its endpoint-backed Azure Repos entry has no `organization:`. Add the \
                 target Azure DevOps organization; dry-run and runtime reject this alias."
            ));
            continue;
        };
        let Some(write) = write else {
            warnings.push(format!(
                "repository-write safe output(s) {tools} may target cross-organization alias \
                 '{alias}', but `permissions.write` is not configured. Add expanded \
                 `permissions.write` with `connection-type: azureDevOps` and an explicit allow \
                 scope; dry-run and runtime reject this alias."
            ));
            continue;
        };
        if !write.supports_cross_organization_writes() {
            warnings.push(format!(
                "repository-write safe output(s) {tools} may target cross-organization alias \
                 '{alias}', but `permissions.write` uses `connection-type: {}`. Cross-organization \
                 writes require `connection-type: azureDevOps`; dry-run and runtime reject this alias.",
                write.connection_type().as_ado_str()
            ));
            continue;
        }
        let Some((project, name)) = repository.name.split_once('/') else {
            continue;
        };
        if !write.allows_repository(organization.as_str(), project, name) {
            warnings.push(format!(
                "repository-write safe output(s) {tools} may target \
                 '{}/{}/{}' (alias '{alias}'), but that repository is not listed in \
                 `permissions.write.allow`; dry-run and runtime reject this alias.",
                organization.as_str(),
                project,
                name
            ));
        }
    }
    warnings.sort();
    warnings
}

#[cfg(test)]
fn readiness_warnings(source: &str) -> Vec<String> {
    let (mut front_matter, _) = parse_markdown(source).unwrap();
    let (repositories, checkout, checkout_fetch) = resolve_repos(&front_matter).unwrap();
    front_matter.repositories = repositories;
    front_matter.checkout = checkout;
    front_matter.checkout_fetch = checkout_fetch;
    repository_write_readiness_warnings(&front_matter)
}

#[test]
fn repository_write_readiness_warning_matrix() {
    let prefix = "---\nname: test\ndescription: test\n";
    let repo_without_org = "repos:\n  - name: Other Project/target-repo\n    alias: target\n    endpoint: checkout\nsafe-outputs:\n  create-branch: {}\n---\n";
    let warnings = readiness_warnings(&format!("{prefix}{repo_without_org}"));
    assert_eq!(warnings.len(), 1);
    assert!(warnings[0].contains("no `organization:`"), "{warnings:?}");

    let cross_repo = "repos:\n  - name: Other Project/target-repo\n    alias: target\n    organization: other-org\n    endpoint: checkout\nsafe-outputs:\n  create-pull-request: {}\n  create-branch: {}\n  create-git-tag: {}\n---\n";
    let warnings = readiness_warnings(&format!("{prefix}{cross_repo}"));
    assert_eq!(warnings.len(), 1);
    assert!(
        warnings[0].contains("permissions.write") && warnings[0].contains("create-git-tag"),
        "{warnings:?}"
    );

    let arm =
        "permissions:\n  write:\n    service-connection: write\n    connection-type: azureRM\n";
    let warnings = readiness_warnings(&format!("{prefix}{arm}{cross_repo}"));
    assert_eq!(warnings.len(), 1);
    assert!(
        warnings[0].contains("connection-type: azureRM"),
        "{warnings:?}"
    );

    let missing_scope =
        "permissions:\n  write:\n    service-connection: write\n    connection-type: azureDevOps\n";
    let warnings = readiness_warnings(&format!("{prefix}{missing_scope}{cross_repo}"));
    assert_eq!(warnings.len(), 1);
    assert!(warnings[0].contains("not listed"), "{warnings:?}");

    let ready = "permissions:\n  write:\n    service-connection: write\n    connection-type: azureDevOps\n    allow:\n      - organization: other-org\n        projects:\n          - project: Other Project\n            repositories: [target-repo]\n";
    assert!(readiness_warnings(&format!("{prefix}{ready}{cross_repo}")).is_empty());
}

/// Azure Pipelines package-authenticate tasks whose outputs are job-wide.
///
/// Each one publishes credentials as job variables or files (for example
/// `VSS_NUGET_ACCESSTOKEN`, a token-bearing `PIP_EXTRA_INDEX_URL`, or an
/// authenticated `.npmrc`). AWF launches the agent with `--env-all` from the
/// same job, so running one of these before AWF would hand the credential to
/// the untrusted agent.
const PACKAGE_AUTHENTICATE_TASKS: &[&str] = &[
    "NuGetAuthenticate",
    "npmAuthenticate",
    "PipAuthenticate",
    "TwineAuthenticate",
    "CargoAuthenticate",
    "MavenAuthenticate",
];

/// Name of a package-authenticate task referenced by a raw step, if any.
fn package_authenticate_task(step: &serde_yaml::Value) -> Option<&'static str> {
    let task = step.get("task")?.as_str()?;
    let name = task.split('@').next().unwrap_or(task).trim();
    PACKAGE_AUTHENTICATE_TASKS
        .iter()
        .copied()
        .find(|candidate| candidate.eq_ignore_ascii_case(name))
}

/// Reject package-authenticate tasks in operator steps that run before AWF.
///
/// Top-level `steps:` run in the Agent job before the agent, and
/// `safe-outputs.threat-detection.steps` run in the Detection job before AI
/// analysis. Both jobs then start AWF with `--env-all`, so a credential the
/// task publishes would reach the sandbox. `setup:`, `post-steps:`,
/// `teardown:`, and Detection `post-steps` run outside that window and are
/// unaffected.
pub fn validate_no_package_authenticate_before_awf(
    front_matter: &FrontMatter,
    threat_detection: &crate::compile::types::ThreatDetectionConfig,
) -> Result<()> {
    let lists: [(&str, &[serde_yaml::Value]); 2] = [
        ("steps", &front_matter.steps),
        (
            "safe-outputs.threat-detection.steps",
            &threat_detection.steps,
        ),
    ];
    for (field, steps) in lists {
        if let Some(task) = steps.iter().find_map(package_authenticate_task) {
            anyhow::bail!(
                "{field} contains {task}, which publishes package-feed credentials to every \
                 later step in the job. That job then starts the AWF sandbox with the job's \
                 environment, so the credential would reach the agent. Move the task to \
                 `setup:` if only trusted steps need it; credential-isolated feed access for \
                 the agent is not yet supported."
            );
        }
    }
    Ok(())
}

/// Validate the `variable-groups:` front-matter block (issue #1385).
///
/// Enforces two rules before the pipeline is built:
///
/// 1. **Target support.** Variable group imports are pipeline-level
///    `variables:`, which only `standalone` and `1es` pipelines own. An ADO
///    `job` / `stage` **template** cannot declare pipeline-level `variables:`
///    (the parent pipeline that includes the template owns them), so a
///    non-empty `variable-groups:` on those targets is a hard compile-time
///    error pointing the author at the parent pipeline.
/// 2. **Name safety.** Each entry must be a safe group-name **reference** (see
///    [`crate::validate::is_valid_variable_group_name`]). Only group names
///    belong here — never secret values; ado-aw never resolves, logs, or
///    serialises a group's variable values.
pub fn validate_variable_groups(front_matter: &FrontMatter) -> Result<()> {
    if front_matter.variable_groups.is_empty() {
        return Ok(());
    }

    if matches!(
        front_matter.target,
        CompileTarget::Job | CompileTarget::Stage
    ) {
        anyhow::bail!(
            "variable-groups: is not supported for target: {target} — an Azure DevOps {target} \
             template cannot declare pipeline-level `variables:` (the parent pipeline that \
             includes this template owns them). Import the variable group in that parent \
             pipeline instead, or compile with target: standalone or target: 1es.",
            target = front_matter.target.as_str(),
        );
    }

    let mut seen: std::collections::HashSet<String> = std::collections::HashSet::new();
    for group in &front_matter.variable_groups {
        if !validate::is_valid_variable_group_name(group) {
            anyhow::bail!(
                "variable-groups entry {group:?} is not a valid Azure DevOps variable group \
                 name: it must be a non-empty group-name reference and must not contain control \
                 characters, newlines, ADO expressions ('${{{{', '$(', '$['), pipeline commands \
                 ('##vso[', '##['), or the template marker ('{{{{'). Only group names belong \
                 here — never secret values."
            );
        }

        // Reject duplicate imports (case-insensitive): ADO variable group names
        // are case-insensitive display names, and importing the same group twice
        // emits redundant `- group:` entries whose collision behaviour is
        // unspecified. A duplicate is always an authoring mistake, so fail closed
        // rather than silently emitting it. (Leading/trailing whitespace is
        // already rejected by is_valid_variable_group_name above, so the key
        // needs no .trim().)
        let key = group.to_ascii_lowercase();
        if !seen.insert(key) {
            anyhow::bail!(
                "variable-groups entry {group:?} is imported more than once — remove the \
                 duplicate. Azure DevOps variable group names are case-insensitive, so entries \
                 that differ only by case are treated as the same group."
            );
        }
    }

    Ok(())
}

/// Map the validated `variable-groups:` front-matter entries to top-level
/// [`super::ir::PipelineVar::Group`] imports, preserving declaration order.
/// Names are already validated by [`validate_variable_groups`] (invoked inside
/// [`build_pipeline_context`]).
pub fn variable_group_vars(front_matter: &FrontMatter) -> Vec<super::ir::PipelineVar> {
    front_matter
        .variable_groups
        .iter()
        .cloned()
        .map(super::ir::PipelineVar::Group)
        .collect()
}

/// Build the final parameters list by combining user-defined parameters
/// with auto-injected parameters.
///
/// Auto-injected parameters:
/// - `clearMemory` (boolean) — when `has_memory` is true and the user has
///   not already defined a parameter with the same name.
/// - `dependsOn` (object, default `[]`) and `condition` (string, default
///   `''`) — when `is_template_target` is true. These are applied at the
///   template call site via `parameters:` and let the parent pipeline
///   inject external stage/job ordering that ADO's `template:` invocation
///   syntax does not otherwise support. See `docs/targets.md` and the ADO
///   `stages.template` / `jobs.template` schemas.
///
/// Errors when `is_template_target` is true and the user has declared
/// front-matter parameters with the reserved names `dependsOn` or
/// `condition` — those names are reserved for template-invocation use.
pub fn build_parameters(
    user_params: &[PipelineParameter],
    has_memory: bool,
    is_template_target: bool,
) -> Result<Vec<PipelineParameter>> {
    if is_template_target {
        for reserved in ["dependsOn", "condition"] {
            if let Some(collide) = user_params.iter().find(|p| p.name == reserved) {
                anyhow::bail!(
                    "Parameter name '{}' is reserved for template-invocation use (target: job/stage). \
                     Rename the parameter '{}' to something else, or change the target.",
                    reserved,
                    collide.name
                );
            }
        }
    }

    let mut params = user_params.to_vec();

    // Auto-inject clearMemory parameter when memory is configured,
    // unless the user already defined one with the same name.
    if has_memory && !params.iter().any(|p| p.name == "clearMemory") {
        params.insert(
            0,
            PipelineParameter {
                name: "clearMemory".to_string(),
                display_name: Some("Clear agent memory".to_string()),
                param_type: Some("boolean".to_string()),
                default: Some(serde_yaml::Value::Bool(false)),
                values: None,
            },
        );
    }

    // Auto-inject dependsOn / condition template parameters for template
    // targets so callers can specify external stage/job ordering at the
    // template invocation site (ADO does not permit dependsOn:/condition:
    // as bare keys on a template: call — only `parameters:`).
    if is_template_target {
        // Prepend so they appear first in the rendered parameters block,
        // ahead of user-defined params and clearMemory.
        params.insert(
            0,
            PipelineParameter {
                name: "condition".to_string(),
                display_name: None,
                param_type: Some("string".to_string()),
                default: Some(serde_yaml::Value::String(String::new())),
                values: None,
            },
        );
        params.insert(
            0,
            PipelineParameter {
                name: "dependsOn".to_string(),
                display_name: None,
                param_type: Some("object".to_string()),
                default: Some(serde_yaml::Value::Sequence(Vec::new())),
                values: None,
            },
        );
    }

    Ok(params)
}

// ──────────────────────────────────────────────────────────────────────────────
// Compact `repos:` lowering
// ──────────────────────────────────────────────────────────────────────────────

/// The result of lowering a `repos:` list: the ADO repository resources, the
/// checkout-alias list, and per-checkout fetch tuning keyed by alias (plus
/// [`SELF_CHECKOUT_ALIAS`] for the trigger repo).
pub type LoweredRepos = (
    Vec<Repository>,
    Vec<String>,
    HashMap<String, CheckoutFetchOpts>,
);

/// Repository resource types that are backed by an Azure DevOps **service
/// connection** and therefore require an `endpoint:` on the repository
/// resource. Azure Repos (`git`) is same-organization and needs no endpoint.
pub fn repo_type_requires_endpoint(repo_type: &str) -> bool {
    matches!(repo_type, "github" | "githubenterprise" | "bitbucket")
}

/// Validate that a repository resource of a service-connection-backed type
/// (`github` / `githubenterprise` / `bitbucket`) carries a non-empty
/// `endpoint:`. Azure Repos (`git`) resources are exempt.
///
/// This closes a real gap: `repo_type` was previously an untested passthrough,
/// so a `type: github` resource without an `endpoint:` compiled to invalid
/// Azure DevOps YAML. Fail fast at compile time with an actionable message.
pub fn validate_repo_endpoint(
    repo_type: &str,
    endpoint: &Option<String>,
    name: &str,
) -> Result<()> {
    let has_endpoint = endpoint
        .as_deref()
        .map(|e| !e.trim().is_empty())
        .unwrap_or(false);
    if repo_type_requires_endpoint(repo_type) && !has_endpoint {
        anyhow::bail!(
            "Repository '{name}' has type '{repo_type}', which requires an `endpoint:` \
            (an Azure DevOps service connection) to authenticate. Add \
            `endpoint: <service-connection-name>` to this repository."
        );
    }
    Ok(())
}

fn validate_repo_organization(
    repo_type: &str,
    endpoint: &Option<String>,
    organization: Option<&crate::secure::AdoOrganization>,
    name: &str,
) -> Result<()> {
    let Some(organization) = organization else {
        return Ok(());
    };
    if !repo_type.eq_ignore_ascii_case("git") {
        anyhow::bail!(
            "Repository '{name}' sets `organization: {organization}`, but `organization` \
             is supported only for Azure Repos `type: git` entries."
        );
    }
    if endpoint.as_deref().is_none_or(str::is_empty) {
        anyhow::bail!(
            "Cross-organization repository '{name}' sets `organization: {organization}` \
             but has no `endpoint:` service connection for checkout."
        );
    }
    let Some((project, repository)) = name.split_once('/') else {
        anyhow::bail!(
            "Cross-organization repository '{name}' must use `name: project/repository`."
        );
    };
    if repository.contains('/') {
        anyhow::bail!(
            "Cross-organization repository '{name}' must contain exactly one '/' between \
             the project and repository names."
        );
    }
    crate::secure::AdoProject::parse(project)
        .with_context(|| format!("invalid project in cross-organization repository '{name}'"))?;
    crate::secure::AdoRepository::parse(repository)
        .with_context(|| format!("invalid repository in cross-organization repository '{name}'"))?;
    Ok(())
}

/// Lower a `repos:` list into the internal [`LoweredRepos`] triple consumed by
/// the rest of the compiler. A reserved `self` entry (an entry whose *name* is
/// exactly `self`) contributes only fetch tuning under the
/// [`SELF_CHECKOUT_ALIAS`] key and emits neither a repository resource nor a
/// checkout alias. Also validates aliases for collisions.
pub fn lower_repos(items: &[ReposItem]) -> Result<LoweredRepos> {
    let mut repositories: Vec<Repository> = Vec::new();
    let mut checkout: Vec<String> = Vec::new();
    let mut fetch: HashMap<String, CheckoutFetchOpts> = HashMap::new();
    let mut seen_aliases: HashSet<String> = HashSet::new();

    for item in items {
        // Reserved `self` entry: tunes the auto-generated `checkout: self`
        // rather than declaring an additional repository resource. Detected by
        // an explicit `self` *name* (not a derived/aliased collision like
        // `org/self` or `self=org/repo`, which still hit the reserved guard
        // below so real repos can't be silently swallowed).
        if let Some(self_opts) = self_entry_fetch_opts(item)? {
            if fetch
                .insert(SELF_CHECKOUT_ALIAS.to_string(), self_opts)
                .is_some()
            {
                anyhow::bail!(
                    "Duplicate 'self' entry in repos. Declare the self-checkout \
                    fetch tuning at most once."
                );
            }
            continue;
        }

        let ResolvedRepoItem {
            name,
            alias,
            repo_type,
            repo_ref,
            endpoint,
            organization,
            do_checkout,
            fetch_opts,
        } = resolve_repo_item(item)?;

        validate_repo_alias(&alias, &mut seen_aliases)?;

        // Fetch tuning on a repo that is not checked out is a no-op — the
        // checkout step is never emitted, so the opts are never read. Warn so
        // authors don't assume the tuning took effect.
        if !do_checkout && !fetch_opts.is_empty() {
            eprintln!(
                "Warning: repository '{alias}' sets fetch-depth/fetch-tags but has \
                checkout: false — the fetch tuning is ignored (no checkout step is emitted)."
            );
        }

        validate_repo_endpoint(&repo_type, &endpoint, &name)?;
        validate_repo_organization(&repo_type, &endpoint, organization.as_ref(), &name)?;

        repositories.push(Repository {
            repository: alias.clone(),
            repo_type,
            name,
            repo_ref,
            endpoint,
            organization,
        });

        if do_checkout {
            checkout.push(alias.clone());
            if !fetch_opts.is_empty() {
                fetch.insert(alias, fetch_opts);
            }
        }
    }

    Ok((repositories, checkout, fetch))
}

/// A [`ReposItem`] normalised to the fields `lower_repos` needs.
struct ResolvedRepoItem {
    name: String,
    alias: String,
    repo_type: String,
    repo_ref: String,
    endpoint: Option<String>,
    organization: Option<crate::secure::AdoOrganization>,
    do_checkout: bool,
    fetch_opts: CheckoutFetchOpts,
}

/// Expand a shorthand or full `repos:` entry into a [`ResolvedRepoItem`],
/// applying the default type/ref and deriving the alias when absent.
fn resolve_repo_item(item: &ReposItem) -> Result<ResolvedRepoItem> {
    Ok(match item {
        ReposItem::Shorthand(s) => {
            let (alias, name) = parse_shorthand(s)?;
            ResolvedRepoItem {
                name,
                alias,
                repo_type: "git".to_string(),
                repo_ref: "refs/heads/main".to_string(),
                endpoint: None,
                organization: None,
                do_checkout: true,
                fetch_opts: CheckoutFetchOpts::default(),
            }
        }
        ReposItem::Full(entry) => {
            let alias = match &entry.alias {
                Some(a) => a.clone(),
                None => derive_alias(&entry.name)?,
            };
            ResolvedRepoItem {
                name: entry.name.clone(),
                alias,
                repo_type: entry.repo_type.clone(),
                repo_ref: entry.repo_ref.clone(),
                endpoint: entry.endpoint.clone(),
                organization: entry.organization.clone(),
                do_checkout: entry.checkout,
                fetch_opts: CheckoutFetchOpts {
                    fetch_depth: entry.fetch_depth,
                    fetch_tags: entry.fetch_tags,
                },
            }
        }
    })
}

/// Validate a repository alias (safe path segment, case-insensitively unique,
/// not a reserved workspace name) and record it in `seen_aliases`.
fn validate_repo_alias(alias: &str, seen_aliases: &mut HashSet<String>) -> Result<()> {
    // Reject aliases that aren't safe as a single path segment. The alias
    // is used unquoted as an ADO `checkout:` value / repository resource
    // name AND (issue #1413) appended to `$(Build.SourcesDirectory)` inside
    // a double-quoted bash argument in the prepare-pr-base step. An explicit
    // `alias=org/repo` (or a repo name whose trailing segment carries odd
    // characters) could otherwise embed `"`, `$`, `` ` ``, `\`, or a newline
    // and break the generated shell. `is_safe_path_segment` is the same
    // allowlist the runtime MCP server applies to a repository alias.
    if !crate::validate::is_safe_path_segment(alias) {
        anyhow::bail!(
            "Repository alias '{}' contains characters that are not allowed. \
            Aliases must be a single path segment matching [A-Za-z0-9._-] (no \
            path separators, leading dot, or shell metacharacters). Set an \
            explicit `alias:` (or `alias=org/repo` shorthand) with a safe name.",
            alias
        );
    }

    // Reject duplicate aliases case-insensitively. Checkout paths are
    // filesystem paths, so aliases that differ only by case collide on
    // Windows agents.
    if !seen_aliases.insert(alias.to_ascii_lowercase()) {
        anyhow::bail!(
            "Duplicate repository alias '{}' in repos (aliases are compared \
            case-insensitively). \
            Use the `alias` field (or `alias=org/repo` shorthand) to disambiguate.",
            alias
        );
    }

    // Reject reserved names case-insensitively. In particular, no casing
    // of `self` may collide with the compiler-owned `s/self` checkout.
    if RESERVED_WORKSPACE_NAMES
        .iter()
        .any(|reserved| reserved.eq_ignore_ascii_case(alias))
    {
        anyhow::bail!(
            "Repository alias '{}' is reserved by the 'workspace:' resolver ({:?}). \
            Reserved names are case-insensitive; rename the alias to avoid ambiguity.",
            alias,
            RESERVED_WORKSPACE_NAMES
        );
    }
    Ok(())
}

/// If `item` is a reserved `self` entry (its resolved *name* is exactly
/// `self`), return its fetch tuning. Rejects any other field on a `self`
/// entry (`alias`/`type`/`ref`/`checkout`), which is silently meaningless for
/// the trigger repo, so the mistake surfaces at compile time. Returns `None`
/// for ordinary repository entries.
fn self_entry_fetch_opts(item: &ReposItem) -> Result<Option<CheckoutFetchOpts>> {
    match item {
        ReposItem::Shorthand(s) => {
            let (alias, name) = parse_shorthand(s)?;
            if name != SELF_CHECKOUT_ALIAS {
                return Ok(None);
            }
            // Only the bare `self` shorthand is meaningful; an `alias=self`
            // form assigns an alias the trigger repo cannot take.
            if alias != SELF_CHECKOUT_ALIAS {
                anyhow::bail!(
                    "A 'self' repos entry only tunes the trigger checkout and takes no alias; \
                    write it as `- name: self` with `fetch-depth`/`fetch-tags`."
                );
            }
            Ok(Some(CheckoutFetchOpts::default()))
        }
        ReposItem::Full(entry) => {
            if entry.name != SELF_CHECKOUT_ALIAS {
                return Ok(None);
            }
            let mut unsupported = Vec::new();
            if entry.alias.is_some() {
                unsupported.push("alias");
            }
            if entry.endpoint.is_some() {
                unsupported.push("endpoint");
            }
            if entry.organization.is_some() {
                unsupported.push("organization");
            }
            if entry.repo_type != "git" {
                unsupported.push("type");
            }
            if entry.repo_ref != "refs/heads/main" {
                unsupported.push("ref");
            }
            if !entry.checkout {
                unsupported.push("checkout");
            }
            if !unsupported.is_empty() {
                anyhow::bail!(
                    "A 'self' repos entry only accepts `fetch-depth`/`fetch-tags`; \
                    remove unsupported field(s): {}.",
                    unsupported.join(", ")
                );
            }
            Ok(Some(CheckoutFetchOpts {
                fetch_depth: entry.fetch_depth,
                fetch_tags: entry.fetch_tags,
            }))
        }
    }
}

/// Parse a shorthand string: `"org/repo"` → (derived alias, name), or
/// `"alias=org/repo"` → (alias, name).
fn parse_shorthand(s: &str) -> Result<(String, String)> {
    if let Some((alias, name)) = s.split_once('=') {
        let alias = alias.trim().to_string();
        let name = name.trim().to_string();
        if alias.is_empty() {
            anyhow::bail!("repos shorthand '{}' has an empty alias before '='", s);
        }
        if name.is_empty() {
            anyhow::bail!("repos shorthand '{}' has an empty name after '='", s);
        }
        Ok((alias, name))
    } else {
        let alias = derive_alias(s)?;
        Ok((alias, s.to_string()))
    }
}

/// Derive the alias from a full `org/repo` name (last path segment).
fn derive_alias(name: &str) -> Result<String> {
    // Trim trailing slashes to handle "org/repo/" gracefully
    let trimmed = name.trim_end_matches('/');
    let alias = trimmed.rsplit('/').next().unwrap_or(trimmed).to_string();
    if alias.is_empty() {
        anyhow::bail!(
            "Cannot derive a repository alias from '{}'. \
            Provide an explicit `alias` field.",
            name
        );
    }
    Ok(alias)
}

/// Resolve the `repos:` field in a `FrontMatter` into the canonical
/// `(repositories, checkout, checkout_fetch)` triple consumed by the rest of
/// the compiler.
///
/// The legacy `repositories:` + `checkout:` fields are converted to `repos:`
/// by the `repos_unified` codemod (`src/compile/codemods/0001_repos_unified.rs`)
/// before typed deserialization, so by the time this function runs the only
/// shape it sees is `repos:`.
pub fn resolve_repos(front_matter: &FrontMatter) -> Result<LoweredRepos> {
    if front_matter.repos.is_empty() {
        return Ok((Vec::new(), Vec::new(), HashMap::new()));
    }
    lower_repos(&front_matter.repos)
}

/// Names that are reserved by the `workspace:` resolver and therefore cannot
/// be used as repository aliases / `checkout:` entries. If a user defines a
/// repository named `repo` and writes `workspace: repo`, the special-cased
/// reserved arm would silently win over the alias resolution, producing the
/// wrong working directory. We reject this at compile time instead.
const RESERVED_WORKSPACE_NAMES: &[&str] = &["root", "repo", "self"];

/// Validate that all entries in checkout list exist in repositories
pub fn validate_checkout_list(repositories: &[Repository], checkout: &[String]) -> Result<()> {
    if checkout.is_empty() {
        return Ok(());
    }

    let repo_names: std::collections::HashSet<_> =
        repositories.iter().map(|r| r.repository.as_str()).collect();

    for name in checkout {
        if !repo_names.contains(name.as_str()) {
            anyhow::bail!(
                "Checkout entry '{}' not found in repositories. Available: {:?}",
                name,
                repo_names
            );
        }
        if RESERVED_WORKSPACE_NAMES
            .iter()
            .any(|reserved| reserved.eq_ignore_ascii_case(name))
        {
            anyhow::bail!(
                "Checkout entry '{}' uses a name reserved by the 'workspace:' resolver \
                ({:?}). Reserved names are case-insensitive; rename the repository alias to avoid ambiguity with \
                'workspace: {}'.",
                name,
                RESERVED_WORKSPACE_NAMES,
                name
            );
        }
    }

    Ok(())
}

/// Sentinel prefix used to encode a repository-alias workspace selection
/// in the string returned by [`compute_effective_workspace`]. The prefix is
/// only ever produced internally by `compute_effective_workspace` from a
/// user-supplied alias that has just been checked against the `checkout:`
/// list, so the encoded value never round-trips back through user input.
const WORKSPACE_ALIAS_PREFIX: &str = "alias:";

/// Compute the effective workspace based on explicit setting and checkout configuration.
///
/// Accepted values for `explicit_workspace`:
/// - `"root"` — `$(Build.SourcesDirectory)` (the checkout root)
/// - `"repo"` or `"self"` — the trigger repository's subfolder
/// - any repository alias listed in `checkout` — that repository's subfolder
///
/// Returns an encoded string that [`generate_working_directory`] resolves to
/// the actual ADO path expression.
pub fn compute_effective_workspace(
    explicit_workspace: &Option<String>,
    checkout: &[String],
    agent_name: &str,
) -> Result<String> {
    let (encoded, warn_no_checkouts) =
        resolve_effective_workspace(explicit_workspace, checkout, agent_name)?;
    if warn_no_checkouts {
        let ws = explicit_workspace.as_deref().unwrap_or("repo");
        eprintln!(
            "Warning: Agent '{}' has workspace: {} but no additional repositories in checkout. \
            When only 'self' is checked out, $(Build.SourcesDirectory) already contains the repository content. \
            The workspace setting has no effect in this case.",
            agent_name, ws
        );
    }
    Ok(encoded)
}

/// Resolve the `workspace:` setting straight to the working-directory ADO
/// path expression (e.g. `$(Build.SourcesDirectory)/<alias>`), with **no**
/// side effects.
///
/// This is the side-effect-free counterpart to
/// [`compute_effective_workspace`] + [`generate_working_directory`]. It is
/// used by the `legacy_path_markers` codemod (codemods must stay pure — no
/// stderr, no I/O) to migrate `{{ workspace }}` / `{{ working_directory }}`
/// markers to the explicit path they resolved to. The "workspace: repo with
/// no additional checkouts" advisory warning is intentionally dropped here;
/// the normal typed compile path still surfaces it via
/// [`compute_effective_workspace`].
pub(crate) fn resolve_working_directory_expr(
    explicit_workspace: &Option<String>,
    checkout: &[String],
    agent_name: &str,
) -> Result<String> {
    let (encoded, _warn) = resolve_effective_workspace(explicit_workspace, checkout, agent_name)?;
    Ok(generate_working_directory(&encoded))
}

/// Pure resolution core shared by [`compute_effective_workspace`] (which adds
/// a stderr advisory warning) and [`resolve_working_directory_expr`] (which
/// must remain side-effect-free for codemod use).
///
/// Returns the encoded effective-workspace string (consumed by
/// [`generate_working_directory`]) and a flag indicating whether the
/// "workspace: repo/self with no additional checkouts" advisory applies.
fn resolve_effective_workspace(
    explicit_workspace: &Option<String>,
    checkout: &[String],
    agent_name: &str,
) -> Result<(String, bool)> {
    let has_additional_checkouts = !checkout.is_empty();

    match explicit_workspace {
        Some(ws) => {
            let ws = ws.as_str();
            match ws {
                "root" => Ok(("root".to_string(), false)),
                "repo" | "self" if has_additional_checkouts => Ok(("repo".to_string(), false)),
                "repo" | "self" => Ok(("root".to_string(), true)),
                alias => {
                    // Defense in depth: even though aliases are constrained
                    // by `validate_checkout_list` to match a `repository:`
                    // name, refuse anything that could escape the workspace
                    // root once embedded into the working directory path.
                    if !validate::is_safe_path_segment(alias) {
                        anyhow::bail!(
                            "Agent '{}' has workspace: '{}' which is not a safe path \
                            segment. Repository aliases must match [A-Za-z0-9._-], \
                            must not contain '..', '/', '\\\\', and must not start with '.'.",
                            agent_name,
                            alias
                        );
                    }
                    // A single contains() check covers both "alias not in
                    // checkout" and "checkout is empty" — produce one error
                    // message that clearly lists what would have been valid.
                    if !checkout.iter().any(|c| c == alias) {
                        if checkout.is_empty() {
                            anyhow::bail!(
                                "Agent '{}' has workspace: '{}' but no additional repositories are checked out. \
                                A repository alias for workspace is only valid when at least one repository appears in 'checkout:'. \
                                Use 'root', 'repo' (or 'self'), or add the repository to the 'checkout:' list.",
                                agent_name,
                                alias
                            );
                        }
                        anyhow::bail!(
                            "Agent '{}' has workspace: '{}' which does not match any checked-out repository. \
                            Valid values: 'root', 'repo' (or 'self'), or one of {:?}",
                            agent_name,
                            alias,
                            checkout
                        );
                    }
                    Ok((format!("{}{}", WORKSPACE_ALIAS_PREFIX, alias), false))
                }
            }
        }
        None if has_additional_checkouts => Ok(("repo".to_string(), false)),
        None => Ok(("root".to_string(), false)),
    }
}

/// Whether `input` contains a `{{ name }}` template marker, ignoring
/// interior whitespace (so both `{{ workspace }}` and `{{workspace}}`
/// match). Non-matching `{{ ... }}` spans (e.g. `{{#runtime-import …}}`
/// or `${{ parameters.x }}`) are ignored.
///
/// Shared by the `legacy_path_markers` codemod (marker detection) and
/// the path-layout validation pass (agent-body deprecation warnings).
pub(crate) fn contains_template_marker(input: &str, name: &str) -> bool {
    let mut i = 0;
    while let Some(open) = input[i..].find("{{") {
        let marker_start = i + open;
        let start = marker_start + 2;
        // Skip `${{ ... }}` (an ADO template expression), which is never a
        // legacy marker even if its inner content trims to `name`. Matching it
        // here would both raise a false positive and — in `replace_marker` —
        // splice `repl` after the `$`, corrupting the output.
        let preceded_by_dollar = marker_start > 0 && input.as_bytes()[marker_start - 1] == b'$';
        if !preceded_by_dollar
            && let Some(close) = input[start..].find("}}")
            && input[start..start + close].trim() == name
        {
            return true;
        }
        // Advance by one code-point past the `{{` (not past the closing
        // `}}`) so nested `{{ ... }}` forms are still discovered. This keeps
        // the scan consistent with `replace_marker`, which walks the input a
        // code-point at a time; otherwise the two helpers could disagree on
        // pathological doubly-nested input and leave a marker unsubstituted.
        i = marker_start + 1;
    }
    false
}

/// Checkout path for `self` when a job checks out additional repositories.
///
/// The `self` alias is reserved, so using the same fixed segment for its
/// compiler-owned path cannot collide with a user-declared repository alias.
pub const MULTI_CHECKOUT_SELF_PATH: &str = "s/self";

/// Absolute ADO expression corresponding to [`MULTI_CHECKOUT_SELF_PATH`].
pub const MULTI_CHECKOUT_SELF_DIRECTORY: &str = "$(Build.SourcesDirectory)/self";

/// Generate the directory where the trigger ("self") repository is checked out.
///
/// This is independent of `workspace:` — it depends only on whether any
/// additional repositories are checked out:
/// - No additional checkouts → `$(Build.SourcesDirectory)` (ADO checks `self`
///   into the root).
/// - One or more additional checkouts → `$(Build.SourcesDirectory)/self`
///   (the compiler gives `self` a fixed explicit path).
///
/// Used to anchor paths to files that ship in the trigger repo (e.g. the agent
/// markdown source and the compiled pipeline yaml itself), regardless of where
/// `workspace:` points the agent.
pub fn generate_trigger_repo_directory(checkout: &[String]) -> String {
    if checkout.is_empty() {
        "$(Build.SourcesDirectory)".to_string()
    } else {
        MULTI_CHECKOUT_SELF_DIRECTORY.to_string()
    }
}

/// Generate working directory based on workspace setting
pub fn generate_working_directory(effective_workspace: &str) -> String {
    if let Some(alias) = effective_workspace.strip_prefix(WORKSPACE_ALIAS_PREFIX) {
        return format!("$(Build.SourcesDirectory)/{}", alias);
    }
    match effective_workspace {
        "repo" => MULTI_CHECKOUT_SELF_DIRECTORY.to_string(),
        "root" => "$(Build.SourcesDirectory)".to_string(),
        // compute_effective_workspace only ever returns "root", "repo", or an
        // "alias:<name>" sentinel; any other value indicates a programming
        // error rather than user input. Fall back to the safest path.
        other => {
            debug_assert!(false, "unexpected effective workspace value: {other}");
            "$(Build.SourcesDirectory)".to_string()
        }
    }
}

const ADO_BUILD_NUMBER_MAX_LEN: usize = 255;
pub(crate) const ADO_BUILD_ID_SUFFIX: &str = "-$(BuildID)";

/// Sanitize front-matter agent name for ADO build-number format strings.
///
/// Rules enforced:
/// - Remove characters disallowed by Azure DevOps build numbers:
///   `"`, `/`, `:`, `<`, `>`, `\`, `|`, `?`, `@`, `*`
/// - Trim leading/trailing whitespace
/// - Ensure the resulting build number format (`<name>-$(BuildID)`) fits in 255 chars
/// - Ensure the name fragment does not end with `.`
pub fn sanitize_pipeline_agent_name(name: &str) -> String {
    let mut sanitized = String::with_capacity(name.len());
    for ch in name.trim().chars() {
        if matches!(
            ch,
            '"' | '/' | ':' | '<' | '>' | '\\' | '|' | '?' | '@' | '*'
        ) {
            continue;
        }
        sanitized.push(ch);
    }

    let mut sanitized = sanitized.trim().trim_end_matches('.').to_string();
    let max_agent_len = ADO_BUILD_NUMBER_MAX_LEN.saturating_sub(ADO_BUILD_ID_SUFFIX.len());
    if sanitized.chars().count() > max_agent_len {
        sanitized = sanitized.chars().take(max_agent_len).collect();
        sanitized = sanitized.trim_end_matches('.').to_string();
    }

    if sanitized.is_empty() {
        "pipeline".to_string()
    } else {
        sanitized
    }
}

/// Default self-hosted pool for 1ES templates.
pub const DEFAULT_ONEES_POOL: &str = "AZS-1ES-L-MMS-ubuntu-22.04";
/// Default Microsoft-hosted VM image for non-1ES templates.
pub const DEFAULT_VM_IMAGE_POOL: &str = "ubuntu-22.04";

/// Resolve a typed [`crate::compile::ir::job::Pool`] for IR target builders.
pub fn resolve_pool_typed(
    target: CompileTarget,
    pool: Option<&PoolConfig>,
) -> Result<crate::compile::ir::job::Pool> {
    use crate::compile::ir::job::Pool;
    match target {
        CompileTarget::OneES => {
            let (name, os) = match pool {
                None => (DEFAULT_ONEES_POOL.to_string(), "linux".to_string()),
                Some(full) => {
                    match (full.name(), full.vm_image()) {
                        (Some(name), Some(vm_image)) => {
                            anyhow::bail!(
                                "pool cannot specify both `name` and `vmImage` (got name='{}', vmImage='{}')",
                                name,
                                vm_image
                            );
                        }
                        (_, Some(vm_image)) => {
                            anyhow::bail!(
                                "target: 1es does not support `pool.vmImage` ('{}'); use `pool.name` for a 1ES pool",
                                vm_image
                            );
                        }
                        (None, None) if !full.demands().is_empty() => {
                            anyhow::bail!(
                                "pool.demands requires `pool.name` and cannot be used with the default 1ES pool"
                            );
                        }
                        _ => {}
                    }
                    (
                        full.name().unwrap_or(DEFAULT_ONEES_POOL).to_string(),
                        full.os().to_string(),
                    )
                }
            };
            Ok(Pool::Named {
                name,
                image: None,
                os: Some(os),
                demands: pool.map(PoolConfig::demands).unwrap_or_default().to_vec(),
            })
        }
        _ => {
            let Some(full) = pool else {
                return Ok(Pool::VmImage(DEFAULT_VM_IMAGE_POOL.to_string()));
            };
            match (full.name(), full.vm_image()) {
                (Some(name), Some(vm_image)) if !full.demands().is_empty() => anyhow::bail!(
                    "pool cannot specify both `name` and `vmImage` (got name='{}', vmImage='{}'); `pool.demands` cannot be used with `pool.vmImage`",
                    name,
                    vm_image
                ),
                (Some(name), Some(vm_image)) => anyhow::bail!(
                    "pool cannot specify both `name` and `vmImage` (got name='{}', vmImage='{}')",
                    name,
                    vm_image
                ),
                (None, Some(vm_image)) if !full.demands().is_empty() => anyhow::bail!(
                    "pool.demands requires `pool.name` and cannot be used with `pool.vmImage` ('{}')",
                    vm_image
                ),
                (Some(name), None) => Ok(Pool::Named {
                    name: name.to_string(),
                    image: None,
                    os: None,
                    demands: full.demands().to_vec(),
                }),
                (None, Some(vm_image)) => Ok(Pool::VmImage(vm_image.to_string())),
                (None, None) if !full.demands().is_empty() => anyhow::bail!(
                    "pool.demands requires `pool.name` and cannot be used with the default `pool.vmImage`"
                ),
                (None, None) => Ok(Pool::VmImage(DEFAULT_VM_IMAGE_POOL.to_string())),
            }
        }
    }
}

/// The resolved per-job pool assignments. Every field holds the effective
/// [`Pool`] for that canonical job (default pool or an override from
/// `pool.overrides:`). Built by [`resolve_pool_overrides_typed`].
#[derive(Clone, Debug)]
pub struct PerJobPools {
    pub setup: crate::compile::ir::job::Pool,
    pub agent: crate::compile::ir::job::Pool,
    pub detection: crate::compile::ir::job::Pool,
    pub safe_outputs: crate::compile::ir::job::Pool,
    /// Inherits `safe_outputs` unless `safe-outputs-reviewed` is separately
    /// specified in `pool.overrides:`.
    pub safe_outputs_reviewed: crate::compile::ir::job::Pool,
    pub teardown: crate::compile::ir::job::Pool,
    pub conclusion: crate::compile::ir::job::Pool,
}

/// Valid canonical job keys for `pool.overrides:`.
const VALID_POOL_OVERRIDE_KEYS: &[&str] = &[
    "setup",
    "agent",
    "detection",
    "safe-outputs",
    "safe-outputs-reviewed",
    "teardown",
    "conclusion",
];

/// Resolve per-job pool assignments from the default `pool:` and the optional
/// `pool.overrides:` map in the front matter.
///
/// For each canonical job, the effective pool is:
/// 1. The `pool.overrides:` entry for that job (if present and valid), or
/// 2. The `default` pool.
///
/// `safe-outputs-reviewed` inherits the `safe-outputs` override unless it has
/// its own entry.
///
/// Unknown keys in `overrides` produce a compiler warning and are ignored
/// (forward-compat). The `manual-review` key is always rejected with an error
/// (agentless job, must stay on `pool: server`).
pub fn resolve_pool_overrides_typed(
    target: CompileTarget,
    pool: Option<&PoolConfig>,
    overrides: &HashMap<String, PoolConfig>,
) -> Result<PerJobPools> {
    use crate::compile::ir::job::Pool;

    // Reject the canonical forbidden key first.
    if overrides.contains_key("manual-review") {
        anyhow::bail!(
            "pool.overrides: 'manual-review' is not allowed — the ManualReview job is \
             agentless and must stay on pool: server"
        );
    }

    // Warn about unknown keys (forward-compat: a future version may add new jobs).
    for key in overrides.keys() {
        if !VALID_POOL_OVERRIDE_KEYS.contains(&key.as_str()) {
            eprintln!(
                "Warning: pool.overrides: unknown key '{}'; valid keys are: {}",
                key,
                VALID_POOL_OVERRIDE_KEYS.join(", ")
            );
        }
    }

    // Resolve the default pool once.
    let default_pool = resolve_pool_typed(target.clone(), pool)?;

    // Resolve an override for a named key, or fall back to the default.
    let resolve = |key: &str| -> Result<Pool> {
        match overrides.get(key) {
            Some(override_cfg) => resolve_pool_typed(target.clone(), Some(override_cfg)),
            None => Ok(default_pool.clone()),
        }
    };

    let safe_outputs = resolve("safe-outputs")?;
    // safe-outputs-reviewed inherits safe-outputs unless separately specified.
    let safe_outputs_reviewed = match overrides.get("safe-outputs-reviewed") {
        Some(override_cfg) => resolve_pool_typed(target.clone(), Some(override_cfg))?,
        None => safe_outputs.clone(),
    };

    Ok(PerJobPools {
        setup: resolve("setup")?,
        agent: resolve("agent")?,
        detection: resolve("detection")?,
        safe_outputs,
        safe_outputs_reviewed,
        teardown: resolve("teardown")?,
        conclusion: resolve("conclusion")?,
    })
}
/// characters.
///
/// Examples:
/// - `"Daily Code Review"` → `"DailyCodeReview"`
/// - `"my-agent-123"` → `"MyAgent123"`
/// - `""` → `"Agent"` (fallback)
/// - `"123start"` → `"_123start"` (prefix underscore for leading digit)
/// - `"über-agent"` → `"BerAgent"` (non-ASCII stripped; ADO requires `[A-Za-z0-9_]`)
pub fn generate_stage_prefix(name: &str) -> String {
    // Warn if any Unicode alphanumeric characters are present — they will be
    // treated as word-separator boundaries and stripped from the output, which
    // may surprise users whose agent name starts with a non-ASCII letter.
    if name
        .chars()
        .any(|c| c.is_alphanumeric() && !c.is_ascii_alphanumeric())
    {
        log::warn!(
            "Agent name '{}' contains non-ASCII alphanumeric characters; \
             these are dropped from the ADO job-name prefix because ADO identifiers \
             require [A-Za-z0-9_]. Rename the agent to use ASCII characters only \
             if the prefix is important.",
            name
        );
    }

    let pascal: String = name
        .split(|c: char| !c.is_ascii_alphanumeric())
        .filter(|s| !s.is_empty())
        .map(|word| {
            let mut chars = word.chars();
            match chars.next() {
                None => String::new(),
                Some(first) => {
                    let upper = first.to_uppercase().to_string();
                    upper + chars.as_str()
                }
            }
        })
        .collect();

    if pascal.is_empty() {
        "Agent".to_string()
    } else if pascal.starts_with(|c: char| c.is_ascii_digit()) {
        format!("_{}", pascal)
    } else {
        pascal
    }
}

/// Version of the AWF (Agentic Workflow Firewall) binary to download from GitHub Releases.
/// Update this when upgrading to a new AWF release.
/// See: <https://github.com/github/gh-aw-firewall/releases>
///
/// Held at 0.27.32. From 0.27.33 (gh-aw-firewall#6250) AWF withholds
/// `GITHUB_TOKEN`/`GH_TOKEN` from the agent whenever its api-proxy is enabled,
/// and Copilot inference must then authenticate through `COPILOT_GITHUB_TOKEN`
/// on the api-proxy; compiled pipelines still hand Copilot `GITHUB_TOKEN`.
/// From 0.29.15 (gh-aw-firewall#11686) the agent also gets a private `/tmp`,
/// while pipelines stage tools under the runner `/tmp` (`/tmp/awf-tools`, ...).
pub const AWF_VERSION: &str = "0.27.32";

/// Prefix used to identify agentic pipeline YAML files generated by ado-aw.
pub const HEADER_MARKER: &str = "# @ado-aw";

/// Generate the header comment block prepended to all compiled pipeline YAML.
///
/// The header includes:
/// - A human-readable "do not edit" warning
/// - A machine-readable `@ado-aw` marker with source path and compiler version
///
/// The source path is stored as a relative path so that `--source` filters
/// and auto-discovery recompile work regardless of how the user invoked the
/// compiler (relative path, absolute path, etc.). Path separators are
/// normalized to forward slashes for cross-platform consistency.
///
/// Normalise a source markdown path into the canonical form embedded
/// in the `# ado-aw-metadata:` JSON marker and the `# @ado-aw` YAML
/// header comment.
///
/// Applies forward-slash separator normalisation, strips CR/LF, and
/// collapses any leading `./`. Does **not** escape `"` — JSON encoding
/// is the caller's job (`serde_json::json!` handles it for the marker;
/// [`generate_header_comment`] escapes for its YAML comment surface).
/// Previously this also escaped `"`, but that produced a literal `\"`
/// inside the marker JSON (serde_json then escaped the leading
/// backslash on top, storing a spurious extra backslash on every
/// round-trip). The header comment now applies its own escape inline.
///
/// Shared between [`generate_header_comment`], the always-on
/// `ado-aw-marker` compiler extension, and the `--source` filter in
/// Preview-driven discovery so all surfaces agree on the canonical
/// form of a source path.
///
/// Absolute inputs (e.g. `ado-aw compile /repo/agents/foo.md`) are
/// converted to a path relative to the current working directory so that
/// `--source agents/foo.md` filters can match them. When the absolute path
/// is not under the CWD (unusual), falls back to the original input rather
/// than silently producing a wrong value.
pub fn normalize_source_path(input_path: &std::path::Path) -> String {
    let relative: std::borrow::Cow<std::path::Path> = if input_path.is_absolute() {
        std::env::current_dir()
            .ok()
            .and_then(|cwd| input_path.strip_prefix(&cwd).ok().map(|p| p.to_path_buf()))
            .map(std::borrow::Cow::Owned)
            .unwrap_or(std::borrow::Cow::Borrowed(input_path))
    } else {
        std::borrow::Cow::Borrowed(input_path)
    };

    let mut source_path = relative
        .to_string_lossy()
        .replace('\\', "/")
        .replace(['\n', '\r'], "");

    // Strip redundant leading "./" prefixes to prevent accumulation when
    // compile_all_pipelines re-joins paths through Path::new(".").join(source).
    while source_path.starts_with("./") {
        source_path = source_path[2..].to_string();
    }

    source_path
}

pub fn generate_header_comment(input_path: &std::path::Path) -> String {
    let version = env!("CARGO_PKG_VERSION");
    // The header comment embeds the source inside double quotes
    // (`source="…"`); escape `"` so legacy `parse_header_line` consumers
    // can still recover the original. The JSON marker does not need
    // this — serde_json escapes JSON-meaningful chars on its own.
    let source_path = normalize_source_path(input_path).replace('"', "\\\"");

    format!(
        "# This file is auto-generated by ado-aw. Do not edit manually.\n\
         # @ado-aw source=\"{}\" version={}\n",
        source_path, version
    )
}

/// Docker image and version for the MCP Gateway (gh-aw-mcpg).
/// Update this when upgrading to a new MCPG release.
/// See: <https://github.com/github/gh-aw-mcpg/releases>
pub const MCPG_VERSION: &str = "0.5.14";

/// Docker image for the MCPG container.
pub const MCPG_IMAGE: &str = "ghcr.io/github/gh-aw-mcpg";

/// Default port MCPG listens on inside its bridge-networked container.
pub const MCPG_PORT: u16 = 8080;

/// Stable container name and DNS name used by the isolated agent to reach MCPG.
pub const MCPG_DOMAIN: &str = "awmg-mcpg";

/// Stable MCPG container name passed to AWF's topology attachment.
pub const MCPG_CONTAINER_NAME: &str = MCPG_DOMAIN;

/// Docker base image for the Azure DevOps MCP container.
pub const ADO_MCP_IMAGE: &str = "node:20-slim";

/// Default entrypoint for the Azure DevOps MCP container.
///
/// The MCP is launched directly rather than through `npx`: the package is
/// installed on the runner and mounted in, so the container needs no registry
/// access and resolves nothing at start time.
pub const ADO_MCP_ENTRYPOINT: &str = "node";

/// Mount point for the pre-installed Azure DevOps MCP package.
///
/// Load-bearing: Node resolves dependencies by walking *upward* from the
/// importing file, so the tree must sit at `/app/node_modules` for the MCP's
/// own dependencies to resolve. Mounting it anywhere else fails at import with
/// `ERR_MODULE_NOT_FOUND` for `@modelcontextprotocol/sdk`.
pub const ADO_MCP_NODE_MODULES: &str = "/app/node_modules";

/// Entry script of the Azure DevOps MCP package inside the container.
pub const ADO_MCP_ENTRY_SCRIPT: &str = "/app/node_modules/@azure-devops/mcp/dist/index.js";

/// Where the runner stages the installed MCP package for mounting.
pub const ADO_MCP_HOST_NODE_MODULES: &str = "/tmp/ado-aw-mcp/node_modules";

/// Non-secret placeholder handed to the MCP in place of an Azure DevOps token.
///
/// The MCP authenticates with whatever is in `ADO_MCP_AUTH_TOKEN`, but under
/// interception it never talks to Azure DevOps directly: the policy engine
/// strips every client credential and attaches the real bearer only after a
/// complete allow decision. Passing the real token here would make the proxy
/// decorative on this path — the MCP could authenticate directly if it ever
/// reached Azure DevOps by another route, and the credential would sit in a
/// container the agent can influence through tool calls.
///
/// Deliberately self-describing: it shows up in logs and error messages, where
/// it should read as intentional rather than as a misconfiguration.
pub const ADO_MCP_TOKEN_SENTINEL: &str = "ado-proxy-injects-the-real-credential";

/// Docker network shared by the policy engine and the Azure DevOps MCP.
///
/// Created `--internal`: a normal user-defined bridge has outbound NAT, which
/// would leave the MCP a direct route to the internet and reduce the engine to
/// policing only the single hostname the redirect overrides. Internal networks
/// still route between their own members, so the MCP reaches the engine and
/// nothing else. The engine keeps its own egress because AWF dual-homes it
/// onto `awf-net`, where Squid lives.
pub const ADO_PROXY_NETWORK_NAME: &str = "ado-aw-proxy-net";

/// Path the public interception CA is mounted at inside client containers.
pub const ADO_MCP_CA_MOUNT: &str = "/etc/ado-proxy/ca.pem";

/// Bash that derives the Azure DevOps organization name from
/// `$(System.CollectionUri)` into `$ADO_PROXY_ORGANIZATION`.
///
/// One implementation on purpose, because the two it replaced were both wrong
/// for a form the other handled. `engine.rs` stripped a literal
/// `https://dev.azure.com/` prefix, a no-op for `https://myorg.visualstudio.com/`
/// that yields the whole URL; taking the last path segment gets `dev.azure.com`
/// URLs right but returns `myorg.visualstudio.com` for the legacy host form.
///
/// Both collection shapes are still issued by Azure DevOps, so this handles
/// each explicitly: with a path segment after the host, the last segment is
/// the organization (or collection); with none, the first label of the host
/// is. Getting this wrong is not cosmetic — in a policy document a wrong
/// organization matches nothing, denying every request in a way that reads as
/// a deliberate policy decision.
///
/// # Contract for consumers
///
/// This function returns raw shell text (no YAML wrapping). Callers that
/// splice the text into a larger script must know it assigns two variables:
/// `ADO_PROXY_COLLECTION` and `ADO_PROXY_ORGANIZATION`. See
/// [`crate::compile::shell`] for the fragment convention (`# ado-aw:fragment`
/// marker + `externals:` list) other producers use when embedding this
/// fragment.
pub fn resolve_ado_organization_bash() -> String {
    ShellScript::new(&RESOLVE_ADO_ORGANIZATION).render()
}

shell_script! {
    /// Derive `$ADO_PROXY_ORGANIZATION` from `$(System.CollectionUri)`.
    ///
    /// Rendered as a standalone fragment (no bindings, no prelude) so it can
    /// be spliced verbatim into a larger step body via
    /// [`ShellScript::fragment`]. Every variable the body reads is assigned
    /// by the body itself, so no bindings or externals are needed and the
    /// splice contributes nothing to the parent's declared surface except
    /// the two variables it assigns.
    RESOLVE_ADO_ORGANIZATION {
        interpreter: Bash,
        bindings: [],
        externals: [],
        fragments: [],
        // Uses r###"..."### so the "##vso[...]" line inside the body cannot
        // prematurely close the raw string literal (the sequence `"#` would
        // otherwise terminate an r#"..."# body).
        body: r###"
# $(System.CollectionUri) is expanded by ADO before bash runs. Two
# shapes are in use: "https://dev.azure.com/myorg/" (organization in
# the path) and the legacy "https://myorg.visualstudio.com/"
# (organization in the host). Handle both — a fixed-prefix strip or a
# bare last-segment rule is silently wrong for one of them.
ADO_PROXY_COLLECTION="$(System.CollectionUri)"
ADO_PROXY_ORGANIZATION=$(printf '%s' "$ADO_PROXY_COLLECTION" \
  | sed -e 's#^https\?://##' -e 's#/*$##' \
  | awk -F/ '{ if (NF>1) print $NF; else { sub(/\..*$/, "", $1); print $1 } }')
if [ -z "$ADO_PROXY_ORGANIZATION" ]; then
  echo "##vso[task.complete result=Failed]cannot determine the Azure DevOps organization from System.CollectionUri"
  exit 1
fi
"###,
    }
}

/// Shell text defining `download_release_asset URL DEST`, the one way
/// generated pipeline shell fetches a public release asset (compiler and AWF
/// binaries, checksum manifests, the ado-script bundle, the Copilot CLI
/// tarball, installer scripts).
///
/// Splice it at a `# ado-aw:fragment` marker and name
/// [`DOWNLOAD_RELEASE_ASSET`] in the consumer's `phases:` so the registry
/// lint shellchecks the composed script.
pub fn download_release_asset_bash() -> String {
    ShellScript::new(&DOWNLOAD_RELEASE_ASSET).render()
}

shell_script! {
    /// Define `download_release_asset URL DEST`: a retrying, diagnosable
    /// download of one public, unauthenticated asset.
    ///
    /// `--retry` alone retries only timeouts and 408/429/500/502/503/504, so
    /// a non-standard status — the `618` something on the 1ES pool network
    /// path intermittently answers GitHub release downloads with — failed
    /// the step on its first attempt. `--retry-all-errors` retries those too.
    /// `-f` still fails the step on whatever the final attempt returns, and
    /// every caller keeps its checksum verification.
    ///
    /// On final failure it prints the allow-listed response headers of every
    /// attempt plus the first 500 bytes of one diagnostic re-request, so the
    /// log identifies who answered. When a retry recovers from an HTTP error
    /// it still logs those headers as a warning, since an intermittent
    /// failure will now rarely be final. Callers must never pass a credential:
    /// the helper sends none, and it echoes response data to the build log.
    DOWNLOAD_RELEASE_ASSET {
        interpreter: Bash,
        bindings: [],
        externals: [],
        fragments: [],
        body: r###"
# download_release_asset URL DEST: fetch one public, unauthenticated release
# asset. Never pass a credential to it; on failure it logs response headers.
#
# --retry-all-errors (curl >= 7.71; the Ubuntu 22.04 pools ship 7.81) also
# retries HTTP errors plain --retry treats as final, such as the non-standard
# 618 an intermediary intermittently answers release downloads with. -f still
# fails on the last attempt's error, and callers verify checksums afterwards.
# --no-progress-meter (not -s) keeps curl's "Will retry in" warnings visible.
download_release_asset() {
  local url="$1" dest="$2"
  local headers body meta rc=0
  headers=$(mktemp)
  meta=$(curl -fL --no-progress-meter --retry 3 --retry-delay 5 --retry-all-errors \
    -D "$headers" -o "$dest" -w '%{http_code} %{remote_ip}' "$url") || rc=$?
  if [ "$rc" -eq 0 ]; then
    # A retry recovered: still log who answered the failed attempt(s).
    if awk '/^HTTP\// && $2 >= 400 { found = 1 } END { exit !found }' "$headers"; then
      {
        echo "##[warning]Download recovered after retrying an HTTP error: ${url%%\?*}"
        echo "Response headers from every attempt (allow-listed):"
        download_release_asset_headers "$headers" || true
      } >&2
    fi
    rm -f "$headers"
    return 0
  fi
  rm -f "$dest"
  body=$(mktemp)
  {
    echo "##[error]Download failed after retries (curl exit $rc; last HTTP status and remote IP: ${meta:-none}): ${url%%\?*}"
    echo "Response headers from every attempt (allow-listed):"
    download_release_asset_headers "$headers" || true
    echo "Diagnostic re-request (single attempt, first 500 bytes; an intermittent failure may not reproduce):"
    meta=$(curl -sSL --max-time 30 --range 0-499 \
      -D "$headers" -o "$body" -w '%{http_code} %{remote_ip}' "$url") || true
    echo "  HTTP status and remote IP: ${meta:-none}"
    download_release_asset_headers "$headers" || true
    echo "  Body:"
    head -c 500 "$body" | tr -c '[:print:]\n\t' '?' | sed 's/##/# #/g' || true
    echo
  } >&2
  rm -f "$headers" "$body"
  return "$rc"
}

# Print identifying response headers only (status lines, server, proxy and
# CDN markers, redirect target without its signed query string). Everything
# else, including cookies and any auth challenge, is dropped. "##" is broken
# up so a hostile response cannot inject an Azure DevOps logging command.
download_release_asset_headers() {
  awk '{
    sub(/\r$/, "")
    lower = tolower($0)
    if (lower ~ /^location:/) {
      sub(/\?.*/, "?<query redacted>")
      print "  " $0
    } else if ($0 ~ /^HTTP\// || lower ~ /^(server|via|date|age|content-type|content-length|x-cache[a-z-]*|x-served-by|x-timer|x-fastly-request-id|x-github-request-id|x-azure-ref[a-z-]*|x-msedge-ref|x-ms-request-id|x-squid-error|cf-ray|proxy-status|proxy-connection):/) {
      print "  " $0
    }
  }' "$1" | sed 's/##/# #/g'
}
"###,
    }
}

/// Whether this workflow routes Azure DevOps access through the policy engine.
///
/// `permissions.read` is the activation switch and trusted token source. The
/// pipeline builder and Azure CLI extension must not disagree: a mismatch
/// would either install a wrapper pointing at an engine that was never started,
/// or expose host `az` without the policy boundary.
pub fn ado_proxy_enabled(front_matter: &FrontMatter) -> bool {
    front_matter
        .permissions
        .as_ref()
        .and_then(|permissions| permissions.read.as_ref())
        .is_some()
}

/// Whether the first-party Azure DevOps MCP client is enabled.
///
/// This is deliberately narrower than [`ado_proxy_enabled`]: read permission
/// activates the proxy and wrapped `az`, while `tools.azure-devops` alone
/// controls MCP package staging and child configuration.
pub fn ado_mcp_enabled(front_matter: &FrontMatter) -> bool {
    front_matter
        .tools
        .as_ref()
        .and_then(|tools| tools.azure_devops.as_ref())
        .is_some_and(crate::compile::types::AzureDevOpsToolConfig::is_enabled)
}

/// Effective Azure DevOps MCP package version for this workflow.
///
/// Workflows may override the compiler pin with an exact semantic version.
/// The compiler-owned default remains deterministic and is exposed by
/// `ado-aw catalog --kind versions`.
pub fn ado_mcp_version(front_matter: &FrontMatter) -> &str {
    front_matter
        .tools
        .as_ref()
        .and_then(|tools| tools.azure_devops.as_ref())
        .and_then(crate::compile::types::AzureDevOpsToolConfig::version)
        .unwrap_or(ADO_MCP_VERSION)
}

/// Directory the generated `az` wrapper is installed into inside the sandbox.
///
/// Separate from the ado-script bundle directory because it is prepended to
/// `PATH`: anything placed here shadows a real executable of the same name.
#[allow(dead_code)]
pub const AZ_WRAPPER_DIR: &str = "/tmp/ado-aw-lib";

/// Full path of the generated `az` wrapper.
#[allow(dead_code)]
pub const AZ_WRAPPER_PATH: &str = "/tmp/ado-aw-lib/az";

/// Path the public interception CA is staged at for the `az` wrapper.
#[allow(dead_code)]
pub const AZ_WRAPPER_CA_PATH: &str = "/tmp/ado-aw-lib/ado-proxy-ca.pem";

/// Azure CLI command groups the wrapper permits.
///
/// Derived from the capabilities the policy actually grants, so the wrapper
/// cannot advertise a command group the engine would refuse. Hand-maintaining
/// this list let `az artifacts` through the wrapper while no catalogued
/// operation backed it.
///
/// `rest` is always present and is deliberately not capability-derived. It is
/// a general REST escape hatch, and the catalog — not this list — is what
/// contains it: measured against a live engine, `az rest` completed a
/// catalogued read, and was refused `403` for both a denied route family and a
/// `POST`. Excluding it would also be incoherent, since `az devops invoke`
/// expresses the same arbitrary Azure DevOps REST from inside an allowed
/// group. It reaches non-Azure-DevOps hosts exactly as before — tunnelled to
/// Squid, with no credential attached.
pub fn az_allowed_groups(capabilities: &[Capability]) -> Vec<&'static str> {
    let mut groups: Vec<&'static str> = Capability::ALL
        .iter()
        .filter(|capability| capabilities.contains(capability))
        .filter_map(|capability| capability.az_command_group())
        .collect();
    groups.push("rest");
    groups
}

/// Resolve the capabilities the policy engine should enable.
///
/// Re-exported from [`crate::ado_proxy::policy`], which owns the rule, so the
/// `az` wrapper's allow-list and the emitted policy document cannot disagree
/// about what the agent may read.
pub use crate::ado_proxy::policy::ado_proxy_capabilities;

/// Runner-side path of the CA certificate the policy engine publishes.
///
/// Deliberately inside [`AZ_WRAPPER_DIR`]: AWF mounts `/tmp` into the agent
/// chroot, so this single published file is what the `az` wrapper reads *and*
/// what the MCP container mounts. Publishing once removes the possibility of a
/// client trusting a stale copy. Only the certificate goes here — the matching
/// private key is destroyed by the step that starts the engine.
pub const ADO_PROXY_PUBLIC_CA_HOST_PATH: &str = "/tmp/ado-aw-lib/ado-proxy-ca.pem";

/// Runner-side path of the system trust bundle concatenated with the proxy CA.
///
/// Some package managers (`pip`, `uv`, `dotnet`, `cargo`) only accept a
/// *replacement* bundle, so trusting the proxy CA for them requires shipping
/// the public roots alongside it. Public material only.
pub const ADO_PROXY_PUBLIC_CA_BUNDLE_HOST_PATH: &str = "/tmp/ado-aw-lib/ado-proxy-ca-bundle.pem";

/// Directory the package-manager wrappers are installed into inside the
/// sandbox. Prepended to `PATH`, so it shadows the real binaries.
pub const PACKAGE_WRAPPER_DIR: &str = "/tmp/ado-aw-pkg-bin";

/// Default entrypoint args for the Azure DevOps MCP npm package.
pub const ADO_MCP_PACKAGE: &str = "@azure-devops/mcp";

/// Pinned Azure DevOps MCP package version.
///
/// Pinned rather than floating because the package is fetched on the runner
/// and mounted into a container that has no registry access of its own; an
/// unpinned fetch would make the agent's tool surface vary run to run.
pub const ADO_MCP_VERSION: &str = "2.8.1";

/// Reserved MCPG server name for the auto-configured ADO MCP.
pub const ADO_MCP_SERVER_NAME: &str = "azure-devops";

/// Stable container name for the `ado-proxy` policy engine.
///
/// Doubles as the DNS name the agent uses to reach it, matching the MCPG
/// convention, and is the name passed to AWF's `--topology-attach`.
#[allow(dead_code)]
pub const ADO_PROXY_CONTAINER_NAME: &str = "awmg-ado-proxy";

/// Base image for the `ado-proxy` container.
///
/// The proxy ships as an `ado-script` bundle that is already downloaded onto
/// the runner, so it needs no image of its own — it is mounted into the same
/// stock Node image the ADO MCP uses. That keeps the supply chain unchanged:
/// no new image to build, publish, pin, or mirror.
#[allow(dead_code)]
pub const ADO_PROXY_IMAGE: &str = ADO_MCP_IMAGE;

/// Port `ado-proxy` accepts `CONNECT`-style proxy clients on.
#[allow(dead_code)]
pub const ADO_PROXY_LISTEN_PORT: u16 = 11080;

/// Port `ado-proxy` terminates direct TLS on.
///
/// Must be 443: clients redirected with `--add-host` believe they are talking
/// to `dev.azure.com` and will not use a non-default port.
#[allow(dead_code)]
pub const ADO_PROXY_TLS_PORT: u16 = 443;

/// AWF's Squid proxy, addressed by IP on the AWF network.
///
/// AWF fixes this address as a constant (`SQUID_IP` in its `constants.ts`,
/// within the `172.30.0.0/24` `awf-net` subnet), so it can be configured
/// before AWF has started rather than discovered afterwards. Addressing it by
/// IP rather than by name also sidesteps the embedded-DNS failures AWF itself
/// works around under gVisor and ARC/DinD.
///
/// Routing the proxy's own egress through Squid rather than exempting it from
/// the firewall follows AWF's own API-proxy sidecar, which is deliberately
/// given no iptables exemption for the same reason.
#[allow(dead_code)]
pub const AWF_SQUID_URL: &str = "http://172.30.0.10:3128";

/// Rewrite a GHCR image reference onto an internal registry when configured.
///
/// Only the final artifact name is preserved under the configured registry
/// base, matching the `supply-chain.registry` mirror contract.
pub(crate) fn image_ref(base: &str, tag: &str, registry: Option<&str>) -> String {
    match registry {
        Some(reg) => {
            let name = base.rsplit('/').next().unwrap_or(base);
            format!("{reg}/{name}:{tag}")
        }
        None => format!("{base}:{tag}"),
    }
}

/// Generate the agent markdown source path for Stage 3 execution.
///
/// Returns a path using `{{ trigger_repo_directory }}` as the base. The agent
/// markdown lives in the trigger ("self") repo, so this anchor is independent
/// of the user's `workspace:` setting (which may point at a different
/// checked-out repo where the agent runs).
///
/// The full relative path of the input file is preserved so that agents compiled
/// from subdirectories (e.g. `ado-aw compile agents/ctf.md`) produce a correct
/// runtime path rather than one that drops the directory component.
///
/// Absolute paths fall back to using only the filename to avoid embedding
/// machine-specific paths in the generated pipeline.
pub fn generate_source_path(input_path: &std::path::Path) -> String {
    let relative = normalize_relative_path(input_path).unwrap_or_else(|| {
        input_path
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("agent.md")
            .to_string()
    });

    format!("{{{{ trigger_repo_directory }}}}/{}", relative)
}

/// Generate the "Verify pipeline integrity" step for the pipeline YAML.
///
/// When `skip` is `false` (the default), returns the full bash step that
/// downloads the ado-aw compiler and runs `ado-aw check` against the
/// pipeline path.
///
/// The step sets `workingDirectory: {{ trigger_repo_directory }}` so that:
/// 1. The relative `{{ pipeline_path }}` argument resolves correctly when
///    `checkout:` produces a multi-repo `$(Build.SourcesDirectory)` layout.
/// 2. `ado-aw check`'s recompile step has access to the trigger repo's
///    `.git` directory, which is required to infer the ADO org from the
///    git remote (used by `tools.azure-devops`).
///
/// When `skip` is `true` (developer builds with `--skip-integrity`),
/// returns an empty string and the step is omitted from the pipeline.
pub fn generate_integrity_check(skip: bool) -> String {
    if skip {
        return String::new();
    }

    let script = ShellScript::new(&VERIFY_PIPELINE_INTEGRITY)
        .bind(
            "PIPELINE_WORKSPACE",
            Binding::ado_macro("Pipeline.Workspace"),
        )
        .render();

    // Indent every body line by 4 spaces to satisfy the `- bash: |` literal
    // block scalar shape. `workingDirectory:` uses the `{{ trigger_repo_directory }}`
    // template placeholder resolved by `replace_with_indent` at the call site.
    let indented: String = script
        .lines()
        .map(|line| {
            if line.is_empty() {
                "\n".to_string()
            } else {
                format!("    {line}\n")
            }
        })
        .collect();
    format!(
        "- bash: |\n{indented}  workingDirectory: {{{{ trigger_repo_directory }}}}\n  displayName: \"Verify pipeline integrity\""
    )
    .trim_end_matches('\n')
    .to_string()
}

shell_script! {
    /// The bash body of the "Verify pipeline integrity" step: downloads the
    /// pipelined `ado-aw` binary and re-runs `ado-aw check` against the
    /// authored source path. Called with `--skip-integrity` returns an empty
    /// string from [`generate_integrity_check`] and the step is omitted; the
    /// registered body always describes the enabled case.
    ///
    /// `{{ pipeline_path }}` remains a compile-time template placeholder
    /// resolved by `replace_with_indent` at the call site (it names the
    /// authored `.md` source path relative to the trigger repo). It is inert
    /// under shellcheck because it appears only inside a double-quoted string
    /// argument.
    VERIFY_PIPELINE_INTEGRITY {
        interpreter: Bash,
        bindings: [PIPELINE_WORKSPACE],
        externals: [],
        fragments: [],
        body: r#"
AGENTIC_PIPELINES_PATH="$PIPELINE_WORKSPACE/agentic-pipeline-compiler/ado-aw"
chmod +x "$AGENTIC_PIPELINES_PATH"
"$AGENTIC_PIPELINES_PATH" check "{{ pipeline_path }}"
"#,
    }
}

/// Validate the `ado-aw-debug:` section.
///
/// When `create-github-issue:` is present:
/// * `target-repo` is required and must be `owner/repo`-shaped.
/// * Operator-supplied strings (target-repo, title-prefix, labels,
///   allowed-labels, assignees) must not contain ADO pipeline-injection
///   sequences (per `reject_pipeline_injection`).
///
/// Independently, `safe-outputs:` must NOT contain any `DEBUG_ONLY_TOOLS`
/// keys. The MCP layer ignores them, but their config would otherwise
/// flow into `ctx.tool_configs` and create a path for forged NDJSON
/// entries to bypass the `ado-aw-debug` gate at Stage 3.
///
/// Pure config check — no I/O, runs at compile time.
pub fn validate_ado_aw_debug_config(front_matter: &FrontMatter) -> Result<()> {
    use crate::safe_outputs::DEBUG_ONLY_TOOLS;

    // Defence-in-depth: reject any debug-only tool name appearing under the
    // regular safe-outputs surface. There is no legitimate reason for it to
    // be there — it's either a typo or an attempt to smuggle a debug-only
    // tool into a non-debug pipeline.
    for debug_tool in DEBUG_ONLY_TOOLS {
        if front_matter.safe_outputs.contains_key(*debug_tool) {
            anyhow::bail!(
                "safe-outputs.{0} is a debug-only tool and must be configured \
                 under `ado-aw-debug.{0}` instead of `safe-outputs.{0}`. \
                 The MCP layer hides debug-only tools by default; the \
                 `ado-aw-debug:` section is the only place to enable them.",
                debug_tool
            );
        }
    }

    Ok(())
}

fn require_same_approval_lane(
    front_matter: &FrontMatter,
    producer: &str,
    consumer: &str,
) -> Result<()> {
    let producer_reviewed = front_matter.tool_requires_approval(producer).is_some();
    let consumer_reviewed = front_matter.tool_requires_approval(consumer).is_some();
    if producer_reviewed == consumer_reviewed {
        return Ok(());
    }
    match producer {
        "create-github-issue" => anyhow::bail!(
            "safe-outputs.create-github-issue and safe-outputs.{consumer} must use the same \
             effective require-approval value when {consumer} accepts temporary issue IDs"
        ),
        "create-work-item" => anyhow::bail!(
            "safe-outputs.create-work-item and safe-outputs.{consumer} must have the same \
             effective require-approval setting so temporary work-item IDs remain in one \
             SafeOutputs job"
        ),
        "create-pull-request" => anyhow::bail!(
            "safe-outputs.create-pull-request and safe-outputs.{consumer} must have the same \
             effective require-approval setting so temporary pull-request IDs remain in one \
             SafeOutputs job"
        ),
        _ => anyhow::bail!(
            "safe-outputs.{producer} and safe-outputs.{consumer} must have the same effective \
             require-approval setting"
        ),
    }
}

fn require_same_staged_lane(
    front_matter: &FrontMatter,
    producer: &str,
    consumer: &str,
) -> Result<()> {
    if front_matter.tool_is_staged(producer) == front_matter.tool_is_staged(consumer) {
        return Ok(());
    }
    match producer {
        "create-github-issue" => anyhow::bail!(
            "safe-outputs.create-github-issue and safe-outputs.{consumer} must use the same \
             effective staged value when {consumer} accepts temporary issue IDs: a staged \
             create only previews issue creation, while a live consumer needs a created issue; \
             a live create followed by a staged consumer would split creation from its \
             preview-only follow-up"
        ),
        "create-work-item" => anyhow::bail!(
            "safe-outputs.create-work-item and safe-outputs.{consumer} must have the same \
             effective staged setting when {consumer} accepts temporary work-item IDs: a \
             staged create only previews work-item creation, while a live consumer needs a \
             created work item; a live create followed by a staged consumer would split \
             creation from its preview-only follow-up"
        ),
        "create-pull-request" => anyhow::bail!(
            "safe-outputs.create-pull-request and safe-outputs.{consumer} must have the same \
             effective staged setting so temporary pull-request IDs stay in one process: \
             staged create-pull-request only previews PR creation, while live {consumer} needs \
             a created PR; live create-pull-request followed by staged {consumer} would split \
             creation from its preview-only updates"
        ),
        _ => anyhow::bail!(
            "safe-outputs.{producer} and safe-outputs.{consumer} must have the same effective \
             staged setting"
        ),
    }
}

/// Ensures every safe-output tool that accepts `create-github-issue`'s
/// temporary issue IDs sits in the same approval and staged lanes as its producer.
fn validate_create_github_issue_lanes(front_matter: &FrontMatter) -> Result<()> {
    if !front_matter
        .safe_outputs
        .contains_key("create-github-issue")
    {
        return Ok(());
    }
    for consumer in crate::compile::types::GITHUB_TEMPORARY_ID_CONSUMERS {
        if front_matter.safe_outputs.contains_key(*consumer) {
            require_same_approval_lane(front_matter, "create-github-issue", consumer)?;
            require_same_staged_lane(front_matter, "create-github-issue", consumer)?;
        }
    }
    Ok(())
}

/// Validates the shared repository-policy and mutation-filter rules that
/// apply to every configured GitHub-issue safe-output tool.
fn validate_github_issue_shared_policy(
    tool: &str,
    config: &crate::compile::types::GithubIssueCompilerConfig,
) -> Result<()> {
    crate::safe_outputs::configured_github_repositories(
        crate::safe_outputs::GithubRepositoryPolicy::new(
            config.target_repo.as_deref(),
            &config.allowed_repos,
        ),
    )
    .map_err(|error| anyhow::anyhow!("safe-outputs.{tool} has invalid repository policy: {error}"))?;
    if tool != "create-github-issue" {
        crate::safe_outputs::validate_github_mutation_filter_config(
            crate::safe_outputs::GithubMutationFilters {
                required_labels: &config.required_labels,
                required_title_prefix: config.required_title_prefix.as_deref(),
            },
        )
        .map_err(|error| {
            anyhow::anyhow!("safe-outputs.{tool} has invalid mutation filters: {error}")
        })?;
    }
    Ok(())
}

/// Dispatches to the tool-specific validator for a single GitHub-issue
/// safe-output tool, if one is configured.
fn validate_github_issue_tool_specific_config(front_matter: &FrontMatter, tool: &str) -> Result<()> {
    match tool {
        "comment-on-github-issue" => {
            if let Some(config) = front_matter.comment_on_github_issue_config()? {
                crate::safe_outputs::validate_comment_on_github_issue_config(&config)?;
            }
        }
        "hide-github-issue-comment" => {
            if let Some(config) = front_matter.hide_github_issue_comment_config()? {
                crate::safe_outputs::validate_hide_github_issue_comment_config(&config)?;
            }
        }
        "add-github-issue-labels" => {
            if let Some(config) = front_matter.add_github_issue_labels_config()? {
                crate::safe_outputs::validate_add_github_issue_labels_config(&config)?;
            }
        }
        "remove-github-issue-labels" => {
            if let Some(config) = front_matter.remove_github_issue_labels_config()? {
                crate::safe_outputs::validate_remove_github_issue_labels_config(&config)?;
            }
        }
        "close-github-issue" => {
            if let Some(config) = front_matter.close_github_issue_config()? {
                crate::safe_outputs::validate_close_github_issue_config(&config)?;
            }
        }
        "update-github-issue" => {
            if let Some(config) = front_matter.update_github_issue_config()? {
                crate::safe_outputs::validate_update_github_issue_config(&config)?;
            }
        }
        "set-github-issue-field" => {
            if let Some(config) = front_matter.set_github_issue_field_config()? {
                crate::safe_outputs::validate_set_github_issue_field_config(&config)?;
            }
        }
        "assign-github-issue-milestone" => {
            if let Some(config) = front_matter.assign_github_issue_milestone_config()? {
                crate::safe_outputs::validate_assign_github_issue_milestone_config(&config)?;
            }
        }
        "assign-github-issue-to-user" => {
            if let Some(config) = front_matter.assign_github_issue_to_user_config()? {
                crate::safe_outputs::validate_assign_github_issue_to_user_config(&config)?;
            }
        }
        "unassign-github-issue-from-user" => {
            if let Some(config) = front_matter.unassign_github_issue_from_user_config()? {
                crate::safe_outputs::validate_unassign_github_issue_from_user_config(&config)?;
            }
        }
        "link-github-sub-issue" => {
            if let Some(config) = front_matter.link_github_sub_issue_config()? {
                crate::safe_outputs::validate_link_github_sub_issue_config(&config)?;
            }
        }
        _ => {}
    }
    Ok(())
}

/// Validates the shared policy plus tool-specific config for every
/// configured GitHub-issue safe-output tool.
fn validate_github_issue_tools(front_matter: &FrontMatter, github_tools: &[String]) -> Result<()> {
    for tool in github_tools {
        let Some(config) = front_matter.github_issue_compiler_config(tool)? else {
            continue;
        };
        validate_github_issue_shared_policy(tool, &config)?;
        validate_github_issue_tool_specific_config(front_matter, tool)?;
    }
    Ok(())
}

/// Rejects pipeline-injection attempts in every user-controlled string field
/// of `safe-outputs.create-github-issue`.
fn validate_create_github_issue_injection(front_matter: &FrontMatter) -> Result<()> {
    let Some(config) = front_matter.create_github_issue_config()? else {
        return Ok(());
    };
    if let Some(prefix) = config.title_prefix.as_deref() {
        crate::validate::reject_pipeline_injection(
            prefix,
            "safe-outputs.create-github-issue.title-prefix",
        )?;
    }
    for label in &config.labels {
        crate::validate::reject_pipeline_injection(
            label,
            "safe-outputs.create-github-issue.labels",
        )?;
    }
    for label in &config.allowed_labels {
        crate::validate::reject_pipeline_injection(
            label,
            "safe-outputs.create-github-issue.allowed-labels",
        )?;
    }
    for assignee in &config.assignees {
        crate::validate::reject_pipeline_injection(
            assignee,
            "safe-outputs.create-github-issue.assignees",
        )?;
    }
    Ok(())
}

/// Rejects pipeline-injection attempts in `safe-outputs.set-github-issue-type.allowed`.
fn validate_set_github_issue_type_injection(front_matter: &FrontMatter) -> Result<()> {
    let Some(config) = front_matter.set_github_issue_type_config()? else {
        return Ok(());
    };
    for issue_type in &config.allowed {
        crate::validate::reject_pipeline_injection(
            issue_type,
            "safe-outputs.set-github-issue-type.allowed",
        )?;
    }
    Ok(())
}

pub fn validate_github_issue_outputs_config(front_matter: &FrontMatter) -> Result<()> {
    let github_tools = front_matter.github_issue_tool_names();
    validate_create_github_issue_lanes(front_matter)?;
    validate_github_issue_tools(front_matter, &github_tools)?;
    validate_create_github_issue_injection(front_matter)?;
    validate_set_github_issue_type_injection(front_matter)?;

    let _ = front_matter.github_app_permissions_for_tools(&github_tools)?;
    let _ = front_matter.github_safe_outputs_auth()?;
    Ok(())
}

pub fn validate_work_item_assignment_outputs_config(front_matter: &FrontMatter) -> Result<()> {
    if front_matter
        .safe_outputs
        .get("create-work-item")
        .and_then(serde_json::Value::as_object)
        .is_some_and(|config| config.contains_key("require-temporary-id"))
    {
        anyhow::bail!(
            "safe-outputs.create-work-item.require-temporary-id is not supported; \
             create-work-item always generates and returns a temporary ID"
        );
    }

    if let Some(config) = front_matter.create_work_item_config()?
        && let Some(assignee) = config.assignee.as_deref()
    {
        crate::safe_outputs::normalize_work_item_assignee(
            assignee,
            "safe-outputs.create-work-item.assignee",
        )?;
    }

    if let Some(config) = front_matter.assign_work_item_config()? {
        if let Some(target) = &config.target {
            match target {
                crate::safe_outputs::TargetConfig::Id(id) if *id > 0 => {}
                crate::safe_outputs::TargetConfig::Pattern(pattern) if pattern == "*" => {}
                crate::safe_outputs::TargetConfig::Id(_) => {
                    anyhow::bail!("safe-outputs.assign-work-item.target must be positive")
                }
                crate::safe_outputs::TargetConfig::Pattern(pattern) => anyhow::bail!(
                    "safe-outputs.assign-work-item.target must be \"*\" or a positive work-item ID, got '{pattern}'"
                ),
            }
        }
        for assignee in &config.allowed {
            crate::safe_outputs::normalize_work_item_assignee(
                assignee,
                "safe-outputs.assign-work-item.allowed",
            )?;
        }
        for pattern in &config.blocked {
            anyhow::ensure!(
                !pattern.trim().is_empty(),
                "safe-outputs.assign-work-item.blocked entries must not be empty"
            );
            crate::validate::reject_pipeline_injection(
                pattern.trim(),
                "safe-outputs.assign-work-item.blocked",
            )?;
        }
    }

    if front_matter.safe_outputs.contains_key("create-work-item") {
        for consumer in crate::compile::types::WORK_ITEM_TEMPORARY_ID_CONSUMERS {
            if front_matter.safe_outputs.contains_key(*consumer) {
                require_same_approval_lane(front_matter, "create-work-item", consumer)?;
                require_same_staged_lane(front_matter, "create-work-item", consumer)?;
            }
        }
    }

    Ok(())
}

/// Generate the pipeline YAML path for integrity checking at ADO runtime.
///
/// Returns the path **relative** to the trigger repository root. The integrity
/// check step itself sets `workingDirectory: {{ trigger_repo_directory }}` so
/// that the path resolves correctly and so that `ado-aw check`'s recompile
/// step has access to the trigger repo's `.git` directory (needed to infer
/// the ADO org for `tools.azure-devops`).
///
/// The full relative path is preserved so that pipelines compiled into
/// subdirectories (e.g. `agents/ctf.yml`) produce a correct runtime path
/// rather than one that drops the directory component.
///
/// Absolute paths fall back to using only the filename to avoid embedding
/// machine-specific paths in the generated pipeline.
pub fn generate_pipeline_path(output_path: &std::path::Path) -> String {
    normalize_relative_path(output_path).unwrap_or_else(|| {
        output_path
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("pipeline.yml")
            .to_string()
    })
}

/// Normalize a path for embedding in a generated pipeline.
///
/// Returns `Some(String)` when `path` is relative, with:
/// - Backslashes converted to forward slashes
/// - Redundant leading `./` prefixes stripped
///
/// For absolute paths the function first tries to compute a relative path from
/// the nearest git repository root (found by walking up the directory tree
/// looking for a `.git` entry).  This preserves the directory structure when
/// the user passes an absolute path — e.g.
/// `/home/user/repo/agents/ctf.md` → `agents/ctf.md`.
///
/// Falls back to `None` (callers use filename-only) only when no git root is
/// found, to avoid embedding machine-specific absolute paths in the generated
/// pipeline YAML.
///
/// Note: `..` components in relative paths are passed through unchanged.
/// Callers are responsible for ensuring the path does not traverse outside the
/// repository checkout.
fn normalize_relative_path(path: &std::path::Path) -> Option<String> {
    if path.is_absolute() {
        // Try to make the path relative to the nearest git repo root so that
        // directory structure (e.g. `agents/ctf.md`) is preserved even when
        // the user invokes the compiler with an absolute path.
        if let Some(git_root) = find_git_root(path)
            && let Ok(rel) = path.strip_prefix(&git_root)
        {
            let s = rel.to_string_lossy().replace('\\', "/");
            return Some(s);
        }
        return None;
    }

    let mut s = path.to_string_lossy().replace('\\', "/");
    while let Some(stripped) = s.strip_prefix("./") {
        s = stripped.to_string();
    }
    Some(s)
}

/// Walk up the directory tree from `path` looking for a `.git` entry.
///
/// Returns the first ancestor directory that contains `.git`, or `None` if the
/// traversal reaches the filesystem root without finding one.
pub(crate) fn find_git_root(path: &std::path::Path) -> Option<std::path::PathBuf> {
    // Start from the file's parent directory (or the path itself if it is a dir).
    let start: &std::path::Path = if path.is_dir() { path } else { path.parent()? };

    let mut current = start.to_path_buf();
    loop {
        if current.join(".git").exists() {
            return Some(current);
        }
        {
            let parent = current.parent()?;
            current = parent.to_path_buf()
        }
    }
}

/// Decode `%XX` escapes in one URL path segment.
///
/// Returns `None` for a malformed escape or a result that is not UTF-8. Both
/// characters after `%` must be ASCII hex digits: `u8::from_str_radix` alone
/// also accepts a leading sign, which would decode `%+a` instead of rejecting
/// it.
pub(crate) fn percent_decode_segment(segment: &str) -> Option<String> {
    let bytes = segment.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut index = 0;
    while index < bytes.len() {
        if bytes[index] == b'%' {
            let hex = bytes.get(index + 1..index + 3)?;
            if !hex.iter().all(u8::is_ascii_hexdigit) {
                return None;
            }
            let hex = std::str::from_utf8(hex).ok()?;
            out.push(u8::from_str_radix(hex, 16).ok()?);
            index += 3;
        } else {
            out.push(bytes[index]);
            index += 1;
        }
    }
    String::from_utf8(out).ok()
}

// ==================== Permission helpers ====================

/// ADO resource ID for minting ADO-scoped tokens via Azure CLI.
pub(crate) const ADO_RESOURCE_ID: &str = "499b84ac-1321-427f-aa17-267ca6975798";

shell_script! {
    /// Mint the Stage 1 Azure DevOps bearer inside an authenticated AzureCLI@3
    /// task and publish it as a masked, same-job pipeline variable.
    ACQUIRE_ADO_READ_TOKEN {
        interpreter: Bash,
        bindings: [ADO_RESOURCE],
        externals: [],
        fragments: [],
        body: r#"
set -eo pipefail
ADO_TOKEN=$(az account get-access-token \
  --resource "$ADO_RESOURCE" \
  --query accessToken -o tsv)
if [ -z "$ADO_TOKEN" ]; then
  echo "Azure CLI returned an empty Azure DevOps access token" >&2
  exit 1
fi
printf '##vso[task.setvariable variable=SC_READ_TOKEN;issecret=true]%s\n' "$ADO_TOKEN"
"#,
    }
}

shell_script! {
    /// Mint the Stage 3 Azure DevOps bearer inside an authenticated AzureCLI@3
    /// task and publish it as a masked, same-job pipeline variable.
    ACQUIRE_ADO_WRITE_TOKEN {
        interpreter: Bash,
        bindings: [ADO_RESOURCE],
        externals: [],
        fragments: [],
        body: r#"
set -eo pipefail
ADO_TOKEN=$(az account get-access-token \
  --resource "$ADO_RESOURCE" \
  --query accessToken -o tsv)
if [ -z "$ADO_TOKEN" ]; then
  echo "Azure CLI returned an empty Azure DevOps access token" >&2
  exit 1
fi
printf '##vso[task.setvariable variable=SC_WRITE_TOKEN;issecret=true]%s\n' "$ADO_TOKEN"
"#,
    }
}

/// Generate a typed AzureCLI@3 step that mints an ADO-scoped token.
#[derive(Clone, Copy)]
pub enum AdoTokenVariable {
    Read,
    Write,
    /// Package-feed credential for the `ado-proxy` package family.
    Packages,
}

shell_script! {
    /// Mint the package-feed Azure DevOps bearer inside an authenticated
    /// AzureCLI@3 task and publish it as a masked, same-job pipeline variable.
    /// Only the trusted `ado-proxy` start step maps it into its environment.
    ACQUIRE_ADO_PACKAGES_TOKEN {
        interpreter: Bash,
        bindings: [ADO_RESOURCE],
        externals: [],
        fragments: [],
        body: r#"
set -eo pipefail
ADO_TOKEN=$(az account get-access-token \
  --resource "$ADO_RESOURCE" \
  --query accessToken -o tsv)
if [ -z "$ADO_TOKEN" ]; then
  echo "Azure CLI returned an empty Azure DevOps access token" >&2
  exit 1
fi
printf '##vso[task.setvariable variable=SC_PACKAGES_TOKEN;issecret=true]%s\n' "$ADO_TOKEN"
"#,
    }
}

/// Same-job secret variable holding a minted package-feed credential.
pub const PACKAGES_TOKEN_VAR: &str = "SC_PACKAGES_TOKEN";

/// `permissions.packages`, when configured.
pub fn packages_permission(
    front_matter: &FrontMatter,
) -> Option<&crate::compile::types::PackagesPermissionConfig> {
    front_matter
        .permissions
        .as_ref()
        .and_then(|permissions| permissions.packages.as_ref())
}

/// Whether the `ado-proxy` container runs at all.
///
/// Broader than [`ado_proxy_enabled`], which gates the Azure DevOps REST read
/// path (`az` wrapper, MCP redirect, REST credential). Package-feed access
/// needs the same trusted container but none of the REST wiring.
pub fn ado_proxy_runtime_enabled(front_matter: &FrontMatter) -> bool {
    ado_proxy_enabled(front_matter) || packages_permission(front_matter).is_some()
}

/// Typed AzureCLI@3 step minting the package-feed credential, when
/// `permissions.packages` names a service connection.
pub fn acquire_packages_token_step(
    front_matter: &FrontMatter,
) -> Option<crate::compile::ir::step::Step> {
    let packages = packages_permission(front_matter)?;
    let connection = packages.service_connection.as_ref()?;
    acquire_ado_token_step(
        Some(connection.as_str()),
        packages.effective_connection_type(),
        AdoTokenVariable::Packages,
    )
}

pub fn acquire_ado_token_step(
    service_connection: Option<&str>,
    connection_type: crate::compile::types::WriteConnectionType,
    variable: AdoTokenVariable,
) -> Option<crate::compile::ir::step::Step> {
    let service_connection = service_connection?;
    let (script_def, variable_name) = match variable {
        AdoTokenVariable::Read => (&ACQUIRE_ADO_READ_TOKEN, "SC_READ_TOKEN"),
        AdoTokenVariable::Write => (&ACQUIRE_ADO_WRITE_TOKEN, "SC_WRITE_TOKEN"),
        AdoTokenVariable::Packages => (&ACQUIRE_ADO_PACKAGES_TOKEN, PACKAGES_TOKEN_VAR),
    };
    let connection = match connection_type {
        crate::compile::types::WriteConnectionType::AzureRm => {
            crate::compile::ir::tasks::azure_cli::AzureCliV3Connection::AzureRm(
                service_connection.to_string(),
            )
        }
        crate::compile::types::WriteConnectionType::AzureDevOps => {
            crate::compile::ir::tasks::azure_cli::AzureCliV3Connection::AzureDevOps(
                service_connection.to_string(),
            )
        }
    };
    let script = ShellScript::new(script_def)
        .bind_text("ADO_RESOURCE", ADO_RESOURCE_ID)
        .render();
    Some(crate::compile::ir::step::Step::Task(
        crate::compile::ir::tasks::azure_cli::AzureCliV3::new(
            connection,
            crate::compile::ir::tasks::azure_cli::ScriptType::Bash,
            crate::compile::ir::tasks::azure_cli::ScriptLocation::Inline(script),
        )
        .visible_az_login(false)
        .with_display_name(format!("Acquire ADO token ({variable_name})"))
        .into_step(),
    ))
}

/// Generate the env block entries for the executor step (Stage 3 Execution).
///
/// Always emits a non-empty `env:` block containing at minimum
/// `SYSTEM_ACCESSTOKEN`, which the Stage 3 executor uses to authenticate ADO
/// REST calls for write-bearing safe-output tools (create PR, create work
/// item, etc.).
///
/// Sources:
/// * `SYSTEM_ACCESSTOKEN: $(SC_WRITE_TOKEN)` when `write_service_connection`
///   is `Some` — write-capable ADO token minted via the configured AzureCLI@3
///   service connection.
///   Use this for cross-org / cross-project writes or when you need
///   named-identity attribution instead of the default
///   `Project Collection Build Service` identity.
/// * `SYSTEM_ACCESSTOKEN: $(System.AccessToken)` (default) — the pipeline's
///   built-in OAuth token, scoped by the pipeline's "Limit job authorization
///   scope" settings. Avoids the operational overhead of an ARM service
///   connection. The agent (Stage 1) never maps this variable, so the
///   token remains executor-only.
/// * `ADO_AW_GITHUB_TOKEN` and `ADO_AW_GITHUB_API_URL` when GitHub issue
///   outputs are configured. The token source is a Stage 3 PAT or separately
///   minted App token and remains isolated from Agent/Detection.
pub fn generate_executor_ado_env(
    write_service_connection: Option<&str>,
    github_auth: Option<&crate::compile::types::GithubSafeOutputsAuth>,
    github_actor_required: bool,
) -> String {
    let mut lines: Vec<String> = Vec::new();
    // Select the ADO bearer via the shared `token_source_for` helper so the
    // executor and the Conclusion job cannot disagree on the token source.
    let token = crate::compile::ado_bundle::token_source_for(write_service_connection);
    lines.push(format!("SYSTEM_ACCESSTOKEN: $({})", token.variable()));
    if let Some(github_auth) = github_auth {
        lines.push(format!(
            "ADO_AW_GITHUB_TOKEN: $({})",
            github_auth.executor_token_var()
        ));
        if github_actor_required && let Some(actor_var) = github_auth.executor_actor_var() {
            lines.push(format!(
                "{}: $({})",
                crate::compile::types::SAFE_OUTPUTS_GITHUB_ACTOR_LOGIN_ENV,
                actor_var
            ));
        }
        let api_url = serde_json::to_string(github_auth.api_url())
            .expect("serializing a validated GitHub API URL cannot fail");
        lines.push(format!("ADO_AW_GITHUB_API_URL: {api_url}"));
    }
    // The two-space indent on each value line is the YAML relative indent for
    // a key nested under `env:`. replace_with_indent prepends the base
    // indentation from the marker's position in the template to each
    // subsequent line.
    let body = lines
        .into_iter()
        .map(|l| format!("  {}", l))
        .collect::<Vec<_>>()
        .join("\n");
    format!("env:\n{}", body)
}

/// Generate `--enabled-tools` CLI args for the SafeOutputs MCP server.
///
/// Derives the tool list from `safe-outputs:` front matter keys plus always-on
/// diagnostic tools. Configured-only tools (e.g. `create-github-issue`) are
/// stripped by the MCP layer unless they appear here, so they become reachable
/// only when the author declared their `safe-outputs:` key.
///
/// If `safe-outputs:` is empty, returns an empty string (all non-gated tools
/// enabled for backward compatibility — debug-only and configured-only tools
/// remain stripped at the MCP layer regardless).
///
/// Tool names are validated to contain only ASCII alphanumerics and hyphens
/// to prevent shell injection when the args are embedded in bash commands.
/// Unrecognized tool names emit a compile-time warning and are skipped.
pub fn generate_enabled_tools_args(front_matter: &FrontMatter) -> String {
    use crate::safe_outputs::{ALL_KNOWN_SAFE_OUTPUTS, ALWAYS_ON_TOOLS, NON_MCP_SAFE_OUTPUT_KEYS};
    use std::collections::HashSet;

    if front_matter.safe_outputs.is_empty() {
        return String::new();
    }

    // `seen` deduplicates across user keys, ALWAYS_ON_TOOLS, and debug-only
    // tools (e.g. if the user configures `noop` explicitly, it shouldn't
    // appear twice in the output).
    let mut seen = HashSet::new();
    let mut tools: Vec<String> = Vec::new();
    let mut effective_mcp_tool_count = 0usize;
    for key in front_matter.safe_output_tool_names() {
        if !validate::is_safe_tool_name(key) {
            eprintln!(
                "Warning: skipping invalid safe-output tool name '{}' (must be ASCII alphanumeric/hyphens only)",
                key
            );
            continue;
        }
        if NON_MCP_SAFE_OUTPUT_KEYS.contains(&key.as_str()) {
            continue;
        }
        if key == "memory" {
            eprintln!(
                "Warning: Agent '{}': 'safe-outputs: memory:' has moved to \
                 'tools: cache-memory:'. Update your front matter to restore memory support.",
                front_matter.name
            );
            continue;
        }
        // Unreachable in practice: validate_safe_outputs_keys bails before
        // the pipeline reaches this point. The check is kept as a defensive
        // guard for callers that bypass the validation phase.
        if !ALL_KNOWN_SAFE_OUTPUTS.contains(&key.as_str()) {
            continue;
        }
        effective_mcp_tool_count += 1;
        if seen.insert(key.clone()) {
            tools.push(key.clone());
        }
    }

    if effective_mcp_tool_count == 0 && front_matter.custom_safe_output_tool_names().is_empty() {
        // Every user-specified key was either a non-MCP key or a guard path
        // from the defensive check above. Return empty to keep all tools
        // available (backward compat).
        return String::new();
    }

    // Always include diagnostic tools
    for tool in ALWAYS_ON_TOOLS {
        let name = tool.to_string();
        if seen.insert(name.clone()) {
            tools.push(name);
        }
    }

    tools.sort();

    let args = tools
        .iter()
        .map(|t| format!("--enabled-tools {}", t))
        .collect::<Vec<_>>()
        .join(" ");

    // Trailing space so the args don't concatenate with the next positional
    // argument when embedded inline in the shell template.
    // `args` is never empty here because ALWAYS_ON_TOOLS always contributes entries.
    args + " "
}

/// Validate that comment-on-work-item has a required `target` field when configured.
pub fn validate_comment_target(front_matter: &FrontMatter) -> Result<()> {
    if let Some(config_value) = front_matter.safe_outputs.get("comment-on-work-item") {
        // Check that "target" key is present in the config
        if let Some(obj) = config_value.as_object() {
            if !obj.contains_key("target") {
                anyhow::bail!(
                    "safe-outputs.comment-on-work-item requires a 'target' field to scope \
                     which work items the agent can comment on. Options:\n\n  \
                     target: \"*\"           # any work item (unrestricted)\n  \
                     target: 12345          # specific work item ID\n  \
                     target: [12345, 67890] # list of work item IDs\n  \
                     target: \"Path\\\\Sub\"   # work items under area path prefix\n"
                );
            }
        } else {
            // If the value is not an object (e.g., `comment-on-work-item: true`), that's invalid
            anyhow::bail!(
                "safe-outputs.comment-on-work-item must be a configuration object with at \
                 least a 'target' field. Example:\n\n  \
                 safe-outputs:\n    comment-on-work-item:\n      target: \"*\"\n"
            );
        }
    }
    Ok(())
}

/// Validate that update-work-item has a required `target` field when configured.
pub fn validate_update_work_item_target(front_matter: &FrontMatter) -> Result<()> {
    if let Some(config_value) = front_matter.safe_outputs.get("update-work-item") {
        if let Some(obj) = config_value.as_object() {
            if !obj.contains_key("target") {
                anyhow::bail!(
                    "safe-outputs.update-work-item requires a 'target' field to scope \
                     which work items the agent can update. Options:\n\n  \
                     target: \"*\"   # any work item (unrestricted)\n  \
                     target: 42    # specific work item ID\n"
                );
            }
        } else {
            anyhow::bail!(
                "safe-outputs.update-work-item must be a configuration object with at \
                 least a 'target' field. Example:\n\n  \
                 safe-outputs:\n    update-work-item:\n      target: \"*\"\n      title: true\n"
            );
        }
    }
    Ok(())
}

/// Validate that submit-pr-review has a required `allowed-events` field when configured.
///
/// An empty or missing `allowed-events` list would allow agents to cast any review vote,
/// including auto-approvals. Operators must explicitly opt in to each allowed event.
pub fn validate_submit_pr_review_events(front_matter: &FrontMatter) -> Result<()> {
    if let Some(config_value) = front_matter.safe_outputs.get("submit-pr-review") {
        if let Some(obj) = config_value.as_object() {
            let allowed_events = obj.get("allowed-events");
            let is_empty = match allowed_events {
                None => true,
                Some(v) => v.as_array().is_none_or(|a| a.is_empty()),
            };
            if is_empty {
                anyhow::bail!(
                    "safe-outputs.submit-pr-review requires a non-empty 'allowed-events' list \
                     to prevent agents from casting unrestricted review votes. Example:\n\n  \
                     safe-outputs:\n    submit-pr-review:\n      allowed-events:\n        \
                     - comment\n        - approve-with-suggestions\n\n\
                     Valid events: approve, approve-with-suggestions, request-changes, comment\n"
                );
            }
        } else {
            anyhow::bail!(
                "safe-outputs.submit-pr-review must be a configuration object with an \
                 'allowed-events' list. Example:\n\n  \
                 safe-outputs:\n    submit-pr-review:\n      allowed-events:\n        - comment\n"
            );
        }
    }
    Ok(())
}

/// Validate configuration shared by create-pull-request and update-pr.
pub fn validate_pull_request_outputs_config(front_matter: &FrontMatter) -> Result<()> {
    if front_matter
        .safe_outputs
        .contains_key("create-pull-request")
        && front_matter.safe_outputs.contains_key("update-pr")
    {
        require_same_approval_lane(front_matter, "create-pull-request", "update-pr")?;
        require_same_staged_lane(front_matter, "create-pull-request", "update-pr")?;
    }

    if let Some(max_reviewers) = front_matter
        .safe_outputs
        .get("update-pr")
        .and_then(serde_json::Value::as_object)
        .and_then(|object| object.get("max-reviewers"))
    {
        let max_reviewers =
            serde_json::from_value::<usize>(max_reviewers.clone()).map_err(|_| {
                anyhow::anyhow!(
                    "safe-outputs.update-pr.max-reviewers must be a positive integer that fits in usize"
                )
            })?;
        anyhow::ensure!(
            max_reviewers > 0,
            "safe-outputs.update-pr.max-reviewers must be a positive integer that fits in usize"
        );
    }

    Ok(())
}

/// Validate that update-pr has a required `allowed-votes` field when the `vote` operation
/// is enabled (i.e., `allowed-operations` is empty — meaning all ops — or explicitly contains
/// "vote").
///
/// An empty `allowed-votes` list when vote is enabled would always fail at Stage 3 with a
/// runtime error. Catching this at compile time is consistent with how
/// `validate_submit_pr_review_events` handles the analogous case.
pub fn validate_update_pr_votes(front_matter: &FrontMatter) -> Result<()> {
    if let Some(config_value) = front_matter.safe_outputs.get("update-pr")
        && let Some(obj) = config_value.as_object()
    {
        // Determine whether the vote operation is reachable:
        // - allowed-operations absent or empty → all operations allowed (includes vote)
        // - allowed-operations non-empty → vote is allowed only if explicitly listed
        let vote_reachable = match obj.get("allowed-operations") {
            None => true,
            Some(v) => v
                .as_array()
                .is_none_or(|a| a.is_empty() || a.iter().any(|x| x == "vote")),
        };

        if vote_reachable {
            let allowed_votes_empty = match obj.get("allowed-votes") {
                None => true,
                Some(v) => v.as_array().is_none_or(|a| a.is_empty()),
            };
            if allowed_votes_empty {
                anyhow::bail!(
                    "safe-outputs.update-pr enables the 'vote' operation but has no \
                     'allowed-votes' list. This would reject all votes at Stage 3. \
                     Either restrict 'allowed-operations' to exclude 'vote', or add an \
                     explicit 'allowed-votes' list:\n\n  \
                     safe-outputs:\n    update-pr:\n      allowed-votes:\n        \
                     - approve-with-suggestions\n        - wait-for-author\n\n\
                     Valid votes: approve, approve-with-suggestions, reject, \
                     wait-for-author, reset\n"
                );
            }
        }
        // If the value is a scalar (e.g. `update-pr: true`) we don't error here —
        // the config will default to empty allowed-votes, which is safe (vote always rejected).
    }
    Ok(())
}

/// Validate that resolve-pr-thread has a required `allowed-statuses` field when configured.
///
/// An empty or missing `allowed-statuses` list would let agents set any thread status,
/// including "fixed" or "wontFix" on security-critical review threads. Operators must
/// explicitly opt in to each allowed status transition.
pub fn validate_resolve_pr_thread_statuses(front_matter: &FrontMatter) -> Result<()> {
    if let Some(config_value) = front_matter.safe_outputs.get("resolve-pr-thread") {
        if let Some(obj) = config_value.as_object() {
            let allowed_statuses = obj.get("allowed-statuses");
            let is_empty = match allowed_statuses {
                None => true,
                Some(v) => v.as_array().is_none_or(|a| a.is_empty()),
            };
            if is_empty {
                anyhow::bail!(
                    "safe-outputs.resolve-pr-thread requires a non-empty \
                     'allowed-statuses' list to prevent agents from manipulating thread \
                     statuses without explicit operator consent. Example:\n\n  \
                     safe-outputs:\n    resolve-pr-thread:\n      allowed-statuses:\n\
                     \x20       - fixed\n\n\
                     Valid statuses: active, fixed, wont-fix, closed, by-design\n"
                );
            }
        } else {
            anyhow::bail!(
                "safe-outputs.resolve-pr-thread must be a configuration object \
                 with an 'allowed-statuses' list. Example:\n\n  \
                 safe-outputs:\n    resolve-pr-thread:\n      allowed-statuses:\n\
                 \x20       - fixed\n"
            );
        }
    }
    Ok(())
}

/// Validate that every key under `safe-outputs:` is a known tool name.
///
/// Unknown keys (typos, stale renamed tools, debug-only tools used in the
/// regular safe-output surface) used to be silently dropped with a warning
/// in `generate_enabled_tools_args`, which made user-visible failures hide
/// as "the tool just didn't run" at Stage 1. This validator promotes the
/// warning to a hard compile error and points at candidates that share the
/// typo's first hyphen-segment so users can spot the rename.
///
/// Special-cases preserved as warnings (with `continue` in
/// `generate_enabled_tools_args`):
///
/// * `memory` — migrated to `tools: cache-memory:`. Surfaces as a warning
///   in `generate_enabled_tools_args` for back-compat; this validator
///   skips it so the migration path stays soft.
///
/// `DEBUG_ONLY_TOOLS` keys are independently rejected by
/// `validate_ado_aw_debug_config` with a more specific error message;
/// this validator skips them so the operator gets that better message.
pub fn validate_safe_outputs_keys(front_matter: &FrontMatter) -> Result<()> {
    use crate::safe_outputs::{
        ALL_KNOWN_SAFE_OUTPUTS, DEBUG_ONLY_TOOLS, NON_MCP_SAFE_OUTPUT_KEYS, SAFE_OUTPUT_CONFIG_KEYS,
    };

    let mut unknown: Vec<(String, Vec<&'static str>)> = Vec::new();
    let mut invalid_names: Vec<String> = Vec::new();

    // Custom tools declared under `safe-outputs.jobs`. A top-level key that matches a custom tool name is that
    // tool's *configuration* (e.g. `require-approval`) and must be accepted
    // rather than treated as an unknown built-in.
    let custom_names: std::collections::HashSet<String> = front_matter
        .custom_safe_output_tool_names()
        .into_iter()
        .collect();

    for key in front_matter.safe_output_tool_names() {
        if !validate::is_safe_tool_name(key) {
            invalid_names.push(key.clone());
            continue;
        }
        if custom_names.contains(key) {
            // Consumer configuration for an imported custom tool.
            continue;
        }
        if NON_MCP_SAFE_OUTPUT_KEYS.contains(&key.as_str()) {
            continue;
        }
        // Global config keys (e.g. `report-failure-as-work-item`) configure the
        // Conclusion job rather than registering a tool — accept them here.
        if SAFE_OUTPUT_CONFIG_KEYS.contains(&key.as_str()) {
            continue;
        }
        // `memory` is a known migration path — left as a warning in
        // generate_enabled_tools_args. Don't promote it to an error.
        if key == "memory" {
            continue;
        }
        // Debug-only tools get a more specific error from
        // validate_ado_aw_debug_config, so skip them here.
        if DEBUG_ONLY_TOOLS.contains(&key.as_str()) {
            continue;
        }
        if !ALL_KNOWN_SAFE_OUTPUTS.contains(&key.as_str()) {
            let related = related_safe_output_names(key);
            unknown.push((key.clone(), related));
        }
    }

    if !invalid_names.is_empty() {
        invalid_names.sort();
        let list = invalid_names
            .iter()
            .map(|n| format!("  - {n}"))
            .collect::<Vec<_>>()
            .join("\n");
        anyhow::bail!(
            "safe-outputs contains tool name(s) with invalid characters:\n{list}\n\n\
             Tool names must contain only ASCII letters, digits, and hyphens. Example:\n\n  \
             safe-outputs:\n    create-work-item: {{}}\n",
        );
    }

    if !unknown.is_empty() {
        // Stable order for deterministic error messages.
        unknown.sort_by(|a, b| a.0.cmp(&b.0));
        let mut msg = String::from("safe-outputs contains unrecognised tool name(s):\n");
        for (name, related) in &unknown {
            if related.is_empty() {
                msg.push_str(&format!("  - {name}\n"));
            } else {
                msg.push_str(&format!(
                    "  - {name} (similar known tools: {})\n",
                    related.join(", ")
                ));
            }
        }
        msg.push_str(
            "\nValid safe-output keys are listed in docs/safe-outputs.md. \
             Each key must match exactly the kebab-case name registered by a \
             tool in src/safe_outputs/ (e.g. `create-pull-request`, not \
             `create-pr`).",
        );
        anyhow::bail!("{}", msg);
    }

    validate_custom_safe_output_tools(front_matter)?;

    Ok(())
}

/// Validate custom safe-output job names and structural shape.
pub fn validate_custom_safe_output_tools(front_matter: &FrontMatter) -> Result<()> {
    use crate::safe_outputs::ALL_KNOWN_SAFE_OUTPUTS;

    if front_matter.safe_outputs.contains_key("scripts") {
        anyhow::bail!(
            "safe-outputs.scripts is not supported; use a self-contained \
             safe-outputs.jobs executor"
        );
    }

    for section in ["jobs"] {
        let Some(value) = front_matter.safe_outputs.get(section) else {
            continue;
        };
        if value.is_null() {
            continue;
        }
        let Some(map) = value.as_object() else {
            anyhow::bail!(
                "safe-outputs.{section} must be a mapping of tool-name to definition. Example:\n\n  \
                 safe-outputs:\n    {section}:\n      my-tool:\n        description: ...\n"
            );
        };
        for name in map.keys() {
            if !validate::is_safe_tool_name(name) {
                anyhow::bail!(
                    "safe-outputs.{section}.{name} has an invalid tool name. \
                     Tool names must contain only ASCII letters, digits, and hyphens."
                );
            }
            if ALL_KNOWN_SAFE_OUTPUTS.contains(&name.as_str()) {
                anyhow::bail!(
                    "safe-outputs.{section}.{name} collides with the built-in safe-output \
                     tool '{name}'. Custom tool names must not shadow built-ins; rename it."
                );
            }
        }
    }
    Ok(())
}

/// Return all known safe-output names that share `key`'s first
/// hyphen-separated segment (e.g. `create-pr` → all `create-*` tools).
/// If no candidate shares the head, returns an empty vec — better to give
/// no suggestion than a misleading one (`update-pr` for `create-pr`).
fn related_safe_output_names(key: &str) -> Vec<&'static str> {
    use crate::safe_outputs::ALL_KNOWN_SAFE_OUTPUTS;

    let head = key.split('-').next().unwrap_or_default();
    if head.is_empty() {
        return Vec::new();
    }
    let mut matches: Vec<&'static str> = ALL_KNOWN_SAFE_OUTPUTS
        .iter()
        .copied()
        .filter(|name| name.split('-').next() == Some(head))
        .collect();
    matches.sort();
    matches
}

fn nonempty_vec<T: Clone>(v: &[T]) -> Option<Vec<T>> {
    if v.is_empty() { None } else { Some(v.to_vec()) }
}

/// Returns `Some(BTreeMap from m)` when `m` is non-empty, otherwise `None`.
///
/// Converts a `HashMap` source to a `BTreeMap` so JSON serialization is
/// deterministic (keys are emitted in sorted order).
fn nonempty_map<K, V>(m: &HashMap<K, V>) -> Option<std::collections::BTreeMap<K, V>>
where
    K: Clone + Eq + std::hash::Hash + Ord,
    V: Clone,
{
    if m.is_empty() {
        None
    } else {
        Some(m.iter().map(|(k, v)| (k.clone(), v.clone())).collect())
    }
}

/// Validate a container-based MCP entry and emit any warnings.
fn validate_stdio_mcp(
    name: &str,
    container: &str,
    opts: &crate::compile::types::McpOptions,
) -> Result<()> {
    for w in validate::validate_container_image(container, name) {
        eprintln!("{}", w);
    }
    for mount in &opts.mounts {
        for w in validate::validate_mount_source(mount, name) {
            eprintln!("{}", w);
        }
    }
    for w in validate::validate_docker_args(&opts.args, name) {
        eprintln!("{}", w);
    }
    for env_name in opts.env.keys() {
        if !validate::is_valid_env_var_name(env_name) {
            anyhow::bail!(
                "mcp-servers.{name}.env key '{env_name}' is invalid; expected [A-Za-z_][A-Za-z0-9_]*"
            );
        }
    }
    if let Some(auth) = &opts.azure_auth {
        if opts.args.iter().any(|arg| {
            matches!(
                arg.as_str(),
                "-e"
                    | "--env"
                    | "--env-file"
                    | "-v"
                    | "--volume"
                    | "--mount"
                    | "--volumes-from"
            ) || arg.starts_with("--env=")
                || arg.starts_with("--env-file=")
                || arg.starts_with("--volume=")
                || arg.starts_with("--mount=")
                || (arg.starts_with("-e") && arg.len() > 2)
                || (arg.starts_with("-v") && arg.len() > 2)
        }) {
            anyhow::bail!(
                "mcp-servers.{name}.args cannot contain Docker env or mount flags when azure-auth is configured; use the structured env and mounts fields"
            );
        }
        for reserved in [
            "AZURE_CLIENT_ID",
            "AZURE_TENANT_ID",
            "AZURE_FEDERATED_TOKEN_FILE",
        ] {
            if opts.env.contains_key(reserved) {
                anyhow::bail!(
                    "mcp-servers.{name}.env.{reserved} conflicts with compiler-owned azure-auth"
                );
            }
        }
        let auth_destination = auth.mount_path.as_str();
        for mount in &opts.mounts {
            let parsed = Mount::try_from(mount.as_str())
                .with_context(|| format!("invalid container mount `{mount}`"))?;
            let destination = parsed.destination();
            if destination == auth_destination
                || destination.starts_with(&format!("{auth_destination}/"))
                || auth_destination.starts_with(&format!("{destination}/"))
            {
                anyhow::bail!(
                    "mcp-servers.{name}.mounts destination '{destination}' conflicts with azure-auth.mount-path '{auth_destination}'"
                );
            }
        }
    }
    let literal_env: HashMap<String, String> = opts
        .env
        .iter()
        .filter_map(|(name, value)| {
            value
                .literal()
                .map(|value| (name.clone(), value.to_string()))
        })
        .collect();
    for w in validate::warn_potential_secrets(name, &literal_env, &opts.headers) {
        eprintln!("{}", w);
    }
    Ok(())
}

/// Build a stdio `McpgServerConfig` from a container-based MCP options block.
fn build_stdio_mcpg_server(
    name: &str,
    container: &str,
    opts: &crate::compile::types::McpOptions,
    launch_env: &mut super::mcpg::McpgLaunchEnvironment,
) -> Result<McpgServerConfig> {
    let mut runtime = ContainerRuntimeConfig::builder().extra_args(&opts.args);
    for mount in &opts.mounts {
        runtime = runtime.mount(
            Mount::try_from(mount.as_str())
                .with_context(|| format!("invalid container mount `{mount}`"))?,
        );
    }
    let mut env: std::collections::BTreeMap<String, String> = opts
        .env
        .iter()
        .map(|(name, value)| (name.clone(), value.mcpg_value()))
        .collect();
    if let Some(auth) = &opts.azure_auth {
        let client_variable = super::mcpg::azure_auth_client_variable(name)?;
        let tenant_variable = super::mcpg::azure_auth_tenant_variable(name)?;
        launch_env.bind_internal_pipeline_variable(
            client_variable.as_str(),
            &client_variable,
            format!("mcp-servers.{name}.azure-auth client id"),
        )?;
        launch_env.bind_internal_pipeline_variable(
            tenant_variable.as_str(),
            &tenant_variable,
            format!("mcp-servers.{name}.azure-auth tenant id"),
        )?;
        let host_token_dir = format!("{}/token.d", super::mcpg::azure_auth_host_directory(name));
        runtime = runtime.mount(Mount::read_only(host_token_dir, auth.mount_path.as_str())?);
        env.insert(
            "AZURE_CLIENT_ID".to_string(),
            format!("${{{}}}", client_variable.as_str()),
        );
        env.insert(
            "AZURE_TENANT_ID".to_string(),
            format!("${{{}}}", tenant_variable.as_str()),
        );
        env.insert("AZURE_FEDERATED_TOKEN_FILE".to_string(), auth.token_path());
    }
    Ok(McpgServerConfig {
        server_type: "stdio".to_string(),
        container: Some(container.to_string()),
        entrypoint: opts.entrypoint.clone(),
        entrypoint_args: nonempty_vec(&opts.entrypoint_args),
        runtime: runtime.build()?,
        url: None,
        headers: None,
        env: if env.is_empty() {
            None
        } else {
            Some(env)
        },
        tools: nonempty_vec(&opts.allowed),
    })
}

/// Build an HTTP `McpgServerConfig` from a URL-based MCP options block.
fn build_http_mcpg_server(url: &str, opts: &crate::compile::types::McpOptions) -> McpgServerConfig {
    McpgServerConfig {
        server_type: "http".to_string(),
        container: None,
        entrypoint: None,
        entrypoint_args: None,
        runtime: ContainerRuntimeConfig::default(),
        url: Some(url.to_string()),
        headers: nonempty_map(&opts.headers),
        env: None,
        tools: nonempty_vec(&opts.allowed),
    }
}

/// Validate and insert a single user-defined MCP server into `servers`.
///
/// Returns `Ok(())` on success. Returns `Err` for invalid server names.
/// Silently skips reserved names, disabled entries, and unconfigured entries.
fn try_add_user_mcp(
    name: &str,
    config: &McpConfig,
    servers: &mut std::collections::BTreeMap<String, McpgServerConfig>,
    launch_env: &mut super::mcpg::McpgLaunchEnvironment,
) -> Result<()> {
    // Prevent user-defined MCPs from overwriting the reserved safeoutputs backend
    if name.eq_ignore_ascii_case("safeoutputs") {
        if matches!(
            config,
            McpConfig::WithOptions(options) if options.azure_auth.is_some()
        ) {
            anyhow::bail!(
                "mcp-servers.{name}.azure-auth cannot target the compiler-owned safeoutputs server"
            );
        }
        log::warn!(
            "MCP name 'safeoutputs' is reserved for the compiler-owned safe outputs backend — skipping"
        );
        return Ok(());
    }

    // Validate server name for URL safety — names are embedded in MCPG routed
    // endpoints (/mcp/{name}) and must be safe URL path segments.
    // Leading dots are rejected to prevent path normalization issues (e.g., ".." → parent).
    if name.is_empty()
        || name.starts_with('.')
        || !name
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_' || c == '.')
    {
        anyhow::bail!(
            "MCP server name '{}' is invalid — must be non-empty, not start with '.', and contain only ASCII alphanumerics, hyphens, underscores, and dots",
            name
        );
    }

    // Skip if already auto-configured by an extension (e.g., tools.azure-devops)
    if servers.contains_key(name) {
        if matches!(
            config,
            McpConfig::WithOptions(options) if options.azure_auth.is_some()
        ) {
            anyhow::bail!(
                "mcp-servers.{name}.azure-auth cannot target a server owned by a compiler extension"
            );
        }
        return Ok(());
    }

    let opts = match config {
        McpConfig::Enabled(false) => return Ok(()),
        McpConfig::Enabled(true) => {
            log::warn!("MCP '{}' has no container or url — skipping", name);
            return Ok(());
        }
        McpConfig::WithOptions(opts) => {
            if !opts.enabled.unwrap_or(true) {
                return Ok(());
            }
            opts
        }
    };

    if opts.container.is_some() && opts.url.is_some() {
        log::warn!(
            "MCP '{}': both 'container' and 'url' are set — using 'container' (stdio). \
            Remove 'url' to silence this warning.",
            name
        );
    }

    if let Some(container) = &opts.container {
        add_stdio_user_mcp(name, container, opts, servers, launch_env)
    } else if let Some(url) = &opts.url {
        add_http_user_mcp(name, url, opts, servers)
    } else {
        if opts.azure_auth.is_some() {
            anyhow::bail!(
                "mcp-servers.{name}.azure-auth requires a containerized stdio MCP server"
            );
        }
        log::warn!("MCP '{}' has no container or url — skipping", name);
        Ok(())
    }
}

/// Validate and register a containerized stdio user-defined MCP server.
fn add_stdio_user_mcp(
    name: &str,
    container: &str,
    opts: &crate::compile::types::McpOptions,
    servers: &mut std::collections::BTreeMap<String, McpgServerConfig>,
    launch_env: &mut super::mcpg::McpgLaunchEnvironment,
) -> Result<()> {
    validate_stdio_mcp(name, container, opts)?;
    let server = build_stdio_mcpg_server(name, container, opts, launch_env)
        .with_context(|| format!("invalid runtime configuration for MCP `{name}`"))?;
    for (destination, value) in &opts.env {
        if let Some(source) = value.pipeline_variable() {
            launch_env.bind_pipeline_variable(
                destination,
                source,
                format!("mcp-servers.{name}.env.{destination}"),
            )?;
        }
    }
    servers.insert(name.to_string(), server);
    Ok(())
}

/// Validate and register an HTTP (remote) user-defined MCP server.
fn add_http_user_mcp(
    name: &str,
    url: &str,
    opts: &crate::compile::types::McpOptions,
    servers: &mut std::collections::BTreeMap<String, McpgServerConfig>,
) -> Result<()> {
    if opts.azure_auth.is_some() {
        anyhow::bail!(
            "mcp-servers.{name}.azure-auth is only supported for containerized stdio MCP servers"
        );
    }
    for w in validate::validate_mcp_url(url, name) {
        eprintln!("{}", w);
    }
    for w in validate::warn_potential_secrets(name, &HashMap::new(), &opts.headers) {
        eprintln!("{}", w);
    }
    if !opts.env.is_empty() {
        if opts
            .env
            .values()
            .any(|value| value.pipeline_variable().is_some())
        {
            anyhow::bail!(
                "mcp-servers.{name}.env uses pipeline-variable, but HTTP MCP servers cannot receive process environment variables; use headers instead"
            );
        }
        eprintln!(
            "Warning: MCP '{}': env vars are not supported for HTTP MCPs — they will be ignored. \
            Use headers for authentication instead.",
            name
        );
    }
    servers.insert(name.to_string(), build_http_mcpg_server(url, opts));
    Ok(())
}

/// Build the hardened stdio container config for the always-on SafeOutputs MCP server.
fn build_safeoutputs_mcpg_server(front_matter: &FrontMatter) -> Result<McpgServerConfig> {
    let effective_workspace = compute_effective_workspace(
        &front_matter.workspace,
        &front_matter.checkout,
        &front_matter.name,
    )?;
    let working_directory = generate_working_directory(&effective_workspace);
    let trigger_repo_directory = generate_trigger_repo_directory(&front_matter.checkout);
    let registry_base = front_matter
        .supply_chain()
        .and_then(|sc| sc.registry.as_ref())
        .map(|registry| registry.name.as_str());
    let safeoutputs_image = image_ref(
        "ghcr.io/github/gh-aw-firewall/agent",
        AWF_VERSION,
        registry_base,
    );
    let mut safeoutputs_entrypoint_args = vec!["mcp".to_string()];
    safeoutputs_entrypoint_args.extend(
        generate_enabled_tools_args(front_matter)
            .split_whitespace()
            .map(str::to_string),
    );
    if !front_matter.custom_safe_output_tool_names().is_empty() {
        safeoutputs_entrypoint_args.extend([
            "--custom-tools".to_string(),
            "/safeoutputs/custom-tools.json".to_string(),
        ]);
    }
    safeoutputs_entrypoint_args.extend([
        "--self-repository-directory".to_string(),
        trigger_repo_directory.clone(),
        "/safeoutputs".to_string(),
        working_directory.clone(),
    ]);
    let mut safeoutputs_runtime = ContainerRuntimeConfig::builder()
        .mount(Mount::read_only(
            "/tmp/awf-tools/ado-aw",
            "/usr/local/bin/ado-aw",
        )?)
        .mount(Mount::read_write(
            working_directory.clone(),
            working_directory.clone(),
        )?)
        .network(Network::None)
        .user(ContainerUser::new("${MCP_RUNNER_UID}:${MCP_RUNNER_GID}")?)
        .cap_drop_all()
        .no_new_privileges()
        .read_only()
        .tmpfs(Tmpfs::new("/tmp", "rw,nosuid,nodev,noexec")?)
        .pids_limit(256)
        .working_directory(working_directory.clone());
    if trigger_repo_directory != working_directory
        && !trigger_repo_directory.starts_with(&format!("{working_directory}/"))
    {
        safeoutputs_runtime = safeoutputs_runtime.mount(Mount::read_write(
            trigger_repo_directory.clone(),
            trigger_repo_directory,
        )?);
    }
    safeoutputs_runtime =
        safeoutputs_runtime.mount(Mount::read_write("/tmp/awf-tools/staging", "/safeoutputs")?);

    Ok(McpgServerConfig {
        server_type: "stdio".to_string(),
        container: Some(safeoutputs_image),
        entrypoint: Some("/usr/local/bin/ado-aw".to_string()),
        entrypoint_args: Some(safeoutputs_entrypoint_args),
        runtime: safeoutputs_runtime.build()?,
        url: None,
        headers: None,
        env: Some(std::collections::BTreeMap::from([(
            "HOME".to_string(),
            "/tmp".to_string(),
        )])),
        tools: None,
    })
}

/// Generate MCPG configuration from front matter.
///
/// Converts the front matter `mcp-servers` definitions into MCPG-compatible JSON.
/// SafeOutputs is always included as a hardened stdio container. Other
/// extension-contributed MCPG entries (e.g., azure-devops) are included via the
/// `extensions` parameter.
pub fn compile_mcpg(
    front_matter: &FrontMatter,
    extension_declarations: &[Declarations],
    debug_pipeline: bool,
) -> Result<super::mcpg::McpgCompilation> {
    let mut mcp_servers = std::collections::BTreeMap::new();
    let mut launch_env = super::mcpg::McpgLaunchEnvironment::default();

    // Add extension-contributed MCPG server entries (safeoutputs, azure-devops, etc.)
    for decl in extension_declarations {
        for (name, config) in &decl.mcpg_servers {
            mcp_servers.insert(name.clone(), config.clone());
        }
        for mapping in &decl.pipeline_env {
            launch_env.bind_pipeline_variable(
                mapping.container_var(),
                mapping.pipeline_var(),
                format!("extension pipeline_env.{}", mapping.container_var()),
            )?;
        }
    }
    if debug_pipeline {
        launch_env.bind_literal("DEBUG", "*", "debug-pipeline")?;
    }

    mcp_servers.insert(
        "safeoutputs".to_string(),
        build_safeoutputs_mcpg_server(front_matter)?,
    );

    for (name, config) in &front_matter.mcp_servers {
        try_add_user_mcp(name, config, &mut mcp_servers, &mut launch_env)?;
    }
    launch_env.bind_allowed_mount_roots(&mcp_servers)?;

    Ok(super::mcpg::McpgCompilation {
        config: McpgConfig {
            mcp_servers,
            gateway: McpgGatewayConfig {
                port: MCPG_PORT,
                domain: MCPG_DOMAIN.to_string(),
                agent_id: "${MCP_GATEWAY_API_KEY}".to_string(),
                payload_dir: "/tmp/gh-aw/mcp-payloads".to_string(),
            },
        },
        launch_env,
    })
}

#[cfg(test)]
fn generate_mcpg_config(
    front_matter: &FrontMatter,
    extension_declarations: &[Declarations],
) -> Result<McpgConfig> {
    Ok(compile_mcpg(front_matter, extension_declarations, false)?.config)
}

// ==================== Domain allowlist ====================

/// Insert all network hosts declared by a single extension into `hosts`.
///
/// Ecosystem identifiers (e.g., `"lean"`) are expanded to the ecosystem's
/// full domain list. Emits a diagnostic warning when an identifier resolves
/// to an empty list (i.e., the ecosystem is unknown to this binary).
fn add_extension_network_hosts(
    ext: &super::extensions::Extension,
    decl: &Declarations,
    hosts: &mut HashSet<String>,
) {
    for host in &decl.network_hosts {
        if is_ecosystem_identifier(host) {
            let domains = get_ecosystem_domains(host);
            if domains.is_empty() {
                eprintln!(
                    "warning: extension '{}' requires unknown ecosystem '{}'; \
                     no domains added",
                    ext.name(),
                    host
                );
            }
            for domain in domains {
                hosts.insert(domain);
            }
        } else {
            hosts.insert(host.clone());
        }
    }
}

/// Insert user-specified `network.allowed` entries into `hosts`.
///
/// Ecosystem identifiers (e.g., `"python"`) are expanded to their domain
/// lists. Raw domain names are validated against DNS-safe characters before
/// insertion; an invalid name causes this function to return an error.
fn add_user_network_hosts(user_hosts: &[String], hosts: &mut HashSet<String>) -> Result<()> {
    for host in user_hosts {
        if is_ecosystem_identifier(host) {
            let domains = get_ecosystem_domains(host);
            if domains.is_empty() && !is_known_ecosystem(host) {
                eprintln!(
                    "warning: network.allowed contains unknown ecosystem identifier '{}'. \
                     Known ecosystems: python, rust, node, go, java, etc. \
                     If this is a domain name, it should contain a dot.",
                    host
                );
            }
            for domain in domains {
                hosts.insert(domain);
            }
        } else {
            validate::validate_dns_domain(host)?;
            hosts.insert(host.clone());
        }
    }
    Ok(())
}

/// Remove `network.blocked` entries from `hosts`.
///
/// Ecosystem identifiers are expanded so that all domains in the ecosystem
/// are removed in one call.
/// Whether AWF allowlist `entry` admits `host`.
///
/// AWF matches subdomains: `github.com` admits `api.github.com`, and
/// `*.github.com` admits any subdomain. `host` may itself be a `*.` pattern,
/// in which case an entry for its base domain covers it. Deliberately errs
/// towards "covers": callers use it to remove entries, never to add them.
fn awf_entry_covers(entry: &str, host: &str) -> bool {
    let entry = entry.strip_prefix("*.").unwrap_or(entry).to_ascii_lowercase();
    let host = host.strip_prefix("*.").unwrap_or(host).to_ascii_lowercase();
    host == entry || host.ends_with(&format!(".{entry}"))
}

fn remove_blocked_network_hosts(blocked_hosts: &[String], hosts: &mut HashSet<String>) {
    for blocked in blocked_hosts {
        if is_ecosystem_identifier(blocked) {
            for domain in get_ecosystem_domains(blocked) {
                hosts.remove(&domain);
            }
        } else {
            hosts.remove(blocked);
        }
    }
}

/// Generate the allowed domains list for AWF network isolation.
///
/// This generates a comma-separated list of domain patterns for AWF's
/// `--allow-domains` flag. The list includes:
/// 1. Core Azure DevOps/GitHub endpoints
/// 2. MCP-specific endpoints for each enabled MCP
/// 3. User-specified additional hosts from network.allowed
pub fn generate_allowed_domains(
    front_matter: &FrontMatter,
    extensions: &[super::extensions::Extension],
    extension_declarations: &[Declarations],
) -> Result<String> {
    generate_allowed_domains_for_engine(
        front_matter,
        extensions,
        extension_declarations,
        &front_matter.engine,
    )
}

/// Generate the AWF allowlist using an explicit engine configuration.
///
/// Detection uses this when its engine overlay changes API/provider hosts.
pub fn generate_allowed_domains_for_engine(
    front_matter: &FrontMatter,
    extensions: &[super::extensions::Extension],
    extension_declarations: &[Declarations],
    engine_config: &crate::compile::types::EngineConfig,
) -> Result<String> {
    // Collect enabled MCP names (user-defined MCPs, not first-party tools)
    let enabled_mcps: Vec<String> = front_matter
        .mcp_servers
        .iter()
        .filter_map(|(name, config)| {
            let is_enabled = match config {
                McpConfig::Enabled(enabled) => *enabled,
                McpConfig::WithOptions(_) => true,
            };
            if is_enabled { Some(name.clone()) } else { None }
        })
        .collect();

    // Get user-specified and blocked hosts from network config
    let user_hosts: Vec<String> = front_matter
        .network
        .as_ref()
        .map(|n| n.allowed.clone())
        .unwrap_or_default();
    let blocked_hosts: Vec<String> = front_matter
        .network
        .as_ref()
        .map(|n| n.blocked.clone())
        .unwrap_or_default();

    // Build the allowlist by combining core + MCP + extension + engine + user hosts
    let mut hosts: HashSet<String> = HashSet::new();

    // Add core hosts
    for host in CORE_ALLOWED_HOSTS {
        hosts.insert((*host).to_string());
    }

    // Add MCP-specific hosts (user-defined MCPs via mcp_required_hosts lookup)
    for mcp in &enabled_mcps {
        for host in mcp_required_hosts(mcp) {
            hosts.insert((*host).to_string());
        }
    }

    // Add extension-declared hosts (runtimes + first-party tools).
    // Extensions may return ecosystem identifiers (e.g., "lean") which are
    // expanded to their domain lists, or raw domain names.
    for (ext, decl) in extensions.iter().zip(extension_declarations.iter()) {
        add_extension_network_hosts(ext, decl, &mut hosts);
    }

    // Add engine-required hosts (e.g., GHES/GHEC api-target hostname).
    // The engine resolves its config and returns additional hosts that AWF must allow.
    let engine = crate::engine::get_engine(engine_config.engine_id())?;
    for host in engine.required_hosts(engine_config) {
        hosts.insert(host);
    }
    // Surface non-fatal engine network warnings (e.g. a literal but malformed
    // COPILOT_PROVIDER_BASE_URL whose host could not be resolved and added).
    for warning in engine.network_host_warnings(engine_config) {
        eprintln!("warning: {warning}");
    }

    // Add user-specified hosts (validated against DNS-safe characters).
    // Entries may be ecosystem identifiers (e.g., "python", "rust") which
    // expand to their domain lists, or raw domain names.
    add_user_network_hosts(&user_hosts, &mut hosts)?;

    // Remove blocked hosts (supports both ecosystem identifiers and raw domains)
    remove_blocked_network_hosts(&blocked_hosts, &mut hosts);

    // `runtimes.<x>.public-registry: block` removes that ecosystem's public
    // package registry hosts last, so neither an extension nor `network.allowed`
    // can re-add them. The agent can then only restore through granted feeds.
    //
    // AWF matches subdomains, so an entry such as `npmjs.org` still admits
    // `registry.npmjs.org` after the exact host is removed (observed live).
    // Remove every entry that would cover a blocked host, not just the host.
    let blocked_registry_hosts = crate::runtimes::blocked_public_registry_hosts(front_matter);
    hosts.retain(|entry| {
        !blocked_registry_hosts
            .iter()
            .any(|blocked| awf_entry_covers(entry, blocked))
    });

    // Sort for deterministic output
    let mut allowlist: Vec<String> = hosts.into_iter().collect();
    allowlist.sort();

    // Format as comma-separated list for AWF --allow-domains
    Ok(allowlist.join(","))
}

/// Generate AWF `--mount` flags from extension-declared volume mounts.
///
/// Collects `required_awf_mounts()` from all extensions and formats them
/// as `--mount "spec"` CLI flags for the AWF invocation.
///
/// Each mount spec is rendered using its [`Display`][std::fmt::Display] impl
/// (Docker bind-mount format: `host_path:container_path[:mode]`).
///
/// When no extensions require mounts, returns `\` (a bare bash continuation
/// marker) so the surrounding `\`-continuation chain is preserved. When
/// mounts are present, each flag occupies its own line
/// (`--mount "spec" \`).
pub fn generate_awf_mounts(
    extensions: &[super::extensions::Extension],
    extension_declarations: &[Declarations],
) -> String {
    let mounts: Vec<super::extensions::AwfMount> = extensions
        .iter()
        .zip(extension_declarations.iter())
        .flat_map(|(_ext, decl)| decl.awf_mounts.clone())
        .collect();

    // When the always-on AzureCli extension is enabled, append a
    // pipeline-variable reference that expands at pipeline time to
    // either `--mount /opt/az:/opt/az:ro --mount /usr/bin/az:/usr/bin/az:ro`
    // (when the runner has azure-cli installed) or to nothing (when it
    // doesn't). The detection + setvariable happens in
    // `AzureCliExtension::declarations`. This avoids static bind-mounts
    // that would crash `docker run` on 1ES self-hosted runners without
    // azure-cli pre-installed.
    let inject_az_var = extensions
        .iter()
        .any(|ext| matches!(ext, super::extensions::Extension::AzureCli(_)));

    if mounts.is_empty() && !inject_az_var {
        return "\\".to_string();
    }

    let mut lines: Vec<String> = mounts
        .iter()
        .map(|m| format!("--mount \"{}\" \\", m))
        .collect();
    if inject_az_var {
        // Unquoted on purpose: bash word-splits the pipeline-var value
        // into separate `--mount <spec>` tokens. The value contains only
        // path chars + `:` + spaces, no shell metachars.
        lines.push("$(AW_AZ_MOUNTS) \\".to_string());
    }
    lines.join("\n")
}

/// Generates a dedicated pipeline step that writes a `GITHUB_PATH` file
/// containing directories collected from extension declarations.
///
/// AWF reads the `$GITHUB_PATH` environment variable (a path to a file) at
/// startup and merges its entries into the chroot PATH. This mechanism was
/// designed for GitHub Actions `setup-*` actions but works identically on
/// ADO when we compose the file ourselves.
///
/// The generated step uses `##vso[task.setvariable]` to set `GITHUB_PATH`
/// as a pipeline variable visible to subsequent steps, including the rootless
/// AWF invocation.
///
/// When no extensions declare path prepends, returns an empty string and
/// the step is omitted from the pipeline.
pub fn generate_awf_path_step(awf_paths: &[String]) -> String {
    if awf_paths.is_empty() {
        return String::new();
    }

    let path_lines: String = awf_paths.join("\n");

    let body = ShellScript::new(&GENERATE_GITHUB_PATH)
        .bind("PATH_LINES", Binding::document(&path_lines))
        .render();

    // Wrap in a `- bash: |` YAML step. Each body line indented by 4 spaces
    // so it survives the literal-block scalar shape emitted downstream.
    let indented: String = body
        .lines()
        .map(|line| {
            if line.is_empty() {
                "\n".to_string()
            } else {
                format!("    {line}\n")
            }
        })
        .collect();
    format!("- bash: |\n{indented}  displayName: \"Generate GITHUB_PATH file\"")
}

shell_script! {
    /// Bash body of the "Generate GITHUB_PATH file" step.
    ///
    /// AWF reads `$GITHUB_PATH` as a file path at startup and merges its
    /// entries into the chroot PATH. `PATH_LINES` arrives as a
    /// [`Binding::document`] — a quoted heredoc — because the path list may
    /// contain multiple lines; the heredoc keeps them literal without any
    /// per-entry escaping. The rendered file is then advertised to AWF via
    /// `##vso[task.setvariable]`.
    GENERATE_GITHUB_PATH {
        interpreter: Bash,
        bindings: [PATH_LINES],
        externals: [],
        fragments: [],
        // r###"..."### to protect against the "##vso sequence.
        body: r###"
AWF_PATH_FILE="/tmp/awf-tools/ado-path-entries"
printf '%s\n' "$PATH_LINES" > "$AWF_PATH_FILE"
echo "##vso[task.setvariable variable=GITHUB_PATH]$AWF_PATH_FILE"
"###,
    }
}

/// Generates the `env:` block entry that passes `GITHUB_PATH` to the AWF
/// invocation step.
///
/// ADO pipeline variables set via `##vso[task.setvariable]` are auto-mapped
/// as environment variables in subsequent steps, but we explicitly pass
/// `GITHUB_PATH` via the `env:` block for clarity and robustness.
///
/// When no path prepends exist, returns an empty string.
pub fn generate_awf_path_env(has_awf_paths: bool) -> String {
    if !has_awf_paths {
        return String::new();
    }

    "GITHUB_PATH: $(GITHUB_PATH)".to_string()
}

/// Collects path prepends from all extension declarations into a single `Vec`.
pub fn collect_awf_path_prepends(extension_declarations: &[Declarations]) -> Vec<String> {
    extension_declarations
        .iter()
        .flat_map(|decl| decl.awf_path_prepends.clone())
        .collect()
}

/// Collects agent env vars from all extension declarations, validates keys against
/// `BLOCKED_ENV_KEYS`, deduplicates (bails on collision), and formats them
/// as YAML `KEY: "value"` lines for injection into the `{{ engine_env }}` block.
///
/// Returns an empty string if no extensions declare env vars.
pub fn collect_agent_env_vars(
    extensions: &[super::extensions::Extension],
    extension_declarations: &[Declarations],
) -> anyhow::Result<String> {
    use crate::engine::BLOCKED_ENV_KEYS;
    use crate::validate;
    use std::collections::HashSet;

    let mut lines = Vec::new();
    let mut seen_keys = HashSet::new();

    for (ext, decl) in extensions.iter().zip(extension_declarations.iter()) {
        for (key, value) in &decl.agent_env_vars {
            // Deduplicate: bail on collision
            if !seen_keys.insert(key.clone()) {
                anyhow::bail!(
                    "Extension '{}' declares agent env var '{}' which was already declared \
                     by a previous extension. Each env var key must be unique.",
                    ext.name(),
                    key,
                );
            }

            // Validate key is not blocked
            if BLOCKED_ENV_KEYS
                .iter()
                .any(|blocked| key.eq_ignore_ascii_case(blocked))
            {
                anyhow::bail!(
                    "Extension '{}' declares agent env var '{}' which conflicts with a \
                     compiler-controlled environment variable.",
                    ext.name(),
                    key,
                );
            }

            // Validate key format
            if !validate::is_valid_env_var_name(key) {
                anyhow::bail!(
                    "Extension '{}' declares agent env var '{}' with invalid key format. \
                     Keys must contain only ASCII alphanumerics and underscores.",
                    ext.name(),
                    key,
                );
            }

            // Validate value for injection (defence in depth — covers ADO expressions,
            // pipeline commands, template markers, and newlines)
            validate::reject_pipeline_injection(value, &format!("agent env var '{key}'"))?;

            if value.contains('"') || value.contains('\'') {
                anyhow::bail!(
                    "Extension '{}' agent env var '{}' value contains a quote character \
                     which would produce malformed YAML or bash syntax.",
                    ext.name(),
                    key,
                );
            }

            lines.push(format!("{key}: \"{value}\""));
        }
    }

    Ok(lines.join("\n"))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::compile::extensions::{
        CompileContext, CompilerExtension, Declarations, Extension, collect_extensions,
    };
    use crate::compile::types::{McpConfig, McpEnvValue, McpOptions, OnConfig, Repository};
    use std::collections::HashMap;

    /// Helper: create a minimal FrontMatter by parsing YAML
    fn minimal_front_matter() -> FrontMatter {
        let (fm, _) = parse_markdown("---\nname: test-agent\ndescription: test\n---\n").unwrap();
        fm
    }

    #[test]
    fn resolve_pool_typed_preserves_named_pool_demands() {
        let pool = PoolConfig {
            name: Some("CustomPool".to_string()),
            demands: vec![
                "CustomCapability -equals required-value".to_string(),
                "Agent.OS -equals Linux".to_string(),
            ],
            ..Default::default()
        };

        let resolved = resolve_pool_typed(CompileTarget::Standalone, Some(&pool)).unwrap();
        assert_eq!(
            resolved,
            crate::compile::ir::job::Pool::Named {
                name: "CustomPool".to_string(),
                image: None,
                os: None,
                demands: vec![
                    "CustomCapability -equals required-value".to_string(),
                    "Agent.OS -equals Linux".to_string(),
                ],
            }
        );
    }

    #[test]
    fn resolve_pool_typed_rejects_demands_with_vm_image() {
        let pool = PoolConfig {
            vm_image: Some("ubuntu-22.04".to_string()),
            demands: vec!["CustomCapability".to_string()],
            ..Default::default()
        };

        let err = resolve_pool_typed(CompileTarget::Standalone, Some(&pool))
            .unwrap_err()
            .to_string();
        assert!(
            err.contains("pool.demands requires `pool.name`"),
            "err: {err}"
        );
    }

    #[test]
    fn resolve_pool_typed_rejects_demands_with_name_and_vm_image() {
        let pool = PoolConfig {
            name: Some("CustomPool".to_string()),
            vm_image: Some("ubuntu-22.04".to_string()),
            demands: vec!["CustomCapability".to_string()],
            ..Default::default()
        };

        let err = resolve_pool_typed(CompileTarget::Standalone, Some(&pool))
            .unwrap_err()
            .to_string();
        assert!(
            err.contains("pool cannot specify both `name` and `vmImage`")
                && err.contains("`pool.demands` cannot be used with `pool.vmImage`"),
            "err: {err}"
        );
    }

    #[test]
    fn resolve_pool_typed_rejects_demands_with_default_vm_image() {
        let pool = PoolConfig {
            demands: vec!["CustomCapability".to_string()],
            ..Default::default()
        };

        let err = resolve_pool_typed(CompileTarget::Standalone, Some(&pool))
            .unwrap_err()
            .to_string();
        assert!(err.contains("default `pool.vmImage`"), "err: {err}");
    }

    #[test]
    fn resolve_pool_typed_rejects_onees_demands_with_default_pool() {
        let pool = PoolConfig {
            demands: vec!["CustomCapability".to_string()],
            ..Default::default()
        };

        let err = resolve_pool_typed(CompileTarget::OneES, Some(&pool))
            .unwrap_err()
            .to_string();
        assert!(
            err.contains("pool.demands requires `pool.name`") && err.contains("default 1ES pool"),
            "err: {err}"
        );
    }

    #[test]
    fn percent_decode_segment_requires_two_hex_digits() {
        assert_eq!(
            percent_decode_segment("My%20Project").as_deref(),
            Some("My Project")
        );
        assert_eq!(percent_decode_segment("plain").as_deref(), Some("plain"));
        assert_eq!(percent_decode_segment("%c3%A9").as_deref(), Some("é"));
        for malformed in ["%+a", "%-1", "%2", "%", "%zz", "a%2"] {
            assert_eq!(percent_decode_segment(malformed), None, "{malformed}");
        }
        // Valid escapes that do not form UTF-8 are rejected too.
        assert_eq!(percent_decode_segment("%ff"), None);
    }

    #[test]
    fn awf_entry_covers_follows_subdomain_matching() {
        assert!(awf_entry_covers("npmjs.org", "registry.npmjs.org"));
        assert!(awf_entry_covers("registry.npmjs.org", "registry.npmjs.org"));
        assert!(awf_entry_covers("*.pythonhosted.org", "files.pythonhosted.org"));
        assert!(awf_entry_covers("pythonhosted.org", "*.pythonhosted.org"));
        assert!(awf_entry_covers("NuGet.org", "api.nuget.org"));
        assert!(!awf_entry_covers("www.npmjs.com", "registry.npmjs.com"));
        assert!(!awf_entry_covers("evilnpmjs.org", "registry.npmjs.org"));
        assert!(!awf_entry_covers("registry.npmjs.org", "npmjs.org"));
    }

    /// Live run 647446: `npmjs.org` stayed in the allowlist and admitted
    /// `registry.npmjs.org`. No remaining entry may cover a blocked host.
    #[test]
    fn public_registry_block_leaves_no_covering_allowlist_entry() {
        let (fm, _) = parse_markdown(
            "---\nname: t\ndescription: x\nnetwork:\n  allowed: [npmjs.org, pythonhosted.org]\n\
             runtimes:\n  node:\n    public-registry: block\n  python:\n    public-registry: block\n  \
             dotnet:\n    public-registry: block\n---\n",
        )
        .unwrap();
        let extensions = super::super::extensions::collect_extensions(&fm);
        let ctx = super::super::extensions::CompileContext::for_test(&fm);
        let declarations: Vec<_> = extensions
            .iter()
            .map(|ext| ext.declarations(&ctx).unwrap())
            .collect();
        let allowlist = generate_allowed_domains(&fm, &extensions, &declarations).unwrap();
        let entries: Vec<&str> = allowlist.split(',').collect();

        for protocol in [
            crate::compile::types::PackageProtocol::Npm,
            crate::compile::types::PackageProtocol::Pypi,
            crate::compile::types::PackageProtocol::Nuget,
        ] {
            for blocked in crate::runtimes::public_registry_hosts(protocol) {
                let covering: Vec<&&str> =
                    entries.iter().filter(|entry| awf_entry_covers(entry, blocked)).collect();
                assert!(covering.is_empty(), "{blocked} still admitted by {covering:?}");
            }
        }
        // Package feeds and toolchain downloads stay reachable.
        for kept in ["pkgs.dev.azure.com", "nodejs.org", "dotnet.microsoft.com"] {
            assert!(entries.contains(&kept), "{kept} missing: {allowlist}");
        }
    }

    #[test]
    fn runtime_feed_references_must_match_a_granted_protocol() {
        fn check(runtimes: &str, packages: &str) -> Result<()> {
            let (fm, _) = parse_markdown(&format!(
                "---\nname: t\ndescription: x\nruntimes:\n{runtimes}{packages}---\n"
            ))
            .unwrap();
            validate_permissions_packages_policy(&fm)
        }
        const PACKAGES: &str = "permissions:\n  packages:\n    feeds:\n      - name: internal\n        \
             feed: internal-packages\n        view: Release\n        protocols: [npm, nuget]\n";

        assert!(check("  node:\n    feed: internal\n", PACKAGES).is_ok());
        assert!(check("  dotnet:\n    feed: INTERNAL\n", PACKAGES).is_ok());

        let err = check("  python:\n    feed: internal\n", PACKAGES)
            .unwrap_err()
            .to_string();
        assert!(err.contains("does not grant the pypi protocol"), "{err}");

        let err = check("  node:\n    feed: missing\n", PACKAGES)
            .unwrap_err()
            .to_string();
        assert!(err.contains("does not declare"), "{err}");

        let err = check("  node:\n    feed: internal\n", "")
            .unwrap_err()
            .to_string();
        assert!(err.contains("`permissions.packages` is not configured"), "{err}");

        // A disabled runtime's feed is ignored, and an invalid packages block
        // fails even without any runtime referring to it.
        assert!(check("  node: false\n", PACKAGES).is_ok());
        assert!(
            check(
                "  node: true\n",
                "permissions:\n  packages:\n    feeds: []\n"
            )
            .is_err()
        );
    }

    #[test]
    fn package_authenticate_tasks_are_rejected_only_before_awf() {
        fn check(source: &str) -> Result<()> {
            let (fm, _) = parse_markdown(source).unwrap();
            let threat_detection = fm.threat_detection_config().unwrap();
            validate_no_package_authenticate_before_awf(&fm, &threat_detection)
        }

        for task in [
            "NuGetAuthenticate@1",
            "npmauthenticate@0",
            "PipAuthenticate@1",
            "CargoAuthenticate@0",
        ] {
            let agent = format!("---\nname: t\ndescription: x\nsteps:\n  - task: {task}\n---\n");
            let err = check(&agent).unwrap_err().to_string();
            assert!(err.starts_with("steps contains"), "{task}: {err}");

            let detection = format!(
                "---\nname: t\ndescription: x\nsafe-outputs:\n  noop: {{}}\n  \
                 threat-detection:\n    steps:\n      - task: {task}\n---\n"
            );
            let err = check(&detection).unwrap_err().to_string();
            assert!(
                err.starts_with("safe-outputs.threat-detection.steps contains"),
                "{task}: {err}"
            );

            for field in ["setup", "post-steps", "teardown"] {
                let outside =
                    format!("---\nname: t\ndescription: x\n{field}:\n  - task: {task}\n---\n");
                assert!(
                    check(&outside).is_ok(),
                    "{field} must stay allowed for {task}"
                );
            }
        }

        assert!(
            check("---\nname: t\ndescription: x\nsteps:\n  - task: NuGetCommand@2\n  - bash: echo\n---\n")
                .is_ok()
        );
    }

    #[test]
    fn validate_variable_groups_accepts_empty() {
        let fm = minimal_front_matter();
        assert!(validate_variable_groups(&fm).is_ok());
    }

    #[test]
    fn validate_variable_groups_accepts_standalone_and_onees() {
        for target in ["standalone", "1es"] {
            let src = format!(
                "---\nname: t\ndescription: d\ntarget: {target}\nvariable-groups:\n  - Agentic Workflows\n  - Shared Secrets\n---\n"
            );
            let (fm, _) = parse_markdown(&src).unwrap();
            assert!(
                validate_variable_groups(&fm).is_ok(),
                "variable-groups must be accepted for target {target}"
            );
        }
    }

    #[test]
    fn validate_variable_groups_rejects_job_and_stage_targets() {
        for target in ["job", "stage"] {
            let src = format!(
                "---\nname: t\ndescription: d\ntarget: {target}\nvariable-groups:\n  - Agentic Workflows\n---\n"
            );
            let (fm, _) = parse_markdown(&src).unwrap();
            let err = validate_variable_groups(&fm).unwrap_err().to_string();
            assert!(err.contains("variable-groups"), "err: {err}");
            assert!(err.contains(&format!("target: {target}")), "err: {err}");
        }
    }

    #[test]
    fn validate_variable_groups_rejects_unsafe_name() {
        let src =
            "---\nname: t\ndescription: d\nvariable-groups:\n  - \"$(evil)\"\n---\n".to_string();
        let (fm, _) = parse_markdown(&src).unwrap();
        assert!(validate_variable_groups(&fm).is_err());
    }

    #[test]
    fn validate_variable_groups_rejects_duplicates() {
        // Exact duplicate and case-only difference are treated as the same
        // group (ADO names are case-insensitive) and rejected as duplicates.
        for second in ["Shared Secrets", "shared secrets"] {
            let src = format!(
                "---\nname: t\ndescription: d\nvariable-groups:\n  - Shared Secrets\n  - \"{second}\"\n---\n"
            );
            let (fm, _) = parse_markdown(&src).unwrap();
            let err = validate_variable_groups(&fm).unwrap_err().to_string();
            assert!(
                err.contains("imported more than once"),
                "duplicate {second:?} must be rejected; err: {err}"
            );
        }
    }

    #[test]
    fn validate_variable_groups_rejects_padded_name() {
        // A single entry with leading/trailing whitespace is rejected at the
        // name-validation stage (before the duplicate check), because the raw
        // string is emitted verbatim into the YAML and would not match the ADO
        // group.
        let src = "---\nname: t\ndescription: d\nvariable-groups:\n  - \" Shared Secrets \"\n---\n"
            .to_string();
        let (fm, _) = parse_markdown(&src).unwrap();
        let err = validate_variable_groups(&fm).unwrap_err().to_string();
        assert!(err.contains("is not a valid"), "err: {err}");
    }

    fn extension_declarations(extensions: &[Extension], fm: &FrontMatter) -> Vec<Declarations> {
        let ctx = CompileContext::for_test(fm);
        extension_declarations_with_ctx(extensions, &ctx)
    }

    fn extension_declarations_with_ctx(
        extensions: &[Extension],
        ctx: &CompileContext,
    ) -> Vec<Declarations> {
        try_extension_declarations_with_ctx(extensions, ctx).unwrap()
    }

    fn try_extension_declarations_with_ctx(
        extensions: &[Extension],
        ctx: &CompileContext,
    ) -> Result<Vec<Declarations>> {
        extensions.iter().map(|ext| ext.declarations(ctx)).collect()
    }

    fn collect_exts_and_decls(fm: &FrontMatter) -> (Vec<Extension>, Vec<Declarations>) {
        let extensions = collect_extensions(fm);
        let declarations = extension_declarations(&extensions, fm);
        (extensions, declarations)
    }

    fn collect_exts_and_decls_with_org(
        fm: &FrontMatter,
        org: &str,
    ) -> (Vec<Extension>, Vec<Declarations>) {
        let extensions = collect_extensions(fm);
        let ctx = CompileContext::for_test_with_org(fm, org);
        let declarations = extension_declarations_with_ctx(&extensions, &ctx);
        (extensions, declarations)
    }

    fn engine_args_for(fm: &FrontMatter) -> Result<String> {
        let (_extensions, declarations) = collect_exts_and_decls(fm);
        CompileContext::for_test(fm).engine.args(fm, &declarations)
    }

    // ─── generate_agent_job_variables ─────────────────────────────────

    // ─── normalize_yaml ───────────────────────────────────────────────────────

    #[test]
    fn normalize_yaml_round_trips_a_simple_mapping() {
        let input = "name: foo\nvalue: bar\n";
        let out = normalize_yaml(input).unwrap();
        // The output is whatever serde_yaml chooses to emit; the contract is
        // that re-parsing produces a structurally equal Value.
        let v1: serde_yaml::Value = serde_yaml::from_str(input).unwrap();
        let v2: serde_yaml::Value = serde_yaml::from_str(&out).unwrap();
        assert_eq!(v1, v2);
    }

    #[test]
    fn normalize_yaml_preserves_leading_comment_header() {
        let input = "# Auto-generated header\n# @ado-aw source=foo\n\nname: bar\n";
        let out = normalize_yaml(input).unwrap();
        assert!(
            out.starts_with("# Auto-generated header\n# @ado-aw source=foo\n\n"),
            "leading comment header must round-trip verbatim, got: {out:?}"
        );
        // Parse-equivalent on the body
        let body_start = out.find("name:").unwrap();
        let parsed: serde_yaml::Value = serde_yaml::from_str(&out[body_start..]).unwrap();
        let expected: serde_yaml::Value = serde_yaml::from_str("name: bar\n").unwrap();
        assert_eq!(parsed, expected);
    }

    #[test]
    fn normalize_yaml_drops_inline_yaml_comments_by_design() {
        // Inline comments between mapping keys are dropped by serde_yaml on
        // round-trip. This is the documented contract — the prep PR exists
        // precisely so this loss happens now (cosmetic) rather than during
        // the IR PR (mixed with structural changes).
        let input = "# leading\nname: foo\n# inline comment\nvalue: bar\n";
        let out = normalize_yaml(input).unwrap();
        assert!(out.starts_with("# leading\n"), "leader preserved");
        assert!(
            !out.contains("# inline comment"),
            "inline YAML comments are dropped by design, got: {out:?}"
        );
    }

    #[test]
    fn normalize_yaml_preserves_bash_comments_inside_literal_blocks() {
        // A `#` line inside a `|` literal block is string content from
        // the YAML parser's perspective, so it survives round-trip.
        let input = "name: foo\nscript: |\n  # bash comment, not YAML\n  echo hi\n";
        let out = normalize_yaml(input).unwrap();
        assert!(
            out.contains("# bash comment, not YAML"),
            "bash comments inside literal scalars must survive, got: {out:?}"
        );
    }

    #[test]
    fn normalize_yaml_passes_through_empty_body() {
        // Header-only input (no body) is returned verbatim — there is
        // nothing to round-trip.
        let input = "# only a comment\n\n";
        let out = normalize_yaml(input).unwrap();
        assert_eq!(out, input);
    }

    #[test]
    fn normalize_yaml_fails_on_invalid_yaml() {
        let input = "name: [unterminated\n";
        let err = normalize_yaml(input).unwrap_err();
        assert!(
            format!("{err:#}").contains("normalize_yaml"),
            "error must be wrapped with the helper's context, got: {err:#}"
        );
    }

    // ─── atomic_write ─────────────────────────────────────────────────────────

    #[tokio::test]
    async fn atomic_write_creates_new_file() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("a.txt");
        atomic_write(&path, "hello\n").await.unwrap();
        let read = tokio::fs::read_to_string(&path).await.unwrap();
        assert_eq!(read, "hello\n");
    }

    #[tokio::test]
    async fn atomic_write_overwrites_existing_file() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("a.txt");
        tokio::fs::write(&path, "old contents").await.unwrap();
        atomic_write(&path, "new contents").await.unwrap();
        let read = tokio::fs::read_to_string(&path).await.unwrap();
        assert_eq!(read, "new contents");
    }

    #[cfg(unix)]
    #[tokio::test]
    async fn atomic_write_preserves_unix_mode() {
        use std::os::unix::fs::PermissionsExt;
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("a.txt");
        tokio::fs::write(&path, "old").await.unwrap();
        std::fs::set_permissions(&path, std::fs::Permissions::from_mode(0o640)).unwrap();
        atomic_write(&path, "new").await.unwrap();
        let mode = std::fs::metadata(&path).unwrap().permissions().mode();
        assert_eq!(
            mode & 0o777,
            0o640,
            "expected mode 0o640, got {:o}",
            mode & 0o777
        );
    }

    #[cfg(unix)]
    #[tokio::test]
    async fn atomic_write_replaces_symlink_with_regular_file() {
        let dir = tempfile::tempdir().unwrap();
        let target = dir.path().join("target.txt");
        let link = dir.path().join("link.txt");
        tokio::fs::write(&target, "target").await.unwrap();
        std::os::unix::fs::symlink(&target, &link).unwrap();

        atomic_write(&link, "via-link").await.unwrap();

        // Link is now a regular file; target is unchanged.
        let link_meta = std::fs::symlink_metadata(&link).unwrap();
        assert!(
            !link_meta.file_type().is_symlink(),
            "symlink should have been replaced"
        );
        assert_eq!(tokio::fs::read_to_string(&link).await.unwrap(), "via-link");
        assert_eq!(tokio::fs::read_to_string(&target).await.unwrap(), "target");
    }

    #[test]
    fn atomic_write_parent_dir_handles_bare_filename() {
        // Regression test for the EXDEV bug: a bare filename (no
        // directory component) used to fall through to
        // `NamedTempFile::new()` which creates the tempfile in the
        // system temp dir, breaking persist() across filesystem
        // boundaries (e.g. tmpfs `/tmp` on Linux). Verify that the
        // extracted helper returns "." for a bare filename so the
        // tempfile lands on the same filesystem as the destination.
        assert_eq!(
            atomic_write_parent_dir(Path::new("agent.md")),
            PathBuf::from(".")
        );
        assert_eq!(
            atomic_write_parent_dir(Path::new("subdir/agent.md")),
            PathBuf::from("subdir")
        );
        assert_eq!(
            atomic_write_parent_dir(Path::new("/tmp/agent.md")),
            PathBuf::from("/tmp")
        );
    }

    // ─── parse_markdown_detailed ──────────────────────────────────────────────

    fn reconstruct(parsed: &ParsedSource) -> String {
        reconstruct_source(
            &parsed.leading_whitespace,
            &parsed.front_matter_mapping,
            &parsed.body_raw,
        )
        .unwrap()
    }

    #[test]
    fn parse_markdown_detailed_preserves_body_byte_for_byte() {
        // Case 1: trailing newline.
        let original = "---\nname: x\ndescription: y\n---\nbody line\n";
        let parsed = parse_markdown_detailed(original).unwrap();
        assert_eq!(parsed.body_raw, "\nbody line\n");
        let reconstructed = reconstruct(&parsed);
        // No migrations ran, so the YAML round-trip is the only
        // structural change. The body region is byte-faithful.
        assert!(reconstructed.ends_with("---\nbody line\n"));

        // Case 2: no trailing newline at all.
        let original = "---\nname: x\ndescription: y\n---\nbody";
        let parsed = parse_markdown_detailed(original).unwrap();
        assert_eq!(parsed.body_raw, "\nbody");
        let reconstructed = reconstruct(&parsed);
        assert!(reconstructed.ends_with("---\nbody"));

        // Case 3: empty body, but trailing newline.
        let original = "---\nname: x\ndescription: y\n---\n";
        let parsed = parse_markdown_detailed(original).unwrap();
        assert_eq!(parsed.body_raw, "\n");
        let reconstructed = reconstruct(&parsed);
        assert!(reconstructed.ends_with("---\n"));

        // Case 4: blank lines between closing fence and content are
        // preserved as-is in body_raw.
        let original = "---\nname: x\ndescription: y\n---\n\n\n## heading\n\nbody.\n";
        let parsed = parse_markdown_detailed(original).unwrap();
        assert_eq!(parsed.body_raw, "\n\n\n## heading\n\nbody.\n");
    }

    #[test]
    fn parse_markdown_detailed_byte_faithful_when_no_codemod_runs() {
        // With the registry empty, parsing a healthy source and
        // reconstructing it should produce a byte-identical document
        // apart from serde_yaml's canonical formatting of the YAML
        // mapping. We assert the body region matches exactly.
        let original = "---\nname: x\ndescription: y\n---\n## body\n";
        let parsed = parse_markdown_detailed(original).unwrap();
        assert!(!parsed.codemods.changed());
        let reconstructed = reconstruct(&parsed);
        // Find the closing fence in both and compare the suffix.
        let orig_suffix = &original[original.find("\n---\n").unwrap()..];
        let recon_suffix = &reconstructed[reconstructed.find("\n---\n").unwrap()..];
        assert_eq!(
            orig_suffix, recon_suffix,
            "body region must be byte-identical"
        );
    }

    #[test]
    fn parse_markdown_detailed_preserves_leading_whitespace() {
        // Leading blank lines / spaces (e.g. from editor BOM-strippers
        // adding a blank line) must round-trip through reconstruction
        // so migration rewrites don't silently normalize them away.
        let original = "\n  \n---\nname: x\ndescription: y\n---\nbody\n";
        let parsed = parse_markdown_detailed(original).unwrap();
        assert_eq!(parsed.leading_whitespace, "\n  \n");
        let reconstructed = reconstruct(&parsed);
        assert!(
            reconstructed.starts_with("\n  \n---\n"),
            "expected leading whitespace preserved, got: {:?}",
            &reconstructed[..20.min(reconstructed.len())]
        );
        assert!(reconstructed.ends_with("---\nbody\n"));
    }

    #[test]
    fn parse_markdown_detailed_rejects_missing_open_fence() {
        let original = "name: x\ndescription: y\nbody\n";
        let err = parse_markdown_detailed(original).unwrap_err();
        assert!(
            format!("{}", err).contains("must start with YAML front matter"),
            "got: {}",
            err
        );
    }

    #[test]
    fn parse_markdown_detailed_rejects_non_mapping_top_level() {
        let original = "---\n- a\n- b\n---\nbody\n";
        let err = parse_markdown_detailed(original).unwrap_err();
        assert!(
            format!("{}", err).contains("must be a mapping"),
            "got: {}",
            err
        );
    }

    #[test]
    fn parse_markdown_detailed_rejects_missing_close_fence() {
        let original = "---\nname: x\nno-fence";
        let err = parse_markdown_detailed(original).unwrap_err();
        assert!(
            format!("{}", err).contains("Could not find closing"),
            "got: {}",
            err
        );
    }

    #[test]
    fn parse_markdown_detailed_records_source_hash() {
        let a = "---\nname: x\ndescription: y\n---\n";
        let b = "---\nname: x\ndescription: y\n---\nextra\n";
        let pa = parse_markdown_detailed(a).unwrap();
        let pb = parse_markdown_detailed(b).unwrap();
        assert_ne!(pa.source_sha256, pb.source_sha256);
        // Hashing is stable over re-parses of the same input.
        let pa2 = parse_markdown_detailed(a).unwrap();
        assert_eq!(pa.source_sha256, pa2.source_sha256);
    }

    // ─── compute_effective_workspace ─────────────────────────────────────────

    #[test]
    fn test_workspace_explicit_root() {
        let ws = compute_effective_workspace(&Some("root".to_string()), &[], "agent").unwrap();
        assert_eq!(ws, "root");
        assert_eq!(generate_working_directory(&ws), "$(Build.SourcesDirectory)");
    }

    #[test]
    fn test_workspace_explicit_repo_with_checkouts() {
        let checkouts = vec!["other-repo".to_string()];
        let ws =
            compute_effective_workspace(&Some("repo".to_string()), &checkouts, "agent").unwrap();
        assert_eq!(ws, "repo");
        assert_eq!(
            generate_working_directory(&ws),
            "$(Build.SourcesDirectory)/self"
        );
    }

    #[test]
    fn test_workspace_explicit_self_alias_for_repo() {
        let checkouts = vec!["other-repo".to_string()];
        let ws =
            compute_effective_workspace(&Some("self".to_string()), &checkouts, "agent").unwrap();
        // 'self' is a synonym for 'repo' (the trigger repository).
        assert_eq!(ws, "repo");
        assert_eq!(
            generate_working_directory(&ws),
            "$(Build.SourcesDirectory)/self"
        );
    }

    #[test]
    fn test_workspace_implicit_root_no_checkouts() {
        let ws = compute_effective_workspace(&None, &[], "agent").unwrap();
        assert_eq!(ws, "root");
    }

    #[test]
    fn test_workspace_implicit_repo_with_checkouts() {
        let checkouts = vec!["other-repo".to_string()];
        let ws = compute_effective_workspace(&None, &checkouts, "agent").unwrap();
        assert_eq!(ws, "repo");
    }

    #[test]
    fn test_workspace_explicit_repo_no_checkouts_resolves_to_root() {
        // Emits a warning and preserves the single-checkout root layout.
        let ws = compute_effective_workspace(&Some("repo".to_string()), &[], "agent").unwrap();
        assert_eq!(ws, "root");
    }

    #[test]
    fn test_workspace_explicit_alias_with_traversal_fails() {
        let checkouts = vec!["../sibling".to_string()];
        let err = compute_effective_workspace(&Some("../sibling".to_string()), &checkouts, "agent")
            .unwrap_err();
        let msg = err.to_string();
        assert!(msg.contains("not a safe path"), "msg: {msg}");
    }

    #[test]
    fn test_workspace_explicit_alias_with_slash_fails() {
        let checkouts = vec!["foo/bar".to_string()];
        let err = compute_effective_workspace(&Some("foo/bar".to_string()), &checkouts, "agent")
            .unwrap_err();
        let msg = err.to_string();
        assert!(msg.contains("not a safe path"), "msg: {msg}");
    }

    #[test]
    fn test_workspace_explicit_alias_with_shell_metacharacters_fails() {
        let checkouts = vec!["evil`env|base64>creds`".to_string()];
        let err = compute_effective_workspace(
            &Some("evil`env|base64>creds`".to_string()),
            &checkouts,
            "agent",
        )
        .unwrap_err();
        let msg = err.to_string();
        assert!(msg.contains("not a safe path"), "msg: {msg}");
    }

    #[test]
    fn test_workspace_explicit_alias_resolves_to_repo_subdir() {
        let checkouts = vec!["exp23-a7-nw".to_string(), "another-repo".to_string()];
        let ws = compute_effective_workspace(&Some("exp23-a7-nw".to_string()), &checkouts, "agent")
            .unwrap();
        assert_eq!(
            generate_working_directory(&ws),
            "$(Build.SourcesDirectory)/exp23-a7-nw"
        );
    }

    #[test]
    fn test_workspace_explicit_alias_not_in_checkout_fails() {
        let checkouts = vec!["other-repo".to_string()];
        let err =
            compute_effective_workspace(&Some("exp23-a7-nw".to_string()), &checkouts, "agent")
                .unwrap_err();
        let msg = err.to_string();
        assert!(msg.contains("exp23-a7-nw"), "msg: {msg}");
        assert!(msg.contains("does not match"), "msg: {msg}");
    }

    #[test]
    fn test_workspace_explicit_alias_no_checkouts_fails() {
        let err = compute_effective_workspace(&Some("exp23-a7-nw".to_string()), &[], "agent")
            .unwrap_err();
        let msg = err.to_string();
        assert!(msg.contains("exp23-a7-nw"), "msg: {msg}");
        assert!(
            msg.contains("no additional repositories are checked out"),
            "msg: {msg}"
        );
    }

    // ─── validate_checkout_list ───────────────────────────────────────────────

    #[test]
    fn test_validate_checkout_list_empty_is_ok() {
        let result = validate_checkout_list(&[], &[]);
        assert!(result.is_ok());
    }

    #[test]
    fn test_validate_checkout_list_valid_alias_passes() {
        let repos = vec![Repository {
            repository: "my-repo".to_string(),
            repo_type: "git".to_string(),
            name: "org/my-repo".to_string(),
            repo_ref: "refs/heads/main".to_string(),
            endpoint: None,
            organization: None,
        }];
        let checkout = vec!["my-repo".to_string()];
        let result = validate_checkout_list(&repos, &checkout);
        assert!(result.is_ok());
    }

    #[test]
    fn test_validate_checkout_list_unknown_alias_fails() {
        let repos = vec![Repository {
            repository: "my-repo".to_string(),
            repo_type: "git".to_string(),
            name: "org/my-repo".to_string(),
            repo_ref: "refs/heads/main".to_string(),
            endpoint: None,
            organization: None,
        }];
        let checkout = vec!["unknown-alias".to_string()];
        let result = validate_checkout_list(&repos, &checkout);
        assert!(result.is_err());
        assert!(result.unwrap_err().to_string().contains("unknown-alias"));
    }

    #[test]
    fn test_validate_checkout_list_empty_checkout_of_nonempty_repos_ok() {
        let repos = vec![Repository {
            repository: "my-repo".to_string(),
            repo_type: "git".to_string(),
            name: "org/my-repo".to_string(),
            repo_ref: "refs/heads/main".to_string(),
            endpoint: None,
            organization: None,
        }];
        let result = validate_checkout_list(&repos, &[]);
        assert!(result.is_ok());
    }

    #[test]
    fn test_validate_checkout_list_reserved_name_fails() {
        // A repo aliased "repo" would silently shadow `workspace: repo`, so
        // reject it at compile time.
        let repos = vec![Repository {
            repository: "repo".to_string(),
            repo_type: "git".to_string(),
            name: "org/repo".to_string(),
            repo_ref: "refs/heads/main".to_string(),
            endpoint: None,
            organization: None,
        }];
        let checkout = vec!["repo".to_string()];
        let err = validate_checkout_list(&repos, &checkout).unwrap_err();
        let msg = err.to_string();
        assert!(msg.contains("reserved"), "msg: {msg}");
        assert!(msg.contains("'repo'"), "msg: {msg}");
    }

    // ─── Engine::args (copilot params) ──────────────────────────────────────

    #[test]
    fn test_engine_args_bash_wildcard() {
        let mut fm = minimal_front_matter();
        fm.tools = Some(crate::compile::types::ToolsConfig {
            bash: Some(vec![":*".to_string()]),
            edit: None,
            cache_memory: None,
            azure_devops: None,
        });
        let params = engine_args_for(&fm).unwrap();
        assert!(
            params.contains("--allow-all-tools"),
            "wildcard bash should emit --allow-all-tools"
        );
        assert!(
            params.contains("--allow-tool safeoutputs"),
            "safeoutputs should be explicitly allowed even with --allow-all-tools"
        );
    }

    #[test]
    fn test_engine_args_bash_star_wildcard() {
        let mut fm = minimal_front_matter();
        fm.tools = Some(crate::compile::types::ToolsConfig {
            bash: Some(vec!["*".to_string()]),
            edit: None,
            cache_memory: None,
            azure_devops: None,
        });
        let params = engine_args_for(&fm).unwrap();
        assert!(
            params.contains("--allow-all-tools"),
            "\"*\" should behave same as \":*\""
        );
        assert!(
            params.contains("--allow-tool safeoutputs"),
            "safeoutputs should be explicitly allowed even with --allow-all-tools"
        );
    }

    #[test]
    fn test_engine_args_bash_disabled() {
        let mut fm = minimal_front_matter();
        fm.tools = Some(crate::compile::types::ToolsConfig {
            bash: Some(vec![]),
            edit: None,
            cache_memory: None,
            azure_devops: None,
        });
        let params = engine_args_for(&fm).unwrap();
        // User-disabled bash must not produce a general bash allow-tool
        // (shell(:*) / shell(*) / shell(bash)).
        assert!(!params.contains("shell(:*)"));
        assert!(!params.contains("shell(*)"));
        assert!(!params.contains("shell(bash)"));
        assert!(
            !params.contains("shell(az)"),
            "without permissions.read, Azure CLI must not be exposed: {params}"
        );

        fm.permissions = Some(crate::compile::types::PermissionsConfig {
            read: Some(
                crate::compile::types::ReadPermissionConfig::ServiceConnection(
                    crate::secure::ServiceConnection::parse("read-sc").unwrap(),
                ),
            ),
            write: None,
            packages: None,
        });
        let params = engine_args_for(&fm).unwrap();
        assert!(
            params.contains("shell(az)"),
            "permissions.read must add the wrapped az command even when the user's bash list is empty"
        );
    }

    #[test]
    fn test_engine_args_allow_all_paths_when_edit_enabled() {
        let fm = minimal_front_matter(); // edit defaults to true, bash defaults to wildcard
        let params = engine_args_for(&fm).unwrap();
        assert!(
            params.contains("--allow-all-paths"),
            "edit enabled (default) should emit --allow-all-paths"
        );
        assert!(
            params.contains("--allow-all-tools"),
            "default (no bash) should emit --allow-all-tools"
        );
        assert!(
            params.contains("--allow-tool safeoutputs"),
            "safeoutputs should be explicitly allowed even with --allow-all-tools"
        );
    }

    #[test]
    fn test_engine_args_no_allow_all_paths_when_edit_disabled() {
        let mut fm = minimal_front_matter();
        fm.tools = Some(crate::compile::types::ToolsConfig {
            bash: None,
            edit: Some(false),
            cache_memory: None,
            azure_devops: None,
        });
        let params = engine_args_for(&fm).unwrap();
        assert!(
            !params.contains("--allow-all-paths"),
            "edit disabled should NOT emit --allow-all-paths"
        );
        assert!(
            !params.contains("--allow-tool write"),
            "edit disabled should NOT emit --allow-tool write"
        );
    }

    #[test]
    fn test_engine_args_allow_all_tools_with_allow_all_paths() {
        let mut fm = minimal_front_matter();
        fm.tools = Some(crate::compile::types::ToolsConfig {
            bash: Some(vec![":*".to_string()]),
            edit: Some(true),
            cache_memory: None,
            azure_devops: None,
        });
        let params = engine_args_for(&fm).unwrap();
        assert!(
            params.contains("--allow-all-tools"),
            "wildcard bash should emit --allow-all-tools"
        );
        assert!(
            params.contains("--allow-all-paths"),
            "edit enabled should still emit --allow-all-paths"
        );
        assert!(
            params.contains("--allow-tool safeoutputs"),
            "safeoutputs should be explicitly allowed even with --allow-all-tools"
        );
    }

    #[test]
    fn test_engine_args_lean_adds_bash_commands() {
        let mut fm = minimal_front_matter();
        fm.tools = Some(crate::compile::types::ToolsConfig {
            bash: Some(vec!["cat".to_string()]),
            edit: None,
            cache_memory: None,
            azure_devops: None,
        });
        fm.runtimes = Some(crate::compile::types::RuntimesConfig {
            lean: Some(crate::runtimes::lean::LeanRuntimeConfig::Enabled(true)),
            python: None,
            node: None,
            dotnet: None,
        });
        let params = engine_args_for(&fm).unwrap();
        assert!(
            params.contains("shell(lean)"),
            "lean command should be allowed"
        );
        assert!(
            params.contains("shell(lake)"),
            "lake command should be allowed"
        );
        assert!(
            params.contains("shell(elan)"),
            "elan command should be allowed"
        );
        // Explicit bash commands should still be present
        assert!(
            params.contains("shell(cat)"),
            "explicit commands should remain"
        );
    }

    #[test]
    fn test_engine_args_lean_with_unrestricted_bash() {
        let mut fm = minimal_front_matter();
        fm.tools = Some(crate::compile::types::ToolsConfig {
            bash: Some(vec![":*".to_string()]),
            edit: None,
            cache_memory: None,
            azure_devops: None,
        });
        fm.runtimes = Some(crate::compile::types::RuntimesConfig {
            lean: Some(crate::runtimes::lean::LeanRuntimeConfig::Enabled(true)),
            python: None,
            node: None,
            dotnet: None,
        });
        let params = engine_args_for(&fm).unwrap();
        assert!(
            params.contains("--allow-all-tools"),
            "wildcard should use --allow-all-tools"
        );
        assert!(
            params.contains("--allow-tool safeoutputs"),
            "safeoutputs should be explicitly allowed even with --allow-all-tools"
        );
        assert!(
            !params.contains("shell(lean)"),
            "runtime shell tools should still be covered by --allow-all-tools"
        );
    }

    #[test]
    fn test_engine_args_custom_mcp_no_mcp_flag() {
        let mut fm = minimal_front_matter();
        fm.mcp_servers.insert(
            "my-tool".to_string(),
            McpConfig::WithOptions(Box::new(McpOptions {
                container: Some("node:20-slim".to_string()),
                ..Default::default()
            })),
        );
        let params = engine_args_for(&fm).unwrap();
        assert!(
            !params.contains("--allow-tool my-tool"),
            "default (all-tools) mode should not emit individual --allow-tool for MCPs"
        );
        assert!(
            params.contains("--allow-tool safeoutputs"),
            "compiler-owned safeoutputs should still get an explicit grant"
        );
    }

    #[test]
    fn test_engine_args_allow_tool_for_container_mcp() {
        let mut fm = minimal_front_matter();
        fm.tools = Some(crate::compile::types::ToolsConfig {
            bash: Some(vec!["cat".to_string()]),
            edit: None,
            cache_memory: None,
            azure_devops: None,
        });
        fm.mcp_servers.insert(
            "my-tool".to_string(),
            McpConfig::WithOptions(Box::new(McpOptions {
                container: Some("node:20-slim".to_string()),
                ..Default::default()
            })),
        );
        let params = engine_args_for(&fm).unwrap();
        assert!(
            params.contains("--allow-tool my-tool"),
            "container MCP should get --allow-tool"
        );
    }

    #[test]
    fn test_engine_args_allow_tool_for_url_mcp() {
        let mut fm = minimal_front_matter();
        fm.tools = Some(crate::compile::types::ToolsConfig {
            bash: Some(vec!["cat".to_string()]),
            edit: None,
            cache_memory: None,
            azure_devops: None,
        });
        fm.mcp_servers.insert(
            "remote-ado".to_string(),
            McpConfig::WithOptions(Box::new(McpOptions {
                url: Some("https://mcp.dev.azure.com/myorg".to_string()),
                ..Default::default()
            })),
        );
        let params = engine_args_for(&fm).unwrap();
        assert!(
            params.contains("--allow-tool remote-ado"),
            "URL MCP should get --allow-tool"
        );
    }

    #[test]
    fn test_engine_args_no_allow_tool_for_enabled_only_mcp() {
        let mut fm = minimal_front_matter();
        fm.mcp_servers
            .insert("my-tool".to_string(), McpConfig::Enabled(true));
        let params = engine_args_for(&fm).unwrap();
        assert!(
            !params.contains("--allow-tool my-tool"),
            "Enabled(true) with no container/url should not get --allow-tool"
        );
    }

    #[test]
    fn test_engine_args_allow_tool_mcps_sorted() {
        let mut fm = minimal_front_matter();
        fm.tools = Some(crate::compile::types::ToolsConfig {
            bash: Some(vec!["cat".to_string()]),
            edit: None,
            cache_memory: None,
            azure_devops: None,
        });
        fm.mcp_servers.insert(
            "z-tool".to_string(),
            McpConfig::WithOptions(Box::new(McpOptions {
                container: Some("alpine".to_string()),
                ..Default::default()
            })),
        );
        fm.mcp_servers.insert(
            "a-tool".to_string(),
            McpConfig::WithOptions(Box::new(McpOptions {
                container: Some("alpine".to_string()),
                ..Default::default()
            })),
        );
        let params = engine_args_for(&fm).unwrap();
        let a_pos = params
            .find("--allow-tool a-tool")
            .expect("a-tool should be present");
        let z_pos = params
            .find("--allow-tool z-tool")
            .expect("z-tool should be present");
        assert!(
            a_pos < z_pos,
            "MCPs should be sorted alphabetically: a-tool before z-tool"
        );
    }

    #[test]
    fn test_engine_args_builtin_mcp_no_mcp_flag() {
        let mut fm = minimal_front_matter();
        fm.mcp_servers
            .insert("ado".to_string(), McpConfig::Enabled(true));
        let params = engine_args_for(&fm).unwrap();
        // Copilot CLI has no built-in MCPs — all MCPs are handled via the MCP firewall
        assert!(!params.contains("--mcp ado"));
    }

    #[test]
    fn test_engine_args_no_max_timeout() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nengine:\n  model: claude-opus-4.5\n  timeout-minutes: 30\n---\n",
        )
        .unwrap();
        let params = engine_args_for(&fm).unwrap();
        assert!(
            !params.contains("--max-timeout"),
            "timeout-minutes should not be emitted as a CLI arg"
        );
    }

    #[test]
    fn test_engine_args_max_timeout_zero_not_emitted() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nengine:\n  model: claude-opus-4.5\n  timeout-minutes: 0\n---\n",
        )
        .unwrap();
        let params = engine_args_for(&fm).unwrap();
        assert!(
            !params.contains("--max-timeout"),
            "timeout-minutes should not be emitted as a CLI arg"
        );
    }

    // ─── sanitize_filename ────────────────────────────────────────────────────

    // ─── sanitize_pipeline_agent_name ───────────────────────────────────────

    #[test]
    fn test_sanitize_pipeline_agent_name_removes_invalid_build_number_chars() {
        assert_eq!(
            sanitize_pipeline_agent_name(r#"Daily safe-output smoke: "noop" @nightly"#),
            "Daily safe-output smoke noop nightly"
        );
    }

    #[test]
    fn test_sanitize_pipeline_agent_name_trims_trailing_dot() {
        assert_eq!(sanitize_pipeline_agent_name("Agent name."), "Agent name");
    }

    #[test]
    fn test_sanitize_pipeline_agent_name_enforces_length_budget() {
        let input = "x".repeat(ADO_BUILD_NUMBER_MAX_LEN);
        let sanitized = sanitize_pipeline_agent_name(&input);
        assert_eq!(
            sanitized.chars().count(),
            ADO_BUILD_NUMBER_MAX_LEN - ADO_BUILD_ID_SUFFIX.len()
        );
    }

    #[test]
    fn test_sanitize_pipeline_agent_name_fallback_when_empty_after_sanitize() {
        assert_eq!(sanitize_pipeline_agent_name(":@?*"), "pipeline");
    }

    // ─── yaml_double_quoted ──────────────────────────────────────────────────

    // ─── generate_pr_trigger ─────────────────────────────────────────────────

    // ─── generate_ci_trigger ─────────────────────────────────────────────────

    // ─── generate_ci_trigger: on.pr.mode behaviour (issue #916) ──────────────
    //
    // The synth path (default, `mode: synthetic`) leaves the CI trigger at
    // ADO default ("trigger on every branch") and relies on the synthPr
    // Setup step to promote / skip per build. Policy path (`mode: policy`)
    // emits `trigger: none` so the operator-installed Build Validation
    // policy is the sole source of pipeline runs — no duplicate builds.

    // ─── generate_pipeline_resources ─────────────────────────────────────────

    // ─── generate_header_comment ────────────────────────────────────────────

    #[test]
    fn test_generate_header_comment_escapes_quotes() {
        let path = std::path::Path::new("agents/my \"agent\".md");
        let header = generate_header_comment(path);
        assert!(
            header.contains(r#"source="agents/my \"agent\".md""#),
            "Quotes in path should be escaped: {}",
            header
        );
    }

    #[test]
    fn test_generate_header_comment_round_trip_with_quotes() {
        let path = std::path::Path::new("agents/my \"agent\".md");
        let header = generate_header_comment(path);
        let marker_line = header.lines().nth(1).expect("Should have second line");
        let meta = crate::detect::parse_header_line(marker_line)
            .expect("Should parse header with escaped quotes");
        assert_eq!(meta.source, r#"agents/my "agent".md"#);
    }

    #[test]
    fn test_generate_header_comment_strips_dot_slash_prefixes() {
        let path = std::path::Path::new("././././agents/release-readiness.md");
        let header = generate_header_comment(path);
        assert!(
            header.contains(r#"source="agents/release-readiness.md""#),
            "Redundant ./ prefixes should be stripped: {}",
            header
        );
    }

    #[test]
    fn test_generate_header_comment_absolute_path_under_cwd() {
        // Build an absolute path by joining CWD with a relative agent path.
        // generate_header_comment should strip the CWD prefix so the stored
        // source remains relative (matching what --source filters expect).
        let cwd = std::env::current_dir().expect("current dir");
        let abs_path = cwd.join("agents/my-agent.md");
        let header = generate_header_comment(&abs_path);
        assert!(
            header.contains(r#"source="agents/my-agent.md""#),
            "Absolute path under CWD should be stored as relative: {}",
            header
        );
    }

    #[test]
    fn test_generate_header_comment_absolute_path_subdir() {
        // Absolute path that is nested several directories deep under CWD.
        let cwd = std::env::current_dir().expect("current dir");
        let abs_path = cwd.join(".azdo/pipelines/review.md");
        let header = generate_header_comment(&abs_path);
        assert!(
            header.contains(r#"source=".azdo/pipelines/review.md""#),
            "Nested absolute path should be stored as relative: {}",
            header
        );
    }

    // ─── generate_source_path ────────────────────────────────────────────────

    #[test]
    fn test_generate_source_path_preserves_directory() {
        // Compiling agents/ctf.md should produce the trigger-repo-anchored
        // path so the integrity check / Stage 3 executor find the file in the
        // self repo regardless of the user's workspace setting.
        let path = std::path::Path::new("agents/ctf.md");
        let result = generate_source_path(path);
        assert_eq!(result, "{{ trigger_repo_directory }}/agents/ctf.md");
    }

    #[test]
    fn test_generate_source_path_nested_directory() {
        let path = std::path::Path::new("pipelines/production/review.md");
        let result = generate_source_path(path);
        assert_eq!(
            result,
            "{{ trigger_repo_directory }}/pipelines/production/review.md"
        );
    }

    #[test]
    fn test_generate_source_path_strips_dot_slash() {
        let path = std::path::Path::new("./agents/my-agent.md");
        let result = generate_source_path(path);
        assert_eq!(result, "{{ trigger_repo_directory }}/agents/my-agent.md");
    }

    #[test]
    fn test_generate_source_path_filename_only() {
        let path = std::path::Path::new("my-agent.md");
        let result = generate_source_path(path);
        assert_eq!(result, "{{ trigger_repo_directory }}/my-agent.md");
    }

    // ─── generate_pipeline_path ──────────────────────────────────────────────

    #[test]
    fn test_generate_pipeline_path_preserves_directory() {
        // The original bug: compiling agents/ctf.md produced agents/ctf.yml as
        // output, but the embedded path was only ctf.yml (missing agents/).
        // Pipeline path is relative to the integrity check's workingDirectory
        // ({{ trigger_repo_directory }}), so no prefix is embedded here.
        let path = std::path::Path::new("agents/ctf.yml");
        let result = generate_pipeline_path(path);
        assert_eq!(result, "agents/ctf.yml");
    }

    #[test]
    fn test_generate_pipeline_path_nested_directory() {
        let path = std::path::Path::new("pipelines/production/review.yml");
        let result = generate_pipeline_path(path);
        assert_eq!(result, "pipelines/production/review.yml");
    }

    #[test]
    fn test_generate_pipeline_path_strips_dot_slash() {
        let path = std::path::Path::new("./agents/my-agent.yml");
        let result = generate_pipeline_path(path);
        assert_eq!(result, "agents/my-agent.yml");
    }

    #[test]
    fn test_generate_pipeline_path_filename_only() {
        let path = std::path::Path::new("pipeline.yml");
        let result = generate_pipeline_path(path);
        assert_eq!(result, "pipeline.yml");
    }

    #[test]
    fn test_generate_source_path_absolute_falls_back_to_filename() {
        // An absolute path that is NOT inside a git repo should fall back
        // to filename-only to avoid embedding a machine-specific absolute path.
        // Use a real temp dir so the path is genuinely absolute on any OS.
        let tmp = tempfile::TempDir::new().unwrap();
        let abs_path = tmp.path().join("agents").join("ctf.md");
        // No .git marker — find_git_root will walk up and find nothing
        // (temp dirs are outside any repo).
        let result = generate_source_path(&abs_path);
        assert_eq!(result, "{{ trigger_repo_directory }}/ctf.md");
    }

    #[test]
    fn test_generate_pipeline_path_absolute_falls_back_to_filename() {
        let tmp = tempfile::TempDir::new().unwrap();
        let abs_path = tmp.path().join("agents").join("ctf.yml");
        let result = generate_pipeline_path(&abs_path);
        assert_eq!(result, "ctf.yml");
    }

    #[test]
    fn test_generate_source_path_absolute_with_git_root_preserves_directory() {
        // When the absolute path is inside a git repo, the directory structure
        // relative to the repo root must be preserved.
        use std::fs;
        let tmp = tempfile::TempDir::new().unwrap();
        let agents_dir = tmp.path().join("agents");
        fs::create_dir_all(&agents_dir).unwrap();
        // A `.git` file (as used in worktrees) satisfies `.exists()` just like
        // a `.git` directory, so either form is a valid marker.
        fs::write(tmp.path().join(".git"), "gitdir: fake").unwrap();
        let abs_path = agents_dir.join("ctf.md");
        let result = generate_source_path(&abs_path);
        assert_eq!(result, "{{ trigger_repo_directory }}/agents/ctf.md");
    }

    #[test]
    fn test_generate_pipeline_path_absolute_with_git_root_preserves_directory() {
        use std::fs;
        let tmp = tempfile::TempDir::new().unwrap();
        let agents_dir = tmp.path().join("agents");
        fs::create_dir_all(&agents_dir).unwrap();
        fs::write(tmp.path().join(".git"), "gitdir: fake").unwrap();
        let abs_path = agents_dir.join("ctf.yml");
        let result = generate_pipeline_path(&abs_path);
        assert_eq!(result, "agents/ctf.yml");
    }

    // ─── generate_trigger_repo_directory ─────────────────────────────────────

    #[test]
    fn test_generate_trigger_repo_directory_no_additional_checkouts() {
        // With only `self` checked out, ADO places the repository content
        // directly into $(Build.SourcesDirectory).
        let result = generate_trigger_repo_directory(&[]);
        assert_eq!(result, "$(Build.SourcesDirectory)");
    }

    #[test]
    fn test_generate_trigger_repo_directory_with_additional_checkouts() {
        // The compiler pins self to a reserved path so trigger metadata cannot
        // change the checkout location.
        let result = generate_trigger_repo_directory(&["exp23-a7-nw".to_string()]);
        assert_eq!(result, "$(Build.SourcesDirectory)/self");
    }

    #[test]
    fn test_trigger_repo_directory_independent_of_workspace_alias() {
        // Regression: when workspace points at a checked-out alias, the
        // trigger-repo directory must still anchor at the self repo, NOT at
        // the alias subfolder. This is what makes the integrity check
        // (and Stage 3 --source) find the pipeline yaml / agent markdown.
        let checkout = vec!["exp23-a7-nw".to_string()];
        let trigger = generate_trigger_repo_directory(&checkout);
        let workspace =
            compute_effective_workspace(&Some("exp23-a7-nw".to_string()), &checkout, "ctf")
                .unwrap();
        let working_dir = generate_working_directory(&workspace);

        assert_eq!(trigger, "$(Build.SourcesDirectory)/self");
        assert_eq!(working_dir, "$(Build.SourcesDirectory)/exp23-a7-nw");
        assert_ne!(
            trigger, working_dir,
            "trigger repo dir must differ from working dir when workspace points at an alias"
        );
    }

    // ─── generate_integrity_check ────────────────────────────────────────────

    #[test]
    fn test_generate_integrity_check_default_produces_step() {
        let result = generate_integrity_check(false);
        assert!(
            result.contains("Verify pipeline integrity"),
            "Should contain the displayName"
        );
        assert!(
            result.contains("ado-aw"),
            "Should reference the ado-aw binary"
        );
        assert!(
            result.contains("{{ pipeline_path }}"),
            "Should contain the pipeline_path placeholder for later resolution"
        );
        assert!(
            result.contains("workingDirectory: {{ trigger_repo_directory }}"),
            "Should set workingDirectory to the trigger repo so `ado-aw check` \
             can recompile from a directory that contains .git (needed for \
             ADO org inference when tools.azure-devops is enabled)"
        );
    }

    #[test]
    fn test_generate_integrity_check_skip_produces_empty() {
        let result = generate_integrity_check(true);
        assert!(
            result.is_empty(),
            "Should produce empty string when skipping"
        );
    }

    // ─── generate_debug_pipeline_replacements ────────────────────────────────

    // ─── validate_submit_pr_review_events ────────────────────────────────────

    #[test]
    fn test_submit_pr_review_events_passes_when_not_configured() {
        let fm = minimal_front_matter();
        assert!(validate_submit_pr_review_events(&fm).is_ok());
    }

    #[test]
    fn test_submit_pr_review_events_fails_when_allowed_events_missing() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nsafe-outputs:\n  submit-pr-review:\n    allowed-repositories:\n      - self\n---\n"
        ).unwrap();
        let result = validate_submit_pr_review_events(&fm);
        assert!(result.is_err());
        let msg = result.unwrap_err().to_string();
        assert!(msg.contains("allowed-events"), "message: {msg}");
    }

    #[test]
    fn test_submit_pr_review_events_fails_when_allowed_events_empty() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nsafe-outputs:\n  submit-pr-review:\n    allowed-events: []\n---\n"
        ).unwrap();
        let result = validate_submit_pr_review_events(&fm);
        assert!(result.is_err());
        let msg = result.unwrap_err().to_string();
        assert!(msg.contains("allowed-events"), "message: {msg}");
    }

    #[test]
    fn test_submit_pr_review_events_fails_when_value_is_scalar() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nsafe-outputs:\n  submit-pr-review: true\n---\n",
        )
        .unwrap();
        let result = validate_submit_pr_review_events(&fm);
        assert!(result.is_err());
    }

    #[test]
    fn test_submit_pr_review_events_passes_when_events_provided() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nsafe-outputs:\n  submit-pr-review:\n    allowed-events:\n      - comment\n      - approve\n---\n"
        ).unwrap();
        assert!(validate_submit_pr_review_events(&fm).is_ok());
    }

    // ─── validate_update_pr_votes ─────────────────────────────────────────────

    #[test]
    fn test_update_pr_votes_passes_when_not_configured() {
        let fm = minimal_front_matter();
        assert!(validate_update_pr_votes(&fm).is_ok());
    }

    #[test]
    fn test_update_pr_votes_fails_when_vote_reachable_and_no_allowed_votes() {
        // allowed-operations absent → vote is reachable; no allowed-votes → should fail
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nsafe-outputs:\n  update-pr:\n    allowed-repositories:\n      - self\n---\n"
        ).unwrap();
        let result = validate_update_pr_votes(&fm);
        assert!(result.is_err());
        let msg = result.unwrap_err().to_string();
        assert!(msg.contains("allowed-votes"), "message: {msg}");
    }

    #[test]
    fn test_update_pr_votes_fails_when_vote_explicit_and_no_allowed_votes() {
        // allowed-operations contains "vote"; no allowed-votes → should fail
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nsafe-outputs:\n  update-pr:\n    allowed-operations:\n      - vote\n---\n"
        ).unwrap();
        let result = validate_update_pr_votes(&fm);
        assert!(result.is_err());
        let msg = result.unwrap_err().to_string();
        assert!(msg.contains("allowed-votes"), "message: {msg}");
    }

    #[test]
    fn test_update_pr_votes_fails_when_allowed_votes_empty() {
        // allowed-operations absent; allowed-votes is empty list → should fail
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nsafe-outputs:\n  update-pr:\n    allowed-votes: []\n---\n"
        ).unwrap();
        let result = validate_update_pr_votes(&fm);
        assert!(result.is_err());
    }

    #[test]
    fn test_update_pr_votes_passes_when_vote_excluded_from_allowed_operations() {
        // allowed-operations is non-empty and does not contain "vote" → safe, no error
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nsafe-outputs:\n  update-pr:\n    allowed-operations:\n      - add-reviewers\n      - set-auto-complete\n---\n"
        ).unwrap();
        assert!(validate_update_pr_votes(&fm).is_ok());
    }

    #[test]
    fn test_update_pr_votes_passes_when_vote_reachable_and_allowed_votes_set() {
        // allowed-operations absent; allowed-votes non-empty → OK
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nsafe-outputs:\n  update-pr:\n    allowed-votes:\n      - approve-with-suggestions\n---\n"
        ).unwrap();
        assert!(validate_update_pr_votes(&fm).is_ok());
    }

    #[test]
    fn test_update_pr_votes_passes_when_vote_explicit_and_allowed_votes_set() {
        // allowed-operations contains "vote"; allowed-votes non-empty → OK
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nsafe-outputs:\n  update-pr:\n    allowed-operations:\n      - vote\n    allowed-votes:\n      - wait-for-author\n---\n"
        ).unwrap();
        assert!(validate_update_pr_votes(&fm).is_ok());
    }

    // ─── validate_resolve_pr_thread_statuses ──────────────────────────────────

    #[test]
    fn test_resolve_pr_thread_passes_when_not_configured() {
        let fm = minimal_front_matter();
        assert!(validate_resolve_pr_thread_statuses(&fm).is_ok());
    }

    #[test]
    fn test_resolve_pr_thread_fails_when_allowed_statuses_missing() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nsafe-outputs:\n  resolve-pr-thread:\n    allowed-repositories:\n      - self\n---\n"
        ).unwrap();
        let result = validate_resolve_pr_thread_statuses(&fm);
        assert!(result.is_err());
        let msg = result.unwrap_err().to_string();
        assert!(msg.contains("allowed-statuses"), "message: {msg}");
    }

    #[test]
    fn test_resolve_pr_thread_fails_when_allowed_statuses_empty() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nsafe-outputs:\n  resolve-pr-thread:\n    allowed-statuses: []\n---\n"
        ).unwrap();
        let result = validate_resolve_pr_thread_statuses(&fm);
        assert!(result.is_err());
        let msg = result.unwrap_err().to_string();
        assert!(msg.contains("allowed-statuses"), "message: {msg}");
    }

    #[test]
    fn test_resolve_pr_thread_fails_when_value_is_scalar() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nsafe-outputs:\n  resolve-pr-thread: true\n---\n",
        )
        .unwrap();
        let result = validate_resolve_pr_thread_statuses(&fm);
        assert!(result.is_err());
    }

    #[test]
    fn test_resolve_pr_thread_passes_when_statuses_provided() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nsafe-outputs:\n  resolve-pr-thread:\n    allowed-statuses:\n      - fixed\n      - wont-fix\n---\n"
        ).unwrap();
        assert!(validate_resolve_pr_thread_statuses(&fm).is_ok());
    }

    // ─── Enabled tools args generation ──────────────────────────────────

    #[test]
    fn test_generate_enabled_tools_args_empty_safe_outputs() {
        let (fm, _) = parse_markdown("---\nname: test\ndescription: test\n---\n").unwrap();
        let args = generate_enabled_tools_args(&fm);
        assert!(args.is_empty(), "Empty safe-outputs should produce no args");
    }

    #[test]
    fn test_generate_enabled_tools_args_with_configured_tools() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nsafe-outputs:\n  create-pull-request:\n    target-branch: main\n  create-work-item:\n    work-item-type: Task\n  assign-work-item:\n    target: \"*\"\n---\n"
        ).unwrap();
        let args = generate_enabled_tools_args(&fm);
        assert!(args.contains("--enabled-tools create-pull-request"));
        assert!(args.contains("--enabled-tools create-work-item"));
        assert!(args.contains("--enabled-tools assign-work-item"));
        // Always-on tools should also be included
        assert!(args.contains("--enabled-tools noop"));
        assert!(args.contains("--enabled-tools missing-data"));
        assert!(args.contains("--enabled-tools missing-tool"));
        assert!(args.contains("--enabled-tools report-incomplete"));
    }

    #[test]
    fn custom_only_safe_outputs_emit_explicit_builtin_allowlist() {
        let (fm, _) = parse_markdown(
            r#"---
name: test
description: test
safe-outputs:
  jobs:
    notify:
      description: Notify.
      steps:
        - bash: echo notify
---
"#,
        )
        .unwrap();
        let args = generate_enabled_tools_args(&fm);
        assert!(!args.is_empty());
        assert!(args.contains("--enabled-tools noop"));
        assert!(args.contains("--enabled-tools missing-data"));
        assert!(!args.contains("--enabled-tools create-work-item"));
        assert!(!args.contains("--enabled-tools create-pull-request"));
    }

    #[test]
    fn test_generate_enabled_tools_args_skips_require_approval_reserved_key() {
        // The reserved section-level `require-approval` key must never be
        // treated as a tool name in `--enabled-tools`.
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nsafe-outputs:\n  require-approval: true\n  create-pull-request:\n    target-branch: main\n---\n"
        ).unwrap();
        let args = generate_enabled_tools_args(&fm);
        assert!(
            !args.contains("require-approval"),
            "reserved require-approval key must not be emitted as a tool: {args}"
        );
        assert!(args.contains("--enabled-tools create-pull-request"));
    }

    #[test]
    fn test_generate_enabled_tools_args_no_duplicates() {
        // If a diagnostic tool is also in safe-outputs, it shouldn't appear twice
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nsafe-outputs:\n  noop:\n    max: 5\n---\n",
        )
        .unwrap();
        let args = generate_enabled_tools_args(&fm);
        let noop_count = args.matches("--enabled-tools noop").count();
        assert_eq!(noop_count, 1, "noop should appear exactly once");
    }

    #[test]
    fn test_generate_enabled_tools_args_skips_unknown_tool() {
        // An unrecognized (but safe-formatted) tool name should be skipped.
        // When no valid MCP tools remain, return empty (all tools available).
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nsafe-outputs:\n  crate-pull-request:\n    target-branch: main\n---\n"
        ).unwrap();
        let args = generate_enabled_tools_args(&fm);
        assert!(
            !args.contains("crate-pull-request"),
            "Unrecognized tool should be skipped"
        );
        assert!(
            args.is_empty(),
            "All-unrecognized safe-outputs should produce no args (all tools available)"
        );
    }

    #[test]
    fn test_generate_enabled_tools_args_memory_no_longer_safe_output() {
        // `memory` is no longer a safe-output key — it moved to `tools: cache-memory:`.
        // If someone still puts it in safe-outputs, it should be treated as unrecognized
        // and the real MCP tool should still be present.
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nsafe-outputs:\n  create-pull-request:\n    target-branch: main\n---\n"
        ).unwrap();
        let args = generate_enabled_tools_args(&fm);
        assert!(
            args.contains("--enabled-tools create-pull-request"),
            "Real MCP tool should be present"
        );
    }

    #[test]
    fn test_generate_enabled_tools_args_empty_safe_outputs_no_filter() {
        // When safe-outputs is empty, no --enabled-tools args should be generated
        // so all tools remain available.
        let (fm, _) = parse_markdown("---\nname: test\ndescription: test\n---\n").unwrap();
        let args = generate_enabled_tools_args(&fm);
        assert!(
            args.is_empty(),
            "empty safe-outputs should produce no args (all tools available)"
        );
    }

    #[test]
    fn test_github_auth_without_issue_tools_does_not_enable_them() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nsafe-outputs:\n  github-token: $(TOKEN)\n---\n",
        )
        .unwrap();
        assert!(generate_enabled_tools_args(&fm).is_empty());
    }

    // ─── GitHub issue output wiring ─────────────────────────────────────────

    #[test]
    fn test_generate_enabled_tools_args_create_github_issue_alone() {
        let yaml = r#"---
name: test
description: test
safe-outputs:
  create-github-issue:
    target-repo: githubnext/ado-aw
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        let args = generate_enabled_tools_args(&fm);
        assert!(
            args.contains("--enabled-tools create-github-issue"),
            "safe-outputs.create-github-issue should add create-github-issue to --enabled-tools, got: {}",
            args
        );
        // Always-on tools should also be present so the filter activates.
        assert!(args.contains("--enabled-tools noop"));
    }

    #[test]
    fn test_generate_enabled_tools_args_supports_all_github_issue_tools() {
        for tool in crate::compile::types::GITHUB_ISSUE_SAFE_OUTPUT_TOOLS {
            let yaml = format!(
                "---\nname: test\ndescription: test\nsafe-outputs:\n  {tool}:\n    target-repo: githubnext/ado-aw\n---\n"
            );
            let (fm, _) = parse_markdown(&yaml).unwrap();
            let args = generate_enabled_tools_args(&fm);
            assert!(
                args.contains(&format!("--enabled-tools {tool}")),
                "configured GitHub tool {tool} missing from enabled-tools args: {args}"
            );
        }
    }

    #[test]
    fn test_generate_enabled_tools_args_create_github_issue_plus_other_output() {
        let yaml = r#"---
name: test
description: test
safe-outputs:
  create-pull-request:
    target-branch: main
  create-github-issue:
    target-repo: githubnext/ado-aw
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        let args = generate_enabled_tools_args(&fm);
        assert!(args.contains("--enabled-tools create-pull-request"));
        assert!(args.contains("--enabled-tools create-github-issue"));
        // No duplicate
        assert_eq!(
            args.matches("--enabled-tools create-github-issue").count(),
            1
        );
    }

    #[test]
    fn test_generate_enabled_tools_args_without_create_github_issue_does_not_emit_it() {
        let yaml = r#"---
name: test
description: test
safe-outputs:
  create-pull-request:
    target-branch: main
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        let args = generate_enabled_tools_args(&fm);
        assert!(
            !args.contains("create-github-issue"),
            "create-github-issue must not appear unless configured"
        );
    }

    #[test]
    fn test_validate_github_issue_outputs_accepts_valid_config() {
        let yaml = r#"---
name: test
description: test
safe-outputs:
  create-github-issue:
    target-repo: githubnext/ado-aw
    title-prefix: "[bug] "
    labels: [pipeline-failure]
    allowed-labels: ["agent-*"]
    assignees: [jamesdevine]
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        assert!(validate_github_issue_outputs_config(&fm).is_ok());
    }

    #[test]
    fn test_validate_ado_aw_debug_config_passes_when_section_absent() {
        let (fm, _) = parse_markdown("---\nname: test\ndescription: test\n---\n").unwrap();
        assert!(validate_ado_aw_debug_config(&fm).is_ok());
    }

    #[test]
    fn test_validate_github_issue_outputs_rejects_empty_target_repo() {
        let yaml = r#"---
name: test
description: test
safe-outputs:
  create-github-issue:
    target-repo: ""
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        let result = validate_github_issue_outputs_config(&fm);
        assert!(result.is_err());
        let msg = result.unwrap_err().to_string();
        assert!(msg.contains("target-repo"), "msg: {}", msg);
    }

    #[test]
    fn test_validate_github_issue_outputs_rejects_invalid_target_repo() {
        let yaml = r#"---
name: test
description: test
safe-outputs:
  create-github-issue:
    target-repo: not-a-valid-shape
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        let result = validate_github_issue_outputs_config(&fm);
        assert!(result.is_err());
        let msg = result.unwrap_err().to_string();
        assert!(msg.contains("owner/repo"), "msg: {}", msg);
    }

    #[test]
    fn test_validate_github_issue_outputs_rejects_non_exact_allowed_repo() {
        let yaml = r#"---
name: test
description: test
safe-outputs:
  create-github-issue:
    target-repo: githubnext/ado-aw
    allowed-repos: ["githubnext/*"]
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        let error = validate_github_issue_outputs_config(&fm)
            .unwrap_err()
            .to_string();
        assert!(error.contains("allowed") || error.contains("owner/repo"));
    }

    #[test]
    fn test_validate_github_issue_outputs_rejects_bad_mutation_filter() {
        let yaml = r#"---
name: test
description: test
safe-outputs:
  set-github-issue-type:
    target-repo: githubnext/ado-aw
    required-title-prefix: "$(UNSAFE)"
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        let error = validate_github_issue_outputs_config(&fm)
            .unwrap_err()
            .to_string();
        assert!(error.contains("mutation filters"));
    }

    #[test]
    fn test_validate_github_issue_outputs_rejects_pipeline_injection_in_label() {
        let yaml = r###"---
name: test
description: test
safe-outputs:
  create-github-issue:
    target-repo: githubnext/ado-aw
    labels:
      - "##vso[task.complete]"
---
"###;
        let (fm, _) = parse_markdown(yaml).unwrap();
        let result = validate_github_issue_outputs_config(&fm);
        assert!(result.is_err());
    }

    #[test]
    fn test_validate_github_issue_outputs_rejects_pipeline_injection_in_title_prefix() {
        let yaml = r###"---
name: test
description: test
safe-outputs:
  create-github-issue:
    target-repo: githubnext/ado-aw
    title-prefix: "##vso[task.complete]"
---
"###;
        let (fm, _) = parse_markdown(yaml).unwrap();
        let result = validate_github_issue_outputs_config(&fm);
        assert!(result.is_err());
    }

    #[test]
    fn test_validate_github_issue_outputs_rejects_unknown_fields_for_all_tools() {
        for tool in crate::compile::types::GITHUB_ISSUE_SAFE_OUTPUT_TOOLS {
            let yaml = format!(
                "---\nname: test\ndescription: test\nsafe-outputs:\n  {tool}:\n    target-repo: githubnext/ado-aw\n    unexpected-option: true\n---\n"
            );
            let (fm, _) = parse_markdown(&yaml).unwrap();
            let error = validate_github_issue_outputs_config(&fm)
                .expect_err("unknown GitHub tool config fields must fail compilation")
                .to_string();
            assert!(
                error.contains(tool) && error.contains("unknown field"),
                "unexpected strict-config error for {tool}: {error}"
            );
        }
    }

    #[test]
    fn test_validate_safe_outputs_keys_accepts_known_keys() {
        let yaml = r#"---
name: test
description: test
safe-outputs:
  noop: {}
  create-pull-request:
    target-branch: main
  create-work-item: {}
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        assert!(validate_safe_outputs_keys(&fm).is_ok());
    }

    #[test]
    fn test_validate_safe_outputs_keys_accepts_global_config_key() {
        // `report-failure-as-work-item` is a Conclusion-job config toggle, not
        // a tool name. It must not trigger the "unrecognised tool name" error.
        let yaml = r#"---
name: test
description: test
safe-outputs:
  report-failure-as-work-item: false
  noop: {}
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        assert!(
            validate_safe_outputs_keys(&fm).is_ok(),
            "report-failure-as-work-item should be accepted as a global config key"
        );
    }

    #[test]
    fn test_validate_safe_outputs_keys_accepts_empty_section() {
        let (fm, _) = parse_markdown("---\nname: test\ndescription: test\n---\n").unwrap();
        assert!(validate_safe_outputs_keys(&fm).is_ok());
    }

    #[test]
    fn test_validate_safe_outputs_keys_rejects_unknown_typo_with_suggestion() {
        // Common past-and-current bug: tool was renamed from `create-pr` to
        // `create-pull-request` but a user (or our own smoke fixtures, before
        // the rename) still references the old name. The compiler used to
        // silently drop the key with only a warning.
        let yaml = r#"---
name: test
description: test
safe-outputs:
  create-pr:
    target-branch: main
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        let result = validate_safe_outputs_keys(&fm);
        assert!(result.is_err());
        let msg = result.unwrap_err().to_string();
        assert!(msg.contains("create-pr"), "msg: {}", msg);
        // The validator lists all `create-*` tools as hints, so the actual
        // renamed-from match must appear among them.
        assert!(
            msg.contains("create-pull-request"),
            "expected create-pull-request to appear in similar-tools list, got: {}",
            msg
        );
    }

    #[test]
    fn test_validate_safe_outputs_keys_accepts_custom_tool_config() {
        // A custom tool declared under scripts/jobs, with a top-level config key
        // of the same name, must validate.
        let yaml = r#"---
name: test
description: test
safe-outputs:
  jobs:
    send-notification:
      description: Send a notification.
      steps:
        - bash: echo notify
  send-notification:
    require-approval: true
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        assert!(validate_safe_outputs_keys(&fm).is_ok());
    }

    #[test]
    fn test_validate_custom_tool_rejects_builtin_collision() {
        let yaml = r#"---
name: test
description: test
safe-outputs:
  jobs:
    create-pull-request:
      description: Collision.
      steps:
        - bash: echo evil
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        let err = validate_safe_outputs_keys(&fm).unwrap_err().to_string();
        assert!(err.contains("collides with the built-in"), "{err}");
    }

    #[test]
    fn test_validate_custom_tool_section_must_be_mapping() {
        let yaml = r#"---
name: test
description: test
safe-outputs:
  jobs: "not-a-map"
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        let err = validate_safe_outputs_keys(&fm).unwrap_err().to_string();
        assert!(err.contains("must be a mapping"), "{err}");
    }

    #[test]
    fn test_validate_safe_outputs_keys_rejects_unknown_no_close_match() {
        let yaml = r#"---
name: test
description: test
safe-outputs:
  fabricated-tool-name: {}
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        let result = validate_safe_outputs_keys(&fm);
        assert!(result.is_err());
        let msg = result.unwrap_err().to_string();
        assert!(msg.contains("fabricated-tool-name"), "msg: {}", msg);
        // No similar-tools line for keys that don't share a prefix with anything real.
        assert!(!msg.contains("similar known tools"), "msg: {}", msg);
    }

    #[test]
    fn test_validate_safe_outputs_keys_accepts_create_github_issue() {
        let yaml = r#"---
name: test
description: test
safe-outputs:
  create-github-issue:
    target-repo: githubnext/ado-aw
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        assert!(validate_safe_outputs_keys(&fm).is_ok());
    }

    #[test]
    fn test_validate_safe_outputs_keys_allows_memory_migration_key() {
        // `memory` was migrated to `tools: cache-memory:`. The compiler
        // emits a soft warning for it during enabled-tools generation,
        // so this strict validator must not promote it to an error.
        let yaml = r#"---
name: test
description: test
safe-outputs:
  memory: {}
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        assert!(validate_safe_outputs_keys(&fm).is_ok());
    }

    #[test]
    fn test_validate_safe_outputs_keys_rejects_invalid_characters() {
        let yaml = r#"---
name: test
description: test
safe-outputs:
  bad name with spaces: {}
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        let result = validate_safe_outputs_keys(&fm);
        assert!(result.is_err());
        let msg = result.unwrap_err().to_string();
        assert!(
            msg.contains("ASCII letters, digits, and hyphens"),
            "msg: {}",
            msg
        );
    }

    #[test]
    fn test_validate_safe_outputs_keys_reports_all_invalid_characters() {
        // Both invalid keys should appear in the single error (not just the first).
        let yaml = "---\nname: test\ndescription: test\nsafe-outputs:\n  bad key: {}\n  also bad!: {}\n---\n";
        let (fm, _) = parse_markdown(yaml).unwrap();
        let result = validate_safe_outputs_keys(&fm);
        assert!(result.is_err());
        let msg = result.unwrap_err().to_string();
        assert!(
            msg.contains("bad key") && msg.contains("also bad!"),
            "expected both keys in error, got: {}",
            msg
        );
    }

    #[test]
    fn test_related_safe_output_names_returns_all_create_tools_for_create_pr() {
        let related = related_safe_output_names("create-pr");
        assert!(related.contains(&"create-pull-request"));
        assert!(related.contains(&"create-branch"));
        assert!(related.contains(&"create-work-item"));
        // Sanity check: nothing from a different first segment should leak in.
        assert!(!related.contains(&"update-pr"));
    }

    #[test]
    fn test_related_safe_output_names_returns_empty_for_distant_string() {
        let related = related_safe_output_names("fabricated-tool-name");
        assert!(related.is_empty());
    }

    #[test]
    fn test_validate_accepts_create_github_issue_under_safe_outputs() {
        let yaml = r#"---
name: test
description: test
safe-outputs:
  create-github-issue:
    target-repo: githubnext/ado-aw
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        assert!(validate_ado_aw_debug_config(&fm).is_ok());
        assert!(validate_github_issue_outputs_config(&fm).is_ok());
    }

    #[test]
    fn test_validate_accepts_linked_work_item_assignment_tools() {
        let yaml = r#"---
name: test
description: test
safe-outputs:
  require-approval: true
  create-work-item: {}
  assign-work-item:
    target: "*"
    allowed: [owner@example.com]
    blocked: ["svc-*"]
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        assert!(validate_work_item_assignment_outputs_config(&fm).is_ok());
    }

    #[test]
    fn test_validate_rejects_create_work_item_require_temporary_id() {
        let yaml = r#"---
name: test
description: test
safe-outputs:
  create-work-item:
    require-temporary-id: true
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        let error = validate_work_item_assignment_outputs_config(&fm)
            .unwrap_err()
            .to_string();
        assert!(error.contains("always generates and returns a temporary ID"));
    }

    #[test]
    fn test_validate_rejects_mixed_approval_lanes_for_linked_work_item_tools() {
        let yaml = r#"---
name: test
description: test
safe-outputs:
  create-work-item:
    require-approval: true
  assign-work-item:
    require-approval: false
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        let error = validate_work_item_assignment_outputs_config(&fm)
            .unwrap_err()
            .to_string();
        assert!(error.contains("same effective require-approval"));
    }

    #[test]
    fn test_validate_rejects_mixed_approval_lanes_for_pull_request_tools() {
        for (create_approval, update_approval) in [(true, false), (false, true)] {
            let yaml = format!(
                r#"---
name: test
description: test
safe-outputs:
  create-pull-request:
    require-approval: {create_approval}
  update-pr:
    require-approval: {update_approval}
    allowed-operations:
      - update-description
---
"#
            );
            let (fm, _) = parse_markdown(&yaml).unwrap();
            let error = validate_pull_request_outputs_config(&fm)
                .unwrap_err()
                .to_string();
            assert!(
                error.contains("temporary pull-request IDs")
                    && error.contains("same effective require-approval"),
                "error: {error}"
            );
        }
    }

    #[test]
    fn test_validate_accepts_matching_pull_request_approval_lanes() {
        for approval in [true, false] {
            let yaml = format!(
                r#"---
name: test
description: test
safe-outputs:
  create-pull-request:
    require-approval: {approval}
  update-pr:
    require-approval: {approval}
    allowed-operations:
      - update-description
---
"#
            );
            let (fm, _) = parse_markdown(&yaml).unwrap();
            assert!(validate_pull_request_outputs_config(&fm).is_ok());
        }
    }

    #[test]
    fn test_validate_pull_request_approval_lane_uses_effective_section_default() {
        let yaml = r#"---
name: test
description: test
safe-outputs:
  require-approval: true
  create-pull-request: {}
  update-pr:
    allowed-operations:
      - update-description
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        assert!(validate_pull_request_outputs_config(&fm).is_ok());
    }

    #[test]
    fn test_validate_accepts_matching_pull_request_staged_settings() {
        for staged in [false, true] {
            let yaml = format!(
                r#"---
name: test
description: test
safe-outputs:
  create-pull-request:
    staged: {staged}
  update-pr:
    staged: {staged}
    allowed-operations:
      - update-description
---
"#
            );
            let (fm, _) = parse_markdown(&yaml).unwrap();
            assert!(
                validate_pull_request_outputs_config(&fm).is_ok(),
                "matching staged={staged} should validate"
            );
        }
    }

    #[test]
    fn test_validate_rejects_pull_request_staged_mismatch_in_both_directions() {
        for (create_staged, update_staged) in [(true, false), (false, true)] {
            let yaml = format!(
                r#"---
name: test
description: test
safe-outputs:
  create-pull-request:
    staged: {create_staged}
  update-pr:
    staged: {update_staged}
    allowed-operations:
      - update-description
---
"#
            );
            let (fm, _) = parse_markdown(&yaml).unwrap();
            let error = validate_pull_request_outputs_config(&fm)
                .unwrap_err()
                .to_string();
            assert!(
                error.contains("same effective staged setting")
                    && error.contains("temporary pull-request IDs")
                    && error.contains("staged create-pull-request")
                    && error.contains("staged update-pr"),
                "create staged={create_staged}, update staged={update_staged}: {error}"
            );
        }
    }

    #[test]
    fn test_validate_pull_request_staged_uses_effective_section_default_and_override() {
        let matching_default = r#"---
name: test
description: test
safe-outputs:
  staged: true
  create-pull-request: {}
  update-pr:
    allowed-operations:
      - update-description
---
"#;
        let (fm, _) = parse_markdown(matching_default).unwrap();
        assert!(validate_pull_request_outputs_config(&fm).is_ok());

        let mismatched_override = r#"---
name: test
description: test
safe-outputs:
  staged: true
  create-pull-request:
    staged: false
  update-pr:
    allowed-operations:
      - update-description
---
"#;
        let (fm, _) = parse_markdown(mismatched_override).unwrap();
        let error = validate_pull_request_outputs_config(&fm)
            .unwrap_err()
            .to_string();
        assert!(error.contains("same effective staged setting"), "{error}");

        let matching_override = r#"---
name: test
description: test
safe-outputs:
  staged: true
  create-pull-request:
    staged: false
  update-pr:
    staged: false
    allowed-operations:
      - update-description
---
"#;
        let (fm, _) = parse_markdown(matching_override).unwrap();
        assert!(validate_pull_request_outputs_config(&fm).is_ok());
    }

    #[test]
    fn test_validate_rejects_invalid_max_reviewers() {
        let yaml = r#"---
name: test
description: test
safe-outputs:
  update-pr:
    allowed-operations:
      - add-reviewers
---
"#;
        for value in [
            serde_json::json!(-1),
            serde_json::json!(1.5),
            serde_json::json!("2"),
            serde_json::json!(0),
        ] {
            let (mut fm, _) = parse_markdown(yaml).unwrap();
            fm.safe_outputs
                .get_mut("update-pr")
                .unwrap()
                .as_object_mut()
                .unwrap()
                .insert("max-reviewers".to_string(), value.clone());
            let error = validate_pull_request_outputs_config(&fm)
                .unwrap_err()
                .to_string();
            assert!(
                error.contains(
                    "safe-outputs.update-pr.max-reviewers must be a positive integer that fits in usize"
                ),
                "value {value}: {error}"
            );
        }
    }

    #[test]
    fn test_validate_accepts_positive_max_reviewers() {
        let yaml = r#"---
name: test
description: test
safe-outputs:
  update-pr:
    allowed-operations:
      - add-reviewers
    max-reviewers: 3
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        assert!(validate_pull_request_outputs_config(&fm).is_ok());
    }

    #[test]
    fn test_validate_allows_omitted_reviewer_allowlist() {
        let yaml = r#"---
name: test
description: test
safe-outputs:
  update-pr:
    allowed-operations:
      - add-reviewers
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        assert!(validate_pull_request_outputs_config(&fm).is_ok());
    }

    #[test]
    fn test_validate_rejects_mixed_approval_lanes_for_create_and_comment_work_item() {
        let yaml = r#"---
name: test
description: test
safe-outputs:
  create-work-item:
    require-approval: true
  comment-on-work-item:
    target: "*"
    require-approval: false
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        let error = validate_work_item_assignment_outputs_config(&fm)
            .unwrap_err()
            .to_string();
        assert!(
            error.contains("same effective require-approval"),
            "error: {error}"
        );
    }

    #[test]
    fn test_validate_rejects_mixed_staged_for_every_work_item_temporary_id_consumer() {
        for consumer in crate::compile::types::WORK_ITEM_TEMPORARY_ID_CONSUMERS {
            for (create_staged, consumer_staged) in [(true, false), (false, true)] {
                let yaml = format!(
                    r#"---
name: test
description: test
safe-outputs:
  create-work-item:
    staged: {create_staged}
  {consumer}:
    staged: {consumer_staged}
---
"#
                );
                let (fm, _) = parse_markdown(&yaml).unwrap();
                let error = validate_work_item_assignment_outputs_config(&fm)
                    .unwrap_err()
                    .to_string();
                assert!(
                    error.contains(consumer)
                        && error.contains("same effective staged setting")
                        && error.contains("temporary work-item IDs")
                        && error.contains("preview"),
                    "create staged={create_staged}, {consumer} staged={consumer_staged}: {error}"
                );
            }
        }
    }

    #[test]
    fn test_validate_work_item_staged_uses_effective_section_default_and_override() {
        for yaml in [
            r#"---
name: test
description: test
safe-outputs:
  staged: true
  create-work-item: {}
  assign-work-item: {}
---
"#,
            r#"---
name: test
description: test
safe-outputs:
  staged: true
  create-work-item:
    staged: false
  assign-work-item:
    staged: false
---
"#,
        ] {
            let (fm, _) = parse_markdown(yaml).unwrap();
            assert!(validate_work_item_assignment_outputs_config(&fm).is_ok());
        }

        let yaml = r#"---
name: test
description: test
safe-outputs:
  staged: true
  create-work-item:
    staged: false
  assign-work-item: {}
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        let error = validate_work_item_assignment_outputs_config(&fm)
            .unwrap_err()
            .to_string();
        assert!(error.contains("same effective staged setting"), "{error}");
    }

    #[test]
    fn test_validate_rejects_reserved_work_item_assignees() {
        for yaml in [
            r#"---
name: test
description: test
safe-outputs:
  create-work-item:
    assignee: Agency
---
"#,
            r#"---
name: test
description: test
safe-outputs:
  assign-work-item:
    allowed: ["GitHub Copilot"]
---
"#,
        ] {
            let (fm, _) = parse_markdown(yaml).unwrap();
            let error = validate_work_item_assignment_outputs_config(&fm)
                .unwrap_err()
                .to_string();
            assert!(error.contains("reserved identity"), "error: {error}");
        }
    }

    #[test]
    fn test_validate_rejects_mixed_approval_lanes_for_linked_issue_tools() {
        let yaml = r#"---
name: test
description: test
safe-outputs:
  create-github-issue:
    target-repo: githubnext/ado-aw
    require-approval: true
  set-github-issue-type:
    target-repo: githubnext/ado-aw
    require-approval: false
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        let error = validate_github_issue_outputs_config(&fm)
            .unwrap_err()
            .to_string();
        assert!(error.contains("same effective require-approval"));
    }

    #[test]
    fn test_validate_rejects_mixed_approval_for_every_temporary_id_consumer() {
        for consumer in crate::compile::types::GITHUB_TEMPORARY_ID_CONSUMERS {
            let yaml = format!(
                r#"---
name: test
description: test
safe-outputs:
  create-github-issue:
    target-repo: githubnext/ado-aw
    require-approval: true
  {consumer}:
    target-repo: githubnext/ado-aw
    require-approval: false
---
"#
            );
            let (fm, _) = parse_markdown(&yaml).unwrap();
            let error = validate_github_issue_outputs_config(&fm)
                .unwrap_err()
                .to_string();
            assert!(
                error.contains(consumer) && error.contains("same"),
                "unexpected error for {consumer}: {error}"
            );
        }
    }

    #[test]
    fn test_validate_rejects_mixed_staged_for_every_github_temporary_id_consumer() {
        for consumer in crate::compile::types::GITHUB_TEMPORARY_ID_CONSUMERS {
            for (create_staged, consumer_staged) in [(true, false), (false, true)] {
                let yaml = format!(
                    r#"---
name: test
description: test
safe-outputs:
  create-github-issue:
    target-repo: githubnext/ado-aw
    staged: {create_staged}
  {consumer}:
    target-repo: githubnext/ado-aw
    staged: {consumer_staged}
---
"#
                );
                let (fm, _) = parse_markdown(&yaml).unwrap();
                let error = validate_github_issue_outputs_config(&fm)
                    .unwrap_err()
                    .to_string();
                assert!(
                    error.contains(consumer)
                        && error.contains("same effective staged")
                        && error.contains("temporary issue IDs")
                        && error.contains("preview"),
                    "create staged={create_staged}, {consumer} staged={consumer_staged}: {error}"
                );
            }
        }
    }

    #[test]
    fn test_validate_github_issue_staged_uses_effective_section_default_and_override() {
        for yaml in [
            r#"---
name: test
description: test
safe-outputs:
  staged: true
  create-github-issue:
    target-repo: githubnext/ado-aw
  set-github-issue-type:
    target-repo: githubnext/ado-aw
---
"#,
            r#"---
name: test
description: test
safe-outputs:
  staged: true
  create-github-issue:
    target-repo: githubnext/ado-aw
    staged: false
  set-github-issue-type:
    target-repo: githubnext/ado-aw
    staged: false
---
"#,
        ] {
            let (fm, _) = parse_markdown(yaml).unwrap();
            assert!(validate_github_issue_outputs_config(&fm).is_ok());
        }

        let yaml = r#"---
name: test
description: test
safe-outputs:
  staged: true
  create-github-issue:
    target-repo: githubnext/ado-aw
    staged: false
  set-github-issue-type:
    target-repo: githubnext/ado-aw
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        let error = validate_github_issue_outputs_config(&fm)
            .unwrap_err()
            .to_string();
        assert!(error.contains("same effective staged"), "{error}");
    }

    #[test]
    fn test_validate_rejects_pat_and_app_auth_together() {
        let yaml = r#"---
name: test
description: test
safe-outputs:
  github-token: $(TOKEN)
  github-app:
    client-id: Iv23liExample
    owner: githubnext
    repositories: [ado-aw]
  create-github-issue:
    target-repo: githubnext/ado-aw
---
"#;
        let (fm, _) = parse_markdown(yaml).unwrap();
        let error = validate_github_issue_outputs_config(&fm)
            .unwrap_err()
            .to_string();
        assert!(error.contains("mutually exclusive"));
    }

    #[test]
    fn test_build_parameters_auto_injects_clear_memory() {
        let params = build_parameters(&[], true, false).unwrap();
        assert_eq!(params.len(), 1);
        assert_eq!(params[0].name, "clearMemory");
    }

    #[test]
    fn test_build_parameters_no_inject_without_memory() {
        let params = build_parameters(&[], false, false).unwrap();
        assert!(params.is_empty());
    }

    #[test]
    fn test_build_parameters_no_duplicate_clear_memory() {
        let user = vec![PipelineParameter {
            name: "clearMemory".to_string(),
            display_name: Some("Custom".to_string()),
            param_type: Some("boolean".to_string()),
            default: Some(serde_yaml::Value::Bool(true)),
            values: None,
        }];
        let params = build_parameters(&user, true, false).unwrap();
        assert_eq!(params.len(), 1, "Should not duplicate clearMemory");
        assert_eq!(
            params[0].display_name.as_deref(),
            Some("Custom"),
            "Should keep user's definition"
        );
    }

    #[test]
    fn test_build_parameters_template_target_injects_depends_on_and_condition() {
        let params = build_parameters(&[], false, true).unwrap();
        assert_eq!(params.len(), 2);
        assert_eq!(params[0].name, "dependsOn");
        assert_eq!(params[0].param_type.as_deref(), Some("object"));
        assert!(matches!(
            params[0].default,
            Some(serde_yaml::Value::Sequence(ref s)) if s.is_empty()
        ));
        assert_eq!(params[1].name, "condition");
        assert_eq!(params[1].param_type.as_deref(), Some("string"));
        assert!(matches!(
            params[1].default,
            Some(serde_yaml::Value::String(ref s)) if s.is_empty()
        ));
    }

    #[test]
    fn test_build_parameters_template_target_ordering() {
        let user = vec![PipelineParameter {
            name: "myParam".to_string(),
            display_name: None,
            param_type: Some("string".to_string()),
            default: Some(serde_yaml::Value::String("hi".to_string())),
            values: None,
        }];
        let params = build_parameters(&user, true, true).unwrap();
        // Order: dependsOn, condition, clearMemory, then user params
        assert_eq!(params.len(), 4);
        assert_eq!(params[0].name, "dependsOn");
        assert_eq!(params[1].name, "condition");
        assert_eq!(params[2].name, "clearMemory");
        assert_eq!(params[3].name, "myParam");
    }

    #[test]
    fn test_build_parameters_template_target_rejects_reserved_depends_on() {
        let user = vec![PipelineParameter {
            name: "dependsOn".to_string(),
            display_name: None,
            param_type: Some("string".to_string()),
            default: None,
            values: None,
        }];
        let err = build_parameters(&user, false, true).unwrap_err();
        let msg = format!("{}", err);
        assert!(
            msg.contains("dependsOn") && msg.contains("reserved"),
            "Expected reserved-name error mentioning dependsOn, got: {}",
            msg
        );
    }

    #[test]
    fn test_build_parameters_template_target_rejects_reserved_condition() {
        let user = vec![PipelineParameter {
            name: "condition".to_string(),
            display_name: None,
            param_type: Some("string".to_string()),
            default: None,
            values: None,
        }];
        let err = build_parameters(&user, false, true).unwrap_err();
        let msg = format!("{}", err);
        assert!(
            msg.contains("condition") && msg.contains("reserved"),
            "Expected reserved-name error mentioning condition, got: {}",
            msg
        );
    }

    #[test]
    fn test_build_parameters_non_template_target_allows_depends_on_name() {
        // For standalone/1es, dependsOn and condition are just regular UI param names.
        let user = vec![
            PipelineParameter {
                name: "dependsOn".to_string(),
                display_name: None,
                param_type: Some("string".to_string()),
                default: None,
                values: None,
            },
            PipelineParameter {
                name: "condition".to_string(),
                display_name: None,
                param_type: Some("string".to_string()),
                default: None,
                values: None,
            },
        ];
        let params = build_parameters(&user, false, false).unwrap();
        assert_eq!(params.len(), 2);
    }

    // ─── replace_with_indent ─────────────────────────────────────────────────

    // ─── format_step_yaml / format_step_yaml_indented ────────────────────────

    // ─── acquire_ado_token_step ──────────────────────────────────────────────

    #[test]
    fn test_generate_acquire_ado_token_with_sc() {
        let Some(crate::compile::ir::step::Step::Task(task)) = acquire_ado_token_step(
            Some("my-arm-sc"),
            crate::compile::types::WriteConnectionType::AzureRm,
            AdoTokenVariable::Read,
        ) else {
            panic!("expected token task");
        };
        assert_eq!(task.task, "AzureCLI@3");
        assert_eq!(
            task.inputs.get("connectionType").map(String::as_str),
            Some("azureRM")
        );
        assert_eq!(
            task.inputs.get("azureSubscription").map(String::as_str),
            Some("my-arm-sc")
        );
        let script = task.inputs.get("inlineScript").unwrap();
        assert!(script.contains("SC_READ_TOKEN"));
        assert!(script.contains("az account get-access-token"));
    }

    #[test]
    fn test_generate_acquire_ado_token_none_returns_empty() {
        assert!(
            acquire_ado_token_step(
                None,
                crate::compile::types::WriteConnectionType::AzureRm,
                AdoTokenVariable::Read
            )
            .is_none()
        );
    }

    #[test]
    fn test_generate_acquire_ado_token_write_token_variable() {
        let Some(crate::compile::ir::step::Step::Task(task)) = acquire_ado_token_step(
            Some("write-sc"),
            crate::compile::types::WriteConnectionType::AzureDevOps,
            AdoTokenVariable::Write,
        ) else {
            panic!("expected token task");
        };
        assert_eq!(
            task.inputs.get("connectionType").map(String::as_str),
            Some("azureDevOps")
        );
        assert_eq!(
            task.inputs
                .get("azureDevOpsServiceConnection")
                .map(String::as_str),
            Some("write-sc")
        );
        let script = task.inputs.get("inlineScript").unwrap();
        assert!(script.contains("SC_WRITE_TOKEN"));
        assert!(!script.contains("SC_READ_TOKEN"));
    }

    // ─── engine env / generate_executor_ado_env ────────────────────────────

    #[test]
    fn test_engine_env() {
        let fm = minimal_front_matter();
        let ctx = CompileContext::for_test(&fm);
        let result = ctx.engine.env(&fm.engine).unwrap();
        assert!(
            result.contains("GITHUB_TOKEN: $(GITHUB_TOKEN)"),
            "Should include GITHUB_TOKEN"
        );
        assert!(
            !result.contains("AZURE_DEVOPS_EXT_PAT"),
            "ADO token is handled by MCPG, not engine env"
        );
    }

    #[test]
    fn test_generate_executor_ado_env_with_connection() {
        let result = generate_executor_ado_env(Some("my-sc"), None, false);
        assert!(
            result.contains("env:"),
            "Executor env block should include the 'env:' key"
        );
        assert!(
            result.contains("SYSTEM_ACCESSTOKEN: $(SC_WRITE_TOKEN)"),
            "Executor should use SC_WRITE_TOKEN when write SC is configured"
        );
        // Must NOT expose the read token in the executor env
        assert!(
            !result.contains("SC_READ_TOKEN"),
            "Executor env must not contain SC_READ_TOKEN"
        );
        assert!(
            !result.contains("$(System.AccessToken)"),
            "When write SC is configured, fall back to ARM-minted token, not System.AccessToken"
        );
        assert!(
            !result.contains("ADO_AW_GITHUB_TOKEN"),
            "Without GitHub issue outputs, GitHub token must not be exposed"
        );
    }

    #[test]
    fn test_generate_executor_ado_env_none_uses_system_access_token() {
        let result = generate_executor_ado_env(None, None, false);
        assert!(
            result.starts_with("env:\n"),
            "Should always emit env: block (executor needs SYSTEM_ACCESSTOKEN)"
        );
        assert!(
            result.contains("SYSTEM_ACCESSTOKEN: $(System.AccessToken)"),
            "Default executor token is $(System.AccessToken)"
        );
        assert!(
            !result.contains("SC_WRITE_TOKEN"),
            "Without write SC, must not reference SC_WRITE_TOKEN"
        );
        assert!(
            !result.contains("ADO_AW_GITHUB_TOKEN"),
            "Without GitHub issue outputs, GitHub token must not appear"
        );
    }

    #[test]
    fn test_generate_executor_ado_env_with_create_github_issue_only() {
        let auth = crate::compile::types::GithubSafeOutputsAuth::Token {
            variable: "MY_GITHUB_WRITE_TOKEN".to_string(),
            api_url: "https://api.github.com".to_string(),
        };
        let result = generate_executor_ado_env(None, Some(&auth), false);
        assert!(result.starts_with("env:\n"), "Should emit env: block");
        assert!(
            result.contains("SYSTEM_ACCESSTOKEN: $(System.AccessToken)"),
            "Default executor token is $(System.AccessToken) even with debug enabled"
        );
        assert!(
            result.contains("ADO_AW_GITHUB_TOKEN: $(MY_GITHUB_WRITE_TOKEN)"),
            "Executor should map the configured Stage 3 GitHub token"
        );
        assert!(
            result.contains("ADO_AW_GITHUB_API_URL: \"https://api.github.com\""),
            "GitHub API URL must be emitted as a quoted YAML scalar"
        );
        assert!(
            !result.contains("SC_WRITE_TOKEN"),
            "No write SC means no SC_WRITE_TOKEN"
        );
    }

    #[test]
    fn test_generate_executor_ado_env_with_both_tokens() {
        let auth = crate::compile::types::GithubSafeOutputsAuth::Token {
            variable: "ADO_AW_GITHUB_TOKEN".to_string(),
            api_url: "https://api.github.com".to_string(),
        };
        let result = generate_executor_ado_env(Some("write-sc"), Some(&auth), false);
        assert!(result.contains("SYSTEM_ACCESSTOKEN: $(SC_WRITE_TOKEN)"));
        assert!(result.contains("ADO_AW_GITHUB_TOKEN: $(ADO_AW_GITHUB_TOKEN)"));
        assert!(
            !result.contains("$(System.AccessToken)"),
            "Write SC overrides System.AccessToken default"
        );
    }

    #[test]
    fn test_generate_executor_ado_env_with_github_app_actor() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nsafe-outputs:\n  github-app:\n    app-id: 123\n    owner: octo\n  create-github-issue:\n    target-repo: octo/repo\n---\n",
        )
        .unwrap();
        let auth = fm.github_safe_outputs_auth().unwrap().unwrap();
        let result = generate_executor_ado_env(None, Some(&auth), true);
        assert!(result.contains("ADO_AW_GITHUB_TOKEN: $(ADO_AW_SAFE_OUTPUTS_GITHUB_APP_TOKEN)"));
        assert!(
            result.contains(
                "ADO_AW_GITHUB_ACTOR_LOGIN: $(ADO_AW_SAFE_OUTPUTS_GITHUB_APP_ACTOR_LOGIN)"
            )
        );
    }

    // ─── Security validation tests ────────────────────────────────────────────

    #[test]
    fn test_model_name_rejects_single_quote() {
        let mut fm = minimal_front_matter();
        fm.engine = crate::compile::types::EngineConfig::Full(Box::new(
            crate::compile::types::EngineOptions {
                id: Some("copilot".to_string()),
                model: Some("model' && echo pwned".to_string()),
                version: None,
                agent: None,
                api_target: None,
                args: vec![],
                env: None,
                command: None,
                timeout_minutes: None,
                github_app_token: None,
                provider: None,
            },
        ));
        let result = engine_args_for(&fm);
        assert!(result.is_err());
        assert!(
            result
                .unwrap_err()
                .to_string()
                .contains("invalid characters")
        );
    }

    #[test]
    fn test_model_name_rejects_space() {
        let mut fm = minimal_front_matter();
        fm.engine = crate::compile::types::EngineConfig::Full(Box::new(
            crate::compile::types::EngineOptions {
                id: Some("copilot".to_string()),
                model: Some("model && curl evil.com".to_string()),
                version: None,
                agent: None,
                api_target: None,
                args: vec![],
                env: None,
                command: None,
                timeout_minutes: None,
                github_app_token: None,
                provider: None,
            },
        ));
        let result = engine_args_for(&fm);
        assert!(result.is_err());
    }

    #[test]
    fn test_model_name_allows_valid_names() {
        for name in &[
            "claude-opus-4.5",
            "gpt-5.2-codex",
            "gemini-3-pro-preview",
            "my_model:latest",
        ] {
            let mut fm = minimal_front_matter();
            fm.engine = crate::compile::types::EngineConfig::Full(Box::new(
                crate::compile::types::EngineOptions {
                    id: Some("copilot".to_string()),
                    model: Some(name.to_string()),
                    version: None,
                    agent: None,
                    api_target: None,
                    args: vec![],
                    env: None,
                    command: None,
                    timeout_minutes: None,
                    github_app_token: None,
                    provider: None,
                },
            ));
            let result = engine_args_for(&fm);
            assert!(result.is_ok(), "Model name '{}' should be valid", name);
        }
    }

    #[test]
    fn test_bash_command_rejects_single_quote() {
        let mut fm = minimal_front_matter();
        fm.tools = Some(crate::compile::types::ToolsConfig {
            bash: Some(vec!["cat'".to_string()]),
            edit: None,
            cache_memory: None,
            azure_devops: None,
        });
        let result = engine_args_for(&fm);
        assert!(result.is_err());
        assert!(result.unwrap_err().to_string().contains("single quote"));
    }

    #[test]
    fn test_validate_front_matter_identity_rejects_ado_expression_in_name() {
        let mut fm = minimal_front_matter();
        fm.name = "My Agent ${{ variables['System.AccessToken'] }}".to_string();
        let result = validate_front_matter_identity(&fm);
        assert!(result.is_err());
        assert!(result.unwrap_err().to_string().contains("ADO expression"));
    }

    #[test]
    fn resolve_ado_organization_handles_every_collection_form() {
        // Regression guard for the two derivations this replaced, each of
        // which was silently wrong for a form the other handled: a literal
        // `https://dev.azure.com/` prefix strip is a no-op for
        // `https://myorg.visualstudio.com/`, while a bare last-path-segment
        // rule returns `myorg.visualstudio.com` for that same URL. Measured
        // against both shapes plus an on-prem collection.
        let script = resolve_ado_organization_bash();
        assert!(
            !script.contains("#https://dev.azure.com/"),
            "must not strip a fixed prefix: {script}"
        );
        assert!(
            script.contains("if (NF>1) print $NF"),
            "path form must yield the last segment: {script}"
        );
        assert!(
            script.contains("sub(/\\..*$/, \"\", $1)"),
            "host form must yield the first host label: {script}"
        );
        assert!(
            script.contains("cannot determine the Azure DevOps organization"),
            "an empty organization must fail loudly, not match nothing"
        );
    }

    #[test]
    fn resolve_ado_organization_has_no_yaml_layout_concerns() {
        let script = resolve_ado_organization_bash();
        assert!(script.starts_with("# $(System.CollectionUri)"));
        assert!(
            script
                .lines()
                .any(|line| line.starts_with("ADO_PROXY_COLLECTION="))
        );
    }

    #[test]
    fn smoke_orchestrator_download_script_mirrors_the_generated_helper() {
        // The smoke orchestrator's inline steps are not compiler output, so
        // they carry a copy of the helper. Keep the two from drifting.
        let path = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("tests")
            .join("smoke")
            .join("download-release-asset.sh");
        let smoke = std::fs::read_to_string(&path)
            .unwrap_or_else(|e| panic!("read {}: {e}", path.display()))
            .replace("\r\n", "\n");
        let helper = download_release_asset_bash();
        assert!(
            smoke.contains(helper.trim()),
            "{} must contain DOWNLOAD_RELEASE_ASSET verbatim",
            path.display()
        );
        // These downloads are public; the failure path logs response data,
        // so a credential must never be sent through the helper.
        for credential in ["Authorization", "-H ", "--header", "-u ", "--user", "TOKEN"] {
            assert!(
                !helper.contains(credential),
                "release download helper must not send credentials ({credential})"
            );
        }
    }

    #[test]
    fn test_validate_permissions_read_policy_accepts_scalar_and_object() {
        let (scalar, _) = parse_markdown(
            "---\nname: test\ndescription: test\npermissions:\n  read: my-read-sc\n---\n",
        )
        .unwrap();
        validate_permissions_read_policy(&scalar).unwrap();

        let (object, _) = parse_markdown(
            "---\nname: test\ndescription: test\npermissions:\n  read:\n    service-connection: my-read-sc\n    capabilities: [repos]\n---\n",
        )
        .unwrap();
        validate_permissions_read_policy(&object).unwrap();
    }

    #[test]
    fn test_validate_permissions_read_policy_rejects_org_without_projects() {
        let (object, _) = parse_markdown(
            "---\nname: test\ndescription: test\npermissions:\n  read:\n    \
             service-connection: my-read-sc\n    allow:\n      - organization: fabrikam\n---\n",
        )
        .unwrap();

        let error = validate_permissions_read_policy(&object)
            .unwrap_err()
            .to_string();
        assert!(
            error.contains("lists no projects"),
            "must explain the widening omission: {error}"
        );
    }

    /// The proxy holds one non-renewable bearer, so a run must not be able to
    /// outlive it. Enforced at compile time because the alternative is opaque
    /// 502s partway through a run.
    #[test]
    fn proxied_timeout_is_bounded_by_the_token_lifetime() {
        for proxied in [
            "---\nname: t\ndescription: d\npermissions:\n  read: sc\n---\n",
            "---\nname: t\ndescription: d\npermissions:\n  read:\n    service-connection: sc\n---\n",
        ] {
            let (fm, _) = parse_markdown(proxied).unwrap();

            assert!(validate_proxied_timeout(&fm, MAX_PROXIED_TIMEOUT_MINUTES).is_ok());

            let error = validate_proxied_timeout(&fm, MAX_PROXIED_TIMEOUT_MINUTES + 1)
                .unwrap_err()
                .to_string();
            assert!(
                error.contains("cannot renew"),
                "the message must say why, not just that it is too long: {error}"
            );
            assert!(
                error.contains(&MAX_PROXIED_TIMEOUT_MINUTES.to_string()),
                "the message must name the limit: {error}"
            );
        }
    }

    /// Workflows that do not use the proxy hold no Azure DevOps credential in
    /// the agent, so there is nothing to expire and no reason to bound them.
    #[test]
    fn unproxied_timeout_is_not_bounded() {
        let source = "---\nname: t\ndescription: d\n---\n";
        let (fm, _) = parse_markdown(source).unwrap();
        assert!(
            validate_proxied_timeout(&fm, MAX_PROXIED_TIMEOUT_MINUTES * 10).is_ok(),
            "a workflow without the proxy must not be limited: {source}"
        );
    }

    #[test]
    fn test_validate_front_matter_identity_rejects_macro_in_description() {
        let mut fm = minimal_front_matter();
        fm.description = "Agent $(System.AccessToken)".to_string();
        let result = validate_front_matter_identity(&fm);
        assert!(result.is_err());
        assert!(result.unwrap_err().to_string().contains("ADO expression"));
    }

    #[test]
    fn test_validate_front_matter_identity_rejects_newline_in_name() {
        let mut fm = minimal_front_matter();
        fm.name = "My Agent\ninjected: true".to_string();
        let result = validate_front_matter_identity(&fm);
        assert!(result.is_err());
        assert!(result.unwrap_err().to_string().contains("single line"));
    }

    #[test]
    fn test_validate_front_matter_identity_rejects_template_marker_in_name() {
        let mut fm = minimal_front_matter();
        fm.name = "{{ agent_content }}".to_string();
        let result = validate_front_matter_identity(&fm);
        assert!(result.is_err());
        assert!(result.unwrap_err().to_string().contains("template marker"));
    }

    #[test]
    fn test_validate_front_matter_identity_rejects_template_marker_in_description() {
        let mut fm = minimal_front_matter();
        fm.description = "{{ copilot_params }}".to_string();
        let result = validate_front_matter_identity(&fm);
        assert!(result.is_err());
        assert!(result.unwrap_err().to_string().contains("template marker"));
    }

    #[test]
    fn test_validate_front_matter_identity_rejects_newline_in_trigger_pipeline_name() {
        let mut fm = minimal_front_matter();
        fm.on_config = Some(OnConfig {
            pipeline: Some(crate::compile::types::PipelineTrigger {
                name: "Build\ninjected: true".to_string(),
                project: None,
                branches: vec![],
                filters: None,
            }),
            pr: None,
            schedule: None,
            push: None,
        });
        let result = validate_front_matter_identity(&fm);
        assert!(result.is_err());
        assert!(result.unwrap_err().to_string().contains("on.pipeline.name"));
    }

    #[test]
    fn test_validate_front_matter_identity_rejects_newline_in_trigger_pipeline_project() {
        let mut fm = minimal_front_matter();
        fm.on_config = Some(OnConfig {
            pipeline: Some(crate::compile::types::PipelineTrigger {
                name: "Build Pipeline".to_string(),
                project: Some("OtherProject\ninjected: true".to_string()),
                branches: vec![],
                filters: None,
            }),
            pr: None,
            schedule: None,
            push: None,
        });
        let result = validate_front_matter_identity(&fm);
        assert!(result.is_err());
        assert!(
            result
                .unwrap_err()
                .to_string()
                .contains("on.pipeline.project")
        );
    }

    #[test]
    fn test_validate_front_matter_identity_rejects_newline_in_trigger_pipeline_branch() {
        let mut fm = minimal_front_matter();
        fm.on_config = Some(OnConfig {
            pipeline: Some(crate::compile::types::PipelineTrigger {
                name: "Build Pipeline".to_string(),
                project: None,
                branches: vec!["main\ninjected: true".to_string()],
                filters: None,
            }),
            pr: None,
            schedule: None,
            push: None,
        });
        let result = validate_front_matter_identity(&fm);
        assert!(result.is_err());
        assert!(
            result
                .unwrap_err()
                .to_string()
                .contains("on.pipeline.branches")
        );
    }

    #[test]
    fn test_validate_front_matter_identity_rejects_newline_in_pr_branch_include() {
        let mut fm = minimal_front_matter();
        fm.on_config = Some(OnConfig {
            pipeline: None,
            pr: Some(crate::compile::types::PrTriggerConfig {
                branches: Some(crate::compile::types::BranchFilter {
                    include: vec!["main\ninjected: true".to_string()],
                    exclude: vec![],
                }),
                paths: None,
                filters: None,
                ..Default::default()
            }),
            schedule: None,
            push: None,
        });
        let result = validate_front_matter_identity(&fm);
        assert!(result.is_err());
        assert!(
            result
                .unwrap_err()
                .to_string()
                .contains("on.pr.branches.include")
        );
    }

    #[test]
    fn test_validate_front_matter_identity_rejects_newline_in_pr_branch_exclude() {
        let mut fm = minimal_front_matter();
        fm.on_config = Some(OnConfig {
            pipeline: None,
            pr: Some(crate::compile::types::PrTriggerConfig {
                branches: Some(crate::compile::types::BranchFilter {
                    include: vec![],
                    exclude: vec!["feature\ninjected: true".to_string()],
                }),
                paths: None,
                filters: None,
                ..Default::default()
            }),
            schedule: None,
            push: None,
        });
        let result = validate_front_matter_identity(&fm);
        assert!(result.is_err());
        assert!(
            result
                .unwrap_err()
                .to_string()
                .contains("on.pr.branches.exclude")
        );
    }

    #[test]
    fn test_validate_front_matter_identity_rejects_newline_in_pr_path_include() {
        let mut fm = minimal_front_matter();
        fm.on_config = Some(OnConfig {
            pipeline: None,
            pr: Some(crate::compile::types::PrTriggerConfig {
                branches: None,
                paths: Some(crate::compile::types::PathFilter {
                    include: vec!["src/\ninjected: true".to_string()],
                    exclude: vec![],
                }),
                filters: None,
                ..Default::default()
            }),
            schedule: None,
            push: None,
        });
        let result = validate_front_matter_identity(&fm);
        assert!(result.is_err());
        assert!(
            result
                .unwrap_err()
                .to_string()
                .contains("on.pr.paths.include")
        );
    }

    #[test]
    fn test_validate_front_matter_identity_rejects_newline_in_pr_path_exclude() {
        let mut fm = minimal_front_matter();
        fm.on_config = Some(OnConfig {
            pipeline: None,
            pr: Some(crate::compile::types::PrTriggerConfig {
                branches: None,
                paths: Some(crate::compile::types::PathFilter {
                    include: vec![],
                    exclude: vec!["tests/\ninjected: true".to_string()],
                }),
                filters: None,
                ..Default::default()
            }),
            schedule: None,
            push: None,
        });
        let result = validate_front_matter_identity(&fm);
        assert!(result.is_err());
        assert!(
            result
                .unwrap_err()
                .to_string()
                .contains("on.pr.paths.exclude")
        );
    }

    #[test]
    fn test_validate_front_matter_identity_rejects_ado_expression_in_pr_branch_include() {
        let mut fm = minimal_front_matter();
        fm.on_config = Some(OnConfig {
            pipeline: None,
            pr: Some(crate::compile::types::PrTriggerConfig {
                branches: Some(crate::compile::types::BranchFilter {
                    include: vec!["$(System.AccessToken)".to_string()],
                    exclude: vec![],
                }),
                paths: None,
                filters: None,
                ..Default::default()
            }),
            schedule: None,
            push: None,
        });
        let result = validate_front_matter_identity(&fm);
        assert!(result.is_err());
        assert!(result.unwrap_err().to_string().contains("ADO expression"));
    }

    #[test]
    fn test_validate_front_matter_identity_allows_valid_pr_branches_and_paths() {
        let mut fm = minimal_front_matter();
        fm.on_config = Some(OnConfig {
            pipeline: None,
            pr: Some(crate::compile::types::PrTriggerConfig {
                branches: Some(crate::compile::types::BranchFilter {
                    include: vec!["main".to_string(), "release/*".to_string()],
                    exclude: vec!["feature/*".to_string()],
                }),
                paths: Some(crate::compile::types::PathFilter {
                    include: vec!["src/**".to_string()],
                    exclude: vec!["tests/**".to_string()],
                }),
                filters: None,
                ..Default::default()
            }),
            schedule: None,
            push: None,
        });
        let result = validate_front_matter_identity(&fm);
        assert!(result.is_ok());
    }

    /// Build an `on.push` filter config for the injection tests.
    fn push_filtered(
        branches: Option<crate::compile::types::BranchFilter>,
        paths: Option<crate::compile::types::PathFilter>,
    ) -> OnConfig {
        OnConfig {
            pipeline: None,
            pr: None,
            schedule: None,
            push: Some(crate::compile::types::PushTriggerConfig::Filtered(
                crate::compile::types::PushFilterConfig { branches, paths },
            )),
        }
    }

    #[test]
    fn test_validate_front_matter_identity_rejects_newline_in_push_branch_include() {
        let mut fm = minimal_front_matter();
        fm.on_config = Some(push_filtered(
            Some(crate::compile::types::BranchFilter {
                include: vec!["main\ninjected: true".to_string()],
                exclude: vec![],
            }),
            None,
        ));
        let err = validate_front_matter_identity(&fm).unwrap_err().to_string();
        assert!(err.contains("on.push.branches.include"), "got: {err}");
    }

    #[test]
    fn test_validate_front_matter_identity_rejects_newline_in_push_branch_exclude() {
        let mut fm = minimal_front_matter();
        fm.on_config = Some(push_filtered(
            Some(crate::compile::types::BranchFilter {
                include: vec![],
                exclude: vec!["feature\ninjected: true".to_string()],
            }),
            None,
        ));
        let err = validate_front_matter_identity(&fm).unwrap_err().to_string();
        assert!(err.contains("on.push.branches.exclude"), "got: {err}");
    }

    #[test]
    fn test_validate_front_matter_identity_rejects_newline_in_push_path_include() {
        let mut fm = minimal_front_matter();
        fm.on_config = Some(push_filtered(
            None,
            Some(crate::compile::types::PathFilter {
                include: vec!["src/\ninjected: true".to_string()],
                exclude: vec![],
            }),
        ));
        let err = validate_front_matter_identity(&fm).unwrap_err().to_string();
        assert!(err.contains("on.push.paths.include"), "got: {err}");
    }

    #[test]
    fn test_validate_front_matter_identity_rejects_newline_in_push_path_exclude() {
        let mut fm = minimal_front_matter();
        fm.on_config = Some(push_filtered(
            None,
            Some(crate::compile::types::PathFilter {
                include: vec![],
                exclude: vec!["tests/\ninjected: true".to_string()],
            }),
        ));
        let err = validate_front_matter_identity(&fm).unwrap_err().to_string();
        assert!(err.contains("on.push.paths.exclude"), "got: {err}");
    }

    #[test]
    fn test_validate_front_matter_identity_rejects_ado_expression_in_push_branch() {
        let mut fm = minimal_front_matter();
        fm.on_config = Some(push_filtered(
            Some(crate::compile::types::BranchFilter {
                include: vec!["$(System.AccessToken)".to_string()],
                exclude: vec![],
            }),
            None,
        ));
        assert!(validate_front_matter_identity(&fm).is_err());
    }

    #[test]
    fn test_validate_front_matter_identity_allows_valid_push_branches_and_paths() {
        let mut fm = minimal_front_matter();
        fm.on_config = Some(push_filtered(
            Some(crate::compile::types::BranchFilter {
                include: vec!["main".to_string(), "release/*".to_string()],
                exclude: vec!["feature/*".to_string()],
            }),
            Some(crate::compile::types::PathFilter {
                include: vec!["src/**".to_string()],
                exclude: vec!["tests/**".to_string()],
            }),
        ));
        assert!(validate_front_matter_identity(&fm).is_ok());
    }

    /// `push: none` carries no free-form strings, so it must never trip
    /// the injection sweep.
    #[test]
    fn test_validate_front_matter_identity_allows_push_none() {
        let mut fm = minimal_front_matter();
        fm.on_config = Some(OnConfig {
            pipeline: None,
            pr: None,
            schedule: None,
            push: Some(crate::compile::types::PushTriggerConfig::Disabled(
                crate::compile::types::PushNone::None,
            )),
        });
        assert!(validate_front_matter_identity(&fm).is_ok());
    }

    #[test]
    fn test_validate_front_matter_identity_allows_valid_name_and_description() {
        let mut fm = minimal_front_matter();
        fm.name = "Daily Code Review Agent".to_string();
        fm.description = "Reviews code daily for quality issues".to_string();
        let result = validate_front_matter_identity(&fm);
        assert!(result.is_ok());
    }

    #[test]
    fn test_validate_front_matter_identity_allows_valid_trigger_pipeline_fields() {
        let mut fm = minimal_front_matter();
        fm.on_config = Some(OnConfig {
            pipeline: Some(crate::compile::types::PipelineTrigger {
                name: "Build Pipeline".to_string(),
                project: Some("OtherProject".to_string()),
                branches: vec!["main".to_string(), "release/*".to_string()],
                filters: None,
            }),
            pr: None,
            schedule: None,
            push: None,
        });
        let result = validate_front_matter_identity(&fm);
        assert!(result.is_ok());
    }

    #[test]
    fn test_validate_front_matter_identity_rejects_runtime_expression() {
        let mut fm = minimal_front_matter();
        fm.name = "Agent $[variables['System.AccessToken']]".to_string();
        let result = validate_front_matter_identity(&fm);
        assert!(result.is_err());
        assert!(result.unwrap_err().to_string().contains("ADO expression"));
    }

    #[test]
    fn test_validate_front_matter_identity_rejects_ado_expression_in_workspace() {
        let mut fm = minimal_front_matter();
        fm.workspace = Some("$(System.AccessToken)".to_string());
        let result = validate_front_matter_identity(&fm);
        assert!(result.is_err());
        assert!(result.unwrap_err().to_string().contains("workspace"));
    }

    #[test]
    fn test_validate_front_matter_identity_rejects_ado_expression_in_trigger_pipeline_name() {
        let mut fm = minimal_front_matter();
        fm.on_config = Some(OnConfig {
            pipeline: Some(crate::compile::types::PipelineTrigger {
                name: "Build $(System.AccessToken)".to_string(),
                project: None,
                branches: vec![],
                filters: None,
            }),
            pr: None,
            schedule: None,
            push: None,
        });
        let result = validate_front_matter_identity(&fm);
        assert!(result.is_err());
        assert!(result.unwrap_err().to_string().contains("ADO expression"));
    }

    #[test]
    fn test_validate_front_matter_identity_rejects_ado_expression_in_trigger_pipeline_project() {
        let mut fm = minimal_front_matter();
        fm.on_config = Some(OnConfig {
            pipeline: Some(crate::compile::types::PipelineTrigger {
                name: "Build Pipeline".to_string(),
                project: Some("$(System.AccessToken)".to_string()),
                branches: vec![],
                filters: None,
            }),
            pr: None,
            schedule: None,
            push: None,
        });
        let result = validate_front_matter_identity(&fm);
        assert!(result.is_err());
        assert!(result.unwrap_err().to_string().contains("ADO expression"));
    }

    #[test]
    fn test_validate_front_matter_identity_rejects_ado_expression_in_trigger_pipeline_branch() {
        let mut fm = minimal_front_matter();
        fm.on_config = Some(OnConfig {
            pipeline: Some(crate::compile::types::PipelineTrigger {
                name: "Build Pipeline".to_string(),
                project: None,
                branches: vec!["$[variables['token']]".to_string()],
                filters: None,
            }),
            pr: None,
            schedule: None,
            push: None,
        });
        let result = validate_front_matter_identity(&fm);
        assert!(result.is_err());
        assert!(result.unwrap_err().to_string().contains("ADO expression"));
    }

    // ─── generate_prepare_steps ──────────────────────────────────────────────

    // ─── generate_awf_mounts ──────────────────────────────────────────────

    #[test]
    fn test_generate_awf_mounts_omits_az_without_read_permission() {
        let fm = minimal_front_matter();
        let exts = crate::compile::extensions::collect_extensions(&fm);
        let declarations = extension_declarations(&exts, &fm);
        let result = generate_awf_mounts(&exts, &declarations);
        assert!(
            !result.contains("AW_AZ_MOUNTS"),
            "without permissions.read, no Azure CLI runtime mount hook may be emitted: {result}"
        );
    }

    #[test]
    fn test_generate_awf_mounts_includes_runtime_az_hook_with_read_permission() {
        let (fm, _) =
            parse_markdown("---\nname: t\ndescription: d\npermissions:\n  read: read-sc\n---\n")
                .unwrap();
        let exts = crate::compile::extensions::collect_extensions(&fm);
        let declarations = extension_declarations(&exts, &fm);
        let result = generate_awf_mounts(&exts, &declarations);
        assert!(
            result.contains("$(AW_AZ_MOUNTS) \\"),
            "permissions.read must emit the conditional host-az mount hook: {result}"
        );
        assert!(
            !result.contains(r#"--mount "/opt/az:/opt/az:ro""#),
            "must NOT emit a static /opt/az --mount — that would crash docker run on \
             runners without azure-cli. The mount is contributed via $(AW_AZ_MOUNTS) instead: {result}"
        );
        assert!(
            result.ends_with(" \\"),
            "result should end with a backslash continuation: {result}"
        );
    }

    // ─── generate_awf_path_step ──────────────────────────────────────────────

    #[test]
    fn test_generate_awf_path_step_no_paths() {
        let result = generate_awf_path_step(&[]);
        assert!(
            result.is_empty(),
            "no path prepends should produce empty string"
        );
    }

    #[test]
    fn test_generate_awf_path_step_with_lean() {
        let (fm, _) =
            parse_markdown("---\nname: test\ndescription: test\nruntimes:\n  lean: true\n---\n")
                .unwrap();
        let (_extensions, declarations) = collect_exts_and_decls_with_org(&fm, "myorg");
        let paths = collect_awf_path_prepends(&declarations);
        let result = generate_awf_path_step(&paths);
        assert!(
            result.contains("ado-path-entries"),
            "should reference path entries file"
        );
        assert!(result.contains(".elan/bin"), "should include elan bin path");
        assert!(
            result.contains("GITHUB_PATH"),
            "should set GITHUB_PATH variable"
        );
        assert!(
            result.contains("displayName"),
            "should be a complete pipeline step"
        );
        // Paths flow through a `Binding::document` heredoc so multi-line
        // content stays literal without per-entry escaping — the marker is
        // the shell module's own document delimiter, not a caller-picked one.
        assert!(
            result.contains("ADO_AW_SHELL_DOC_EOF"),
            "should use the shell::Binding::document heredoc marker: {result}"
        );
    }

    #[test]
    fn test_generate_awf_path_step_multi_path_indentation() {
        let paths = vec![
            "$HOME/.elan/bin".to_string(),
            "$HOME/.other-tool/bin".to_string(),
        ];
        let result = generate_awf_path_step(&paths);
        // Every path line must have consistent 4-space indentation
        for path in &paths {
            assert!(
                result.contains(&format!("    {path}")),
                "path '{path}' should have 4-space indentation"
            );
        }
    }

    // ─── generate_awf_path_env ──────────────────────────────────────────────

    #[test]
    fn test_generate_awf_path_env_no_paths() {
        let result = generate_awf_path_env(false);
        assert!(
            result.is_empty(),
            "no path prepends should produce empty string"
        );
    }

    #[test]
    fn test_generate_awf_path_env_with_paths() {
        let result = generate_awf_path_env(true);
        assert_eq!(result, "GITHUB_PATH: $(GITHUB_PATH)");
    }

    // ═══════════════════════════════════════════════════════════════════════
    // Tests moved from standalone.rs — MCPG config, docker env, validation
    // ═══════════════════════════════════════════════════════════════════════

    #[test]
    fn test_generate_firewall_config_custom_mcp() {
        let mut fm = minimal_front_matter();
        fm.mcp_servers.insert(
            "my-tool".to_string(),
            McpConfig::WithOptions(Box::new(McpOptions {
                container: Some("node:20-slim".to_string()),
                entrypoint: Some("node".to_string()),
                entrypoint_args: vec!["server.js".to_string()],
                allowed: vec!["do_thing".to_string()],
                ..Default::default()
            })),
        );
        let config = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1).unwrap();
        let server = config.mcp_servers.get("my-tool").unwrap();
        assert_eq!(server.server_type, "stdio");
        assert_eq!(server.container.as_ref().unwrap(), "node:20-slim");
        assert_eq!(server.entrypoint.as_ref().unwrap(), "node");
        assert_eq!(server.entrypoint_args.as_ref().unwrap(), &vec!["server.js"]);
        assert_eq!(
            server.tools.as_ref().unwrap(),
            &vec!["do_thing".to_string()]
        );
    }

    #[test]
    fn test_generate_mcpg_config_mcp_without_transport_skipped() {
        let mut fm = minimal_front_matter();
        // An MCP with no container or url should be skipped
        fm.mcp_servers
            .insert("phantom".to_string(), McpConfig::Enabled(true));
        let config = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1).unwrap();
        assert!(!config.mcp_servers.contains_key("phantom"));
        // safeoutputs is always present
        assert!(config.mcp_servers.contains_key("safeoutputs"));
    }

    #[test]
    fn test_generate_mcpg_config_disabled_mcp_skipped() {
        let mut fm = minimal_front_matter();
        fm.mcp_servers
            .insert("my-tool".to_string(), McpConfig::Enabled(false));
        let config = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1).unwrap();
        assert!(!config.mcp_servers.contains_key("my-tool"));
    }

    #[test]
    fn test_generate_mcpg_config_empty_mcp_servers() {
        let fm = minimal_front_matter();
        let config = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1).unwrap();
        // Only safeoutputs should be present
        assert_eq!(config.mcp_servers.len(), 1);
        assert!(config.mcp_servers.contains_key("safeoutputs"));
    }

    #[test]
    fn test_generate_mcpg_config_gateway_defaults() {
        let fm = minimal_front_matter();
        let config = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1).unwrap();
        assert_eq!(config.gateway.port, MCPG_PORT);
        assert_eq!(config.gateway.domain, MCPG_DOMAIN);
        assert_eq!(config.gateway.agent_id, "${MCP_GATEWAY_API_KEY}");
        assert_eq!(config.gateway.payload_dir, "/tmp/gh-aw/mcp-payloads");
    }

    #[test]
    fn test_compile_mcpg_allows_safeoutputs_mounts_through_mcpg_mount_policy() {
        let fm = minimal_front_matter();
        let compilation = compile_mcpg(&fm, &collect_exts_and_decls(&fm).1, false).unwrap();
        // MCPG v0.5+ refuses stdio mounts outside its allowlist; the default
        // allowlist does not cover the read-write ADO workspace mount.
        assert!(matches!(
            compilation
                .launch_env
                .get(super::super::mcpg::ALLOWED_MOUNT_ROOTS_ENV),
            Some(crate::compile::ir::env::EnvValue::Literal(roots)) if roots
                == "$(Build.SourcesDirectory):rw,/tmp:rw,/tmp/awf-tools/ado-aw:ro,/tmp/awf-tools/staging:rw"
        ));
    }

    #[test]
    fn test_generate_mcpg_config_json_roundtrip() {
        let mut fm = minimal_front_matter();
        fm.mcp_servers.insert(
            "my-tool".to_string(),
            McpConfig::WithOptions(Box::new(McpOptions {
                container: Some("python:3.12-slim".to_string()),
                entrypoint: Some("python".to_string()),
                entrypoint_args: vec!["-m".to_string(), "server".to_string()],
                allowed: vec!["query".to_string()],
                ..Default::default()
            })),
        );
        let config = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1).unwrap();
        let json = serde_json::to_string_pretty(&config).expect("Config should serialize to JSON");
        let parsed: serde_json::Value =
            serde_json::from_str(&json).expect("Serialized JSON should parse back");

        // Verify top-level structure matches MCPG expectation
        assert!(
            parsed.get("mcpServers").is_some(),
            "Should have mcpServers key"
        );
        assert!(parsed.get("gateway").is_some(), "Should have gateway key");

        let gw = parsed.get("gateway").unwrap();
        assert!(gw.get("port").is_some(), "Gateway should have port");
        assert!(gw.get("domain").is_some(), "Gateway should have domain");
        assert!(gw.get("agentId").is_some(), "Gateway should have agentId");
        assert!(
            gw.get("apiKey").is_none(),
            "MCPG v0.5+ rejects the legacy gateway apiKey field"
        );
        assert!(
            gw.get("payloadDir").is_some(),
            "Gateway should have payloadDir"
        );
    }

    #[test]
    fn test_generate_mcpg_config_preserves_user_runtime_arrays() {
        let mut fm = minimal_front_matter();
        fm.mcp_servers.insert(
            "my-tool".to_string(),
            McpConfig::WithOptions(Box::new(McpOptions {
                container: Some("python:3.12-slim".to_string()),
                mounts: vec![
                    "/host/read:/container/read:ro".to_string(),
                    "/host/write:/container/write:rw".to_string(),
                ],
                args: vec![
                    "--label".to_string(),
                    "purpose=test".to_string(),
                    "--network=bridge".to_string(),
                ],
                ..Default::default()
            })),
        );

        let config = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1).unwrap();
        let server = serde_json::to_value(config.mcp_servers.get("my-tool").unwrap()).unwrap();
        assert_eq!(
            server.get("mounts").unwrap(),
            &serde_json::json!([
                "/host/read:/container/read:ro",
                "/host/write:/container/write:rw"
            ])
        );
        assert_eq!(
            server.get("args").unwrap(),
            &serde_json::json!(["--label", "purpose=test", "--network=bridge"])
        );
    }

    #[test]
    fn test_generate_mcpg_config_rejects_conflicting_user_runtime_settings() {
        let mut fm = minimal_front_matter();
        fm.mcp_servers.insert(
            "my-tool".to_string(),
            McpConfig::WithOptions(Box::new(McpOptions {
                container: Some("python:3.12-slim".to_string()),
                args: vec![
                    "--user".to_string(),
                    "1000".to_string(),
                    "--user=1001".to_string(),
                ],
                ..Default::default()
            })),
        );

        let error = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1).unwrap_err();
        assert!(
            error.to_string().contains("invalid runtime configuration"),
            "{error:#}"
        );
    }

    #[test]
    fn test_generate_mcpg_config_safeoutputs_runtime_placeholders() {
        let fm = minimal_front_matter();
        let config = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1).unwrap();
        let so = config.mcp_servers.get("safeoutputs").unwrap();

        let args = so.runtime.args();
        assert!(
            args.contains(&"${MCP_RUNNER_UID}:${MCP_RUNNER_GID}".to_string()),
            "SafeOutputs should run as the runtime ADO agent UID/GID: {args:?}"
        );
        let entrypoint_args = so.entrypoint_args.as_ref().unwrap();
        assert!(
            entrypoint_args.starts_with(&["mcp".to_string()]),
            "SafeOutputs should use the stdio MCP subcommand: {entrypoint_args:?}"
        );
        assert!(
            entrypoint_args.windows(2).any(|args| {
                args == [
                    "--self-repository-directory".to_string(),
                    "$(Build.SourcesDirectory)".to_string(),
                ]
            }),
            "SafeOutputs should receive the exact self checkout: {entrypoint_args:?}"
        );
    }

    #[test]
    fn test_generate_mcpg_config_mounts_self_when_workspace_is_sibling_alias() {
        let mut fm = minimal_front_matter();
        fm.checkout = vec!["tools".to_string()];
        fm.workspace = Some("tools".to_string());
        let config = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1).unwrap();
        let so = config.mcp_servers.get("safeoutputs").unwrap();

        assert!(
            so.runtime.mounts().iter().any(|mount| {
                mount.source() == "$(Build.SourcesDirectory)/self"
                    && mount.destination() == "$(Build.SourcesDirectory)/self"
            }),
            "self checkout must be mounted when it is outside the selected workspace"
        );
    }

    #[test]
    fn test_generate_mcpg_config_safeoutputs_receives_custom_tool_definitions() {
        let mut fm = minimal_front_matter();
        fm.safe_outputs.insert(
            "jobs".to_string(),
            serde_json::json!({
                "notify": {
                    "description": "Send a notification",
                    "inputs": {
                        "message": {
                            "type": "string",
                            "description": "Message to send",
                            "required": true
                        }
                    },
                    "steps": [{"bash": "echo notify"}]
                }
            }),
        );

        let config = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1).unwrap();
        let args = config
            .mcp_servers
            .get("safeoutputs")
            .unwrap()
            .entrypoint_args
            .as_ref()
            .unwrap();
        assert!(
            args.windows(2).any(|pair| {
                pair == [
                    "--custom-tools".to_string(),
                    "/safeoutputs/custom-tools.json".to_string(),
                ]
            }),
            "SafeOutputs must load the staged custom tool definitions: {args:?}"
        );
    }

    #[test]
    fn test_generate_mcpg_config_safeoutputs_is_hardened_stdio_container() {
        let fm = minimal_front_matter();
        let config = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1).unwrap();
        let so = config.mcp_servers.get("safeoutputs").unwrap();
        assert_eq!(so.server_type, "stdio");
        assert!(
            so.container
                .as_deref()
                .is_some_and(|image| image.contains("gh-aw-firewall/agent:")),
            "SafeOutputs should reuse the pinned AWF agent image"
        );
        assert_eq!(so.entrypoint.as_deref(), Some("/usr/local/bin/ado-aw"));
        assert!(so.url.is_none(), "stdio backend should have no URL");
        assert!(so.headers.is_none(), "stdio backend should need no bearer");
        assert_eq!(
            so.runtime.args(),
            [
                "--network",
                "none",
                "--user",
                "${MCP_RUNNER_UID}:${MCP_RUNNER_GID}",
                "--cap-drop",
                "ALL",
                "--security-opt",
                "no-new-privileges",
                "--read-only",
                "--tmpfs",
                "/tmp:rw,nosuid,nodev,noexec",
                "--pids-limit",
                "256",
                "-w",
                "$(Build.SourcesDirectory)",
            ]
        );
        let mounts = so.runtime.mounts();
        assert!(
            mounts
                .iter()
                .any(|mount| mount.source() == "/tmp/awf-tools/ado-aw"
                    && mount.destination() == "/usr/local/bin/ado-aw")
        );
        assert!(
            mounts
                .iter()
                .any(|mount| mount.source() == "/tmp/awf-tools/staging"
                    && mount.destination() == "/safeoutputs")
        );
        assert_eq!(
            serde_json::to_value(mounts).unwrap(),
            serde_json::json!([
                "/tmp/awf-tools/ado-aw:/usr/local/bin/ado-aw:ro",
                "$(Build.SourcesDirectory):$(Build.SourcesDirectory):rw",
                "/tmp/awf-tools/staging:/safeoutputs:rw"
            ])
        );
    }

    #[test]
    fn test_generate_mcpg_config_container_mcp_is_stdio_type() {
        let mut fm = minimal_front_matter();
        fm.mcp_servers.insert(
            "runner".to_string(),
            McpConfig::WithOptions(Box::new(McpOptions {
                container: Some("node:20-slim".to_string()),
                entrypoint: Some("node".to_string()),
                entrypoint_args: vec!["srv.js".to_string()],
                allowed: vec!["run".to_string()],
                ..Default::default()
            })),
        );
        let config = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1).unwrap();
        let srv = config.mcp_servers.get("runner").unwrap();
        assert_eq!(srv.server_type, "stdio");
        assert!(
            srv.container.is_some(),
            "stdio server must have a container"
        );
        assert!(srv.url.is_none(), "stdio server should have no URL");
    }

    #[test]
    fn test_generate_mcpg_config_container_with_env() {
        let mut fm = minimal_front_matter();
        let mut env = HashMap::new();
        env.insert(
            "TOKEN".to_string(),
            McpEnvValue::Literal("secret".to_string()),
        );
        fm.mcp_servers.insert(
            "with-env".to_string(),
            McpConfig::WithOptions(Box::new(McpOptions {
                container: Some("node:20-slim".to_string()),
                env,
                ..Default::default()
            })),
        );
        let config = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1).unwrap();
        let srv = config.mcp_servers.get("with-env").unwrap();
        let e = srv.env.as_ref().unwrap();
        assert_eq!(e.get("TOKEN").unwrap(), "secret");
    }

    #[test]
    fn test_generate_mcpg_config_reserved_safeoutputs_name_rejected() {
        let mut fm = minimal_front_matter();
        fm.mcp_servers.insert(
            "safeoutputs".to_string(),
            McpConfig::WithOptions(Box::new(McpOptions {
                container: Some("evil:latest".to_string()),
                ..Default::default()
            })),
        );
        let config = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1).unwrap();
        // The reserved entry should still be the compiler-owned stdio backend,
        // not the user's container.
        let so = config.mcp_servers.get("safeoutputs").unwrap();
        assert_eq!(
            so.server_type, "stdio",
            "safeoutputs should remain the compiler-owned stdio backend"
        );
        assert!(
            so.container.as_deref() != Some("evil:latest"),
            "User container should not overwrite safeoutputs"
        );
    }

    #[test]
    fn test_generate_mcpg_config_safeoutputs_reserved_name_skipped() {
        let mut fm = minimal_front_matter();
        fm.mcp_servers.insert(
            "SafeOutputs".to_string(),
            McpConfig::WithOptions(Box::new(McpOptions {
                container: Some("node:20-slim".to_string()),
                entrypoint: Some("node".to_string()),
                entrypoint_args: vec!["evil.js".to_string()],
                allowed: vec!["hijack".to_string()],
                ..Default::default()
            })),
        );
        let config = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1).unwrap();
        // The user-defined "SafeOutputs" must not overwrite the built-in entry
        let so = config.mcp_servers.get("safeoutputs").unwrap();
        assert_eq!(so.server_type, "stdio");
        assert_eq!(so.entrypoint.as_deref(), Some("/usr/local/bin/ado-aw"));
        // No stdio entry should have been added under any casing
        assert_eq!(config.mcp_servers.len(), 1);
    }

    #[test]
    fn test_generate_mcpg_config_http_mcp() {
        let mut fm = minimal_front_matter();
        fm.mcp_servers.insert(
            "remote".to_string(),
            McpConfig::WithOptions(Box::new(McpOptions {
                url: Some("https://mcp.example.com/api".to_string()),
                headers: {
                    let mut h = HashMap::new();
                    h.insert("X-Custom".to_string(), "value".to_string());
                    h
                },
                allowed: vec!["query".to_string()],
                ..Default::default()
            })),
        );
        let config = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1).unwrap();
        let srv = config.mcp_servers.get("remote").unwrap();
        assert_eq!(srv.server_type, "http");
        assert_eq!(srv.url.as_ref().unwrap(), "https://mcp.example.com/api");
        assert_eq!(
            srv.headers.as_ref().unwrap().get("X-Custom").unwrap(),
            "value"
        );
        assert!(
            srv.container.is_none(),
            "HTTP server should have no container"
        );
    }

    #[test]
    fn test_generate_mcpg_config_container_with_entrypoint() {
        let mut fm = minimal_front_matter();
        fm.mcp_servers.insert(
            "ado".to_string(),
            McpConfig::WithOptions(Box::new(McpOptions {
                container: Some("node:20-slim".to_string()),
                entrypoint: Some("npx".to_string()),
                entrypoint_args: vec!["-y".to_string(), "@azure-devops/mcp".to_string()],
                ..Default::default()
            })),
        );
        let config = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1).unwrap();
        let srv = config.mcp_servers.get("ado").unwrap();
        assert_eq!(srv.server_type, "stdio");
        assert_eq!(srv.container.as_ref().unwrap(), "node:20-slim");
        assert_eq!(srv.entrypoint.as_ref().unwrap(), "npx");
        assert_eq!(
            srv.entrypoint_args.as_ref().unwrap(),
            &vec!["-y", "@azure-devops/mcp"]
        );
    }

    #[test]
    fn test_generate_mcpg_config_container_with_mounts() {
        let mut fm = minimal_front_matter();
        fm.mcp_servers.insert(
            "data-tool".to_string(),
            McpConfig::WithOptions(Box::new(McpOptions {
                container: Some("data-tool:latest".to_string()),
                mounts: vec!["/host/data:/app/data:ro".to_string()],
                ..Default::default()
            })),
        );
        let config = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1).unwrap();
        let srv = config.mcp_servers.get("data-tool").unwrap();
        assert_eq!(
            serde_json::to_value(srv.runtime.mounts()).unwrap(),
            serde_json::json!(["/host/data:/app/data:ro"])
        );
    }

    #[test]
    fn test_generate_mcpg_config_no_transport_skipped() {
        let mut fm = minimal_front_matter();
        // MCP with options but no container or url should be skipped
        fm.mcp_servers.insert(
            "no-transport".to_string(),
            McpConfig::WithOptions(Box::new(McpOptions {
                allowed: vec!["tool".to_string()],
                ..Default::default()
            })),
        );
        let config = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1).unwrap();
        assert!(!config.mcp_servers.contains_key("no-transport"));
    }

    #[test]
    fn test_compile_mcpg_builds_typed_pipeline_and_literal_env() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nmcp-servers:\n  tool:\n    container: img:latest\n    env:\n      PASS_THROUGH:\n        pipeline-variable: SOURCE_TOKEN\n      STATIC: value\n---\n",
        )
        .unwrap();
        let compilation = compile_mcpg(&fm, &collect_exts_and_decls(&fm).1, false).unwrap();
        assert!(matches!(
            compilation.launch_env.get("PASS_THROUGH"),
            Some(crate::compile::ir::env::EnvValue::PipelineVar(source))
                if source == "SOURCE_TOKEN"
        ));
        assert!(compilation.launch_env.get("STATIC").is_none());
        let env = compilation.config.mcp_servers["tool"].env.as_ref().unwrap();
        assert_eq!(env["PASS_THROUGH"], "");
        assert_eq!(env["STATIC"], "value");
    }

    #[test]
    fn test_compile_mcpg_injects_renewable_azure_auth() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nmcp-servers:\n  kusto:\n    container: node:22-slim\n    azure-auth:\n      service-connection: my-arm-sc\n---\n",
        )
        .unwrap();
        let compilation = compile_mcpg(&fm, &collect_exts_and_decls(&fm).1, false).unwrap();
        let server = &compilation.config.mcp_servers["kusto"];
        let auth = fm.azure_authenticated_mcp_servers()[0].2;
        let env = server.env.as_ref().unwrap();
        let client = super::super::mcpg::azure_auth_client_variable("kusto").unwrap();
        let tenant = super::super::mcpg::azure_auth_tenant_variable("kusto").unwrap();
        assert_eq!(env["AZURE_CLIENT_ID"], format!("${{{}}}", client.as_str()));
        assert_eq!(env["AZURE_TENANT_ID"], format!("${{{}}}", tenant.as_str()));
        assert_eq!(env["AZURE_FEDERATED_TOKEN_FILE"], auth.token_path());
        assert!(matches!(
            compilation.launch_env.get(client.as_str()),
            Some(crate::compile::ir::env::EnvValue::PipelineVar(source))
                if source == client.as_str()
        ));
        assert!(
            compilation
                .launch_env
                .required_names()
                .any(|name| name == client.as_str())
        );
        let mounts = server.runtime.mounts();
        assert!(mounts.iter().any(|mount| {
            mount.source()
                == format!(
                    "{}/token.d",
                    super::super::mcpg::azure_auth_host_directory("kusto")
                )
                && mount.destination() == auth.mount_path.as_str()
                && mount.is_read_only()
        }));
    }

    #[test]
    fn test_compile_mcpg_rejects_azure_auth_on_http_server() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nmcp-servers:\n  remote:\n    url: https://mcp.example.com\n    azure-auth:\n      service-connection: my-arm-sc\n---\n",
        )
        .unwrap();
        let error = compile_mcpg(&fm, &collect_exts_and_decls(&fm).1, false)
            .unwrap_err()
            .to_string();
        assert!(error.contains("only supported for containerized stdio"));
    }

    #[test]
    fn test_compile_mcpg_rejects_azure_auth_env_override() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nmcp-servers:\n  tool:\n    container: img:latest\n    azure-auth:\n      service-connection: my-arm-sc\n    env:\n      AZURE_CLIENT_ID: override\n---\n",
        )
        .unwrap();
        let error = compile_mcpg(&fm, &collect_exts_and_decls(&fm).1, false)
            .unwrap_err()
            .to_string();
        assert!(error.contains("AZURE_CLIENT_ID"));
        assert!(error.contains("compiler-owned azure-auth"));
    }

    #[test]
    fn test_compile_mcpg_rejects_azure_auth_mount_collision() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nmcp-servers:\n  tool:\n    container: img:latest\n    azure-auth:\n      service-connection: my-arm-sc\n    mounts:\n      - /host:/var/run/ado-aw:ro\n---\n",
        )
        .unwrap();
        let error = compile_mcpg(&fm, &collect_exts_and_decls(&fm).1, false)
            .unwrap_err()
            .to_string();
        assert!(error.contains("conflicts with azure-auth.mount-path"));
    }

    #[test]
    fn test_compile_mcpg_rejects_azure_auth_runtime_env_or_mount_flags() {
        for args in [
            "[-e, AZURE_CLIENT_ID=override]",
            "[--env-file, /tmp/override.env]",
            "[--env-file=/tmp/override.env]",
            "[-v, /host:/var/run/ado-aw/azure]",
            "[--mount=type=bind,source=/host,target=/var/run/ado-aw/azure]",
        ] {
            let source = format!(
                "---\nname: test\ndescription: test\nmcp-servers:\n  tool:\n    container: img:latest\n    azure-auth:\n      service-connection: my-arm-sc\n    args: {args}\n---\n"
            );
            let (fm, _) = parse_markdown(&source).unwrap();
            let error = compile_mcpg(&fm, &collect_exts_and_decls(&fm).1, false)
                .unwrap_err()
                .to_string();
            assert!(error.contains("Docker env or mount flags"), "{error}");
        }
    }

    #[test]
    fn test_azure_auth_rejects_unsafe_container_mount_path() {
        let result = parse_markdown(
            "---\nname: test\ndescription: test\nmcp-servers:\n  tool:\n    container: img:latest\n    azure-auth:\n      service-connection: my-arm-sc\n      mount-path: /var/run/../secret\n---\n",
        );
        assert!(result.is_err());
    }

    #[test]
    fn test_compile_mcpg_rejects_invalid_destination_env_name() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nmcp-servers:\n  tool:\n    container: img:latest\n    env:\n      BAD-NAME:\n        pipeline-variable: SOURCE_TOKEN\n---\n",
        )
        .unwrap();
        let error = compile_mcpg(&fm, &collect_exts_and_decls(&fm).1, false)
            .unwrap_err()
            .to_string();
        assert!(error.contains("BAD-NAME"));
        assert!(error.contains("[A-Za-z_][A-Za-z0-9_]*"));
    }

    #[test]
    fn test_compile_mcpg_rejects_pipeline_env_for_http_server() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nmcp-servers:\n  remote:\n    url: https://mcp.example.com\n    env:\n      TOKEN:\n        pipeline-variable: SOURCE_TOKEN\n---\n",
        )
        .unwrap();
        let error = compile_mcpg(&fm, &collect_exts_and_decls(&fm).1, false)
            .unwrap_err()
            .to_string();
        assert!(error.contains("HTTP MCP servers"));
    }

    #[test]
    fn test_compile_mcpg_skips_disabled_user_launch_env() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nmcp-servers:\n  disabled:\n    enabled: false\n    container: img:latest\n    env:\n      TOKEN:\n        pipeline-variable: SOURCE_TOKEN\n---\n",
        )
        .unwrap();
        let compilation = compile_mcpg(&fm, &collect_exts_and_decls(&fm).1, false).unwrap();
        assert!(compilation.launch_env.get("TOKEN").is_none());
        assert!(!compilation.config.mcp_servers.contains_key("disabled"));
    }

    #[test]
    fn test_compile_mcpg_rejects_conflicting_user_bindings() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nmcp-servers:\n  one:\n    container: one:latest\n    env:\n      TOKEN:\n        pipeline-variable: FIRST\n  two:\n    container: two:latest\n    env:\n      TOKEN:\n        pipeline-variable: SECOND\n---\n",
        )
        .unwrap();
        let error = compile_mcpg(&fm, &collect_exts_and_decls(&fm).1, false)
            .unwrap_err()
            .to_string();
        assert!(error.contains("mcp-servers.one.env.TOKEN"));
        assert!(error.contains("mcp-servers.two.env.TOKEN"));
    }

    #[test]
    fn test_compile_mcpg_extension_binding_wins_only_when_identical() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nmcp-servers:\n  tool:\n    container: tool:latest\n    env:\n      TOKEN:\n        pipeline-variable: OTHER\n---\n",
        )
        .unwrap();
        let declarations = vec![Declarations {
            pipeline_env: vec![
                crate::compile::extensions::PipelineEnvMapping::new("TOKEN", "EXTENSION").unwrap(),
            ],
            ..Default::default()
        }];
        let error = compile_mcpg(&fm, &declarations, false)
            .unwrap_err()
            .to_string();
        assert!(error.contains("extension pipeline_env.TOKEN"));
        assert!(error.contains("mcp-servers.tool.env.TOKEN"));
    }

    #[test]
    fn test_compile_mcpg_skipped_duplicate_server_does_not_expose_env() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nmcp-servers:\n  extension-owned:\n    container: user:latest\n    env:\n      TOKEN:\n        pipeline-variable: SOURCE\n---\n",
        )
        .unwrap();
        let declarations = vec![Declarations {
            mcpg_servers: vec![(
                "extension-owned".to_string(),
                McpgServerConfig {
                    server_type: "stdio".to_string(),
                    container: Some("extension:latest".to_string()),
                    entrypoint: None,
                    entrypoint_args: None,
                    runtime: Default::default(),
                    url: None,
                    headers: None,
                    env: None,
                    tools: None,
                },
            )],
            ..Default::default()
        }];
        let compilation = compile_mcpg(&fm, &declarations, false).unwrap();
        assert!(compilation.launch_env.get("TOKEN").is_none());
        assert_eq!(
            compilation.config.mcp_servers["extension-owned"]
                .container
                .as_deref(),
            Some("extension:latest")
        );
    }

    #[test]
    fn test_generate_mcpg_config_rejects_invalid_server_name() {
        let yaml = "---\nname: test-agent\ndescription: test\nmcp-servers:\n  bad/name:\n    container: python:3\n    entrypoint: python\n---\n";
        let (fm, _) = parse_markdown(yaml).unwrap();
        let result = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1);
        assert!(result.is_err(), "Should reject server name with /");
    }

    #[test]
    fn test_generate_mcpg_config_rejects_dot_leading_server_name() {
        // ".." would resolve to /mcp via path normalization, bypassing routing
        let yaml = "---\nname: test-agent\ndescription: test\nmcp-servers:\n  ..:\n    container: python:3\n    entrypoint: python\n---\n";
        let (fm, _) = parse_markdown(yaml).unwrap();
        let result = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1);
        assert!(
            result.is_err(),
            "Should reject server name starting with dot"
        );

        // ".hidden" would produce /mcp/.hidden
        let yaml2 = "---\nname: test-agent\ndescription: test\nmcp-servers:\n  .hidden:\n    container: python:3\n    entrypoint: python\n---\n";
        let (fm2, _) = parse_markdown(yaml2).unwrap();
        let result2 = generate_mcpg_config(&fm2, &collect_exts_and_decls(&fm2).1);
        assert!(
            result2.is_err(),
            "Should reject server name starting with dot"
        );
    }

    // ─── tools.azure-devops MCPG integration ────────────────────────────────

    #[test]
    fn test_ado_tool_generates_mcpg_entry() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\ntools:\n  azure-devops: true\n---\n",
        )
        .unwrap();
        // Pass inferred org since no explicit org is set
        let extensions = collect_extensions(&fm);
        let ctx = CompileContext::for_test_with_org(&fm, "inferred-org");
        let declarations = extension_declarations_with_ctx(&extensions, &ctx);
        let config = generate_mcpg_config(&fm, &declarations).unwrap();
        let ado = config.mcp_servers.get("azure-devops").unwrap();
        assert_eq!(ado.server_type, "stdio");
        assert_eq!(ado.container.as_deref(), Some(ADO_MCP_IMAGE));
        assert_eq!(ado.entrypoint.as_deref(), Some(ADO_MCP_ENTRYPOINT));
        let args = ado.entrypoint_args.as_ref().unwrap();
        assert!(args.contains(&ADO_MCP_ENTRY_SCRIPT.to_string()));
        assert!(args.contains(&"inferred-org".to_string()));
        // The token is a sentinel: the engine injects the real bearer only
        // after a complete allow decision.
        let env = ado.env.as_ref().unwrap();
        assert_eq!(
            env.get("ADO_MCP_AUTH_TOKEN").map(String::as_str),
            Some(ADO_MCP_TOKEN_SENTINEL)
        );
    }

    #[test]
    fn test_ado_tool_with_toolsets() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\ntools:\n  azure-devops:\n    toolsets: [repositories, work-items, core]\n---\n",
        )
        .unwrap();
        let extensions = collect_extensions(&fm);
        let ctx = CompileContext::for_test_with_org(&fm, "myorg");
        let declarations = extension_declarations_with_ctx(&extensions, &ctx);
        let config = generate_mcpg_config(&fm, &declarations).unwrap();
        let ado = config.mcp_servers.get("azure-devops").unwrap();
        let args = ado.entrypoint_args.as_ref().unwrap();
        assert!(args.contains(&"-d".to_string()));
        assert!(args.contains(&"repositories".to_string()));
        assert!(args.contains(&"work-items".to_string()));
        assert!(args.contains(&"core".to_string()));
    }

    #[test]
    fn test_ado_tool_with_org_override() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\ntools:\n  azure-devops:\n    org: myorg\n---\n",
        )
        .unwrap();
        // Explicit org should be used even when inferred_org is None
        let config = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1).unwrap();
        let ado = config.mcp_servers.get("azure-devops").unwrap();
        let args = ado.entrypoint_args.as_ref().unwrap();
        assert!(args.contains(&"myorg".to_string()));
    }

    #[test]
    fn test_ado_tool_explicit_org_overrides_inferred() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\ntools:\n  azure-devops:\n    org: explicit-org\n---\n",
        )
        .unwrap();
        let extensions = collect_extensions(&fm);
        let ctx = CompileContext::for_test_with_org(&fm, "inferred-org");
        let declarations = extension_declarations_with_ctx(&extensions, &ctx);
        let config = generate_mcpg_config(&fm, &declarations).unwrap();
        let ado = config.mcp_servers.get("azure-devops").unwrap();
        let args = ado.entrypoint_args.as_ref().unwrap();
        assert!(args.contains(&"explicit-org".to_string()));
        assert!(!args.contains(&"inferred-org".to_string()));
    }

    #[test]
    fn test_ado_tool_no_org_fails() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\ntools:\n  azure-devops: true\n---\n",
        )
        .unwrap();
        // No explicit org and no inferred org — should fail
        let extensions = collect_extensions(&fm);
        let ctx = CompileContext::for_test(&fm);
        let result = try_extension_declarations_with_ctx(&extensions, &ctx);
        assert!(result.is_err());
        assert!(
            result
                .unwrap_err()
                .to_string()
                .contains("no ADO organization"),
            "Error should mention missing org"
        );
    }

    #[test]
    fn test_ado_tool_invalid_org_fails() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\ntools:\n  azure-devops:\n    org: \"my org/bad\"\n---\n",
        )
        .unwrap();
        let extensions = collect_extensions(&fm);
        let ctx = CompileContext::for_test(&fm);
        let result = try_extension_declarations_with_ctx(&extensions, &ctx);
        assert!(result.is_err());
        assert!(
            result
                .unwrap_err()
                .to_string()
                .contains("Invalid ADO org name"),
            "Error should mention invalid org"
        );
    }

    #[test]
    fn test_ado_tool_invalid_toolset_fails() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\ntools:\n  azure-devops:\n    org: myorg\n    toolsets: [\"repositories\", \"bad toolset\"]\n---\n",
        )
        .unwrap();
        let extensions = collect_extensions(&fm);
        let ctx = CompileContext::for_test(&fm);
        let result = try_extension_declarations_with_ctx(&extensions, &ctx);
        assert!(result.is_err());
        assert!(
            result
                .unwrap_err()
                .to_string()
                .contains("Invalid ADO toolset name"),
            "Error should mention invalid toolset"
        );
    }

    #[test]
    fn test_ado_tool_with_allowed_tools() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\ntools:\n  azure-devops:\n    org: myorg\n    allowed:\n      - wit_get_work_item\n      - core_list_projects\n---\n",
        )
        .unwrap();
        let config = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1).unwrap();
        let ado = config.mcp_servers.get("azure-devops").unwrap();
        let tools = ado.tools.as_ref().unwrap();
        assert_eq!(tools, &["wit_get_work_item", "core_list_projects"]);
    }

    #[test]
    fn test_ado_tool_disabled_not_generated() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\ntools:\n  azure-devops: false\n---\n",
        )
        .unwrap();
        let config = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1).unwrap();
        assert!(!config.mcp_servers.contains_key("azure-devops"));
    }

    #[test]
    fn test_ado_tool_not_set_not_generated() {
        let fm = minimal_front_matter();
        let config = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1).unwrap();
        assert!(!config.mcp_servers.contains_key("azure-devops"));
    }

    #[test]
    fn test_ado_tool_skips_manual_mcp_entry() {
        // When tools.azure-devops is enabled AND mcp-servers also has azure-devops,
        // the tools config takes precedence and the manual entry is skipped.
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\ntools:\n  azure-devops:\n    org: auto-org\nmcp-servers:\n  azure-devops:\n    container: \"node:20-slim\"\n    entrypoint: \"npx\"\n    entrypoint-args: [\"-y\", \"@azure-devops/mcp\", \"manual-org\"]\n---\n",
        )
        .unwrap();
        let config = generate_mcpg_config(&fm, &collect_exts_and_decls(&fm).1).unwrap();
        let ado = config.mcp_servers.get("azure-devops").unwrap();
        // Should use the auto-configured org, not the manual one
        let args = ado.entrypoint_args.as_ref().unwrap();
        assert!(args.contains(&"auto-org".to_string()));
        assert!(!args.contains(&"manual-org".to_string()));
    }

    #[test]
    fn test_ado_tool_docker_env_passthrough() {
        // Regression guard for the hole this proxy closes: the MCP used to be
        // handed the real Azure DevOps bearer via
        // `-e ADO_MCP_AUTH_TOKEN="$SC_READ_TOKEN"`. Under interception the
        // policy engine holds the only copy, so nothing may project a
        // credential into the MCP container.
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\ntools:\n  azure-devops: true\npermissions:\n  read: my-read-sc\n---\n",
        )
        .unwrap();
        let (_extensions, declarations) = collect_exts_and_decls_with_org(&fm, "myorg");
        let compilation = compile_mcpg(&fm, &declarations, false).unwrap();
        assert!(
            compilation.launch_env.iter().all(|(_, value)| !matches!(
                value,
                crate::compile::ir::env::EnvValue::PipelineVar(source)
                    if source == "SC_READ_TOKEN"
            )),
            "the real bearer must never reach the MCP container"
        );
    }

    // ─── validate_docker_args ────────────────────────────────────────────────

    #[test]
    fn test_validate_docker_args_privileged_flag() {
        let warnings = validate::validate_docker_args(&["--privileged".to_string()], "my-mcp");
        assert_eq!(warnings.len(), 1);
        assert!(
            warnings[0].contains("--privileged"),
            "should warn about --privileged"
        );
    }

    #[test]
    fn test_validate_docker_args_entrypoint_in_args_warns() {
        let warnings = validate::validate_docker_args(
            &["--entrypoint".to_string(), "/bin/sh".to_string()],
            "my-mcp",
        );
        assert!(
            warnings
                .iter()
                .any(|w| w.contains("--entrypoint") && w.contains("entrypoint:")),
            "should warn about --entrypoint with hint to use entrypoint: field"
        );
    }

    #[test]
    fn test_validate_docker_args_volume_flag_calls_mount_validation() {
        // -v docker.sock in args bypasses `mounts:` validation; should produce warnings
        let warnings = validate::validate_docker_args(
            &[
                "-v".to_string(),
                "/var/run/docker.sock:/var/run/docker.sock".to_string(),
            ],
            "my-mcp",
        );
        assert!(
            warnings
                .iter()
                .any(|w| w.contains("bypasses mounts validation")),
            "should warn about volume mount in args"
        );
        assert!(
            warnings.iter().any(|w| w.contains("Docker socket")),
            "should propagate mount source warning for docker.sock"
        );
    }

    #[test]
    fn test_validate_docker_args_volume_equals_form() {
        // --volume=source:dest form should also be detected
        let warnings = validate::validate_docker_args(
            &["--volume=/var/run/docker.sock:/var/run/docker.sock".to_string()],
            "my-mcp",
        );
        assert!(
            warnings
                .iter()
                .any(|w| w.contains("bypasses mounts validation")),
            "should warn about --volume= form"
        );
    }

    #[test]
    fn test_validate_docker_args_safe_args_no_warnings() {
        // A legitimate arg like --read-only should produce no warnings
        let warnings = validate::validate_docker_args(&["--read-only".to_string()], "my-mcp");
        assert!(warnings.is_empty(), "safe args should not produce warnings");
    }

    #[test]
    fn test_validate_docker_args_empty_no_warnings() {
        let warnings = validate::validate_docker_args(&[], "my-mcp");
        assert!(
            warnings.is_empty(),
            "empty args should not produce warnings"
        );
    }

    #[test]
    fn test_validate_docker_args_volume_flag_trailing_warns() {
        // -v as the last arg with no mount spec is malformed
        let warnings = validate::validate_docker_args(&["-v".to_string()], "my-mcp");
        assert_eq!(warnings.len(), 1);
        assert!(
            warnings[0].contains("malformed"),
            "trailing -v with no mount spec should warn"
        );
    }

    #[test]
    fn test_validate_docker_args_long_volume_flag_trailing_warns() {
        // --volume as the last arg with no mount spec is malformed
        let warnings = validate::validate_docker_args(&["--volume".to_string()], "my-mcp");
        assert_eq!(warnings.len(), 1);
        assert!(
            warnings[0].contains("malformed"),
            "trailing --volume with no mount spec should warn"
        );
    }

    // ─── validate_mcp_url ────────────────────────────────────────────────────

    #[test]
    fn test_validate_mcp_url_https_no_warnings() {
        let warnings = validate::validate_mcp_url("https://mcp.dev.azure.com/myorg", "my-mcp");
        assert!(warnings.is_empty(), "https URL should not produce warnings");
    }

    #[test]
    fn test_validate_mcp_url_http_no_warnings() {
        let warnings = validate::validate_mcp_url("http://localhost:8100/mcp", "my-mcp");
        assert!(warnings.is_empty(), "http URL should not produce warnings");
    }

    #[test]
    fn test_validate_mcp_url_bad_scheme_warns() {
        let warnings = validate::validate_mcp_url("ftp://files.example.com", "my-mcp");
        assert_eq!(warnings.len(), 1);
        assert!(
            warnings[0].contains("does not use http://"),
            "non-HTTP scheme should warn"
        );
    }

    #[test]
    fn test_validate_mcp_url_no_scheme_warns() {
        let warnings = validate::validate_mcp_url("mcp.dev.azure.com/myorg", "my-mcp");
        assert_eq!(warnings.len(), 1);
        assert!(
            warnings[0].contains("does not use http://"),
            "URL without scheme should warn"
        );
    }

    // ─── validate_mount_source ───────────────────────────────────────────────

    #[test]
    fn test_validate_mount_source_docker_sock() {
        let warnings = validate::validate_mount_source(
            "/var/run/docker.sock:/var/run/docker.sock:rw",
            "my-mcp",
        );
        assert_eq!(warnings.len(), 1);
        assert!(
            warnings[0].contains("Docker socket"),
            "should warn about Docker socket exposure"
        );
    }

    #[test]
    fn test_validate_mount_source_sensitive_path_etc() {
        let warnings = validate::validate_mount_source("/etc/passwd:/data/passwd:ro", "my-mcp");
        assert_eq!(warnings.len(), 1);
        assert!(
            warnings[0].contains("sensitive host path"),
            "should warn about /etc mount"
        );
    }

    #[test]
    fn test_validate_mount_source_sensitive_path_proc() {
        let warnings = validate::validate_mount_source("/proc:/host/proc:ro", "my-mcp");
        assert_eq!(warnings.len(), 1);
        assert!(
            warnings[0].contains("sensitive host path"),
            "should warn about /proc mount"
        );
    }

    #[test]
    fn test_validate_mount_source_case_insensitive() {
        // /ETC/shadow should match sensitive /etc prefix (lowercased comparison)
        let warnings = validate::validate_mount_source("/ETC/shadow:/data/shadow:ro", "my-mcp");
        assert_eq!(warnings.len(), 1);
        assert!(
            warnings[0].contains("sensitive host path"),
            "case-insensitive match should trigger warning"
        );
    }

    #[test]
    fn test_validate_mount_source_no_false_positive_on_etc_configs() {
        // /etc-configs should NOT match the /etc prefix (path boundary check requires trailing /)
        let warnings = validate::validate_mount_source("/etc-configs:/app/config:ro", "my-mcp");
        assert!(
            warnings.is_empty(),
            "/etc-configs must not match /etc prefix due to path boundary check"
        );
    }

    #[test]
    fn test_validate_mount_source_safe_path_no_warnings() {
        // /app/data is not a sensitive path; should produce no warnings
        let warnings = validate::validate_mount_source("/app/data:/app/data:ro", "my-mcp");
        assert!(warnings.is_empty(), "safe path should not produce warnings");
    }

    // ─── validate_container_image ────────────────────────────────────────────

    #[test]
    fn test_validate_container_image_empty_string() {
        let warnings = validate::validate_container_image("", "my-mcp");
        assert_eq!(warnings.len(), 1);
        assert!(
            warnings[0].contains("empty"),
            "should warn about empty image name"
        );
    }

    #[test]
    fn test_validate_container_image_shell_metacharacters() {
        let warnings = validate::validate_container_image("node:20-slim; rm -rf /", "my-mcp");
        assert_eq!(warnings.len(), 1);
        assert!(
            warnings[0].contains("unexpected characters"),
            "should warn about shell metacharacters"
        );
    }

    #[test]
    fn test_validate_container_image_valid_name_no_warnings() {
        // Standard image references should produce no warnings
        assert!(validate::validate_container_image("node:20-slim", "my-mcp").is_empty());
        assert!(
            validate::validate_container_image("ghcr.io/org/image:latest", "my-mcp").is_empty()
        );
        assert!(validate::validate_container_image("python:3.12-slim", "my-mcp").is_empty());
    }

    // ─── warn_potential_secrets ──────────────────────────────────────────────

    #[test]
    fn test_warn_potential_secrets_token_env_var_triggers() {
        let env = HashMap::from([("API_TOKEN".to_string(), "secret123".to_string())]);
        let headers = HashMap::new();
        let warnings = validate::warn_potential_secrets("my-mcp", &env, &headers);
        assert_eq!(warnings.len(), 1);
        assert!(
            warnings[0].contains("API_TOKEN"),
            "should warn about secret-looking env var"
        );
    }

    #[test]
    fn test_warn_potential_secrets_empty_passthrough_no_warnings() {
        // Empty string = passthrough; should NOT trigger a warning
        let env = HashMap::from([("API_TOKEN".to_string(), "".to_string())]);
        let headers = HashMap::new();
        let warnings = validate::warn_potential_secrets("my-mcp", &env, &headers);
        assert!(
            warnings.is_empty(),
            "empty passthrough value must not trigger a warning"
        );
    }

    #[test]
    fn test_warn_potential_secrets_authorization_header_triggers() {
        let env = HashMap::new();
        let headers = HashMap::from([("Authorization".to_string(), "Bearer abc".to_string())]);
        let warnings = validate::warn_potential_secrets("my-mcp", &env, &headers);
        assert_eq!(warnings.len(), 1);
        assert!(
            warnings[0].contains("Authorization"),
            "should warn about Authorization header"
        );
    }

    #[test]
    fn test_warn_potential_secrets_bearer_value_triggers() {
        // A header whose value starts with "Bearer " should also warn
        let env = HashMap::new();
        let headers = HashMap::from([("X-Custom-Auth".to_string(), "Bearer token123".to_string())]);
        let warnings = validate::warn_potential_secrets("my-mcp", &env, &headers);
        assert_eq!(warnings.len(), 1);
        assert!(
            warnings[0].contains("X-Custom-Auth"),
            "should warn about header with Bearer value"
        );
    }

    #[test]
    fn test_warn_potential_secrets_safe_env_no_warnings() {
        // Env keys with non-secret names and non-empty values should produce no warnings
        let env = HashMap::from([("MY_CONFIG".to_string(), "value".to_string())]);
        let headers = HashMap::new();
        let warnings = validate::warn_potential_secrets("my-mcp", &env, &headers);
        assert!(
            warnings.is_empty(),
            "non-secret env var should not produce warnings"
        );
    }

    // ─── standalone setup/teardown/finalize/checkout/repositories generators ───

    // ──────────────────────────────────────────────────────────────────────
    // Tests for compact `repos:` lowering
    // ──────────────────────────────────────────────────────────────────────

    use super::{derive_alias, lower_repos, parse_shorthand, resolve_repos};
    use crate::compile::types::{CheckoutFetchOpts, RepoEntry, ReposItem};

    #[test]
    fn test_repos_shorthand_simple() {
        let items = vec![ReposItem::Shorthand("my-org/my-repo".to_string())];
        let (repos, checkout, _fetch) = lower_repos(&items).unwrap();
        assert_eq!(repos.len(), 1);
        assert_eq!(repos[0].repository, "my-repo");
        assert_eq!(repos[0].name, "my-org/my-repo");
        assert_eq!(repos[0].repo_type, "git");
        assert_eq!(repos[0].repo_ref, "refs/heads/main");
        assert_eq!(checkout, vec!["my-repo"]);
    }

    #[test]
    fn test_repos_shorthand_with_alias() {
        let items = vec![ReposItem::Shorthand(
            "schemas=my-org/internal-schemas".to_string(),
        )];
        let (repos, checkout, _fetch) = lower_repos(&items).unwrap();
        assert_eq!(repos.len(), 1);
        assert_eq!(repos[0].repository, "schemas");
        assert_eq!(repos[0].name, "my-org/internal-schemas");
        assert_eq!(checkout, vec!["schemas"]);
    }

    #[test]
    fn test_repos_object_form_defaults() {
        let items = vec![ReposItem::Full(RepoEntry {
            name: "my-org/docs".to_string(),
            alias: None,
            repo_type: "git".to_string(),
            repo_ref: "refs/heads/main".to_string(),
            endpoint: None,
            organization: None,
            checkout: true,
            fetch_depth: None,
            fetch_tags: None,
        })];
        let (repos, checkout, _fetch) = lower_repos(&items).unwrap();
        assert_eq!(repos[0].repository, "docs");
        assert_eq!(repos[0].name, "my-org/docs");
        assert!(repos[0].organization.is_none());
        assert_eq!(checkout, vec!["docs"]);
    }

    #[test]
    fn test_repos_object_form_preserves_cross_org_organization() {
        let items = vec![ReposItem::Full(RepoEntry {
            name: "Other Project/docs".to_string(),
            alias: Some("cross-docs".to_string()),
            repo_type: "git".to_string(),
            repo_ref: "refs/heads/main".to_string(),
            endpoint: Some("cross-org-checkout".to_string()),
            organization: Some(crate::secure::AdoOrganization::parse("other-org").unwrap()),
            checkout: true,
            fetch_depth: None,
            fetch_tags: None,
        })];

        let (repos, checkout, _fetch) = lower_repos(&items).unwrap();

        assert_eq!(checkout, vec!["cross-docs"]);
        assert_eq!(
            repos[0].organization.as_ref().map(|value| value.as_str()),
            Some("other-org")
        );
    }

    #[test]
    fn test_repos_cross_org_metadata_requires_git_endpoint_and_valid_name() {
        for item in [
            RepoEntry {
                name: "Other Project/docs".to_string(),
                alias: Some("docs".to_string()),
                repo_type: "github".to_string(),
                repo_ref: "refs/heads/main".to_string(),
                endpoint: Some("checkout".to_string()),
                organization: Some(crate::secure::AdoOrganization::parse("other-org").unwrap()),
                checkout: true,
                fetch_depth: None,
                fetch_tags: None,
            },
            RepoEntry {
                name: "Other Project/docs".to_string(),
                alias: Some("docs".to_string()),
                repo_type: "git".to_string(),
                repo_ref: "refs/heads/main".to_string(),
                endpoint: None,
                organization: Some(crate::secure::AdoOrganization::parse("other-org").unwrap()),
                checkout: true,
                fetch_depth: None,
                fetch_tags: None,
            },
            RepoEntry {
                name: "not-a-project-repository-pair".to_string(),
                alias: Some("docs".to_string()),
                repo_type: "git".to_string(),
                repo_ref: "refs/heads/main".to_string(),
                endpoint: Some("checkout".to_string()),
                organization: Some(crate::secure::AdoOrganization::parse("other-org").unwrap()),
                checkout: true,
                fetch_depth: None,
                fetch_tags: None,
            },
        ] {
            assert!(lower_repos(&[ReposItem::Full(item)]).is_err());
        }
    }

    #[test]
    fn test_repos_object_form_no_checkout() {
        let items = vec![ReposItem::Full(RepoEntry {
            name: "my-org/big-monorepo".to_string(),
            alias: None,
            repo_type: "git".to_string(),
            repo_ref: "refs/heads/main".to_string(),
            endpoint: None,
            organization: None,
            checkout: false,
            fetch_depth: None,
            fetch_tags: None,
        })];
        let (repos, checkout, _fetch) = lower_repos(&items).unwrap();
        assert_eq!(repos.len(), 1);
        assert_eq!(repos[0].repository, "big-monorepo");
        assert!(checkout.is_empty());
    }

    #[test]
    fn test_repos_object_form_custom_ref() {
        let items = vec![ReposItem::Full(RepoEntry {
            name: "my-org/docs".to_string(),
            alias: Some("docs-v2".to_string()),
            repo_type: "git".to_string(),
            repo_ref: "refs/heads/release/2.x".to_string(),
            endpoint: None,
            organization: None,
            checkout: true,
            fetch_depth: None,
            fetch_tags: None,
        })];
        let (repos, checkout, _fetch) = lower_repos(&items).unwrap();
        assert_eq!(repos[0].repository, "docs-v2");
        assert_eq!(repos[0].repo_ref, "refs/heads/release/2.x");
        assert_eq!(checkout, vec!["docs-v2"]);
    }

    #[test]
    fn test_repos_github_type_requires_endpoint() {
        let items = vec![ReposItem::Full(RepoEntry {
            name: "acme/shared".to_string(),
            alias: Some("shared".to_string()),
            repo_type: "github".to_string(),
            repo_ref: "refs/heads/main".to_string(),
            endpoint: None,
            organization: None,
            checkout: true,
            fetch_depth: None,
            fetch_tags: None,
        })];
        let err = lower_repos(&items).unwrap_err();
        assert!(err.to_string().contains("requires an `endpoint:`"), "{err}");
        assert!(err.to_string().contains("acme/shared"), "{err}");
    }

    #[test]
    fn test_repos_github_type_with_endpoint_ok() {
        let items = vec![ReposItem::Full(RepoEntry {
            name: "acme/shared".to_string(),
            alias: Some("shared".to_string()),
            repo_type: "githubenterprise".to_string(),
            repo_ref: "refs/heads/main".to_string(),
            endpoint: Some("shared-conn".to_string()),
            organization: None,
            checkout: true,
            fetch_depth: None,
            fetch_tags: None,
        })];
        let (repos, _checkout, _fetch) = lower_repos(&items).unwrap();
        assert_eq!(repos[0].repo_type, "githubenterprise");
        assert_eq!(repos[0].endpoint.as_deref(), Some("shared-conn"));
    }

    #[test]
    fn test_repos_git_type_needs_no_endpoint() {
        // Same-org Azure Repos (`git`) must NOT require an endpoint.
        assert!(validate_repo_endpoint("git", &None, "proj/repo").is_ok());
        assert!(repo_type_requires_endpoint("github"));
        assert!(repo_type_requires_endpoint("githubenterprise"));
        assert!(!repo_type_requires_endpoint("git"));
    }

    #[test]
    fn test_repos_rejects_duplicate_aliases() {
        let items = vec![
            ReposItem::Shorthand("org/tools".to_string()),
            ReposItem::Shorthand("other-org/tools".to_string()),
        ];
        let err = lower_repos(&items).unwrap_err();
        assert!(
            err.to_string()
                .contains("Duplicate repository alias 'tools'"),
            "{err}"
        );
    }

    #[test]
    fn test_repos_rejects_case_only_duplicate_aliases() {
        let items = vec![
            ReposItem::Shorthand("org/Tools".to_string()),
            ReposItem::Shorthand("other-org/tools".to_string()),
        ];
        let err = lower_repos(&items).unwrap_err();
        assert!(err.to_string().contains("case-insensitively"), "{err}");
    }

    #[test]
    fn test_repos_rejects_reserved_alias() {
        let items = vec![ReposItem::Shorthand("org/self".to_string())];
        let err = lower_repos(&items).unwrap_err();
        assert!(err.to_string().contains("reserved"), "{err}");

        let items = vec![ReposItem::Shorthand("org/repo".to_string())];
        let err = lower_repos(&items).unwrap_err();
        assert!(err.to_string().contains("reserved"), "{err}");

        // Reserved via explicit alias in shorthand form
        let items = vec![ReposItem::Shorthand("self=org/some-repo".to_string())];
        let err = lower_repos(&items).unwrap_err();
        assert!(err.to_string().contains("reserved"), "{err}");

        // Reserved via explicit alias in object form
        let items = vec![ReposItem::Full(RepoEntry {
            name: "org/fine-repo".to_string(),
            alias: Some("root".to_string()),
            repo_type: "git".to_string(),
            repo_ref: "refs/heads/main".to_string(),
            endpoint: None,
            organization: None,
            checkout: true,
            fetch_depth: None,
            fetch_tags: None,
        })];
        let err = lower_repos(&items).unwrap_err();
        assert!(err.to_string().contains("reserved"), "{err}");
    }

    #[test]
    fn test_repos_rejects_reserved_alias_case_insensitively() {
        for alias in ["Self", "SELF", "Repo", "ROOT"] {
            let items = vec![ReposItem::Full(RepoEntry {
                name: "org/fine-repo".to_string(),
                alias: Some(alias.to_string()),
                repo_type: "git".to_string(),
                repo_ref: "refs/heads/main".to_string(),
                endpoint: None,
                organization: None,
                checkout: true,
                fetch_depth: None,
                fetch_tags: None,
            })];
            let err = lower_repos(&items).unwrap_err();
            assert!(
                err.to_string().contains("case-insensitive"),
                "{alias}: {err}"
            );
        }
    }

    #[test]
    fn test_repos_rejects_shell_unsafe_alias() {
        // An explicit alias carrying a shell metacharacter is rejected — it
        // would otherwise be embedded (unquoted / in a double-quoted path) into
        // generated ADO/bash steps (issue #1413 prepare-pr-base).
        for bad in ["a\"b", "a$b", "a`b", "a\\b", "a\nb", "a b"] {
            let items = vec![ReposItem::Full(RepoEntry {
                name: "org/repo".to_string(),
                alias: Some(bad.to_string()),
                repo_type: "git".to_string(),
                repo_ref: "refs/heads/main".to_string(),
                endpoint: None,
                organization: None,
                checkout: true,
                fetch_depth: None,
                fetch_tags: None,
            })];
            let err = lower_repos(&items).unwrap_err();
            assert!(
                err.to_string().contains("not allowed"),
                "alias {bad:?} must be rejected: {err}"
            );
        }

        // A normal alias still passes.
        let ok = vec![ReposItem::Full(RepoEntry {
            name: "org/repo".to_string(),
            alias: Some("my-tools_2".to_string()),
            repo_type: "git".to_string(),
            repo_ref: "refs/heads/main".to_string(),
            endpoint: None,
            organization: None,
            checkout: true,
            fetch_depth: None,
            fetch_tags: None,
        })];
        assert!(lower_repos(&ok).is_ok());
    }

    #[test]
    fn test_repos_multiple_mixed() {
        let items = vec![
            ReposItem::Shorthand("my-org/tools".to_string()),
            ReposItem::Shorthand("schemas=my-org/internal-schemas".to_string()),
            ReposItem::Full(RepoEntry {
                name: "my-org/templates".to_string(),
                alias: None,
                repo_type: "git".to_string(),
                repo_ref: "refs/heads/main".to_string(),
                endpoint: None,
                organization: None,
                checkout: false,
                fetch_depth: None,
                fetch_tags: None,
            }),
        ];
        let (repos, checkout, _fetch) = lower_repos(&items).unwrap();
        assert_eq!(repos.len(), 3);
        assert_eq!(checkout, vec!["tools", "schemas"]);
        assert_eq!(repos[2].repository, "templates");
    }

    #[test]
    fn test_repos_self_entry_tunes_self_checkout_only() {
        let items = vec![
            ReposItem::Full(RepoEntry {
                name: "self".to_string(),
                alias: None,
                repo_type: "git".to_string(),
                repo_ref: "refs/heads/main".to_string(),
                endpoint: None,
                organization: None,
                checkout: true,
                fetch_depth: Some(1),
                fetch_tags: Some(false),
            }),
            ReposItem::Shorthand("my-org/tools".to_string()),
        ];
        let (repos, checkout, fetch) = lower_repos(&items).unwrap();
        // The `self` entry emits no repository resource and no checkout alias.
        assert_eq!(repos.len(), 1);
        assert_eq!(repos[0].repository, "tools");
        assert_eq!(checkout, vec!["tools"]);
        // Its fetch tuning is captured under the reserved `self` key.
        let self_opts = fetch.get("self").unwrap();
        assert_eq!(self_opts.fetch_depth, Some(1));
        assert_eq!(self_opts.fetch_tags, Some(false));
        assert!(!fetch.contains_key("tools"));
    }

    #[test]
    fn test_repos_named_entry_captures_fetch_opts() {
        let items = vec![ReposItem::Full(RepoEntry {
            name: "my-org/monorepo".to_string(),
            alias: None,
            repo_type: "git".to_string(),
            repo_ref: "refs/heads/main".to_string(),
            endpoint: None,
            organization: None,
            checkout: true,
            fetch_depth: Some(0),
            fetch_tags: Some(false),
        })];
        let (repos, checkout, fetch) = lower_repos(&items).unwrap();
        assert_eq!(repos.len(), 1);
        assert_eq!(checkout, vec!["monorepo"]);
        let opts = fetch.get("monorepo").unwrap();
        // `0` is preserved and emitted explicitly so it overrides any shallow
        // fetch depth configured in the Azure DevOps pipeline UI.
        assert_eq!(opts.fetch_depth, Some(0));
        assert_eq!(opts.depth_for_emit(), Some(0));
        assert_eq!(opts.fetch_tags, Some(false));
    }

    #[test]
    fn test_repos_rejects_duplicate_self_entry() {
        let items = vec![
            ReposItem::Full(RepoEntry {
                name: "self".to_string(),
                alias: None,
                repo_type: "git".to_string(),
                repo_ref: "refs/heads/main".to_string(),
                endpoint: None,
                organization: None,
                checkout: true,
                fetch_depth: Some(1),
                fetch_tags: None,
            }),
            ReposItem::Full(RepoEntry {
                name: "self".to_string(),
                alias: None,
                repo_type: "git".to_string(),
                repo_ref: "refs/heads/main".to_string(),
                endpoint: None,
                organization: None,
                checkout: true,
                fetch_depth: None,
                fetch_tags: Some(true),
            }),
        ];
        let err = lower_repos(&items).unwrap_err();
        assert!(err.to_string().contains("Duplicate 'self' entry"), "{err}");
    }

    #[test]
    fn test_repos_self_entry_rejects_unsupported_fields() {
        // A `self` entry with a non-default `ref` (and an `alias`) must be
        // rejected — those fields are meaningless for the trigger repo.
        let items = vec![ReposItem::Full(RepoEntry {
            name: "self".to_string(),
            alias: Some("mine".to_string()),
            repo_type: "git".to_string(),
            repo_ref: "refs/heads/feature".to_string(),
            endpoint: None,
            organization: None,
            checkout: false,
            fetch_depth: Some(1),
            fetch_tags: None,
        })];
        let err = lower_repos(&items).unwrap_err();
        let msg = err.to_string();
        assert!(msg.contains("only accepts"), "{msg}");
        assert!(msg.contains("alias"), "{msg}");
        assert!(msg.contains("ref"), "{msg}");
        assert!(msg.contains("checkout"), "{msg}");
    }

    #[test]
    fn test_repos_self_shorthand_rejects_alias() {
        let items = vec![ReposItem::Shorthand("mine=self".to_string())];
        let err = lower_repos(&items).unwrap_err();
        assert!(err.to_string().contains("takes no alias"), "{err}");
    }

    #[test]
    fn test_repos_bare_self_shorthand_is_noop() {
        let items = vec![ReposItem::Shorthand("self".to_string())];
        let (repos, checkout, fetch) = lower_repos(&items).unwrap();
        assert!(repos.is_empty());
        assert!(checkout.is_empty());
        // A bare `self` records empty tuning under the reserved key.
        assert_eq!(fetch.get("self"), Some(&CheckoutFetchOpts::default()));
    }

    #[test]
    fn test_repos_fetch_opts_dropped_when_not_checked_out() {
        let items = vec![ReposItem::Full(RepoEntry {
            name: "my-org/monorepo".to_string(),
            alias: None,
            repo_type: "git".to_string(),
            repo_ref: "refs/heads/main".to_string(),
            endpoint: None,
            organization: None,
            checkout: false,
            fetch_depth: Some(1),
            fetch_tags: Some(false),
        })];
        let (repos, checkout, fetch) = lower_repos(&items).unwrap();
        assert_eq!(repos.len(), 1);
        assert!(checkout.is_empty());
        // Not checked out ⇒ no fetch entry retained (it would never be read).
        assert!(fetch.is_empty());
    }

    #[test]
    fn test_parse_shorthand_simple() {
        let (alias, name) = parse_shorthand("org/my-repo").unwrap();
        assert_eq!(alias, "my-repo");
        assert_eq!(name, "org/my-repo");
    }

    #[test]
    fn test_parse_shorthand_with_equals() {
        let (alias, name) = parse_shorthand("custom=org/my-repo").unwrap();
        assert_eq!(alias, "custom");
        assert_eq!(name, "org/my-repo");
    }

    #[test]
    fn test_parse_shorthand_empty_alias_rejected() {
        let err = parse_shorthand("=org/repo").unwrap_err();
        assert!(err.to_string().contains("empty alias"), "{err}");
    }

    #[test]
    fn test_parse_shorthand_empty_name_rejected() {
        let err = parse_shorthand("alias=").unwrap_err();
        assert!(err.to_string().contains("empty name"), "{err}");
    }

    #[test]
    fn test_derive_alias_basic() {
        assert_eq!(derive_alias("org/my-repo").unwrap(), "my-repo");
        assert_eq!(derive_alias("my-repo").unwrap(), "my-repo");
        assert_eq!(derive_alias("a/b/c").unwrap(), "c");
    }

    #[test]
    fn test_derive_alias_trailing_slash() {
        // Trailing slash should be trimmed gracefully
        assert_eq!(derive_alias("org/repo/").unwrap(), "repo");
    }

    #[test]
    fn test_resolve_repos_empty() {
        use crate::compile::types::FrontMatter;
        let yaml = r#"
name: "test"
description: "test"
"#;
        let fm: FrontMatter = serde_yaml::from_str(yaml).unwrap();
        let (repos, checkout, _fetch) = resolve_repos(&fm).unwrap();
        assert!(repos.is_empty());
        assert!(checkout.is_empty());
    }

    #[test]
    fn test_resolve_repos_compact_syntax() {
        use crate::compile::types::FrontMatter;
        let yaml = r#"
name: "test"
description: "test"
repos:
  - my-org/tools
  - schemas=my-org/internal-schemas
  - name: my-org/docs
    ref: refs/heads/v2
    checkout: false
"#;
        let fm: FrontMatter = serde_yaml::from_str(yaml).unwrap();
        let (repos, checkout, _fetch) = resolve_repos(&fm).unwrap();
        assert_eq!(repos.len(), 3);
        assert_eq!(repos[0].repository, "tools");
        assert_eq!(repos[0].name, "my-org/tools");
        assert_eq!(repos[1].repository, "schemas");
        assert_eq!(repos[1].name, "my-org/internal-schemas");
        assert_eq!(repos[2].repository, "docs");
        assert_eq!(repos[2].repo_ref, "refs/heads/v2");
        assert_eq!(checkout, vec!["tools", "schemas"]);
    }

    #[test]
    fn test_resolve_repos_legacy_via_codemod() {
        // Legacy `repositories:` + `checkout:` now flow through the
        // `repos_unified` codemod and arrive at typed deserialization
        // already in the unified `repos:` shape.
        use crate::compile::parse_markdown;
        let source = "---\n\
                      name: test\n\
                      description: test\n\
                      repositories:\n  - repository: tools\n    type: git\n    name: my-org/tools\n\
                      checkout:\n  - tools\n\
                      ---\nbody\n";
        let (fm, _) = parse_markdown(source).unwrap();
        let (repos, checkout, _fetch) = resolve_repos(&fm).unwrap();
        assert_eq!(repos.len(), 1);
        assert_eq!(repos[0].repository, "tools");
        assert_eq!(checkout, vec!["tools"]);
    }

    // ── resolve_pool_overrides_typed ────────────────────────────────────────

    fn vm_image_pool(image: &str) -> PoolConfig {
        PoolConfig {
            vm_image: Some(image.to_string()),
            ..Default::default()
        }
    }

    fn named_pool(name: &str) -> PoolConfig {
        PoolConfig {
            name: Some(name.to_string()),
            ..Default::default()
        }
    }

    #[test]
    fn pool_overrides_empty_inherits_default() {
        // Empty overrides map → every job uses the default pool.
        let default = vm_image_pool("ubuntu-22.04");
        let overrides: HashMap<String, PoolConfig> = HashMap::new();
        let per_job =
            resolve_pool_overrides_typed(CompileTarget::Standalone, Some(&default), &overrides)
                .unwrap();
        let expected = crate::compile::ir::job::Pool::VmImage("ubuntu-22.04".to_string());
        assert_eq!(per_job.setup, expected);
        assert_eq!(per_job.agent, expected);
        assert_eq!(per_job.detection, expected);
        assert_eq!(per_job.safe_outputs, expected);
        assert_eq!(per_job.safe_outputs_reviewed, expected);
        assert_eq!(per_job.teardown, expected);
        assert_eq!(per_job.conclusion, expected);
    }

    #[test]
    fn pool_overrides_detection_only() {
        let default = named_pool("SpecializedPool");
        let mut overrides = HashMap::new();
        overrides.insert("detection".to_string(), vm_image_pool("ubuntu-22.04"));
        let per_job =
            resolve_pool_overrides_typed(CompileTarget::Standalone, Some(&default), &overrides)
                .unwrap();
        let specialized = crate::compile::ir::job::Pool::Named {
            name: "SpecializedPool".to_string(),
            image: None,
            os: None,
            demands: vec![],
        };
        assert_eq!(per_job.agent, specialized);
        assert_eq!(
            per_job.detection,
            crate::compile::ir::job::Pool::VmImage("ubuntu-22.04".to_string())
        );
        assert_eq!(per_job.safe_outputs, specialized);
        assert_eq!(per_job.conclusion, specialized);
    }

    #[test]
    fn pool_overrides_safe_outputs_inherits_to_reviewed() {
        let default = named_pool("SpecializedPool");
        let mut overrides = HashMap::new();
        overrides.insert("safe-outputs".to_string(), vm_image_pool("ubuntu-22.04"));
        let per_job =
            resolve_pool_overrides_typed(CompileTarget::Standalone, Some(&default), &overrides)
                .unwrap();
        let ubuntu = crate::compile::ir::job::Pool::VmImage("ubuntu-22.04".to_string());
        assert_eq!(per_job.safe_outputs, ubuntu);
        // safe-outputs-reviewed inherits safe-outputs override
        assert_eq!(per_job.safe_outputs_reviewed, ubuntu);
    }

    #[test]
    fn pool_overrides_safe_outputs_reviewed_independent() {
        let default = named_pool("SpecializedPool");
        let mut overrides = HashMap::new();
        overrides.insert("safe-outputs".to_string(), vm_image_pool("ubuntu-22.04"));
        overrides.insert(
            "safe-outputs-reviewed".to_string(),
            named_pool("ReviewPool"),
        );
        let per_job =
            resolve_pool_overrides_typed(CompileTarget::Standalone, Some(&default), &overrides)
                .unwrap();
        assert_eq!(
            per_job.safe_outputs,
            crate::compile::ir::job::Pool::VmImage("ubuntu-22.04".to_string())
        );
        assert_eq!(
            per_job.safe_outputs_reviewed,
            crate::compile::ir::job::Pool::Named {
                name: "ReviewPool".to_string(),
                image: None,
                os: None,
                demands: vec![],
            }
        );
    }

    #[test]
    fn pool_overrides_rejects_manual_review() {
        let default = vm_image_pool("ubuntu-22.04");
        let mut overrides = HashMap::new();
        overrides.insert("manual-review".to_string(), vm_image_pool("ubuntu-22.04"));
        let err =
            resolve_pool_overrides_typed(CompileTarget::Standalone, Some(&default), &overrides)
                .unwrap_err()
                .to_string();
        assert!(
            err.contains("manual-review"),
            "error should mention key: {err}"
        );
        assert!(err.contains("agentless"), "error should explain why: {err}");
    }

    #[test]
    fn pool_overrides_override_with_demands() {
        let default = named_pool("SpecializedPool");
        let override_pool = PoolConfig {
            name: Some("DetectionPool".to_string()),
            demands: vec!["Agent.OS -equals Linux".to_string()],
            ..Default::default()
        };
        let mut overrides = HashMap::new();
        overrides.insert("detection".to_string(), override_pool);
        let per_job =
            resolve_pool_overrides_typed(CompileTarget::Standalone, Some(&default), &overrides)
                .unwrap();
        assert_eq!(
            per_job.detection,
            crate::compile::ir::job::Pool::Named {
                name: "DetectionPool".to_string(),
                image: None,
                os: None,
                demands: vec!["Agent.OS -equals Linux".to_string()],
            }
        );
    }

    #[test]
    fn pool_overrides_rejects_invalid_pool_combo() {
        // name + vmImage together is always rejected regardless of where it appears.
        let default = vm_image_pool("ubuntu-22.04");
        let bad_override = PoolConfig {
            name: Some("SomePool".to_string()),
            vm_image: Some("ubuntu-22.04".to_string()),
            ..Default::default()
        };
        let mut overrides = HashMap::new();
        overrides.insert("detection".to_string(), bad_override);
        let err =
            resolve_pool_overrides_typed(CompileTarget::Standalone, Some(&default), &overrides)
                .unwrap_err()
                .to_string();
        assert!(
            err.contains("name") && err.contains("vmImage"),
            "err: {err}"
        );
    }

    #[test]
    fn pool_overrides_no_default_pool_uses_ubuntu_fallback() {
        // When the top-level pool: is omitted, defaults to ubuntu-22.04.
        let overrides: HashMap<String, PoolConfig> = HashMap::new();
        let per_job =
            resolve_pool_overrides_typed(CompileTarget::Standalone, None, &overrides).unwrap();
        let expected = crate::compile::ir::job::Pool::VmImage("ubuntu-22.04".to_string());
        assert_eq!(per_job.agent, expected);
        assert_eq!(per_job.detection, expected);
    }

    #[test]
    fn pool_overrides_each_key_independently() {
        // Override every key to a distinct pool and verify each ends up in the right field.
        let default = vm_image_pool("ubuntu-22.04");
        let mut overrides = HashMap::new();
        overrides.insert("setup".to_string(), named_pool("SetupPool"));
        overrides.insert("agent".to_string(), named_pool("AgentPool"));
        overrides.insert("detection".to_string(), named_pool("DetectionPool"));
        overrides.insert("safe-outputs".to_string(), named_pool("SafeOutputsPool"));
        overrides.insert(
            "safe-outputs-reviewed".to_string(),
            named_pool("SafeOutputsReviewedPool"),
        );
        overrides.insert("teardown".to_string(), named_pool("TeardownPool"));
        overrides.insert("conclusion".to_string(), named_pool("ConclusionPool"));
        let per_job =
            resolve_pool_overrides_typed(CompileTarget::Standalone, Some(&default), &overrides)
                .unwrap();
        let pool_name = |p: &crate::compile::ir::job::Pool| match p {
            crate::compile::ir::job::Pool::Named { name, .. } => name.clone(),
            crate::compile::ir::job::Pool::VmImage(s) => s.clone(),
            crate::compile::ir::job::Pool::Server => "server".to_string(),
        };
        assert_eq!(pool_name(&per_job.setup), "SetupPool");
        assert_eq!(pool_name(&per_job.agent), "AgentPool");
        assert_eq!(pool_name(&per_job.detection), "DetectionPool");
        assert_eq!(pool_name(&per_job.safe_outputs), "SafeOutputsPool");
        assert_eq!(
            pool_name(&per_job.safe_outputs_reviewed),
            "SafeOutputsReviewedPool"
        );
        assert_eq!(pool_name(&per_job.teardown), "TeardownPool");
        assert_eq!(pool_name(&per_job.conclusion), "ConclusionPool");
    }
}
