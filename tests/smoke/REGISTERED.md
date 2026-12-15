# Registering the ADO CI pipelines

Keep the project private. Store the live definition IDs, internal URLs, identities,
and authorization records in the CI project's private runbook, not in this repo.
ADO runs these pipelines directly. No ADO token or project settings are needed in
GitHub Actions.

| Definition | Source | Trigger |
| --- | --- | --- |
| Agentic smoke lane | `ado-aw-mirror:/.smoke/pipeline.yml` | API only |
| Candidate compiler smoke | `tests/smoke/azure-pipelines-candidate.yml` | Nightly and comment-gated PR |
| Released smoke | `tests/smoke/azure-pipelines-release.yml` | Daily |
| ADO-script E2E | `tests/ado-script-e2e/azure-pipelines.yml` | PR and scheduled |
| Executor E2E | `tests/executor-e2e/azure-pipelines.yml` | PR and scheduled |
| Executor E2E queue target | `tests/executor-e2e/queue-target.yml` | API only |
| Trigger E2E | `tests/trigger-e2e/azure-pipelines.yml` | Daily |
| Trigger E2E victim | `ado-aw-mirror:/tests/trigger-e2e/victim-pipeline.yml` | API only |

Register the GitHub-backed definitions with the Azure Pipelines GitHub App
connection for `githubnext/ado-aw`. Use the Microsoft-hosted `ubuntu-22.04`
image and authorize the hosted pool per definition. Seed `ado-aw-mirror`
with `main` and the permanent `ado-aw-smoke-candidate-base` ref. Make the
latter the lane's default branch, with [inert-child.yml](inert-child.yml)
at `/.smoke/pipeline.yml`. A manual run on the default ref must fail at
**Reject inert candidate-smoke base**. Seed `ado-aw-e2e-fixture` with the
fixture refs and authorize it on the lane and ADO-script E2E. Create
`agent-definitions` as the executor scratch repo and a project wiki for the
wiki scenarios.

## Definition variables

Set these on the relevant ADO pipeline definitions, not at queue time.
Use masked variables for the feed URLs, trigger ID lists, and sibling project.
The smoke harness uses the collection URI and project supplied by ADO and
fills those into its fixtures only when staging them to the private mirror.

| Variable | Definitions | Value |
| --- | --- | --- |
| `CRATES_IO_FEED` | Candidate, executor E2E | Sparse Cargo index URL of the internal Rust feed |
| `RUST_TOOLCHAIN_FEED` | Candidate, executor E2E | NuGet v3 index URL of the Rust toolchain feed |
| `SMOKE_LANE_AGENTIC_DEFINITION_ID` | Both smoke orchestrators | Agentic lane definition ID |
| `SMOKE_PR_DEFINITION_IDS` | Both smoke orchestrators | Comma-separated ADO-script and executor E2E definition IDs |
| `SMOKE_NON_PR_DEFINITION_IDS` | Both smoke orchestrators | Comma-separated IDs for every lane, both trigger E2E definitions, the executor queue target, and released smoke |
| `SMOKE_OUT_OF_SCOPE_PROJECT` | Candidate | Name of a sibling project deliberately outside the smoke workflow's scope |

The candidate orchestrator also audits its own comment gate. Update both
audit lists when registering or removing definitions. No infrastructure
lane is needed until a case uses it.

`GITHUB_TOKEN` belongs only on the agentic lane. Set the optional
issues-only tokens `EXECUTOR_E2E_GITHUB_TOKEN` and `TRIGGER_E2E_GITHUB_TOKEN`
only on their respective definitions. Use
[`rotate-ci-secrets.ps1`](../../scripts/rotate-ci-secrets.ps1) to enter
tokens without echoing them.

## Access and cutover

- Authorize `ado-aw-ci-read` only on the agentic lane. Authorize
  `ado-aw-ci-write` on the lane, victim, executor and trigger E2E, and smoke
  orchestrators. Both are workload-identity connections with separate
  Azure DevOps identities. Limit the write identity's Git access to the
  mirror and scratch repositories.
- Grant build permissions only on the ado-aw definitions that need them.
  The orchestrators need to read audited definitions and queue, inspect,
  tag, and stop their lane runs. The E2E suites also need to queue and inspect
  their designated victim or queue target and exercise tags and attachments
  on their own test builds. The lane build identity needs read access to
  the candidate orchestrator's build artifacts for pinned candidate runs.
- The project build identity needs **Feed and Upstream Reader
  (Collaborator)** on the Rust and test feeds. The read service connection's
  identity also needs Collaborator on `ado-aw-ci-test-feed` for the
  workload-identity package smoke. Do not create the intentionally
  ungranted `ado-aw-ci-test-feed-not-granted`.
- Disable fork builds, fork secrets, and fork full-access tokens on every
  credentialed PR definition. Require a maintainer comment before candidate
  smoke runs on a PR. Do not upload private ADO logs or artifacts to GitHub.
  Azure Pipelines' own GitHub status integration can still link to a run.
- Verify the smoke and E2E definitions in the private project before
  disabling their counterparts in the previous project. Trigger E2E
  fast-forwards its mirror of GitHub `main`; the victim YAML on that branch
  must be compatible before the full suite can pass.
