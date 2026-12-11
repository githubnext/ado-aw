---
name: cracktro-refresh-clippy-fixer
description: Refresh the monthly runs, pull requests and PR sizes shown on the clippy-fixer slide of the ado-aw cracktro deck.
---

# Refresh: clippy-fixer

Monthly cadence of the clippy-fixer gh-aw workflow on githubnext/ado-aw: how often it ran, how many
pull requests it opened and merged, and how large those pull requests were. Totals (665 runs, 39 PRs,
32 merged) match `factory-metrics.md`.

## 1. Slide

`site/public/cracktro/deck/clippy-fixer.js` (`{#clippy-fixer}` in `slides.md`).

## 2. Window & snapshot

- Window: 2026-03-06 → 2026-12-11; the first clippy-fixer run is 2026-05-17T07:48Z, so May and
  December are partial months (2026-05-17→31, 2026-12-01→11).
- Snapshot: 2026-12-11.

## 3. Sources

- GitHub REST API: `actions/workflows/clippy-fixer.lock.yml/runs`, `pulls?state=all`, `pulls/{n}`.
- PR attribution: author `github-actions[bot]` and the `gh-aw-workflow-id: clippy-fixer` marker in
  the PR body (same rule as `factory-metrics.mjs`).

## 4. Queries (baseline values at the snapshot)

```bash
REPO=githubnext/ado-aw; FROM=2026-03-06; TO=2026-12-11
# Runs per month (and trigger)
gh api --paginate "repos/$REPO/actions/workflows/clippy-fixer.lock.yml/runs?created=$FROM..$TO&per_page=100" \
  --jq '.workflow_runs[] | [.created_at[0:7], .event] | @tsv' | cut -f1 | sort | uniq -c
# clippy-fixer PRs: number, created, merged
gh api --paginate "repos/$REPO/pulls?state=all&per_page=100" --jq '.[]
  | select(.user.login=="github-actions[bot]")
  | select((.body // "") | test("gh-aw-workflow-id:\\s*clippy-fixer\\b"))
  | select(.created_at[0:10] >= "'$FROM'" and .created_at[0:10] <= "'$TO'")
  | [.number, .created_at, (.merged_at // "")] | @tsv' > prs.tsv
# Size of each PR (additions + deletions, changed files)
cut -f1 prs.tsv | while read -r n; do
  gh api "repos/$REPO/pulls/$n" --jq '[.number, .additions + .deletions, .changed_files] | @tsv'
done
# Runs after the last PR was opened
gh api --paginate "repos/$REPO/actions/workflows/clippy-fixer.lock.yml/runs?created=2026-10-06T17:12:00Z..$TO&per_page=100" \
  --jq '.workflow_runs[].conclusion' | wc -l
```

| Month | Runs | PRs opened | PRs merged |
|---|---|---|---|
| 2026-05 (from 17th) | 84 | 25 | 24 |
| 2026-06 | 90 | 4 | 4 |
| 2026-07 | 93 | 7 | 3 |
| 2026-08 | 93 | 2 | 1 |
| 2026-09 | 90 | 0 | 0 |
| 2026-10 | 93 | 1 | 0 |
| 2026-11 | 90 | 0 | 0 |
| 2026-12 (to 11th) | 32 | 0 | 0 |
| **Total** | **665** | **39** | **32** |

- 664 of 665 runs were `schedule`, 1 `workflow_dispatch`.
- June → December: 581 runs, 14 PRs (one per 41 runs). Whole window: 17 runs per PR.
- Last PR opened 2026-10-06; 197 runs followed it with no PR. That PR stayed open until 2026-11-24, and
  the workflow skips while its own PR is open, so those 197 runs are not all "nothing to fix".
- PR size (additions + deletions): median 18 lines (min 0, max 161); 36 of 39 at ≤ 100 lines; median
  1 changed file (max 8). Merged PRs: median 4.3 h from open to merge; 27 of 32 within 24 h.

## 5. Update steps

1. Run the queries with a new `TO`; update the monthly arrays `RUNS`, `OPENED` and `MERGED`, the
   size figures and the source line in `deck/clippy-fixer.js`.
2. Update the action title, the Summary, Captions and Reading table in `slides.md`.
3. Re-run story rank and keep the slide at or above 80.

## 6. Validation

- Monthly runs sum to the clippy-fixer run total in `factory-metrics.md`.
- Monthly PRs opened and merged sum to 39 and 32 (`factory-metrics.md` workflow PR table).

## 7. Pitfalls

- The success count drifts after the snapshot (re-runs): the slide shows run totals, not successes.
- An empty month is not proof of a clean workspace: an open clippy-fixer PR makes runs exit early.
