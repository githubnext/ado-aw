# `ado-script`: bundled TypeScript runtime helpers

`ado-script` is the umbrella name for the TypeScript workspace at
[`scripts/ado-script/`](../scripts/ado-script/). It produces small,
ncc-bundled Node programs that the **compiler injects into every emitted
pipeline** as runtime helpers. Today it produces the following shipped bundles:

- `gate.js` — trigger-filter gate evaluator (Setup job).
- `import.js` — runtime prompt resolver described in
  [`runtime-imports.md`](runtime-imports.md) (Agent job).
- `exec-context-pr.js` — PR-context precompute that resolves the
  merge-base, writes `aw-context/pr/{base,head}.sha`, and appends a
  prompt fragment to the agent prompt (Agent job, before the agent
  runs). See [`execution-context.md`](execution-context.md).
- `exec-context-pr-synth.js` — Setup-job precompute that normalises
  PR-identifier variables into the stable `AW_PR_*` namespace,
  promoting CI builds with an open PR to PR semantics (Setup job,
  before any gate step).
- `exec-context-manual.js` — Manual-context precompute that stages
  `aw-context/manual/{requested-for, parameters.json}` for
  manually-queued builds and appends a `## Manual run context`
  fragment to the agent prompt (Agent job; see
  [`execution-context.md`](execution-context.md)).
- `exec-context-pipeline.js` — Pipeline-completion precompute that
  fetches upstream-build metadata via the Build REST API and stages
  `aw-context/pipeline/upstream-*` files plus a `## Pipeline-completion
  context` prompt fragment (Agent job; see
  [`execution-context.md`](execution-context.md)).
- `exec-context-ci-push.js` — CI/push precompute that stages "since
  last green build" diff context under `aw-context/ci-push/` (Agent
  job; see [`execution-context.md`](execution-context.md)).
- `exec-context-workitem.js` — PR-linked work-item precompute that
  stages linked work-item metadata and descriptions under
  `aw-context/workitem/` (Agent job; see
  [`execution-context.md`](execution-context.md)).
- `exec-context-schedule.js` — Scheduled-run precompute that stages
  "since last successful scheduled run" context under
  `aw-context/schedule/` (Agent job; see
  [`execution-context.md`](execution-context.md)).
- `exec-context-pr-checks.js` — PR Build Validation checks precompute
  that stages succeeded/failing check results under
  `aw-context/pr/checks/` (Agent job; see
  [`execution-context.md`](execution-context.md)).
- `exec-context-repo.js` — Repository identity precompute that stages
  branch, SHA, last release tag, and commits-since-tag facts under
  `aw-context/repo/` (Agent job; see
  [`execution-context.md`](execution-context.md)).
- `conclusion.js` — Conclusion job work-item reporter: reads the
  safe-outputs execution manifest and upstream job results,
  files/comments ADO work items for pipeline failures and diagnostic
  signals (Conclusion job).
- `approval-summary.js` — Safe-outputs summary renderer that runs at the
  **end of the Agent job** (after proposals are collected). It reads the
  proposed safe outputs from `safe_outputs.ndjson`, renders a sanitized
  per-tool markdown summary (pending-approval proposals first when manual
  review is configured), and attaches it to the build's
  `ado-aw-safe-outputs` summary tab via `##vso[task.uploadsummary]`. See
  [`safe-outputs.md`](safe-outputs.md).
- `github-app-token.js` — GitHub App token minter used by Agent/Detection and
  GitHub issue SafeOutputs. Builds an RS256 JWT from the App ID (argv) +
  private key (masked env secret), resolves the installation for the owner,
  exchanges it for a repository/permission-scoped installation access token,
  and exposes it as a
  masked same-job `GITHUB_APP_TOKEN`. Invoked again with a `revoke` argument
  after the Copilot run (best-effort) to delete the token via
  `DELETE /installation/token`. Compiler-owned, non-secret inputs (`--app-id`,
  `--owner`, `--output-var`, `--repositories`, `--api-url`) are argv flags, not
  env vars, so a pipeline variable can't shadow them (only the private key /
  minted token ride in masked env). Runs outside AWF. See
  [`engine.md`](engine.md#github-app-backed-copilot-engine-auth).
- `prepare-pr-base.js` — create-pull-request base-ref preparer that runs when
  `create-pull-request` is configured, in **both** the Agent job (before the
  Copilot invocation, so the containerized SafeOutputs MCP server can compute a diff
  base — issue #1413) **and** the SafeOutputs job (before `ado-aw execute`, so
  the Stage 3 executor's `git worktree add` resolves `origin/<target>`; each ADO
  job has an isolated checkout, so the ref must be re-fetched in the job that
  builds the worktree — issue #1453). Agent `patch-base` mode uses ADO
  `getCommitDiffs` metadata (`commonCommit`, ahead, behind) to fetch the exact
  shallow source/target ranges and verifies the base locally. Ineligible or
  unavailable REST falls back to bounded dual-ref depths 200/500/2000, never an
  automatic full-history fetch. SafeOutputs `target-worktree` mode fetches only
  the target tip at depth 1. Cross-org repositories are partitioned into a
  separate trusted credential scope and passed with validated
  organization/project/repository coordinates. The checkout remote must match
  those coordinates exactly before attempting REST or git; mismatch or
  preparation failure stops the trusted task before Agent/executor execution.
  Same-org per-dir failures remain isolated warnings. The bearer remains
  shell-local or in masked `SYSTEM_ACCESSTOKEN` env and spawned-git
  `GIT_CONFIG_*`, never argv or `.git/config`. Runs outside AWF. See
  [`safe-outputs.md`](safe-outputs.md#create-pull-request).
- `azure-wif-refresh.js` — long-lived trusted sidecar for
  `mcp-servers.<name>.azure-auth`. It receives the initial Azure Pipelines
  workload-identity assertion and `System.AccessToken` in a one-shot stdin
  document, requests replacement assertions from `System.OidcRequestUri` using
  the runtime service-connection GUID, and atomically rotates a mode-0644 file
  inside a private mode-0700 host directory mounted read-only into
  the target MCP container. Request credentials remain in sidecar memory and
  never enter the agent, MCP environment, Docker arguments, logs, status
  documents, or artifacts. See
  [`mcp.md`](mcp.md#renewable-azure-workload-identity).
- `mcp-probe.js` — MCP readiness probe that runs in **every Agent job**
  right after MCPG starts. In `require` mode it is the always-on, fail-closed
  SafeOutputs availability check; in `warn` mode it is the `--debug-pipeline`
  probe of every configured MCP backend. Uses the official MCP TypeScript SDK
  client. See [What `mcp-probe.js` does](#what-mcp-probejs-does) and
  [`mcpg.md`](mcpg.md#pipeline-integration).

> **Internal-only.** `ado-script` is not a user-facing front-matter
> feature. Authors never write an `ado-script:` block in their agent
> markdown. The compiler decides when an `ado-script` bundle is needed
> and how to wire it. See [`docs/tools.md`](tools.md) for what *is*
> user-facing.

> **Test-only, not shipped: `executor-e2e`.** The workspace also contains a
> `src/executor-e2e/` harness that drives the deterministic Stage 3 executor
> E2E suite (see [`tests/executor-e2e/`](../tests/executor-e2e/)). It is **not**
> a runtime bundle: it is built to the non-root `test-bin/executor-e2e.js` by
> `npm run build:executor-e2e` (kept out of the main `build` chain and the
> release `ado-script/*.js` glob), and `executor-e2e` is listed in
> `NON_BUNDLE_DIRS` in `src/__tests__/bundle-coverage.test.ts` so the
> shipped-bundle guard ignores it. The compiler never references it.

> **Test-only, not shipped: `trigger-e2e`.** The workspace also contains a
> `src/trigger-e2e/` harness (with its own `__tests__/` subdirectory) that
> provides the `FACT_META` gate-spec table and end-to-end trigger-evaluation
> scenarios used by the gate unit tests. It is **not** a runtime bundle:
> it is not part of the main `build` chain, is listed in `NON_BUNDLE_DIRS` in
> `src/__tests__/bundle-coverage.test.ts`, and the compiler never references it
> directly. The `export-fact-catalog` build-time command (see
> [`docs/cli.md`](cli.md)) emits `fact-catalog.gen.json` into this directory
> so the `gate-spec.test.ts` test can deep-compare `FACT_META` against the
> Rust-side `Fact::ALL` registry, catching drift at CI time.

> **Test-only, not shipped: `compiler-smoke-e2e`.** The workspace also contains a
> `src/compiler-smoke-e2e/` harness that drives the smoke E2E suite (see
> [`tests/smoke/`](../tests/smoke/)). It stages every case declared in
> `tests/smoke/cases.json` to the fixed `.smoke/pipeline.yml` path on its own
> per-case `ado-aw-mirror` ref, then queues each against its credential *lane*
> definition (tracked in `tests/smoke/REGISTERED.md`) and asserts they all go
> green. Two modes, selected by `SMOKE_COMPILER_SOURCE`: `candidate` pins every
> case to the compiler artifact built by the current run, while `released`
> compiles with the latest release asset and requires release URLs to survive
> into the output.
> It is **not** a runtime bundle: it is built to the non-root `test-bin/compiler-smoke-e2e.js`
> by `npm run build:compiler-smoke-e2e` (kept out of the main `build` chain and the
> release `ado-script/*.js` glob), and `compiler-smoke-e2e` is listed in `NON_BUNDLE_DIRS`
> in `src/__tests__/bundle-coverage.test.ts` so the shipped-bundle guard ignores it. The
> compiler never references it.

## What `gate.js` does

`gate.js` is a single-shot Node program that runs as a step in the
pipeline's **Setup** job and decides whether the downstream Agent /
SafeOutputs jobs should execute. It evaluates a declarative `GateSpec`
against runtime facts (PR title, labels, changed files, build reason,
etc.) and emits exactly one `##vso[task.setvariable]` line:

```
##vso[task.setvariable variable=SHOULD_RUN;isOutput=true]true   (or false)
```

Downstream jobs gate themselves on that variable via a `condition:`
clause emitted by the compiler.

The gate is a *data interpreter*, not a code evaluator. The `GateSpec`
is a typed JSON document; predicates are dispatched via a `switch` on a
discriminated union. There is no `eval`, no `Function`, no `vm` — a
compromised compiler cannot use the spec to run arbitrary code on the
pipeline runner.

## What `import.js` does

`import.js` is a single-shot Node program. It reads the prompt file path
from `argv[2]` and resolves `{{#runtime-import path}}` markers in place.
The compiler runs it as a post-prepare-prompt step when
[`inlined-imports: false`](front-matter.md#inlined-imports). See
[`runtime-imports.md`](runtime-imports.md) for the author-facing marker
syntax.

### CLI contract

`import.js` takes **no environment variables** — all inputs are explicit
CLI flags, so the resolver cannot be influenced by ambient pipeline state:

```
node import.js <prompt-file> --base "$(Build.SourcesDirectory)" \
  --var "Build.SourcesDirectory=$(Build.SourcesDirectory)" \
  --var "Build.Repository.Name=$(Build.Repository.Name)"
```

- `--base <path>` — root that relative marker paths resolve against. The
  compiler always passes `$(Build.SourcesDirectory)` (ADO expands the macro
  before node runs), and the compiler-emitted marker for the agent body is a
  **trigger-repo-relative** path (e.g. `agents/foo.md`, or
  `self/agents/foo.md` under multi-checkout) — not
  absolute. `import.js` rejects absolute and `..` paths.
- `--var name=value` (repeatable) — a small, **compiler-owned allowlist** of
  non-secret ADO variables (currently `Build.BuildId`,
  `Build.Repository.ID`, `Build.Repository.Name`, `Build.SourcesDirectory`,
  `System.CollectionUri`, `System.TeamProject`, and `System.TeamProjectId`,
  defined by `PROMPT_ADO_VARS` in
  `src/compile/extensions/ado_script.rs`). ADO expands the `$(...)` macro into
  the bash arg at runtime, so `import.js` receives the concrete value and
  literally substitutes every `$(name)` occurrence in the **final** prompt
  (author body + inlined snippets). Unknown `$(...)` macros are left untouched.
  `import.js` never reads these from the environment; the allowlist is the set
  of `--var` flags the compiler emits, so an untrusted agent body cannot
  introduce new variables. This makes path anchors behave the same whether
  imports are inlined at compile time (where ADO expands the macro in the
  heredoc) or resolved here at runtime.

Resolution is single-pass: nested markers inside an inlined body are not
re-expanded.

The bundle lives at `import.js` and ships in the same
`ado-script.zip` release asset as `gate.js` and the nine
`exec-context-*.js` bundles listed in the workspace layout, so
pipelines download it through the same Agent-job asset flow.
`import.js` uses only the Node standard library, so the ncc bundle is
small (~1.5 KB) and carries no SDK dependency.

The Stage-2 threat-analysis prompt is **not** runtime-imported.
`src/data/threat-analysis.md` is `include_str!`'d into the `ado-aw`
binary and inlined into the emitted YAML at compile time, matching
gh-aw's pattern (their `threat_detection.md` ships with the setup
action and is read directly from disk — no marker, no resolver).

## What `exec-context-pr.js` does

`exec-context-pr.js` is a single-shot Node program that runs as the
**precompute step** of the PR contributor of the execution-context
extension. It runs in the Agent job *before* the agent step, inside
the AWF network-isolated sandbox's prepare phase.

It performs the work that used to live as ~190 lines of bash heredoc
inside `src/compile/extensions/exec_context/pr.rs`:

1. **Validate identifiers** — `PR_ID`, `SYSTEM_TEAMPROJECT`,
   `BUILD_REPOSITORY_NAME`, `SYSTEM_PULLREQUEST_TARGETBRANCH`, and
   `SYSTEM_PULLREQUEST_SOURCEBRANCH` are
   each matched against a strict allowlist regex (`validate.ts`)
   before any of them are interpolated into a git refspec or the
   agent prompt. On any failure the program writes
   `aw-context/pr/error.txt` and a `### PR context (unavailable)`
   fragment to the agent prompt, then exits 0 (soft fail: the agent
   still runs, but is told the context is missing).
2. **Resolve merge-base** — if the checkout is a synthetic
   merge-commit (parent count ≥ 3 per ADO's PR-validation flow),
   `merge-base.ts::resolveMergeBase` computes `git merge-base` over
   the two parents. If that cannot resolve in a shallow checkout, it
   fetches both target and source refs with bounded deepening
   (`--depth=200/500/2000`) and retries the parent merge-base. Otherwise
   it fetches both source and target at the same bounded depths and then
   runs `git merge-base` against `HEAD`. Same
   `BASE_SHA` semantics in both paths (git's true common ancestor).
3. **Stage artefacts** — writes `aw-context/pr/base.sha` and
   `aw-context/pr/head.sha` so the agent can `git diff $(cat
   .../base.sha)..$(cat .../head.sha)` itself.
4. **Append prompt fragment** — appends a `## PR context` section to
   `/tmp/awf-tools/agent-prompt.md` (path overridable via
   `AW_AGENT_PROMPT_FILE` for tests).

### Trust boundary

The bearer (`SYSTEM_ACCESSTOKEN`) is mapped into the Node process's
env by the wrapper bash step, but is **only** propagated into the
spawned `git` child process via `GIT_CONFIG_COUNT=1 / KEY_0 /
VALUE_0` env vars (see `git.ts::bearerEnv` + `runGit` in
`merge-base.ts`). It never appears in argv, is never written to
`.git/config`, and is never visible to the agent process (which is
spawned later, in a separate AWF child). The
`test_execution_context_pr_does_not_leak_system_accesstoken` Rust
test walks the emitted YAML and asserts this scoping.

### Env-var contract

| Env var | Source | Purpose |
|---|---|---|
| `SYSTEM_ACCESSTOKEN` | `$(System.AccessToken)` | ADO REST / git fetch bearer |
| `SYSTEM_PULLREQUEST_PULLREQUESTID` | `$(System.PullRequest.PullRequestId)` | PR identifier (validated numeric) |
| `SYSTEM_PULLREQUEST_TARGETBRANCH` | `$(System.PullRequest.TargetBranch)` | PR target branch for the fetch |
| `SYSTEM_TEAMPROJECT` | `$(System.TeamProject)` | ADO project name (validated) |
| `BUILD_REPOSITORY_NAME` | `$(Build.Repository.Name)` | Repository name (validated) |
| `BUILD_SOURCESDIRECTORY` | `$(Build.SourcesDirectory)` | Workspace root for `aw-context/` |
| `AW_AGENT_PROMPT_FILE` | (test override) | Override default `/tmp/awf-tools/agent-prompt.md` |

The bundle uses only `node:child_process` / `node:fs` / `node:path`
— no `azure-devops-node-api`, no `fetch`. The ncc'd bundle is ~8 KB.

## What `exec-context-pr-synth.js` does

`exec-context-pr-synth.js` is a single-shot Node program that runs as
the first step of the pipeline's **Setup** job, *before* any gate
step. It normalises the PR-identifier variables into the stable
`AW_PR_*` namespace so that every downstream consumer (the gate step
in the same job and the Agent job) can read a single set of names
regardless of whether the build is a real PR build or a CI build that
was *synth-promoted* to PR semantics.

### Why it exists

Azure DevOps Services ignores the YAML `pr:` block unless a
per-branch Build Validation policy is registered server-side. Without
that policy, a push to a feature branch fires the pipeline as
`Build.Reason = IndividualCI` even when an open PR exists. The synth
path closes that gap: it looks up the active PR for the build's source
branch and, if exactly one matches the agent's `on.pr` branch/path
filters, promotes the CI build to PR semantics.

Doing the real-vs-synth merge here (in TypeScript) — rather than
coalescing `$(System.PullRequest.X)` with `$(AW_SYNTHETIC_PR_X)` inside
step `env:` — is deliberate: ADO only evaluates `$[ ... ]` runtime
expressions inside the `variables:` block and `condition:` fields, NOT
inside step `env:` values, so the coalesce form silently passed the
literal expression string to downstream steps. Every consumer now reads
plain `$(AW_PR_*)` macros instead.

### Variables emitted

Each variable is emitted as **both** a `setOutput` (`isOutput=true`,
for cross-job consumption via
`dependencies.Setup.outputs['synthPr.<NAME>']`) and a regular `setVar`
(for same-job consumption via `$(<NAME>)` macros). Both forms are
required because `isOutput=true` does not register the variable in the
producing job's regular namespace — see the `setVar` doc-comment in
`scripts/ado-script/src/shared/vso-logger.ts`.

| Variable | Meaning |
|---|---|
| `AW_PR_ID` | Resolved PR id (real or synth); empty if not a PR build |
| `AW_PR_TARGETBRANCH` | Resolved target ref (`refs/heads/<name>`) |
| `AW_PR_SOURCEBRANCH` | Resolved source ref |
| `AW_PR_IS_DRAFT` | `"true"` / `"false"` / `""` (only meaningful on the synth path) |
| `AW_SYNTHETIC_PR` | `"true"` iff this build was synth-promoted (CI build + matched open PR); empty on real PR builds and non-promoted CI |
| `AW_SYNTHETIC_PR_SKIP` | `"true"` iff synth was attempted but no match was found (gates the Agent job to skip) |

### Runtime logic

All soft skips exit 0; only spec-decode and infrastructure errors exit
non-zero:

1. **Real PR build** — if `SYSTEM_PULLREQUEST_PULLREQUESTID` is
   non-empty (after stripping unsubstituted `$(name)` macro literals),
   copy the `SYSTEM_PULLREQUEST_*` env into `AW_PR_*` and return. No
   API call needed.
2. **GitHub-typed repo** — if `BUILD_REPOSITORY_PROVIDER` is `GitHub`,
   emit empty `AW_PR_*` plus `AW_SYNTHETIC_PR_SKIP=true` (ADO routes
   GitHub PR webhooks natively, so a CI build on a GitHub repo has no
   associated PR).
3. **Decode `PR_SYNTH_SPEC`** — base64-decode the compiler-emitted
   filter spec (`build_pr_synth_spec` in `src/compile/filter_ir.rs`).
   Corruption is a hard failure (exit 1).
4. **Fetch active PRs** whose `sourceRefName == BUILD_SOURCEBRANCH`.
5. **Branch filter** — keep PRs whose `targetRefName` matches
   `spec.branches.include` / `spec.branches.exclude`.
6. **Exactly-one rule** — a count other than 1 emits empty `AW_PR_*` +
   skip.
7. **Path filter** — if the agent declared `on.pr.paths`, fetch the
   latest PR iteration's changed files and skip unless at least one
   matches.
8. **Match** — emit the resolved `AW_PR_*` plus `AW_SYNTHETIC_PR=true`.

### Env-var contract

The compiler injects only the non-auto-injected `SYSTEM_ACCESSTOKEN` bearer
(via the shared bundle-auth applier — see [Bundle env contract](#bundle-env-contract))
plus the computed `PR_SYNTH_SPEC` on the `node exec-context-pr-synth.js` step.
Every predefined `System.*` / `Build.*` variable the bundle reads
(`SYSTEM_TEAMPROJECT`, `BUILD_REPOSITORY_ID`, `BUILD_REASON`,
`BUILD_REPOSITORY_PROVIDER`, `BUILD_SOURCEBRANCH`, `SYSTEM_PULLREQUEST_*`) is
auto-mapped into the process env by ADO at runtime, so it is **not**
re-projected on the step:

| Env var | Source | Purpose |
|---|---|---|
| `PR_SYNTH_SPEC` | compiled inline (base64) | The branch/path filter spec |
| `SYSTEM_ACCESSTOKEN` | `$(System.AccessToken)` (bundle-auth applier) | ADO REST auth |
| `SYSTEM_COLLECTIONURI` | ADO auto-injected | ADO org base URL (read via `getWebApi()`; falls back to `SYSTEM_TEAMFOUNDATIONCOLLECTIONURI`) |
| `SYSTEM_TEAMPROJECT` | ADO auto-injected | ADO project for the PR lookup |
| `BUILD_REPOSITORY_ID` | ADO auto-injected | Repository id for the PR lookup |
| `BUILD_REASON` | ADO auto-injected | Distinguishes CI from PR builds |
| `BUILD_REPOSITORY_PROVIDER` | ADO auto-injected | Detects GitHub-typed repos |
| `BUILD_SOURCEBRANCH` | ADO auto-injected | Source ref matched against active PRs |
| `SYSTEM_PULLREQUEST_*` | ADO auto-injected | Real-PR identifiers read verbatim |

The bundle lazy-imports `azure-devops-node-api` only when it needs to
call the PR REST endpoints (steps 4 and 7); real PR builds and
GitHub-typed repos return before any SDK load.

## What `mcp-probe.js` does

`mcp-probe.js` checks that MCP servers behind MCPG are actually serving
tools. MCPG's `/health` endpoint reports healthy even when the gateway
refused to launch a backend, and an agent without safe-output tools
otherwise "succeeds" with zero proposals, so the probe performs the real
MCP handshake instead. It uses the official MCP TypeScript SDK client
(`@modelcontextprotocol/sdk`, `StreamableHTTPClientTransport`), which
handles `initialize` → `notifications/initialized` → `tools/list` (with
pagination), protocol-version negotiation, the `Mcp-Session-Id` header, and
both `application/json` and `text/event-stream` responses.

For each server it:

1. Connects to `<gateway>/mcp/<server>` with `Authorization: <MCPG_API_KEY>`.
2. Requires an `Mcp-Session-Id` on the `initialize` response, a 2xx on every
   request, at least one tool, and every required tool — matched exactly or
   behind a gateway prefix (`<prefix>___<tool>`).
3. Retries a failed attempt every interval until the window closes (never
   sleeping past it; a zero window means one attempt). Each attempt's failure
   is logged as `Attempt N: <reason>`.
4. On success prints `✓ MCP backend '<server>' is ready on attempt N: K
   tool(s)` followed by one `  - <tool>` line per tool.

Modes:

- **`require`** — the always-on `Verify SafeOutputs MCP backend` step (server
  `safeoutputs`, the always-on diagnostic tools required, 60 s window, 3 s
  interval). On failure it emits `##vso[task.logissue type=error]` naming the
  last reason, sets the same-job `ADO_AW_SAFEOUTPUTS_PROBE_FAILED=true`
  variable, and exits 1. That variable gates the next step,
  `Diagnose SafeOutputs MCP backend (on failure)` (condition
  `and(failed(), eq(variables['ADO_AW_SAFEOUTPUTS_PROBE_FAILED'], 'true'))`),
  a small bash step that dumps MCPG `/health`, `docker ps -a`, and the MCPG
  container logs, so the bundle itself needs no Docker access. A
  configuration error also fails closed.
- **`warn`** — the `--debug-pipeline` `Verify MCP backends` step. Reads the
  server list from the agent's MCP config (`/tmp/awf-tools/mcp-config.json`),
  makes one attempt per server, turns every problem (including a backend that
  lists zero tools) into a warning, prints MCPG `/health`, and always exits 0.

### Env-var contract

All inputs come from the step's compiler-written `env:` block; nothing is
passed on argv. Contradictory or malformed input (for example both server
sources set) is a configuration error, which fails a `require` probe closed.

| Env var | Required | Meaning |
|---|---|---|
| `MCPG_API_KEY` | yes | MCPG gateway key, `$(MCP_GATEWAY_API_KEY)`. Sent only as the `Authorization` header; redacted from every line the bundle prints |
| `MCP_PROBE_MODE` | yes | `require` or `warn` |
| `MCP_PROBE_GATEWAY_URL` | yes | MCPG base URL (`http://localhost:8080`); http(s) only, no embedded credentials |
| `MCP_PROBE_SERVERS` | one of | Whitespace-separated server names |
| `MCP_PROBE_SERVERS_FROM_CONFIG` | one of | MCP client config whose `mcpServers` keys are probed |
| `MCP_PROBE_REQUIRED_TOOLS` | no | Whitespace-separated tools every server must advertise |
| `MCP_PROBE_TIMEOUT_SECONDS` | no (60) | Retry window; `0` = single attempt |
| `MCP_PROBE_INTERVAL_SECONDS` | no (3) | Pause between attempts |
| `MCP_PROBE_REQUEST_TIMEOUT_SECONDS` | no (30) | Per-request timeout |
| `MCP_PROBE_FAILURE_VARIABLE` | no | Same-job variable set to `true` when a `require` probe fails |

`Bundle::McpProbe` is `BundleAuth::None`: the probe talks only to the local
gateway and never sees an ADO token.

## Bundle env contract

Every compiler-emitted step that runs an ado-script bundle has an implicit
environment contract — which `process.env` keys the bundle reads. That contract
is modelled in [`src/compile/ado_bundle.rs`](../src/compile/ado_bundle.rs):

- **`Bundle`** enumerates every bundle with its on-disk `path()` and its
  `auth()` requirement (`BundleAuth::Bearer` for bundles that read
  `SYSTEM_ACCESSTOKEN` — for ADO REST via `getWebApi()` and/or git bearer auth
  via `bearerEnv` — `BundleAuth::None` otherwise).
- **`apply_bundle_auth(step, bundle, token)`** is the single chokepoint that
  projects `SYSTEM_ACCESSTOKEN` (from a `TokenSource`) into every
  bearer-requiring bundle step. `SYSTEM_ACCESSTOKEN` is the one ADO predefined variable that is
  **not** auto-injected — ADO maps it only when a step explicitly references
  it — so it must be projected. This applier is why a step can no longer ship
  without a bearer (the regression behind #1307).
- **`token_source_for(write_service_connection)`** unifies the
  `System.AccessToken` vs `SC_WRITE_TOKEN` selection shared by the Conclusion
  job and the Stage 3 executor.

Every other ADO predefined variable (`System.*`, `Build.*`) is auto-injected
into every script step's env under its SCREAMING_SNAKE name, so bundle steps
**must not** re-project them (e.g. `SYSTEM_TEAMPROJECT: $(System.TeamProject)`
is a redundant mirror). `is_redundant_ado_mirror` identifies such entries and
the contract tests — plus the compiled-YAML churn guard in
`tests/compiler_tests.rs` — assert migrated steps do not emit them. The ADO
collection URI is likewise read from the auto-injected `SYSTEM_COLLECTIONURI`
(`scripts/ado-script/src/shared/auth.ts::getWebApi`, see #1307), so it
is never part of a step's env contract.

Not every bundle authenticates to Azure DevOps. The `github-app-token` bundle
(issue #1316) is `BundleAuth::None`: it authenticates to the **GitHub** API with
its own App JWT / minted installation token, so it carries no
`SYSTEM_ACCESSTOKEN` and no ADO predefined mirrors. Its only env var is the
masked private-key secret (`GH_APP_PRIVATE_KEY`, and `GH_APP_TOKEN` for revoke);
every other, non-secret input (App ID, owner, repositories, output-variable
name, optional actor-output-variable name, api-url) is a single-quoted **argv
flag** rather than an env var, so a pipeline variable can never shadow it (ADO
injects pipeline variables into a step's env, but argv comes only from the
compiler-authored script). When GitHub App-backed SafeOutputs enable
`hide-older-comments`, the bundle also captures `app_slug` from the
JWT-authenticated installation lookup and emits the derived `<slug>[bot]`
login as a non-secret same-job variable. The Stage 3 executor uses that
identity for exact matching instead of sending the installation access token
to actor-discovery endpoints it cannot call.


## End-to-end data flow

```
       ┌──────────────────────┐
       │  Rust compiler       │
       │  (filter_ir.rs)      │
       └──────────┬───────────┘
                  │ build_gate_spec(...)  →  GateSpec  (JSON, base64)
                  ▼
       ┌──────────────────────┐
       │  Generated pipeline  │
       │  Setup job:          │
       │   1. UseNode@1       │
       │   2. curl + sha256   │     downloads ado-script.zip
       │      + unzip         │     from the matching ado-aw release
       │   3. node gate/index │     reads GATE_SPEC env var
       │      .js             │
       └──────────┬───────────┘
                  │ ##vso[task.setvariable variable=SHOULD_RUN;…]
                  ▼
       ┌──────────────────────┐
       │  Agent / SafeOutputs │  conditioned on SHOULD_RUN=true
       │  jobs                │
       └──────────────────────┘
```

The same `GateSpec` shape is generated as a JSON Schema by
`cargo run -- export-gate-schema` and converted to TypeScript by
`json-schema-to-typescript` into `src/shared/types.gen.ts`. The TS
gate evaluator imports from `types.gen.ts`, never from a hand-written
mirror of the IR — so the spec contract cannot drift between compiler
and evaluator. CI enforces this with a `git diff --exit-code` step on
the codegen output.

## `ado-proxy`: the same contract, applied to policy

`ado-proxy.js` is the credential-isolated Azure DevOps policy proxy. A host
step mounts it into `node:20-slim`, and AWF attaches that externally launched
container to its internal network (see
[`ado-proxy-design.md`](ado-proxy-design.md)). It is the
one bundle that is a **long-running server** rather than a single-shot step: it
starts before the agent and is torn down when the agent exits.

Because the compiler *emits* the policy document and the bundle *consumes* it,
the two must not diverge. The catalog of permitted Azure DevOps operations is
authored once, in Rust (`src/ado_proxy/catalog.rs`), and everything else is
generated from it by `npm run codegen`:

| Artefact | Produced by | Guards against |
|---|---|---|
| `schema/ado-proxy-catalog.schema.json` | `cargo run -- export-ado-proxy-catalog-schema` | — |
| `src/shared/ado-proxy-catalog.types.gen.ts` | `json2ts` over that schema | compiling against a stale *shape* |
| `src/ado-proxy/catalog.gen.json` | `cargo run -- export-ado-proxy-catalog` | a stale *policy* — `catalog-drift.test.ts` re-runs the exporter and fails on any diff |

A third guard runs at execution time: the compiler stamps
`catalog_version` into the emitted policy document, and the bundle refuses to
start unless it matches the version compiled into it. A stale mounted policy
file therefore fails closed instead of silently under-enforcing. The same
startup check rejects an unrecognized policy key, and a policy whose
`protected_hosts` omits any catalogued host — either would let a host the
catalog expects to police take the unchecked byte-tunnel path instead.

This mirrors the `export-gate-schema` / `export-fact-catalog` pattern above.

### Modules inside `ado-proxy.js`

Unlike the single-shot bundles, `ado-proxy` is split by security concern so
each boundary can be tested in isolation:

| Module | Responsibility |
|---|---|
| `config.ts` | Parse argv / env and the mounted policy document. Fail-closed on anything unrecognized, including nested scope keys. |
| `catalog.ts` | Load the generated snapshot; canonicalize hosts (case, `host:port`, trailing DNS dot) for the protected-set check. |
| `route.ts` | Normalize the request target and match catalog route templates. Refuses ambiguous encodings rather than rewriting them. |
| `api-version.ts` | Resolve the API version from both the query string and the `Accept` header, and reject disagreement or an out-of-window value. |
| `scope.ts` | Build the organization-relative current/additional scope index once at startup, preserving repository-only grants. |
| `policy.ts` | The allow/deny decision: method, denied family, route, capability, version, query, and scope. |
| `headers.ts` | Allow-list request and response headers; strip every client credential. |
| `token.ts` | Hold the one-shot stdin bearer in memory. |
| `ca.ts` | Parse the versioned stdin material document (CA, per-host leaves, bearer) and publish only the public PEM. |
| `upstream.ts` | CONNECT through Squid — the sidecar's only route out. |
| `response.ts` | Bound and filter response bodies; validate organization-addressed reads against the organization-relative scope index. |
| `log.ts` | The schema-versioned, sanitized JSONL decision stream. |
| `server.ts` | Wire the two request paths together. |

`proxy.e2e.test.ts` exercises the assembled server against a fake Squid and a
fake Azure DevOps with a canary bearer, asserting both that an allowed read
carries the injected credential and that every denial is refused *before* the
upstream is contacted. It needs `openssl` on `PATH` (CI has it; on Windows the
test also looks in the Git for Windows toolchain).

## Runtime stages inside `gate.js`

`gate.js`'s entry point is `src/gate/index.ts`. It runs five stages,
all single-shot, all fail-closed on error:

1. **Decode + size-cap** — base64-decode `GATE_SPEC`, reject if the
   decoded JSON exceeds `MAX_SPEC_DECODED_BYTES` (256 KiB), then
   `JSON.parse`.
2. **Pre-flight validation** — walk the predicate tree and throw on
   any unknown `type` discriminant. This catches version drift between
   a newer compiler and an older bundled `gate.js` before fact
   acquisition runs, so the failure mode is "loud" rather than "silent
   skip when the dependent fact is unavailable". Deliberately runs
   **before** `runBypass` so a malformed spec fails fast regardless of
   build reason.
3. **Bypass** — if `ADO_BUILD_REASON` does not match
   `spec.context.build_reason` (e.g. spec is for `PullRequest` but the
   build is `Manual`), auto-pass: emit `SHOULD_RUN=true`, tag the
   build, complete `Succeeded`, exit.
4. **Fact acquisition** — for every `FactSpec` in the spec, either
   read a pipeline env var (`isPipelineVarFact`) or call the ADO REST
   API (`pr_metadata`, `pr_labels`, `changed_files`, …). Each per-fact
   failure is recorded in the `PolicyTracker` and dispatched via that
   fact's `failure_policy` (`fail_closed` / `fail_open` /
   `skip_dependents`).
5. **Predicate evaluation** — for each `CheckSpec`, the
   `PolicyTracker` decides whether the check is `evaluate`, `pass`,
   `skip`, or `fail` based on which referenced facts are still
   available. Evaluator dispatches the predicate via the `switch` in
   `evaluatePredicate`. Failing checks emit `addBuildTag` and the
   overall `SHOULD_RUN` is `true` iff every check is `pass` or `skip`.

If `SHOULD_RUN` ends up `false`, `selfCancelIfRequested` issues a
best-effort `BuildStatus.Cancelling` PATCH so the pipeline run is
visibly cancelled in the ADO UI rather than just paused on a gated
job.

## Runtime env-var contract

The compiler injects these environment variables on the
`bash: node gate.js` step. `gate.js` reads them via
`process.env`:

| Env var | Source | Purpose |
|---|---|---|
| `GATE_SPEC` | compiled inline (base64) | The full `GateSpec` JSON |
| `SYSTEM_ACCESSTOKEN` | `$(System.AccessToken)` | ADO REST auth |
| `SYSTEM_COLLECTIONURI` | ADO auto-injected | ADO org base URL (read via `getWebApi()`; falls back to `SYSTEM_TEAMFOUNDATIONCOLLECTIONURI`) |
| `ADO_BUILD_REASON` | `$(Build.Reason)` | Used by the bypass branch |
| `ADO_BUILD_ID` | `$(Build.BuildId)` | Used for `selfCancelIfRequested` |
| `ADO_PROJECT` / `ADO_REPO_ID` / `ADO_PR_ID` | compiler-injected | PR-derived facts |
| `ADO_*` (fact-specific) | `Fact::ado_exports()` in Rust | Per-fact pipeline-variable readers (e.g. `ADO_PR_TITLE`, `ADO_SOURCE_BRANCH`) |
| `ADO_API_TIMEOUT_MS` | optional override | Per-attempt timeout for every ADO REST call. Default 30 000. On timeout, the call is retried once; if the retry also times out, the gate falls back to the per-fact `FailurePolicy`. |

The exact contract for pipeline-variable facts (which env var maps to
which `FactKind`) lives in **two places** that must stay in lockstep:

- Rust: `Fact::ado_exports()` in `src/compile/filter_ir.rs`
- TS: `ENV_BY_FACT` plus the `FactKind` union in
  `scripts/ado-script/src/shared/env-facts.ts`

The codegen drift check only mirrors the `GateSpec` *shape*, not the
env-var mapping, so when adding a new pipeline-variable fact you must
update both sides by hand. `Fact::ado_exports()` carries a docstring
pointing at the TS mirror as a reminder.

## Workspace layout

```
scripts/ado-script/
├── package.json                 # type:module; dep: azure-devops-node-api (lazy-imported)
├── tsconfig.json                # strict; noUncheckedIndexedAccess; NodeNext
├── src/
│   ├── shared/                  # Reusable across all bundles
│   │   ├── types.gen.ts         # AUTO-GENERATED from Rust IR — do not edit
│   │   ├── auth.ts              # WebApi factory; SDK is dynamic-imported here
│   │   ├── ado-client.ts        # azure-devops-node-api wrapper + retry + timeout + pagination
│   │   ├── env-facts.ts         # Pipeline-variable readers + ENV_BY_FACT + BRANCH_FACTS + ref-prefix stripping
│   │   ├── policy.ts            # PolicyTracker state machine
│   │   ├── vso-logger.ts        # ##vso[…] emitters with property/message escaping; complete() is idempotent
│   │   ├── git.ts               # execFile wrappers + bearerEnv helper (promoted from exec-context-pr/ in Stage 0)
│   │   ├── merge-base.ts        # synthetic-merge detection + progressive-deepening fetch (promoted from exec-context-pr/)
│   │   ├── validate.ts          # identifier regex guards (promoted from exec-context-pr/)
│   │   ├── prompt.ts            # agent-prompt-file append helpers (promoted from exec-context-pr/)
│   │   └── build.ts             # Build REST helpers (added in Stage 2; used by pipeline / ci-push / pr.checks)
│   ├── gate/                    # gate.js entry point + per-concern modules
│   │   ├── index.ts             # main(): decode → preflight → bypass → facts → eval → emit
│   │   ├── bypass.ts            # build-reason auto-pass
│   │   ├── facts.ts             # fact acquisition (env + REST)
│   │   ├── predicates.ts        # 11 predicate evaluators + validatePredicateTree + glob ReDoS hardening
│   │   └── selfcancel.ts        # best-effort build cancellation
│   ├── import/                  # import.js entry point + runtime prompt resolver
│   │   ├── index.ts             # main(): expand runtime-import markers in place
│   │   └── __tests__/           # marker, path-resolution, and single-pass coverage
│   ├── exec-context-pr/         # exec-context-pr.js entry point + PR precompute
│   │   ├── index.ts             # main(): validate → resolve merge-base → stage SHAs → append prompt
│   │   │                        # (imports validate/git/merge-base/prompt from ../shared/)
│   │   └── __tests__/           # end-to-end / integration tests live here; the
│   │                            # per-module unit tests moved with their modules
│   │                            # into ../shared/__tests__/
│   ├── exec-context-pr-synth/   # exec-context-pr-synth.js entry point + synthetic-PR resolver
│   │   ├── index.ts             # main(): real-PR / GitHub / synth-promote branch resolution → emit AW_PR_*
│   │   ├── match.ts             # branch/path include-exclude glob matching
│   │   ├── spec.ts              # PR_SYNTH_SPEC base64 decode + validation
│   │   └── __tests__/           # unit tests across the three modules
│   ├── exec-context-manual/     # exec-context-manual.js entry point + manual-context precompute
│   │   ├── index.ts             # main(): collect PARAM_* env vars → JSON snapshot → prompt fragment
│   │   └── __tests__/           # unit tests for success / failure / sanitisation paths
│   ├── exec-context-pipeline/   # exec-context-pipeline.js entry point + pipeline-completion precompute
│   │   ├── index.ts             # main(): validate TriggeredBy ids → fetch upstream Build via REST → stage + prompt
│   │   └── __tests__/           # unit tests for validate / success / failure / sanitisation paths
│   ├── exec-context-ci-push/    # exec-context-ci-push.js entry point + CI/push diff context
│   │   ├── index.ts             # main(): find last green build → stage changed files / commits → prompt
│   │   └── __tests__/           # unit tests for success / fallback / sanitisation paths
│   ├── exec-context-workitem/   # exec-context-workitem.js entry point + PR-linked work-item context
│   │   ├── index.ts             # main(): fetch linked WIs → stage metadata + descriptions → prompt
│   │   └── __tests__/           # unit tests for fetch / truncation / sanitisation paths
│   ├── exec-context-schedule/   # exec-context-schedule.js entry point + scheduled-run diff context
│   │   ├── index.ts             # main(): find prior scheduled success → stage changed files / commits → prompt
│   │   └── __tests__/           # unit tests for success / no-baseline / sanitisation paths
│   ├── exec-context-pr-checks/  # exec-context-pr-checks.js entry point + PR validation checks context
│   │   ├── index.ts             # main(): fetch policy/build checks → stage failing/succeeded JSON → prompt
│   │   └── __tests__/           # unit tests for checks filtering / sanitisation paths
│   ├── exec-context-repo/       # exec-context-repo.js entry point + repository identity context
│   │   ├── index.ts             # main(): stage branch/SHA/tag/commits-since-tag facts → prompt
│   │   └── __tests__/           # unit tests for identity / tag fallback / sanitisation paths
│   ├── conclusion/              # conclusion.js entry point + Conclusion-job reporter
│   │   ├── index.ts             # main(): inspect upstream results + safe-outputs manifest → file/append work items
│   │   └── __tests__/           # unit tests for signal detection and work-item filing behaviour
│   ├── github-app-token/        # github-app-token.js entry point + GitHub App token minter
│   │   ├── index.ts             # main(): RS256 JWT → resolve installation → mint scoped installation token → masked same-job variable
│   │   └── __tests__/           # unit tests for JWT signing / installation resolution / token minting
│   ├── prepare-pr-base/         # prepare-pr-base.js entry point + create-pull-request base-ref fetch/deepen
│   │   ├── index.ts             # main(): fetch/deepen target branch + set origin/HEAD so mcp.rs finds a diff base
│   │   └── __tests__/           # unit tests for fetch/deepen + origin/HEAD + benign-failure paths
│   ├── ado-proxy/               # ado-proxy.js entry point + credential-isolated ADO policy proxy
│   │   ├── index.ts             # main(): starts the trusted HTTP proxy server
│   │   ├── server.ts            # HTTP server, request routing
│   │   ├── policy.ts            # scope/capability policy evaluation
│   │   ├── scope.ts             # organization-relative current/additional scope index
│   │   ├── catalog.ts           # versioned deny-by-default read-operation catalog
│   │   ├── catalog.gen.json     # generated by `cargo run -- export-ado-proxy-catalog`
│   │   ├── route.ts / upstream.ts / response.ts / headers.ts / token.ts / config.ts / api-version.ts / ca.ts / log.ts
│   │   └── *.test.ts            # per-module unit tests + `proxy.e2e.test.ts`
│   ├── azure-wif-refresh/       # azure-wif-refresh.js entry point + renewable WIF assertion sidecar
│   │   ├── index.ts             # main(): rotate a private token file for user-defined stdio MCP servers
│   │   └── __tests__/           # unit tests for rotation and isolation behaviour
│   ├── mcp-probe/               # mcp-probe.js entry point + MCP readiness probe (MCP TypeScript SDK client)
│   │   ├── index.ts             # main(): require (fail-closed SafeOutputs check) / warn (debug probe) modes
│   │   ├── config.ts            # env contract parsing + validation
│   │   ├── probe.ts             # one SDK handshake + tools/list attempt; bounded retry loop; tool matching
│   │   └── __tests__/           # fake Streamable-HTTP MCP server + behavioural tests
│   ├── trigger-e2e/             # test-only: FACT_META gate-spec table + trigger-evaluation E2E scenarios (not a bundle)
│   │   ├── gate-spec.ts         # FACT_META mirror of Rust Fact::ALL; drift-guarded by export-fact-catalog + fact-catalog.gen.json
│   │   ├── fact-catalog.gen.json # generated by `cargo run -- export-fact-catalog`; deep-compared by gate-spec.test.ts
│   │   └── __tests__/           # gate-spec drift tests and trigger-evaluation scenario tests
│   ├── executor-e2e/            # test-only: Stage 3 safe-output E2E harness (not a bundle; built to test-bin/executor-e2e.js)
│   └── compiler-smoke-e2e/      # test-only: lane-based smoke E2E orchestrator (not a bundle; built to test-bin/ by build:compiler-smoke-e2e)
├── test/                        # End-to-end smoke tests against built bundles (gate, import, exec-context-pr, mcp-probe, …)
├── gate.js                      # ncc bundle output (gitignored)
├── import.js                    # ncc bundle output (gitignored)
├── exec-context-pr.js           # ncc bundle output (gitignored)
├── exec-context-pr-synth.js     # ncc bundle output (gitignored)
├── exec-context-manual.js       # ncc bundle output (gitignored)
├── exec-context-pipeline.js     # ncc bundle output (gitignored)
├── exec-context-ci-push.js      # ncc bundle output (gitignored)
├── exec-context-workitem.js     # ncc bundle output (gitignored)
├── exec-context-schedule.js     # ncc bundle output (gitignored)
├── exec-context-pr-checks.js    # ncc bundle output (gitignored)
├── exec-context-repo.js         # ncc bundle output (gitignored)
├── conclusion.js                # ncc bundle output (gitignored)
├── approval-summary.js          # ncc bundle output (gitignored)
├── github-app-token.js          # ncc bundle output (gitignored)
├── prepare-pr-base.js           # ncc bundle output (gitignored)
├── ado-proxy.js                 # ncc bundle output (gitignored)
├── azure-wif-refresh.js         # ncc bundle output (gitignored)
└── mcp-probe.js                 # ncc bundle output (gitignored)
```

The release workflow (`.github/workflows/release.yml`) runs
`npm ci && npm run build`, then globs `scripts/ado-script/*.js` — which
captures every bundle, including `gate.js`, `import.js`,
`exec-context-pr.js`, `exec-context-pr-synth.js`,
`exec-context-manual.js`, `exec-context-pipeline.js`,
`exec-context-ci-push.js`, `exec-context-workitem.js`,
`exec-context-schedule.js`, `exec-context-pr-checks.js`,
`exec-context-repo.js`, `conclusion.js`, `approval-summary.js`,
`github-app-token.js`, `prepare-pr-base.js`, `ado-proxy.js`,
`azure-wif-refresh.js`, and `mcp-probe.js` — into the
`ado-script.zip` release asset. Pipelines download that asset at
runtime by URL pinned to the compiler's `CARGO_PKG_VERSION`, verify
its SHA-256 against the `checksums.txt` asset, then extract.

## Schema codegen

`types.gen.ts` is derived from the Rust IR via
[`schemars`](https://crates.io/crates/schemars) →
[`json-schema-to-typescript`](https://www.npmjs.com/package/json-schema-to-typescript):

```
┌──────────────────────────┐   schemars   ┌──────────────────────────┐
│ src/compile/filter_ir.rs │ ───────────► │ schema/gate-spec.schema  │
│ #[derive(JsonSchema)]    │              │     .json                │
└──────────────────────────┘              └────────────┬─────────────┘
                                                       │ json2ts
                                                       ▼
                                       ┌──────────────────────────────┐
                                       │ src/shared/types.gen.ts      │
                                       │ (consumed by gate/*.ts)      │
                                       └──────────────────────────────┘
```

`npm run codegen` runs both stages. The CI workflow
(`.github/workflows/ado-script.yml`) regenerates the file and runs
`git diff --exit-code` to fail on drift, on both PRs and pushes to
`main`. If you change the IR shape in Rust, run
`cd scripts/ado-script && npm run codegen` and commit the regenerated
`types.gen.ts`.

The Rust subcommand that emits the schema is intentionally hidden:

```sh
cargo run -- export-gate-schema --output schema/gate-spec.schema.json
```

## How the bundles are wired into emitted pipelines

`AdoScriptExtension`
(`src/compile/extensions/ado_script.rs`) is the always-on single
extension that owns all `ado-script` wiring. It has two independent
features, each emitted **into the job that actually consumes the
bundle**:

### Setup job (gate evaluator)

When `filters:` lowers to non-empty checks, `AdoScriptExtension::declarations()`
returns three typed `Declarations::setup_steps` entries for the Setup job:

1. **`UseNode@1`** — installs Node 22.x LTS, capped at
   `timeoutInMinutes: 5`.
2. **`curl` download + verify + extract** — fetches `checksums.txt`
   and `ado-script.zip` from the `githubnext/ado-aw` release matching
   `CARGO_PKG_VERSION`, verifies the zip's SHA-256, then
   `unzip -o /tmp/ado-aw-scripts/ado-script.zip -d /tmp/ado-aw-scripts/`.
   Also capped at `timeoutInMinutes: 5`.
3. **`bash: node '/tmp/ado-aw-scripts/ado-script/gate.js'`** —
   runs the gate with `GATE_SPEC` and the env-var contract documented
   above.

### Agent job (bundle delivery + runtime-import resolver + PR-context precompute)

Every Agent job gets the install + download pair: the always-on,
fail-closed SafeOutputs probe (`mcp-probe.js`) runs right after MCPG starts,
so `collect_extensions` sets `AdoScriptExtension::mcp_probe_active`
unconditionally — even for a workflow with no configured safe outputs and
`inlined-imports: true`. The other activation reasons (`inlined-imports:
false`, execution-context contributors, safe-outputs summary, GitHub App
token, create-pull-request base prep, Azure MCP auth, ado-proxy) still exist
as fields so each consumer's dependency on the shared download stays explicit.
`AdoScriptExtension::declarations()` returns the pair in
`Declarations::agent_prepare_steps`, which the Agent job emits before
`Start MCP Gateway (MCPG)`:

1. **`UseNode@1`** — same shape as above.
2. **`curl` download + verify + extract** — same artefact, same
   verification.
3. **`bash: node '/tmp/ado-aw-scripts/ado-script/import.js'`** —
   expands `{{#runtime-import …}}` markers in
   `/tmp/awf-tools/agent-prompt.md` in place. See
   [`runtime-imports.md`](runtime-imports.md) for marker syntax.
   **Only emitted when `inlined-imports: false`.**

The MCP probe steps (`Verify SafeOutputs MCP backend`, its failure-only
`Diagnose SafeOutputs MCP backend (on failure)` companion, and the
`--debug-pipeline` `Verify MCP backends`) are emitted by
`push_agent_mcp_startup_steps` in `src/compile/agentic_pipeline.rs`, right
after MCPG starts (and after `Verify trusted topology peers` when ado-proxy is
enabled), before create-pull-request base preparation and the Copilot run.
Because the System-phase `UseNode@1` runs before any Runtime-phase
`runtimes.node` install, a user-pinned Node version is still the one on
`PATH` when the probe runs; bundles that run after the Runtime phase need
Node 18 or newer (global `fetch`).

The PR-context precompute step (`node exec-context-pr.js`) is owned
by `ExecContextExtension` (not `AdoScriptExtension`) and emitted through
its own Tool-phase `Declarations::agent_prepare_steps`. Phase ordering
(`AdoScriptExtension::phase() == System` < `ExecContextExtension::phase() == Tool`)
guarantees the bundle is installed and on disk before the
exec-context invocation runs.

### Per-job download (NOT a duplication bug)

ADO jobs use **isolated VMs** — `/tmp` is not shared between jobs.
The `ado-script.zip` bundle therefore has to be downloaded once per
job that consumes it. When both Setup and Agent need it, install +
download steps appear in **both**. That's correct architecture given
ADO's topology, not waste.

### What gets emitted, by case

The rows below assume the synthetic-PR resolver is **not** active
(`pr_trigger_for_synth = None`):

| Setup consumer | Agent consumer | Setup-job steps | Agent-job extra steps |
|---|---|---|---|
| no gate    | none                                   | (no Setup job)                      | install + download + probe          |
| no gate    | `inlined-imports: false` only          | (no Setup job)                      | install + download + resolver + probe |
| no gate    | execution-context contributor(s) only | (no Setup job)                      | install + download + exec-context bundle(s) + probe |
| no gate    | resolver + execution-context          | (no Setup job)                      | install + download + resolver + exec-context bundle(s) + probe |
| gate       | none                                   | install + download + gate           | install + download + probe          |
| gate       | any combination of resolver / exec-context | install + download + gate       | install + download + (resolver?) + (exec-context bundle(s)?) + probe |

When the synthetic-PR resolver **is** active
(`pr_trigger_for_synth = Some(_)`, i.e. `synthetic_pr_active()` is
true) the Setup job gains the `synthPr` step (`node
exec-context-pr-synth.js`) before any gate step — and the Setup job is
emitted even with no gate:

| Setup consumer | Setup-job steps | Agent-job extra steps |
|---|---|---|
| synth-PR (no gate) | install + download + synth-PR | (per Agent consumer above) |
| gate (no synth-PR) | install + download + gate | (per Agent consumer above) |
| synth-PR + gate    | install + download + synth-PR + gate | (per Agent consumer above) |

The "Setup consumer" column is gated on `filters:` lowering to non-empty
checks **or** `synthetic_pr_active()` being true. The "Agent consumer"
columns are gated on `inlined-imports: false` (resolver) and the PR
contributor's activation predicate (exec-context-pr; see
`pr_contributor_will_activate` in
`src/compile/extensions/exec_context/mod.rs`). The Agent-job install +
download and the `mcp-probe.js` probe are always present.

The IR-to-bash codegen that produces the gate step is
`compile_gate_step_external` in `src/compile/filter_ir.rs`.

## Modifying `ado-script`

### Add a new predicate

1. Add a `Predicate` + `PredicateSpec` variant in
   `src/compile/filter_ir.rs`. Run `cargo test` and update spec tests.
2. In `scripts/ado-script/`, run `npm run codegen` so `types.gen.ts`
   picks up the new variant.
3. Add a `case` to the `switch` in
   `src/gate/predicates.ts::evaluatePredicate`.
4. Add the new type name to `KNOWN_PREDICATE_TYPES` (right above the
   `validatePredicateTree` function). **Both updates are required** —
   the drift test
   `KNOWN_PREDICATE_TYPES stays in sync with evaluatePredicate switch`
   in `predicates.test.ts` will fail if you forget either.
5. Add a vitest case under
   `src/gate/__tests__/ports/<new-predicate>.test.ts`.

### Add a new pipeline-variable fact

1. Add a `Fact` variant in `src/compile/filter_ir.rs` and update
   `Fact::ado_exports()`. (Its docstring reminds you about step 3.)
2. `npm run codegen` to regenerate types.
3. Add an entry to `ENV_BY_FACT` and extend the `FactKind` union in
   `scripts/ado-script/src/shared/env-facts.ts`. Without this step the
   gate silently treats the fact as missing.
4. If the fact value is ref-shaped (e.g. a branch name), add it to
   the exported `BRANCH_FACTS` set so the read-time strip is applied.

### Add a new bundle (e.g. `poll.js`)

1. Create `src/poll/index.ts` and supporting modules under
   `scripts/ado-script/src/poll/`. Reuse anything in `src/shared/`.
2. Add a build script to `package.json`:
   ```json
   "build:poll": "ncc build src/poll/index.ts -o .ado-build/poll -m -t && node -e \"const fs=require('node:fs'); fs.copyFileSync('.ado-build/poll/index.js','poll.js'); fs.rmSync('.ado-build/poll',{recursive:true,force:true});\""
   ```
   and extend `build` to also run it.
3. Add vitest tests under `src/poll/__tests__/`.
4. Wire from a new `CompilerExtension` (or extend an existing one)
   that downloads `ado-script.zip` (already a release asset) and
   invokes `node /tmp/ado-aw-scripts/ado-script/poll.js`
   as a runtime step.
5. Update release packaging to include `scripts/ado-script/poll.js`
   in `ado-script.zip` alongside other bundles.

### Local development loop

From `scripts/ado-script/`:

```sh
npm ci                 # one-time
npm run codegen        # regenerate types.gen.ts (compiles ado-aw first)
npm test               # vitest unit tests
npm run typecheck      # strict tsc --noEmit
npm run build          # ncc-bundle all ado-script JS helpers
npm run test:smoke     # build + smoke test the bundles end-to-end
```

The Rust-side E2E gate test compiles a real agent, extracts the
emitted `GATE_SPEC`, and shells out to the bundled `gate.js`:

```sh
cargo test --test gate_e2e -- --ignored --nocapture
```

## Bundle-size budget

Each bundled artifact must stay **under 5 MB**. The entry-point
chunk for `gate.js` is ~78 KB; the lazy-imported
`azure-devops-node-api` SDK lives in a separate ~2.7 MB chunk loaded
only when an ADO REST call is needed. Pipelines that bypass or rely
only on pipeline-variable facts never load the SDK. `mcp-probe.js` is
~950 KB because it inlines the MCP TypeScript SDK client (and its `zod` /
`ajv` schema validation); only the client modules are bundled, not the
SDK's server-side dependencies.

If a future bundle blows the budget:

- First, check ncc's `--minify` and `--target` flags.
- If still too large, weigh dropping `azure-devops-node-api` in favor
  of hand-rolled `fetch` for the hot endpoints. The retry / timeout /
  pagination helpers in `src/shared/ado-client.ts` are written so
  they could wrap either approach.

## Out of scope (explicitly)

- A user-facing `ado-script:` front-matter block. Letting authors run
  arbitrary TypeScript at pipeline runtime would bypass the
  safe-output trust boundary and require sandboxing the project does
  not have.
- Migrating the safe-output executors (`src/safe_outputs/*.rs`) to
  Node. Stage 3 keeps a Rust-only execution path.
- Migrating the agent-stats parser. It runs in-pipeline as part of
  Stage 1 wrap-up and has no TypeScript dependency need.
- Bundling Node itself. Pipelines install Node via `UseNode@1`.

## See also

- [`filter-ir.md`](filter-ir.md) — the IR consumed by `gate.js`.
- [`extending.md`](extending.md) — generic compiler-extension guide.
