// Agents and bots wrote 76% of commits on main (MEASURED, .github/cracktro/refresh/repo-analysis.md §4.4-4.5)
window.CracktroDeck.slide({
  id: "repo-authors",
  build: (k) => k.slide({
    id: "repo-authors",
    group: "repo",
    kicker: ["Commits", "main", "2026-03-06→12-11"],
    title: ["Agents and bots wrote ", k.em("893"), " of 1,177 commits"],
    lede: "Squash merges credit each pull request's author, so the main-branch log shows who did the work. Maintainers are counted together.",
    ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "Releases cut from commit types",
        "file": "release-please-config.json",
        "lines": [
          "{",
          "  \"$schema\": \"https://raw.githubusercontent.com/googleapis/release-please/main/schemas/config.json\",",
          "  \"include-component-in-tag\": false,",
          "  \"packages\": {",
          "    \".\": {",
          "      \"release-type\": \"rust\",",
          "      \"bump-minor-pre-major\": true,"
        ],
        "first": 1,
        "mark": [6, 7],
        "note": "release-please reads conventional commit types; it cut 86 releases in the window, v0.1.0 to v0.54.0.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/release-please-config.json?plain=1#L1-L7"
      })
    ],
    body: k.term({
      title: "git log main · 2026-03-06→12-11",
      lines: [
        { t: "$ git log --format=%s | wc -l", s: 1 },
        { t: "1177", s: 1, c: "ok" },
        { t: "$ git log --format=%s | grep -cE '^[a-z]+(\\(.*\\))?!?: '", s: 2 },
        { t: "1134   # 96% conventional", s: 2, c: "ok" },
        { t: "docs 290 · chore 218 · feat 182 · fix 163 · test 154", s: 3 },
      ],
      side: [
        { tag: "Grammar", title: "type(scope): subject", text: "Every PR title becomes a commit that release-please can read.", step: 2 },
        { tag: "release-please", title: "86 releases", text: "v0.1.0 on Mar 13 to v0.54.0 on Oct 27: one every 2.7 days.", step: 4 },
      ],
    }),
    measured: {
      title: "Commits on main by author class",
      source: "git log · 2026-03-06→12-11",
      lw: 460,
      rows: [
        { label: "Agentic workflows (gh-aw)", value: 567, pk: true },
        { label: "Maintainers", value: 284 },
        { label: "Copilot coding agent", value: 213 },
        { label: "release-please", value: 86 },
        { label: "Dependabot", value: 27 },
      ],
      peak: "Agents and bots: 893 of 1,177 commits (76%); maintainers wrote 284.",
      release: "The repository is mostly written by the factory it hosts.",
    },
    notes: "What: The commit grammar, then measured commits on main grouped by author class.\nWhy: Closes the loop: the agentic workflows toured earlier author most of the code base.\nWhen: Last repo slide, before the finale.\nData: measured, git log on githubnext/ado-aw main 2026-03-06→12-11 and gh release list; authors aggregated, no personal logins; .github/cracktro/refresh/repo-analysis.md §4.4-4.5.",
  }),
});
