---
name: cracktro-refresh-pr-sous-chef
description: Refresh the scheduled-slot and run figures on the pr-sous-chef slide of the ado-aw cracktro deck.
---

# Refresh: pr-sous-chef

## 1. Slide

`pr-sous-chef` in `site/public/cracktro/` (`deck/pr-sous-chef.js`, `slides.md`).

## 2. Window & snapshot

- Window: the workflow's first commit (2026-07-31) → snapshot 2026-12-11.
- Snapshot: 2026-12-11.

## 3. Sources

- `git log` for the date the workflow source was added.
- GitHub REST API: `actions/workflows/pr-sous-chef.lock.yml` (state) and `.../runs` (runs, event,
  conclusion). Run counts also appear in `factory-metrics.md`.
- The declared trigger `schedule: every 15m` in `.github/workflows/pr-sous-chef.md` (96 slots a day).

## 4. Queries (baseline values at the snapshot)

```bash
git log --diff-filter=A --format=%cs -- .github/workflows/pr-sous-chef.md        # 2026-07-31
gh api repos/githubnext/ado-aw/actions/workflows/pr-sous-chef.lock.yml --jq .state  # disabled_manually
gh api 'repos/githubnext/ado-aw/actions/workflows/pr-sous-chef.lock.yml/runs?per_page=100' \
  --jq '.total_count, (.workflow_runs[] | [.event, .conclusion, .created_at] | @tsv)'
# 1 · schedule · cancelled · 2026-07-31T20:35:04Z
node -e 'const d=(new Date("2026-12-11")-new Date("2026-07-31"))/864e5; console.log(d, d*96)'
# 133 days · 12,768 scheduled slots
```

| Figure | Value |
|---|---|
| Declared slots per day (every 15 minutes) | 96 |
| Days from source commit to snapshot | 133 |
| Slots the schedule declared | 12,768 |
| Runs | 1 (schedule, cancelled) |
| Successful runs | 0 |
| Workflow state | `disabled_manually` |

## 5. Update steps

1. Re-run the queries with the new snapshot date; update the slot count (days × 96).
2. Update the slide's figures, action title, Reading table and the Notes Data line.
3. Re-run story rank and keep the minimum at or above 80.

## 6. Validation

- Slots = days × 96. Runs match the pr-sous-chef row of `factory-metrics.md`.

## 7. Pitfalls

- Slots are what the schedule declared, not runs GitHub would have made: a disabled workflow gets
  no scheduled runs, and `skip-if-no-match` skips runs when no PR is open.
- Never say who disabled the workflow; the API does not attribute it here.
