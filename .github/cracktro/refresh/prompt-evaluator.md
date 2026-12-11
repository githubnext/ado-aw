---
name: cracktro-refresh-prompt-evaluator
description: Refresh the run and hidden-comment figures on the prompt-evaluator slide of the ado-aw cracktro deck.
---

# Refresh: prompt-evaluator

## 1. Slide

`prompt-evaluator` in `site/public/cracktro/` (`deck/prompt-evaluator.js` `prs` array, `slides.md`).

## 2. Window & snapshot

- Window: every prompt-evaluator run (first 2026-07-29, last 2026-10-27) → snapshot 2026-12-11.
- Snapshot: 2026-12-11.

## 3. Sources

- GitHub REST API `repos/githubnext/ado-aw/actions/workflows/prompt-evaluator.lock.yml/runs` (run id,
  conclusion, created_at, head branch). The run count must match the prompt-evaluator row of
  `factory-metrics.md` (50 runs, 44 success).
- GitHub GraphQL `pullRequest.comments { isMinimized minimizedReason body }` on each run's pull request.
  A comment belongs to the evaluator when its gh-aw footer reads `workflow_id: prompt-evaluator`; the
  footer's `id:` is the run id, which joins each comment to exactly one run.

## 4. Queries (baseline values at the snapshot)

```bash
gh api --paginate 'repos/githubnext/ado-aw/actions/workflows/prompt-evaluator.lock.yml/runs?per_page=100' \
  --jq '.workflow_runs[] | [.id,.event,.conclusion,.created_at,.head_branch] | @tsv' > pe-runs.tsv
# map each head branch to its PR: gh pr list -R githubnext/ado-aw --head <branch> --state all --json number
for n in 2222 2315 2189 1710 2164 2154; do
  gh api graphql -f query="query{repository(owner:\"githubnext\",name:\"ado-aw\"){pullRequest(number:$n){comments(first:100){nodes{isMinimized minimizedReason body}}}}}" \
    --jq ".data.repository.pullRequest.comments.nodes[] | select(.body|test(\"workflow_id: prompt-evaluator\"))
          | [\"$n\", .isMinimized, .minimizedReason, (.body|capture(\"id: (?<id>[0-9]+), workflow_id: prompt-evaluator\").id)] | @tsv"
done > pe-comments.tsv
# 50 runs · 6 PRs · 43 comments (all joined to a run) · 39 minimized (OUTDATED) · 4 visible
```

| Pull request | Runs | Comments | Hidden (outdated) | Visible | No comment |
|---|---|---|---|---|---|
| #2222 | 20 | 18 | 17 | 1 | 1 cancelled, 1 failed |
| #2315 | 17 | 16 | 15 | 1 | 1 cancelled |
| #2189 | 5 | 5 | 4 | 1 | — |
| #1710 | 5 | 4 | 3 | 1 | 1 failed |
| #2164 | 2 | 0 | 0 | 0 | 1 success without a comment, 1 failed |
| #2154 | 1 | 0 | 0 | 0 | 1 failed |
| **Total** | **50** | **43** | **39** | **4** | **7** (4 failed, 2 cancelled, 1 noop) |

Each visible comment comes from its pull request's latest run.

## 5. Update steps

1. Re-run the queries; rewrite the `prs` strings in `deck/prompt-evaluator.js` (one letter per run in
   time order: `h` hidden, `v` visible, `f` failed, `c` cancelled, `n` success without a comment).
2. Update the side cards, release line, action title, Summary, Steps, Captions and Reading in `slides.md`.
3. Re-run story rank and keep the minimum at or above 80.

## 6. Validation

- Runs total and success count match `factory-metrics.md`.
- Comments + runs without a comment = runs; hidden + visible = comments.

## 7. Pitfalls

- `isMinimized` with reason `OUTDATED` is set by gh-aw's `hide-older-comments`; it says nothing about
  whether the author read or acted on the comment.
- Other gh-aw reviewers comment on the same PRs; filter on the footer's `workflow_id`, not on the text.
- Comment authors are the Actions bot; never print a person's login.
