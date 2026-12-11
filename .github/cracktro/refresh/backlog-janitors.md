---
name: cracktro-refresh-backlog-janitors
description: Refresh the close-reason figures for janitor-scoped bot issues shown on the backlog-janitors slide of the ado-aw cracktro deck.
---

# Refresh: backlog-janitors

## 1. Slide

`backlog-janitors` in `site/public/cracktro/` (deck/backlog-janitors.js and its `slides.md` section).

## 2. Window & snapshot

- Window: 2026-03-06 → 2026-12-11 (same as `factory-metrics.md`).
- Snapshot of issue states: 2026-12-11.

## 3. Sources

- `factory-metrics.md`: `[aw]` failure reports (211 filed, 24 completed, 184 not planned, 3 open), other
  agent issues (213), and stale-bot-issue-janitor / deps-notes-consolidator runs (24 each, all success).
- GitHub REST `repos/githubnext/ado-aw/issues?state=all&creator=app/github-actions` (pull requests
  excluded), split by title prefix. `[deps-release-notes]` issues are counted inside "Other agent issues"
  in `factory-metrics.md`; this plan splits them out.

## 4. Queries (baseline values at the snapshot)

```bash
gh api --paginate "repos/githubnext/ado-aw/issues?state=all&per_page=100&creator=app/github-actions" \
  --jq '.[] | select(.pull_request|not) | [.title, .state, (.state_reason//""), .created_at[0:10]] | @tsv' > issues.tsv
awk -F'\t' '{f = $1 ~ /^\[aw\]/ ? "aw" : $1 ~ /^\[deps-release-notes\]/ ? "deps" : "other"; k[f" "$2" "$3]++} END {for (x in k) print x, k[x]}' issues.tsv
for w in stale-bot-issue-janitor deps-notes-consolidator; do
  gh api "repos/githubnext/ado-aw/actions/workflows/$w.lock.yml/runs?per_page=100" \
    --jq '[.workflow_runs[] | .created_at[0:10] + " " + (.conclusion//"")] | (length|tostring) + " first=" + last'
done
```

| Issue family | Filed | Closed not planned | Closed completed | Open |
|---|---|---|---|---|
| `[aw]` failure reports | 211 | 184 | 24 | 3 |
| `[deps-release-notes]` | 60 (awf 28, copilot-cli 16, mcpg 16) | 55 | 2 | 3 (one per dependency) |
| All other agent issues | 153 | 2 | 131 | 20 |
| **Total** | **424** | **241** | **157** | **26** |

Open `[aw]` issues at the snapshot: `Detection Runs` and `No-Op Runs` (rolling gh-aw trackers) and one
`Test Gap Finder` report filed 2026-12-07. Both janitors' first run: 2026-07-02 (workflow_dispatch).

## 5. Update steps

1. Re-run the queries; update `measured.rows`, peak, release and the pile counts in
   `deck/backlog-janitors.js`.
2. Update the title, Reading text and table in `slides.md`.
3. Re-run story rank and keep the minimum at or above 80.

## 6. Validation

- `[aw]` row equals the `[aw]` row of `factory-metrics.md`.
- `[deps-release-notes]` + other = "Other agent issues" in `factory-metrics.md` (213: 133 completed,
  57 not planned, 23 open).
- Total equals the agent issue count in `factory-metrics.md` (424).

## 7. Pitfalls

- `state_reason` says why an issue closed, not who closed it: never attribute a close to a janitor.
- The `creator=app/github-actions` filter also returns pull requests; drop rows with `pull_request`.
