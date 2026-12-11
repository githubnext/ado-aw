// The reducer untangles the most complex function (ILLUSTRATIVE)
window.CracktroDeck.slide({
  id: "complexity-reducer",
  build: (k) => {

    return k.slide({
      id: "complexity-reducer",
      group: "improvers",
      kicker: ["cyclomatic-complexity-reducer","daily on weekdays","copilot"],
      title: ["The reducer ", k.em("untangles"), " the most complex function"],
      lede: "Each weekday it uses Clippy's cognitive complexity to find a tangled function and refactors it into one PR.",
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
      body: k.tangle({ steps: [["find", "Clippy ranks functions by cognitive complexity."], ["pick", "Check previous runs and choose one hotspot."], ["refactor", "Extract helpers; behaviour stays the same."], ["propose", "create-pull-request, max 1."]] }),
      notes: "What: Press to watch the tangle straighten.\nWhy: A daily, bounded refactor keeps complexity from compounding.\nWhen: Second improvers slide.",
    });
  },
});
