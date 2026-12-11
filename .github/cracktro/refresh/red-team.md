---
name: cracktro-refresh-red-team
description: Refresh the issue time-to-close figures on the red-team slide of the ado-aw cracktro deck.
---

# Refresh: red-team

## 1. Slide

`red-team` in `site/public/cracktro/` (`deck/red-team.js` rows array, `slides.md`).

## 2. Window & snapshot

- Window: the first red-team issue (2026-04-14) → snapshot 2026-12-11 (open ages measured to 2026-12-11T00:00Z).
- Snapshot: 2026-12-11.

## 3. Sources

- GitHub REST API `repos/githubnext/ado-aw/issues?state=all&creator=github-actions[bot]`, filtered to
  bodies carrying the gh-aw marker `gh-aw-workflow-id: red-team-security` (the same attribution as
  `factory-metrics.md`, whose "red-team 16/13" row these counts must match).
- Severity is the `High` / `Medium` word in each issue title ("🔴 Red Team Audit — High: …").

## 4. Queries (baseline values at the snapshot)

```bash
gh api --paginate 'repos/githubnext/ado-aw/issues?state=all&per_page=100&creator=github-actions%5Bbot%5D' \
  --jq '.[] | select(.pull_request|not)
        | select((.body//"")|test("gh-aw-workflow-id:\\s*red-team-security"))
        | [.number,.created_at,.closed_at,.state,.state_reason,.title] | @tsv' > rt-issues.tsv
node -e '
const r=require("fs").readFileSync("rt-issues.tsv","utf8").trim().split("\n").map(l=>l.split("\t"));
const snap=Date.parse("2026-12-11T00:00:00Z");
const c=r.filter(x=>x[2]).map(x=>(Date.parse(x[2])-Date.parse(x[1]))/36e5).sort((a,b)=>a-b);
console.log(r.length, c.length, c[(c.length-1)/2], c.filter(h=>h<=24).length);
for (const x of r.filter(x=>!x[2])) console.log(x[0], Math.round((snap-Date.parse(x[1]))/864e5));'
# 16 issues · 13 closed (state_reason completed) · median 12.0 h · 8 within 24 h
# open: #855 189 d, #2261 73 d, #2331 59 d
```

| Figure | Value |
|---|---|
| Issues filed (2026-04-14 → 2026-10-13) | 16 (13 High, 3 Medium) |
| Closed as completed | 13 |
| Median filed → closed | 12.0 hours |
| Closed within 24 hours | 8 of 13 |
| Slowest closed | 47.6 days (#209, Medium) |
| Open at snapshot | 3, all High: #855 189 d, #2261 73 d, #2331 59 d |
| Filed April–May / since June | 12 / 4 (3 open) |

## 5. Update steps

1. Re-run the query; replace the `rows` array in `deck/red-team.js` (number, severity, created_at, closed_at or null) and move `SNAP`.
2. Update the side cards, action title, Notes, Summary, Steps and Reading in `slides.md`.
3. Re-run story rank and keep the minimum at or above 80.

## 6. Validation

- Filed and closed-completed counts match the red-team row of `factory-metrics.md`.
- Closed + open = filed (no closed-not-planned issues at this snapshot).

## 7. Pitfalls

- `state_reason: completed` is GitHub's close reason; it does not say who closed the issue or that a fix shipped.
- Issue numbers are fine to show; never print the closer's or any person's login.
