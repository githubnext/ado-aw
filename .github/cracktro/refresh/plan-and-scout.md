---
name: cracktro-refresh-plan-and-scout
description: Refresh the weekly run-outcome figures shown on the plan-and-scout slide of the ado-aw cracktro deck.
---

# Refresh: plan-and-scout

## 1. Slide

`plan-and-scout` in `site/public/cracktro/` (deck/plan-and-scout.js and its `slides.md` section).

## 2. Window & snapshot

- Window: 2026-04-18 → 2026-07-31 (first to last run of either workflow; both inside the
  `factory-metrics.md` window 2026-03-06 → 2026-12-11).
- Snapshot: 2026-12-11. Neither workflow has run since 2026-07-31 (the comment router took over).

## 3. Sources

- GitHub REST API `repos/githubnext/ado-aw/actions/workflows/{issue-plan-maker,scout-command}.lock.yml/runs`
  (`event`, `status`, `conclusion`, `created_at`). Totals match `factory-metrics.md` (752 runs each;
  14 and 0 success; 556 and 572 skipped).

## 4. Queries (baseline values at the snapshot)

```bash
for w in issue-plan-maker scout-command; do
  gh api --paginate "repos/githubnext/ado-aw/actions/workflows/$w.lock.yml/runs?per_page=100" \
    --jq '.workflow_runs[] | [.event, (.conclusion // .status), .created_at] | @tsv' > "/tmp/$w.tsv"
done
# Weekly outcome counts (weeks start Monday):
python3 -c 'import sys,datetime,collections as C
for f in sys.argv[1:]:
  c=C.defaultdict(C.Counter)
  for l in open(f):
    e,o,t=l.rstrip("\n").split("\t"); d=datetime.date.fromisoformat(t[:10]); c[d-datetime.timedelta(d.weekday())][o]+=1
  print(f); [print(w,sum(c[w].values()),dict(c[w])) for w in sorted(c)]' /tmp/issue-plan-maker.tsv /tmp/scout-command.tsv
```

| Workflow | Runs | Skipped | action_required | Success | Other |
|---|---|---|---|---|---|
| issue-plan-maker (/plan) | 752 | 556 | 178 | 14 | 4 (2 failure, 1 cancelled, 1 queued) |
| scout-command (/scout) | 752 | 572 | 178 | 0 | 2 (failure) |

/plan successes by date: 2026-04-18 3, 04-19 5, 04-21 3 (11 in the first four days), 06-10 2, 07-30 1.
The two workflows' run timestamps pair up within one second (same triggering events).

Weekly rows (week start: skipped / action_required / success / other) are the `PLAN` and `SCOUT`
arrays in `deck/plan-and-scout.js`.

## 5. Update steps

1. Re-run the queries; update `PLAN`, `SCOUT` and `MAX` (largest weekly total) in `deck/plan-and-scout.js`.
2. Update the title, footer annotations, Summary and Reading tables in `slides.md`.
3. Re-run story rank and keep the minimum at or above 80.

## 6. Validation

- Per workflow, weekly rows sum to the totals above and to `factory-metrics.md`.
- skipped + action_required + success + other = runs.

## 7. Pitfalls

- `action_required` runs were held for approval and never executed; do not count them as failures.
- Run actors are personal logins: never print them; who typed each command is not attributed.
- Router-era runs would appear as `workflow_dispatch`; there are none for these workflows.
