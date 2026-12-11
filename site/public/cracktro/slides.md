# Cracktro slide list

The ado-aw deck: every slide is ILLUSTRATIVE. The runtime generates each band header from `bands`; it is listed
here too. Each slide has a unique stable Id, Summary, Keywords and at least two caption turns. A docs build
refreshes captions.js after changes to this list.

### ado-aw compiles agents into safe Azure DevOps pipelines {#title}

#### Notes

illustrative

#### Summary

Title: ado-aw compiles natural-language agents into safe Azure DevOps pipelines and runs its own agent factory.

#### Keywords

ado-aw, Azure DevOps, agentic workflows, compiler

#### Captions

- ado-aw turns a markdown file into a three-stage Azure DevOps pipeline.
- The second half of the deck tours the twenty-six agents that maintain ado-aw itself.

### The compiler band opens with one markdown file in, a three-stage Azure DevOps pipeline out {#band-product}

#### Notes

illustrative

#### Summary

Band header (The compiler): One markdown file in, a three-stage Azure DevOps pipeline out.

#### Keywords

the compiler, band

#### Captions

- The compiler: One markdown file in, a three-stage Azure DevOps pipeline out.
- The next slides cover this part of ado-aw.

### One markdown file declares the whole agent {#what-is-ado-aw}

#### Notes

illustrative

#### Summary

An ado-aw agent is one markdown file: YAML front matter declares trigger, tools, permissions and safe outputs.

#### Keywords

front matter, safe outputs, schedule, example

#### Captions

- The front matter declares when the agent runs and what it may touch.
- The markdown body below it is the prompt the agent reads.

### Three stages keep writes away from the agent {#three-stages}

#### Notes

illustrative

#### Summary

Every compiled pipeline runs Agent, Detection and SafeOutputs jobs; only the last one can write.

#### Keywords

agent, detection, safe outputs, stages

#### Captions

- Stage one proposes; it never holds a write token.
- Stage two inspects the proposals, and stage three applies only what survives.

### The raw token stops at the proxy {#credential-boundary}

#### Notes

illustrative

#### Summary

ado-proxy holds the Stage 1 read token and answers scoped requests; the agent never sees a raw credential.

#### Keywords

ado-proxy, token, isolation, AWF

#### Captions

- Requests cross the wall; the raw token never does.
- The write token lives only in the third stage.

### Four commands take an idea to a running pipeline {#authoring-lifecycle}

#### Notes

illustrative

#### Summary

The ado-aw CLI covers the whole lifecycle: init, compile, enable, run and audit.

#### Keywords

init, compile, enable, run, audit

#### Captions

- init adds the authoring agent; compile writes the pipeline.
- enable, run and audit operate it from the same CLI.

### The factory band opens with twenty-six agentic workflows keep this repository moving {#band-factory}

#### Notes

illustrative

#### Summary

Band header (The factory): Twenty-six agentic workflows keep this repository moving.

#### Keywords

the factory, band

#### Captions

- The factory: Twenty-six agentic workflows keep this repository moving.
- The next slides cover this part of ado-aw.

### Twenty-six agents maintain the compiler {#workflow-inventory}

#### Notes

illustrative

#### Summary

The repository runs 26 gh-aw workflows in five clusters: review, backlog, improvers, upstream and operations.

#### Keywords

gh-aw, workflows, inventory, clusters

#### Captions

- Seven reviewers, six gardeners, six improvers, five keepers and two operators.
- All twenty-six run on the Copilot engine.

### Schedules and slash commands set the factory's rhythm {#workflow-cadence}

#### Notes

illustrative

#### Summary

Trigger cadence across the factory, from every 15 minutes to weekly, plus on-demand slash commands.

#### Keywords

schedule, cadence, slash commands, triggers

#### Captions

- The dial speeds are relative; the labels are the declared triggers.
- Commands such as /review and /plan wait for a person.

### Every run hands off between the same three lanes {#one-run}

#### Notes

illustrative

#### Summary

Each gh-aw run hands a proposal from the agent job to threat detection to safe-output jobs.

#### Keywords

safe outputs, threat detection, hand-off

#### Captions

- The agent lane proposes; the safe-output lane acts.
- Threat detection sits between them on every run.

### Reviewers band opens with five specialists and two advisors read every pull request {#band-review}

#### Notes

illustrative

#### Summary

Band header (Reviewers): Five specialists and two advisors read every pull request.

#### Keywords

reviewers, band

#### Captions

- Reviewers: Five specialists and two advisors read every pull request.
- The next slides cover this part of ado-aw.

### One /review fans out to five specialists {#review-fan-out}

#### Notes

illustrative

#### Summary

/review dispatches five specialist reviewers that share one capped safe-output block from pr-review-base.

#### Keywords

/review, reviewers, fan-out, inline comments

#### Captions

- Five reviewers, five distinct concerns.
- They can comment or request changes, but never approve.

### /risk weighs a pull request for breaking change {#risk-verdict}

#### Notes

illustrative

#### Summary

/risk is an on-demand breaking-change assessment that posts one verdict comment.

#### Keywords

/risk, breaking change, verdict

#### Captions

- A person asks; the agent answers once.
- The transcript is illustrative; the single-comment cap is real.

### Prompt changes get a quiet, advisory review {#prompt-evaluator}

#### Notes

illustrative

#### Summary

prompt-evaluator posts one advisory base-versus-head review of authoring prompt changes, hiding older comments.

#### Keywords

prompts, evaluator, advisory

#### Captions

- The evaluator stays quiet: no mentions, no references.
- Each push replaces the previous comment.

### Gardeners band opens with triage, plan, scout and prune the issue backlog {#band-backlog}

#### Notes

illustrative

#### Summary

Band header (Gardeners): Triage, plan, scout and prune the issue backlog.

#### Keywords

gardeners, band

#### Captions

- Gardeners: Triage, plan, scout and prune the issue backlog.
- The next slides cover this part of ado-aw.

### Triage labels every new issue from a fixed list {#triage-flow}

#### Notes

illustrative

#### Summary

issue-triage labels new and edited issues from a fixed allowlist and may add one comment.

#### Keywords

triage, labels, allowlist

#### Captions

- Labels come only from an allowlist of fourteen.
- The agent can comment once per run.

### The arborist grows related issues into trees {#issue-arborist}

#### Notes

illustrative

#### Summary

issue-arborist clusters related issues into parent/sub-issue trees and reports in one discussion.

#### Keywords

sub-issues, clustering, parent issues

#### Captions

- Parents first, then sub-issue links.
- Each run leaves one discussion and closes the older ones.

### /plan looks forward, /scout looks back {#plan-and-scout}

#### Notes

illustrative

#### Summary

issue-plan-maker (/plan) and scout-command (/scout) answer issues with plans or history, two comments max.

#### Keywords

/plan, /scout, investigation

#### Captions

- /plan proposes a path; /scout explains the history.
- Both answer with comments, never with code.

### Two weekly janitors sweep bot-filed duplicates {#backlog-janitors}

#### Notes

illustrative

#### Summary

stale-bot-issue-janitor and deps-notes-consolidator close superseded bot issues weekly, keeping canonical ones.

#### Keywords

janitor, duplicates, consolidation

#### Captions

- Bots file duplicates; janitors close them.
- Title prefixes fence what each janitor may touch.

### Improvers band opens with small, scheduled pull requests that raise the floor {#band-improvers}

#### Notes

illustrative

#### Summary

Band header (Improvers): Small, scheduled pull requests that raise the floor.

#### Keywords

improvers, band

#### Captions

- Improvers: Small, scheduled pull requests that raise the floor.
- The next slides cover this part of ado-aw.

### Clippy-fixer turns warnings into one small PR {#clippy-fixer}

#### Notes

illustrative

#### Summary

clippy-fixer runs cargo clippy every 8 hours and proposes at most one fix PR.

#### Keywords

clippy, lint, Rust, pull request

#### Captions

- Clippy runs on a schedule.
- The fixes arrive as a single pull request.

### The reducer untangles the most complex function {#complexity-reducer}

#### Notes

illustrative

#### Summary

cyclomatic-complexity-reducer refactors one high-complexity function per weekday into a PR.

#### Keywords

complexity, refactor, clippy

#### Captions

- The tangle stands for a high-complexity function.
- Each press straightens it a little; the run ends with one PR.

### The auditor shellchecks the bash the compiler emits {#bash-lint-auditor}

#### Notes

illustrative

#### Summary

bash-lint-auditor shellchecks compiled bash steps each weekday and lands at most one fix PR.

#### Keywords

shellcheck, bash, generated shell

#### Captions

- Shellcheck reads the compiled bash.
- Fixes go into the generator, as one PR.

### One agent adds tests while another removes them {#tests-pair}

#### Notes

illustrative

#### Summary

test-gap-finder adds missing tests weekly; test-reducer removes redundant ones every 12 hours.

#### Keywords

tests, coverage, duplication

#### Captions

- The left column adds; the right column strikes out.
- Both open at most one PR per run.

### The IR contributor types one ADO task at a time {#task-ir-contributor}

#### Notes

illustrative

#### Summary

ado-task-ir-contributor adds typed IR builders for Azure DevOps tasks every 4 hours, one PR at a time.

#### Keywords

typed IR, ADO tasks, builders

#### Captions

- One uncovered task per run.
- Docs in, typed Rust out.

### Keepers band opens with pins, models, schemas and docs kept in step with upstream {#band-upstream}

#### Notes

illustrative

#### Summary

Band header (Keepers): Pins, models, schemas and docs kept in step with upstream.

#### Keywords

keepers, band

#### Captions

- Keepers: Pins, models, schemas and docs kept in step with upstream.
- The next slides cover this part of ado-aw.

### Two updaters pin upstream versions and models {#awf-and-models}

#### Notes

illustrative

#### Summary

update-awf-version and update-copilot-models keep pinned versions and the model catalog current via PRs.

#### Keywords

dependencies, versions, models

#### Captions

- Versions update daily; models weekly.
- The model updater may only touch one file.

### The aligner compares two schemas and files the difference {#frontmatter-aligner}

#### Notes

illustrative

#### Summary

frontmatter-aligner compares ado-aw and gh-aw schemas every 6 hours and files one alignment issue.

#### Keywords

schema, alignment, gh-aw

#### Captions

- One field, traced across three panels.
- No new issue while one is still open.

### Two writers split the docs by audience {#docs-pair}

#### Notes

illustrative

#### Summary

docs-writer improves human docs; doc-freshness-check keeps agent-facing docs accurate and compact.

#### Keywords

documentation, AGENTS.md, README

#### Captions

- One writes for people, one for agents.
- Each opens at most one PR per run.

### Operations band opens with unblock, attack and fence the whole system {#band-ops}

#### Notes

illustrative

#### Summary

Band header (Operations): Unblock, attack and fence the whole system.

#### Keywords

operations, band

#### Captions

- Operations: Unblock, attack and fence the whole system.
- The next slides cover this part of ado-aw.

### The sous chef keeps open pull requests moving {#pr-sous-chef}

#### Notes

illustrative

#### Summary

pr-sous-chef nudges @copilot on blocked PRs, resolves answered threads and refreshes branches every 15 minutes.

#### Keywords

sous chef, nudges, review threads

#### Captions

- Nudges are capped at four per run.
- Answered threads get resolved; branches get refreshed.

### A red team attacks the compiler every two days {#red-team}

#### Notes

illustrative

#### Summary

red-team-security audits the compiler CTF-style every two days and files at most one issue.

#### Keywords

red team, security, CTF

#### Captions

- Probes cross into the compiler; write access stays out.
- Findings leave as a single issue.

### Five guardrails repeat across every workflow {#guardrails}

#### Notes

illustrative

#### Summary

Five guardrails recur in every workflow: read-only tokens, capped outputs, detection, network allowlists and scoping.

#### Keywords

guardrails, permissions, safe outputs, network

#### Captions

- Read-only tokens, capped outputs, detection, allowlists and scoping.
- The same five ideas ado-aw compiles for Azure DevOps.

### Start with init and compile your first agent {#finale}

#### Notes

illustrative

#### Summary

Finale: install ado-aw, run init, write markdown, compile and enable.

#### Keywords

get started, init, compile

#### Captions

- Three commands from markdown to a running pipeline.
- Find ado-aw at github.com/githubnext/ado-aw.
