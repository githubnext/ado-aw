---
name: cracktro-refresh-issue-arborist
description: Refresh the sub-issue tree figures shown on the issue-arborist slide of the ado-aw cracktro deck.
---

# Refresh: issue-arborist

## 1. Slide

`issue-arborist` in `site/public/cracktro/` (deck/issue-arborist.js and its `slides.md` section).

## 2. Window & snapshot

- Window: 2026-03-06 → 2026-12-11 (runs and filed issues come from `factory-metrics.md`).
- Snapshot of sub-issue totals: 2026-12-11.

## 3. Sources

- `factory-metrics.md`: issue-arborist 164 runs (159 success) and 9 filed issues (1 closed completed).
- GitHub GraphQL `search` over issues titled `[Parent]`, attributed to issue-arborist by the
  `gh-aw-workflow-id: issue-arborist` body marker, with `subIssuesSummary { total completed }`.

## 4. Queries (baseline values at the snapshot)

```bash
gh api graphql -f query='{search(query:"repo:githubnext/ado-aw is:issue \"[Parent]\" in:title", type:ISSUE, first:50){nodes{... on Issue{number title state body subIssuesSummary{total completed}}}}}' \
  --jq '.data.search.nodes[] | select(.body|test("gh-aw-workflow-id: issue-arborist")) | [.number, .state, .subIssuesSummary.total, .subIssuesSummary.completed, .title[:70]] | @tsv'
```

| Parent | Sub-issues | Closed |
|---|---|---|
| #1549 recurring workflow failures | 95 | 95 |
| #1283 upstream release-note actions | 31 | 28 |
| #1535 AI-credits rate limits | 29 | 29 |
| #1285 failure incidents (parent closed completed) | 26 | 26 |
| #1286 compiler internals and IR | 24 | 4 |
| #1321 MCPG and safe-output tooling | 18 | 7 |
| #1649 agent runtime pipeline | 7 | 2 |
| #1428 executor E2E coverage | 6 | 3 |
| #2076 self-optimization follow-ups | 5 | 0 |
| **Total (9 parents)** | **241** | **194** |

## 5. Update steps

1. Re-run the query; update the `measured.rows`, peak and release in `deck/issue-arborist.js`.
2. Update the title, Summary and Reading table in `slides.md`.
3. Re-run story rank and keep the minimum at or above 80.

## 6. Validation

- The number of marked parents equals issue-arborist's filed issues in `factory-metrics.md` (9).
- Totals equal the sum of the rows.

## 7. Pitfalls

- `#1284 "[Parent] Issue Arborist - Issue Group"` is the gh-aw `group: true` container; it has no
  workflow marker and is excluded (its sub-issues are the parents).
- `completed` counts closed sub-issues; it says nothing about who linked or closed them. Never attribute.
- Search returns at most 50 nodes here; page if `[Parent]` issues exceed that.
