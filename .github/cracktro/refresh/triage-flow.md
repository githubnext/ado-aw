---
name: cracktro-refresh-triage-flow
description: Refresh the trigger and issue-author figures on the triage-flow slide of the ado-aw cracktro deck.
---

# Refresh: triage-flow

## 1. Slide

`triage-flow` in `site/public/cracktro/` (`deck/triage-flow.js` bar values, `slides.md`).

## 2. Window & snapshot

- Window: first issue-triage run (2026-07-01T15:59:24Z, workflow_dispatch) → snapshot 2026-12-11.
- Snapshot: 2026-12-11.

## 3. Sources

- GitHub REST API `repos/githubnext/ado-aw/actions/workflows/issue-triage.lock.yml/runs` (event,
  conclusion, created_at, triggering_actor type). The run count must match the issue-triage row of
  `factory-metrics.md` (588 runs).
- GitHub REST API `repos/githubnext/ado-aw/issues?state=all` (pull requests excluded), split by
  `user.type`: `Bot` = agent-filed (github-actions bot), `User` = people. Totals must match the issue
  split in `factory-metrics.md` over its full window (582 = 424 agents + 158 people).

## 4. Queries (baseline values at the snapshot)

```bash
gh api --paginate 'repos/githubnext/ado-aw/actions/workflows/issue-triage.lock.yml/runs?per_page=100' \
  --jq '.workflow_runs[] | [.event,.conclusion,.created_at] | @tsv' > triage-runs.tsv
cut -f1 triage-runs.tsv | sort | uniq -c        # 489 schedule · 98 issues · 1 workflow_dispatch = 588
gh api --paginate 'repos/githubnext/ado-aw/actions/workflows/issue-triage.lock.yml/runs?per_page=100&event=issues' \
  --jq '.workflow_runs[].triggering_actor.type' | sort | uniq -c   # 98 User · 0 Bot
gh api --paginate 'repos/githubnext/ado-aw/issues?state=all&per_page=100' \
  --jq '.[] | select(.pull_request|not) | select(.created_at >= "2026-07-01T15:59:24Z") | .user.type' \
  | sort | uniq -c                               # 184 Bot · 89 User = 273
```

| Source | Issues filed | Triage runs started |
|---|---|---|
| People (opened, reopened, edited) | 89 | 98 |
| Agents (github-actions bot) | 184 | 0 |
| 8-hour schedule | — | 489 |
| Manual dispatch | — | 1 |
| **Total** | **273** | **588** |

156 of the 184 agent issues are `[aw]` failure reports.

## 5. Update steps

1. Re-run the queries; update the `ib(...)`/`rb(...)` values and labels in `deck/triage-flow.js` (keep
   the column scales at the new maxima).
2. Update the action title, lede, release line, Summary, Steps, Captions and Reading in `slides.md`.
3. Re-run story rank and keep the minimum at or above 80.

## 6. Validation

- Runs by event sum to the issue-triage total in `factory-metrics.md`.
- Event-run triggering actors sum to the `issues` event count.

## 7. Pitfalls

- Triggering actors are personal accounts: count `type`, never print a login.
- Run counts say nothing about which run applied a label; agent issues usually arrive labelled by the
  workflow that filed them. Do not claim the sweep labelled them.
- The zero is likely GitHub's documented rule that events created with a workflow's `GITHUB_TOKEN` do
  not start new workflow runs; that is the mechanism, not a measurement.
