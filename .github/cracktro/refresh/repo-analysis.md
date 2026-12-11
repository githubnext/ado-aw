---
name: cracktro-refresh-repo-analysis
description: Refresh the measured code-size, module, test, commit-authorship and release figures shown in the `repo` band of the ado-aw cracktro deck.
---

# Refresh: repository analysis

Measured figures for the `repo` band: what githubnext/ado-aw itself is made of, beyond the
agentic workflows that tend it. All counts come from a checkout at the pinned SHA plus the
GitHub releases API. Authors are aggregated into classes; no personal login is ever printed.

| Lens | Figures |
|---|---|
| Code size & languages | Rust vs TypeScript lines, docs and site lines |
| Module structure | lines per `src/` module, safe-output files |
| Tests | `#[test]` / `#[tokio::test]` attributes, vitest `it(` / `test(` calls |
| Commit authorship | commits on `main` by author class, conventional-commit share |
| Releases | GitHub releases published in the window, minor vs patch |

## 1. Slide

`band-repo` header plus `repo-languages`, `repo-modules`, `repo-tests` and `repo-authors` in
`site/public/cracktro/deck/repo-*.js`; header stats live in the `repo` entry of `HDR` in
`site/public/cracktro/deck.js`.

## 2. Window & snapshot

- Window: 2026-03-06 → 2026-12-11 (the deck-wide window).
- Snapshot: 2026-12-11, githubnext/ado-aw `main` at
  `21f7578fa4aef759bf5136a0b5584194634e9409` (2026-12-03, the newest commit before the snapshot).
- Same SHA pins every evidence excerpt in the band.

## 3. Sources

- `git ls-files` + `git show HEAD:<file>` line counts at the pinned SHA (tracked files only).
- `git grep` for test attributes and test calls at the pinned SHA.
- `git log --since=2026-03-06 --until=2026-12-11 --format='%an%x09%s'` on `main` (squash merges:
  the commit author is the PR author).
- `gh release list -R githubnext/ado-aw --limit 200 --json tagName,publishedAt`.
- `gh api repos/githubnext/ado-aw/languages` (bytes, cross-check only).
- Helper: `node .github/cracktro/refresh/repo-analysis.mjs --repo <checkout>` prints every figure
  below except releases as JSON.

## 4. Queries (baseline values at the snapshot)

Checkout:

```bash
git clone --filter=blob:none https://github.com/githubnext/ado-aw /tmp/adoaw-main
git -C /tmp/adoaw-main checkout --detach 21f7578fa4aef759bf5136a0b5584194634e9409
node .github/cracktro/refresh/repo-analysis.mjs --repo /tmp/adoaw-main
```

### 4.1 Code size (lines, generated `*.gen.ts` excluded)

| Figure | Query | Baseline |
|---|---|---|
| Rust `src/` | `git ls-files 'src/*.rs' 'src/**/*.rs' \| xargs cat \| wc -l` | 178,409 |
| Rust `tests/` | same over `tests/` | 16,664 |
| Rust `ado-aw-derive/` | same over `ado-aw-derive/` | 338 |
| Rust total (273 files) | sum | 195,411 |
| TypeScript (207 files, 48,811 in `scripts/ado-script/`) | `git ls-files '*.ts' \| grep -v '\.gen\.ts$'` | 48,844 |
| Rust + TypeScript | sum | 244,255 |
| Rust share | 195,411 / 244,255 | 80% |
| `docs/*.md` (33 files) | | 11,099 |
| Site `*.mdx` (37 files) | | 9,997 |
| Cross-check: `/languages` bytes | Rust 7,224,732 · TypeScript 1,731,401 | Rust 81% of the two |

### 4.2 Modules (Rust lines per `src/` directory)

| Module | Baseline |
|---|---|
| `src/compile` | 88,871 (50% of `src/`) |
| `src/safe_outputs` (41 files: 37 tools + `mod`, `result`, `github_api`, `github_issue_common`) | 37,415 |
| top-level `src/*.rs` (`main.rs`, `mcp.rs`, `execute.rs`, …) | 21,830 |
| `src/audit` | 14,307 |
| `src/ado` | 4,505 |
| `src/inspect` | 4,142 |
| `src/runtimes`, `ado_proxy`, `tools`, `sanitize`, `mcp_author` | 2,145 · 1,699 · 1,494 · 1,372 · 629 |

### 4.3 Tests

| Figure | Query | Baseline |
|---|---|---|
| Rust inline unit tests | `git grep -hE '#\[(tokio::)?test' -- src ado-aw-derive \| wc -l` | 3,456 |
| Rust integration tests | same over `tests` | 339 |
| TypeScript vitest cases (99 `*.test.ts`) | `git grep -hE '^[[:space:]]*(it\|test)(\.each\([^)]*\))?\(' -- '*.test.ts' '*.test.mjs'` | 1,233 |
| Total | sum | 5,028 |
| Inline share | 3,456 / 5,028 | 69% |

### 4.4 Commit authorship on `main` in the window (aggregated classes)

| Class | Rule on `%an` | Baseline |
|---|---|---|
| Agentic workflows | `github-actions[bot]`, subject not `chore(main): release` | 567 |
| Maintainers | any human author | 284 |
| Copilot coding agent | `Copilot` or `copilot-swe-agent[bot]` | 213 |
| release-please | `github-actions[bot]`, subject `chore(main): release …` | 86 |
| Dependabot | `dependabot[bot]` | 27 |
| Total / non-human | | 1,177 / 893 (76%) |
| Conventional-commit subjects | `^[a-z]+(\(…\))?!?: ` | 1,134 (96%) |
| Type mix | docs 290 · chore 218 · feat 182 · fix 163 · test 154 · refactor 88 | |

### 4.5 Releases

```bash
gh release list -R githubnext/ado-aw --limit 200 --json tagName,publishedAt \
  --jq '[.[]|select(.publishedAt>="2026-03-06" and .publishedAt<"2026-12-12")]'
```

| Figure | Baseline |
|---|---|
| Releases in window | 86 (v0.1.0 2026-03-13 → v0.54.0 2026-10-27) |
| Minor (`vX.Y.0`) / patch | 53 / 33 |
| Mean gap | 228 days / 85 gaps ≈ 2.7 days |

## 5. Update steps

1. Pick the newest `main` commit before the snapshot date; re-pin with
   `node .agents/skills/cracktro/refresh/evidence.mjs repin --sha <sha>` if excerpts moved.
2. Run the helper and the release query; update the `repo` `HDR` stats and `BANDS` title in
   `site/public/cracktro/deck.js`, and the `measured.rows`, titles and ledes in `deck/repo-*.js`.
3. Update the "Data:" lines of the band's `slides.md` notes.

## 6. Validation

- Rust total = `src` + `tests` + `ado-aw-derive`; author classes sum to the commit total.
- `/languages` byte share stays within a few points of the line share.
- `node .agents/skills/cracktro/refresh/evidence.mjs check` passes.

## 7. Pitfalls

- Squash merges credit the PR author: `github-actions[bot]` commits are gh-aw workflow PRs, so
  do not read them as CI noise; split out release-please by subject.
- Never print human names or logins; report only the "maintainers" aggregate.
- Do not reuse the factory band's PR and run counts (1,847 · 1,145 · 8,123); this band counts
  commits on `main`, not PRs.
- `#[test]` counts include `#[tokio::test]`; `rstest`-style parameterised cases would be undercounted.
- `.gen.ts`, bundled `.js` and `*.lock.yml` are generated; keep them out of code-size figures.
