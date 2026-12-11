// The reducer opens the most refactor PRs, but only 43% merge (MEASURED; mechanism illustrative)
window.CracktroDeck.slide({
  id: "complexity-reducer",
  build: (k) => {

    return k.slide({
      id: "complexity-reducer",
      group: "improvers",
      kicker: ["cyclomatic-complexity-reducer","daily on weekdays","copilot"],
      title: ["The reducer ", k.em("straightens"), " code daily, yet only 43% of its PRs merge"],
      lede: "Each weekday it picks one hotspot by Clippy's cognitive complexity and proposes one behaviour-preserving refactor.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "One refactor PR",
        "file": ".github/workflows/cyclomatic-complexity-reducer.md",
        "lines": [
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  create-pull-request:",
          "    max: 1"
        ],
        "first": 16,
        "mark": [
          19,
          20
        ],
        "note": "create-pull-request capped at one.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/cyclomatic-complexity-reducer.md?plain=1#L16-L20"
      })
      ],
      body: k.tangle({ steps: [["find", "Clippy scores functions; one hotspot is chosen."], ["refactor", "Extract helpers; behaviour stays the same."], ["propose", "create-pull-request, max 1 per run."]] }),
      measured: {
        title: "Refactor PRs: merged (solid) of opened (ghost)",
        source: "GitHub API · githubnext/ado-aw · 2026-03-06→12-11",
        lw: 300,
        rows: [
          { label: "complexity-reducer", value: 53, of: 123, text: "53 / 123 · 43%", pk: true },
          { label: "clippy-fixer", value: 32, of: 39, text: "32 / 39 · 82%" },
          { label: "bash-lint-auditor", value: 22, of: 22, text: "22 / 22 · 100%" },
        ],
        peak: "179 runs → 123 PRs, yet 70 are not merged: the most unmerged PRs of any improver.",
        release: "Straightening is cheap to propose; a maintainer's merge is the real limit. Why each PR stayed unmerged is not measured.",
      },
      notes: "What: Pull the rope three times, then show how many results merged.\nWhy: The rope straightens on every run; review is where refactors stall.\nWhen: Second improvers slide, between clippy-fixer and bash-lint-auditor.\nData: measured counts from factory-metrics.md; mechanism illustrative.",
    });
  },
});
