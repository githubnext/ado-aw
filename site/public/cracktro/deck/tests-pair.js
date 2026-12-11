// The test cutter lands 91% of its PRs; the adder lands as issues (MEASURED peak, illustrative mechanism)
window.CracktroDeck.slide({
  id: "tests-pair",
  build: (k) => {

    return k.slide({
      id: "tests-pair",
      group: "improvers",
      kicker: ["test-reducer · test-gap-finder","every 12h · weekly","copilot"],
      title: ["The test cutter lands 91% of its PRs; the adder lands as ", k.em("issues"), ", not code"],
      lede: "test-reducer deletes duplicate or redundant tests every 12h; test-gap-finder adds missing ones weekly, as issues until May 21 and as PRs since.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "Gap finder, March: issues",
        "file": ".github/workflows/test-gap-finder.md",
        "lines": [
          "safe-outputs:",
          "  create-issue:",
          "    max: 1"
        ],
        "first": 15,
        "mark": [
          16,
          17
        ],
        "note": "Until 2026-05-21 (#680) the gap finder filed one issue per run.",
        "href": "https://github.com/githubnext/ado-aw/blob/50cb9befed4fab12750fafa379045c6cadc2d0fb/.github/workflows/test-gap-finder.md?plain=1#L15-L17"
      }),
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "Gap finder, now: PRs",
        "file": ".github/workflows/test-gap-finder.md",
        "lines": [
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  create-pull-request:",
          "    max: 1",
          "    allowed-files:"
        ],
        "first": 16,
        "mark": [
          19,
          20
        ],
        "note": "One PR per run.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/test-gap-finder.md?plain=1#L16-L21"
      }),
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "Reducer outputs",
        "file": ".github/workflows/test-reducer.md",
        "lines": [
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  create-pull-request:",
          "    max: 1",
          "    protected-files: fallback-to-issue",
          "    allowed-files:",
          "      - \"src/**\"",
          "      - \"tests/**\"",
          "      - \"ado-aw-derive/**\"",
          "  create-issue:",
          "    max: 1",
          "    labels: [test-quality]"
        ],
        "first": 18,
        "mark": [
          23,
          28
        ],
        "note": "One PR, falling back to an issue for protected files.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/test-reducer.md?plain=1#L18-L30"
      })
      ],
      body: k.race({ left: { title: "test-reducer", sub: "every 12h · cuts", rows: [{ t: "Duplicate or redundant test", x: true }, { t: "One PR, or an issue for protected files" }] }, right: { title: "test-gap-finder", sub: "weekly · adds", rows: [{ t: "Mar–May 21: one issue per gap" }, { t: "Since May 21: one PR, tests/** only" }] } }),
      measured: {
        title: "Share merged or completed, of all opened (ghost)",
        source: "GitHub API · githubnext/ado-aw · 2026-03-06→12-11",
        lw: 440,
        rows: [
          { label: "test-reducer · PRs", value: 91.3, of: 100, text: "105 / 115 · 91%", pk: true },
          { label: "test-gap-finder · PRs", value: 40, of: 100, text: "6 / 15 · 40%" },
          { label: "test-gap-finder · issues", value: 94.7, of: 100, text: "18 / 19 · 95%", pk: true },
        ],
        peak: "414 cutter runs → 105 merged PRs. The adder's 19 issues closed as completed 18 times; its 15 PRs merged 6.",
        release: "Removing a duplicate is the easier review; a missing test landed more often as a report than as code. Why 9 gap PRs stayed unmerged is not measured.",
      },
      notes: "What: Two columns, one cutting tests and one adding them, then the merged counts.\nWhy: Both agents share a one-PR cap; acceptance differs sharply by direction and by output type.\nWhen: Fourth improvers slide, the band's Peak, between bash-lint-auditor and task-ir-contributor.\nData: measured counts from factory-metrics.md (runs 414 and 91; PRs 115/105 and 15/6; issues 19/18); mechanism illustrative.",
    });
  },
});
