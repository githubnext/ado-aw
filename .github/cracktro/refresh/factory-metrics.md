---
name: cracktro-refresh-factory-metrics
description: Refresh the measured GitHub activity and ado-aw compile figures shown on the ado-aw cracktro deck.
---

# Refresh: factory metrics

Measured figures for every slide of the ado-aw cracktro deck. Factory slides count what the
repository's own gh-aw agentic workflows did on githubnext/ado-aw; product slides measure the
released compiler on the bundled examples.

| Workflows mined | Figures |
|---|---|
| All 26 `.github/workflows/*.md` sources plus `agentic_commands.yml` | runs, PRs, issues, close reasons |
| ado-aw v0.54.0 release binary on `examples/*.md` | lines, ratio, compile time, steps per job, credential references |

## 1. Slide

All workflow, title, finale and band-header slides of `site/public/cracktro/`.

## 2. Window & snapshot

- Window: 2026-03-06 → 2026-12-11 (first workflow commit to snapshot).
- Snapshot: 2026-12-11.
- Compile measurements: ado-aw v0.54.0, darwin-arm64, 2026-12-11, mean of 5 runs.

## 3. Sources

- GitHub REST API: `repos/{repo}/pulls?state=all`, `issues?state=all`, `actions/workflows/{id}/runs`,
  `actions/workflows/{id}` (state).
- Agentic PR attribution: the gh-aw footer marker in PR bodies
  (`.github/cracktro/refresh/factory-metrics.mjs` lines 14–15). Unmarked `github-actions[bot]` PRs
  (release PRs) are counted separately, never as agent PRs.
- Compiler: `ado-aw compile examples/<name>.md` and `ado-aw graph dump` from the
  [v0.54.0 release](https://github.com/githubnext/ado-aw/releases/tag/v0.54.0).

## 4. Queries (baseline values at the snapshot)

```bash
REPO=githubnext/ado-aw node .github/cracktro/refresh/factory-metrics.mjs 2026-03-06 2026-12-11
```

Its `byAuthor` output contains personal logins: aggregate them as "maintainer" and never print a login
on a slide.

### Pull requests (1,847 opened)

| Author | Opened | Merged |
|---|---|---|
| Agentic workflows (marked) | 1,145 (62%) | 563 (49%) |
| Maintainer | 297 | 275 (93%) |
| Copilot coding agent | 243 | 212 (87%) |
| Unmarked github-actions (release) | 91 | — |
| dependabot | 71 | 27 |

| Workflow | PRs opened | Merged |
|---|---|---|
| update-awf-version | 334 | 71 |
| doc-freshness-check | 310 | 116 |
| cyclomatic-complexity-reducer | 123 | 53 |
| test-reducer | 115 | 105 |
| docs-writer | 104 | 96 |
| ado-task-ir-contributor | 56 | 54 |
| clippy-fixer | 39 | 32 |
| bash-lint-auditor | 22 | 22 |
| test-gap-finder | 15 | 6 |
| recompile-safe-output-fixtures | 15 | 7 |
| update-copilot-models | 12 | 1 |

### Issues (582: 158 by people, 424 by agents)

| Agent issue type | Filed | Closed completed | Closed not planned | Open |
|---|---|---|---|---|
| `[aw]` failure reports | 211 | 24 | 184 | 3 |
| Other agent issues | 213 | 133 | 57 | 23 |

Other agent issues by workflow (filed/completed): doc-freshness 101/98, update-awf 49/2, test-gap 19/18,
red-team 16/13, arborist 9/1, recompile 4/1, complexity 1, sous-chef 1, frontmatter-aligner 1, other 12/0.
Closer identity is not attributed: never claim a janitor closed an issue.

### Workflow runs (8,123 total; 6,231 success; 1,175 skipped; 717 other)

| Workflow | Runs | Success | Skipped |
|---|---|---|---|
| doc-freshness-check | 1,261 | 1,204 | 0 |
| frontmatter-aligner | 870 | 868 | 0 |
| issue-plan-maker | 752 | 14 | 556 |
| scout-command | 752 | 0 | 572 |
| clippy-fixer | 665 | 648 | 0 |
| docs-writer | 661 | 645 | 0 |
| issue-triage | 588 | 531 | 0 |
| test-reducer | 414 | 407 | 0 |
| review-rust | 360 | 254 | 36 |
| update-awf-version | 269 | 262 | 0 |
| review-typescript | 220 | 195 | 11 |
| cyclomatic-complexity-reducer | 179 | 166 | 0 |
| issue-arborist | 164 | 159 | 0 |
| bash-lint-auditor | 161 | 144 | 0 |
| red-team-security | 124 | 121 | 0 |
| review-security | 123 | 108 | 0 |
| review-compiler-contract | 122 | 106 | 0 |
| review-tests | 118 | 104 | 0 |
| ado-task-ir-contributor | 102 | 100 | 0 |
| test-gap-finder | 91 | 75 | 0 |
| prompt-evaluator | 50 | 44 | 0 |
| update-copilot-models | 28 | 28 | 0 |
| stale-bot-issue-janitor | 24 | 24 | 0 |
| deps-notes-consolidator | 24 | 24 | 0 |
| pr-sous-chef | 1 (cancelled) | 0 | 0 |
| risk | 0 | 0 | 0 |

Runs by trigger: schedule-only (15 workflows) 5,037 (62%); issue-triage 588 (7%); pull_request 993 (12%:
prompt-evaluator 50 + five reviewers 943); slash-command-only 1,505 (19%: plan 752, scout 752, sous-chef 1,
risk 0).

Router: `agentic_commands.yml` ran 1,830 times 2026-07-31 → 2026-12-11 (1,339 success). Since then
review-rust received 68 router `workflow_dispatch` runs; `/plan`, `/scout` and `/risk` received 0. All 752
plan and scout runs predate the router. pr-sous-chef's state is `disabled_manually`; its only run
(2026-07-31, schedule) was cancelled.

### Compiler (ado-aw v0.54.0)

```bash
ado-aw compile examples/<name>.md   # time: mean of 5 runs
ado-aw graph dump examples/<name>.md
```

| Example | Markdown lines | Pipeline lines | Ratio | Compile | Agent / Detection / SafeOutputs / Conclusion steps |
|---|---|---|---|---|---|
| sample-agent | 22 | 1,048 | 48× | 92 ms | 22 / 16 / 9 / — |
| lean-verifier | 39 | 1,325 | 34× | 94 ms | 31 / 16 / 13 / 6 |
| azure-devops-mcp | 45 | 1,785 | 40× | 98 ms | 35 / 16 / 10 / 6 |
| dogfood-failure-reporter | 51 | 1,667 | 33× | 96 ms | 34 / 16 / 9 / 5 |

`azure-devops-mcp.lock.yml`: `SC_WRITE_TOKEN` is referenced 3× in SafeOutputs and 3× in Conclusion, 0× in
Agent and Detection (the only jobs running a model). `SC_READ_TOKEN` is projected into exactly 1 of the 35
Agent steps ("Start ado-proxy policy engine", as `ADO_PROXY_BEARER`); the AWF-wrapped copilot step gets none.
`azure-devops-mcp.md` needs an Azure DevOps remote to compile: add a placeholder `origin` such as
`https://dev.azure.com/example/proj/_git/repo` in a scratch clone.

## 5. Update steps

1. Run the queries above with a new `TO` date; set the window and snapshot on every panel source line
   (`GitHub API · <from>→<to>` or `ado-aw vX compile · <date>`).
2. Update each slide's `measure(...)` rows, its action title and its `slides.md` Notes Data line.
3. Re-run story rank (`story/rank.mjs`) and keep the minimum at or above 80.

## 6. Validation

- Agent + maintainer + Copilot + unmarked + dependabot PRs = all PRs.
- Run totals per workflow sum to the repository total; success + skipped + other = total.
- Trigger buckets sum to the run total.

## 7. Pitfalls

- Search API caps at 1,000 results: page the list endpoints instead.
- Router-dispatched runs show as `workflow_dispatch` on the target workflow, not as comment events.
- Unmarked github-actions PRs are release automation, not agentic workflows.
- Closed-not-planned issues were not necessarily closed by a janitor workflow.
