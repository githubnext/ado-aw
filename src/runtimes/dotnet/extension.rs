// ─── .NET ──────────────────────────────────────────────────────────

use super::{DOTNET_BASH_COMMANDS, DotnetRuntimeConfig, GLOBAL_JSON_SENTINEL};
use crate::compile::extensions::{CompileContext, CompilerExtension, Declarations, ExtensionPhase};
use crate::compile::ir::step::{BashStep, Step, TaskStep};
use crate::compile::ir::tasks::use_dotnet::UseDotNet;
use crate::compile::shell::ShellScript;
use crate::shell_script;
use crate::validate;
use anyhow::Result;

shell_script! {
    /// Ensure a workspace-level `nuget.config` exists so the configured
    /// `feed-url` is the package source.
    ///
    /// The existence check covers the three case variations NuGet itself
    /// recognises on case-sensitive filesystems (`nuget.config`,
    /// `NuGet.config`, `NuGet.Config`); the file is always created with
    /// the lowercase form, matching the cross-platform convention. The
    /// heredoc is intentionally unquoted so `$FEED_URL` from the
    /// generated prelude is substituted; the emitted XML content has no
    /// other shell metacharacters.
    ENSURE_NUGET_CONFIG {
        interpreter: Bash,
        bindings: [FEED_URL],
        externals: [],
        fragments: [],
        body: r#"
set -eo pipefail
if [ ! -f nuget.config ] && [ ! -f NuGet.config ] && [ ! -f NuGet.Config ]; then
  cat > nuget.config <<EOF
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <packageSources>
    <clear />
    <add key="internal" value="$FEED_URL" />
  </packageSources>
</configuration>
EOF
  echo "Created nuget.config with source=$FEED_URL"
else
  echo 'nuget.config already exists, skipping creation'
fi
"#,
    }
}

/// .NET runtime extension.
///
/// Injects: ecosystem network hosts (dotnet), bash commands (dotnet),
/// install steps (UseDotNet@2), optionally a `nuget.config` shim, and a
/// prompt supplement.
///
/// No `NuGetAuthenticate@1`: it exports `VSS_NUGET_ACCESSTOKEN` as a
/// non-secret job variable, which AWF's `--env-all` would hand to the agent.
///
/// Unlike the Python and Node extensions, no agent env vars are emitted —
/// NuGet's package-source convention is the `nuget.config` file, not env
/// vars. See `runtimes/dotnet/mod.rs` for the rationale.
pub struct DotnetExtension {
    config: DotnetRuntimeConfig,
}

impl DotnetExtension {
    pub fn new(config: DotnetRuntimeConfig) -> Self {
        Self { config }
    }
}

impl CompilerExtension for DotnetExtension {
    fn name(&self) -> &str {
        "dotnet"
    }

    fn phase(&self) -> ExtensionPhase {
        ExtensionPhase::Runtime
    }

    /// Typed-IR view. Returns:
    ///
    /// * a [`Step::Task`] for `UseDotNet@2` (either `useGlobalJson` or
    ///   an explicit version),
    /// * a [`Step::Bash`] for `Ensure nuget.config exists` when a
    ///   `feed-url:` is configured.
    ///
    /// Hosts, bash commands, prompt supplement also flow through.
    fn declarations(&self, ctx: &CompileContext) -> Result<Declarations> {
        let mut warnings = Vec::new();

        // Warn if bash is disabled
        let is_bash_disabled = ctx
            .front_matter
            .tools
            .as_ref()
            .and_then(|t| t.bash.as_ref())
            .is_some_and(|cmds| cmds.is_empty());

        if is_bash_disabled {
            warnings.push(format!(
                "Agent '{}' has runtimes.dotnet enabled but tools.bash is empty. \
                 .NET requires bash access (dotnet command).",
                ctx.agent_name
            ));
        }

        // Mutual exclusivity: config + feed-url
        if self.config.config().is_some() && self.config.feed_url().is_some() {
            anyhow::bail!(
                "runtimes.dotnet: 'config' and 'feed-url' are mutually exclusive. \
                 Use one or the other."
            );
        }
        crate::runtimes::validate_feed_exclusivity(
            "dotnet",
            self.config.feed(),
            self.config.feed_url(),
            self.config.config(),
        )?;
        warnings.extend(crate::runtimes::public_registry_warning(
            ctx.front_matter,
            "dotnet",
            self.config.public_registry(),
            self.config.feed(),
            self.config.feed_url().is_some() || self.config.config().is_some(),
        ));

        // Validate feed URL
        if let Some(feed_url) = self.config.feed_url() {
            validate::validate_feed_url(feed_url, "runtimes.dotnet.feed-url")?;
        }

        // Validate version string. Skip the injection check for the
        // `global.json` sentinel — it's a literal keyword, not a version.
        if let Some(version) = self.config.version()
            && !version.eq_ignore_ascii_case(GLOBAL_JSON_SENTINEL)
        {
            validate::reject_pipeline_injection(version, "runtimes.dotnet.version")?;
        }

        // global.json conflict detection: if the agent's compile directory
        // contains a `global.json`, the SDK version is already pinned by
        // that file and the front matter must not also specify an explicit
        // version. Either drop the version or set `version: "global.json"`.
        if let Some(compile_dir) = ctx.compile_dir
            && compile_dir.join("global.json").exists()
            && self.config.version().is_some()
            && !self.config.use_global_json()
        {
            anyhow::bail!(
                "runtimes.dotnet.version: a 'global.json' file exists at '{}', \
                 which already pins the .NET SDK version. Either remove \
                 'runtimes.dotnet.version' or set it to the literal string \
                 'global.json' to use UseDotNet@2's useGlobalJson mode.",
                compile_dir.display()
            );
        }

        // Validate config path (defend against pipeline injection). The value
        // is not currently embedded in any generated YAML, but we still
        // validate it as a defence-in-depth measure in case it is surfaced in
        // displayName or logs in the future.
        if let Some(config) = self.config.config() {
            validate::reject_pipeline_injection(config, "runtimes.dotnet.config")?;
        }

        let mut agent_prepare_steps: Vec<Step> = Vec::with_capacity(2);
        agent_prepare_steps.push(Step::Task(dotnet_install_task_step(&self.config)));
        if let Some(handle) = self.config.feed() {
            // A granted feed is reached through the credential-isolated
            // package proxy; the generated `nuget.config` carries no
            // credential.
            let source_url = crate::runtimes::selected_feed_url(
                ctx,
                "dotnet",
                handle,
                crate::compile::types::PackageProtocol::Nuget,
            )?;
            agent_prepare_steps.push(Step::Bash(ensure_nuget_config_bash_step(&source_url)));
        } else if let Some(feed_url) = self.config.feed_url() {
            agent_prepare_steps.push(Step::Bash(ensure_nuget_config_bash_step(feed_url)));
            warnings.push(crate::runtimes::unauthenticated_feed_warning(
                "runtimes.dotnet.feed-url",
            ));
        } else if self.config.config().is_some() {
            warnings.push(crate::runtimes::unauthenticated_feed_warning(
                "runtimes.dotnet.config",
            ));
        }
        Ok(Declarations {
            agent_prepare_steps,
            network_hosts: vec!["dotnet".to_string()],
            bash_commands: DOTNET_BASH_COMMANDS
                .iter()
                .map(|c| (*c).to_string())
                .collect(),
            prompt_supplement: Some(
                "\n\
---\n\
\n\
## .NET\n\
\n\
The .NET SDK is installed and available. Use `dotnet` to build, test, run, \
and manage projects (e.g., `dotnet build`, `dotnet test`, `dotnet restore`, \
`dotnet run`). NuGet package sources are configured via `nuget.config` files \
in the repository.\n"
                    .to_string(),
            ),
            warnings,
            ..Declarations::default()
        })
    }
}

/// Build the typed [`TaskStep`] for installing .NET. Three
/// shapes, matching the legacy emitter:
///
/// * `version: "global.json"` → `useGlobalJson: true`,
/// * explicit version → `version: '<v>'`,
/// * no version → `version: '11.0.x'` (compiler default).
fn dotnet_install_task_step(config: &DotnetRuntimeConfig) -> TaskStep {
    if config.use_global_json() {
        return UseDotNet::with_global_json()
            .with_display_name("Install .NET SDK (from global.json)")
            .into_step();
    }
    let version = config.version().unwrap_or("11.0.x");
    UseDotNet::with_version(version)
        .with_display_name(format!("Install .NET SDK {version}"))
        .into_step()
}

/// Build the typed [`BashStep`] that ensures `nuget.config`. Same
/// case-variation-aware existence check; same minimal `nuget.config`
/// content when the file is missing.
fn ensure_nuget_config_bash_step(feed_url: &str) -> BashStep {
    ShellScript::new(&ENSURE_NUGET_CONFIG)
        .bind_text("FEED_URL", feed_url)
        .into_step("Ensure nuget.config exists")
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::compile::parse_markdown;

    fn ctx_from(front_matter: &crate::compile::types::FrontMatter) -> CompileContext<'_> {
        CompileContext::for_test(front_matter)
    }

    #[test]
    fn test_validate_bash_disabled_warning() {
        let (fm, _) =
            parse_markdown("---\nname: test\ndescription: test\ntools:\n  bash: []\n---\n")
                .unwrap();
        let ext = DotnetExtension::new(DotnetRuntimeConfig::Enabled(true));
        let warnings = ext.declarations(&ctx_from(&fm)).unwrap().warnings;
        assert!(!warnings.is_empty());
        assert!(warnings[0].contains("tools.bash is empty"));
    }

    #[test]
    fn test_validate_config_and_feed_url_are_mutually_exclusive() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nruntimes:\n  dotnet:\n    config: 'nuget.config'\n    feed-url: 'https://packages.example.test/myorg/_packaging/myfeed/nuget/v3/index.json'\n---\n",
        )
        .unwrap();
        let dotnet = fm.runtimes.as_ref().unwrap().dotnet.as_ref().unwrap();
        let ext = DotnetExtension::new(dotnet.clone());
        let err = ext.declarations(&ctx_from(&fm)).unwrap_err();
        assert!(err.to_string().contains("mutually exclusive"));
    }

    #[test]
    fn test_validate_invalid_feed_url_rejected() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nruntimes:\n  dotnet:\n    feed-url: 'https://example.com/$(SECRET)/nuget'\n---\n",
        )
        .unwrap();
        let dotnet = fm.runtimes.as_ref().unwrap().dotnet.as_ref().unwrap();
        let ext = DotnetExtension::new(dotnet.clone());
        let err = ext.declarations(&ctx_from(&fm)).unwrap_err();
        assert!(
            err.to_string().contains("ADO expression"),
            "expected injection error in feed-url, got: {err}"
        );
        assert!(err.to_string().contains("runtimes.dotnet.feed-url"), "got: {err}");
    }

    #[test]
    fn test_validate_version_injection_rejected() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nruntimes:\n  dotnet:\n    version: '$(SECRET)'\n---\n",
        )
        .unwrap();
        let dotnet = fm.runtimes.as_ref().unwrap().dotnet.as_ref().unwrap();
        let ext = DotnetExtension::new(dotnet.clone());
        let err = ext.declarations(&ctx_from(&fm)).unwrap_err();
        assert!(
            err.to_string().contains("ADO expression"),
            "expected injection error, got: {err}"
        );
        assert!(err.to_string().contains("runtimes.dotnet.version"), "got: {err}");
    }

    #[test]
    fn test_validate_global_json_conflict_bails() {
        let tmp = tempfile::tempdir().unwrap();
        std::fs::write(
            tmp.path().join("global.json"),
            r#"{"sdk":{"version":"8.0.100"}}"#,
        )
        .unwrap();

        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nruntimes:\n  dotnet:\n    version: '9.0.x'\n---\n",
        )
        .unwrap();
        let dotnet = fm.runtimes.as_ref().unwrap().dotnet.as_ref().unwrap();
        let ext = DotnetExtension::new(dotnet.clone());
        let ctx = CompileContext::for_test_with_compile_dir(&fm, tmp.path());
        let err = ext.declarations(&ctx).unwrap_err();
        assert!(err.to_string().contains("global.json"));
    }

    #[test]
    fn test_validate_global_json_sentinel_accepted_with_file_present() {
        let tmp = tempfile::tempdir().unwrap();
        std::fs::write(
            tmp.path().join("global.json"),
            r#"{"sdk":{"version":"8.0.100"}}"#,
        )
        .unwrap();

        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nruntimes:\n  dotnet:\n    version: 'global.json'\n---\n",
        )
        .unwrap();
        let dotnet = fm.runtimes.as_ref().unwrap().dotnet.as_ref().unwrap();
        let ext = DotnetExtension::new(dotnet.clone());
        let ctx = CompileContext::for_test_with_compile_dir(&fm, tmp.path());
        assert!(ext.declarations(&ctx).is_ok());
    }

    #[test]
    fn test_validate_config_injection_rejected() {
        let (fm, _) = parse_markdown(
            "---\nname: test\ndescription: test\nruntimes:\n  dotnet:\n    config: '$(SECRET)/nuget.config'\n---\n",
        )
        .unwrap();
        let dotnet = fm.runtimes.as_ref().unwrap().dotnet.as_ref().unwrap();
        let ext = DotnetExtension::new(dotnet.clone());
        assert!(ext.declarations(&ctx_from(&fm)).is_err());
    }

    /// Default config — only `UseDotNet@2` with the compiler default
    /// version surfaces. No nuget steps.
    #[test]
    fn declarations_returns_typed_task_for_default_dotnet() {
        let (fm, _) = parse_markdown("---\nname: t\ndescription: x\n---\n").unwrap();
        let ext = DotnetExtension::new(DotnetRuntimeConfig::Enabled(true));
        let decl = ext.declarations(&ctx_from(&fm)).unwrap();
        assert_eq!(decl.agent_prepare_steps.len(), 1);
        match &decl.agent_prepare_steps[0] {
            Step::Task(t) => {
                assert_eq!(t.task, "UseDotNet@2");
                assert_eq!(t.display_name, "Install .NET SDK 11.0.x");
                // packageType is the ADO default ("sdk") so the builder omits it
                assert!(t.inputs.get("packageType").is_none());
                assert_eq!(t.inputs.get("version").map(String::as_str), Some("11.0.x"));
                assert!(!t.inputs.contains_key("useGlobalJson"));
            }
            other => panic!("expected Step::Task, got {other:?}"),
        }
    }

    /// `version: "global.json"` → `useGlobalJson: true`; no explicit
    /// version input on the task.
    #[test]
    fn declarations_with_global_json_sentinel_uses_use_global_json_input() {
        let (fm, _) = parse_markdown(
            "---\nname: t\ndescription: x\nruntimes:\n  dotnet:\n    version: 'global.json'\n---\n",
        )
        .unwrap();
        let dotnet = fm.runtimes.as_ref().unwrap().dotnet.as_ref().unwrap();
        let ext = DotnetExtension::new(dotnet.clone());
        let decl = ext.declarations(&ctx_from(&fm)).unwrap();
        match &decl.agent_prepare_steps[0] {
            Step::Task(t) => {
                assert_eq!(t.display_name, "Install .NET SDK (from global.json)");
                assert_eq!(
                    t.inputs.get("useGlobalJson").map(String::as_str),
                    Some("true")
                );
                assert!(!t.inputs.contains_key("version"));
            }
            other => panic!("expected Step::Task, got {other:?}"),
        }
    }

    /// `feed-url:` triggers the non-secret ensure-nuget-config Bash step
    /// only; no `NuGetAuthenticate@1`, and the author is warned.
    #[test]
    fn declarations_with_feed_url_adds_ensure_step_without_auth() {
        let (fm, _) = parse_markdown(
            "---\nname: t\ndescription: x\nruntimes:\n  dotnet:\n    feed-url: 'https://packages.example.test/myorg/_packaging/myfeed/nuget/v3/index.json'\n---\n",
        )
        .unwrap();
        let dotnet = fm.runtimes.as_ref().unwrap().dotnet.as_ref().unwrap();
        let ext = DotnetExtension::new(dotnet.clone());
        let decl = ext.declarations(&ctx_from(&fm)).unwrap();
        assert_eq!(decl.agent_prepare_steps.len(), 2);
        match &decl.agent_prepare_steps[1] {
            Step::Bash(b) => {
                assert_eq!(b.display_name, "Ensure nuget.config exists");
                assert!(b.script.contains("packages.example.test"));
            }
            other => panic!("expected Step::Bash for ensure-nuget, got {other:?}"),
        }
        assert!(
            decl.warnings
                .iter()
                .any(|w| w.contains("runtimes.dotnet.feed-url"))
        );
    }

    /// `config:` (without `feed-url:`) emits only the install step and a
    /// warning that the agent holds no feed credential.
    #[test]
    fn declarations_with_config_only_emits_install_and_warning() {
        let (fm, _) = parse_markdown(
            "---\nname: t\ndescription: x\nruntimes:\n  dotnet:\n    config: 'nuget.config'\n---\n",
        )
        .unwrap();
        let dotnet = fm.runtimes.as_ref().unwrap().dotnet.as_ref().unwrap();
        let ext = DotnetExtension::new(dotnet.clone());
        let decl = ext.declarations(&ctx_from(&fm)).unwrap();
        assert_eq!(decl.agent_prepare_steps.len(), 1);
        assert!(
            decl.warnings
                .iter()
                .any(|w| w.contains("runtimes.dotnet.config"))
        );
    }
}
