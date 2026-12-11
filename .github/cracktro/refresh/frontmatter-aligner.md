---
name: cracktro-refresh-frontmatter-aligner
description: Refresh the agent-job reach and alignment-issue age shown on the frontmatter-aligner cracktro slide.
---

# Refresh: frontmatter-aligner gating

Measures how many `frontmatter-aligner` runs actually reached the agent, and how long the single
`frontmatter-alignment` issue that gates them has been open. Run totals, issue and PR counts come
from `factory-metrics.md`; this plan adds the per-run job breakdown.

## 1. Slide

`site/public/cracktro/deck/frontmatter-aligner.js` (`#frontmatter-aligner`).

## 2. Window & snapshot

- Window: 2026-03-06 → 2026-12-11 (the workflow's first run was 2026-05-08).
- Snapshot: 2026-12-11.

## 3. Sources

- GitHub REST API: `actions/workflows/frontmatter-aligner.lock.yml/runs`, `actions/runs/{id}/jobs`,
  `issues?labels=frontmatter-alignment&state=all`.
- Gate: `skip-if-match: "is:issue is:open label:frontmatter-alignment"` in
  `.github/workflows/frontmatter-aligner.md` (line 4). When it matches, `pre_activation` succeeds
  and `activation`, `agent`, `detection`, `safe_outputs` and `conclusion` are skipped.

## 4. Queries (baseline values at the snapshot)

```bash
REPO=githubnext/ado-aw
# Alignment issues (any state)
gh issue list -R $REPO --label frontmatter-alignment --state all --json number,title,state,createdAt
# All runs in the window
gh api --paginate "repos/$REPO/actions/workflows/frontmatter-aligner.lock.yml/runs?per_page=100&created=2026-03-06..2026-12-11" \
  --jq '.workflow_runs[] | [.id,.created_at,.conclusion] | @tsv' > runs.tsv
# Agent-job conclusion per run
cut -f1 runs.tsv | while read id; do
  printf '%s\t%s\n' "$id" "$(gh api "repos/$REPO/actions/runs/$id/jobs" --jq '[.jobs[]|select(.name=="agent")|.conclusion][0]')"
done > agent.tsv
cut -f2 agent.tsv | sort | uniq -c
```

| Measure | Baseline |
|---|---|
| Runs | 870 (first 2026-05-08T01:23Z) |
| Agent job `success` | 1 (run 25531295914, the first run) |
| Agent job `skipped` | 869 |
| Alignment issues | 1: #451, opened 2026-05-08T01:29Z, open |
| Days #451 open at snapshot | 217 |

## 5. Update steps

1. Re-run the queries with the new snapshot date.
2. Update the counts in the slide's title, cards, notes, and the `#frontmatter-aligner` Reading table in
   `site/public/cracktro/slides.md`; update the day count from the issue's `createdAt`.
3. If #451 has closed, the story changes (the gate reopens): rewrite the peak rather than patching numbers.

## 6. Validation

- Agent `success` + `skipped` (+ any `failure`/`cancelled`) equals the run count.
- The issue's `createdAt` follows the only agent-success run by minutes.

## 7. Pitfalls

- Run conclusions are not agent reach: gated runs conclude `success`. Always count the `agent` job.
- Snapshot timing: `factory-metrics.md` lists 868 successful runs; this query saw 869 successes and 1
  failure because the latest run (2026-12-11T12:53Z) finished after that snapshot. The slide quotes
  only runs and agent reach, not the success count.
- Unit cell count is hard-coded (`N = 870`) in the slide; update it with the run count.
