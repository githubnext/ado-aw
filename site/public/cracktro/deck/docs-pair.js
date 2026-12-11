// Two writers split the docs by audience (ILLUSTRATIVE)
window.CracktroDeck.slide({
  id: "docs-pair",
  build: (k) => {

    return k.slide({
      id: "docs-pair",
      group: "upstream",
      kicker: ["docs-writer · doc-freshness-check","every 8h · every 4h","copilot"],
      title: ["Two writers ", k.em("split"), " the docs by audience"],
      lede: "docs-writer serves people reading the README and site; doc-freshness-check serves agents reading AGENTS.md and docs/.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "docs-writer output",
        "file": ".github/workflows/docs-writer.md",
        "lines": [
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  create-pull-request:",
          "    max: 1"
        ],
        "first": 17,
        "mark": [
          20,
          21
        ],
        "note": "One PR per run.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/docs-writer.md?plain=1#L17-L21"
      }),
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "doc-freshness-check output",
        "file": ".github/workflows/doc-freshness-check.md",
        "lines": [
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  create-pull-request:",
          "    max: 1"
        ],
        "first": 15,
        "mark": [
          18,
          19
        ],
        "note": "One PR per run.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/doc-freshness-check.md?plain=1#L15-L19"
      })
      ],
      body: k.race({"left":{"title":"docs-writer","sub":"for people · every 8h","rows":[{"t":"README and docs site"},{"t":"Components and examples"},{"t":"Agent-only reference","x":true}]},"right":{"title":"doc-freshness-check","sub":"for agents · every 4h","rows":[{"t":"AGENTS.md and docs/*"},{"t":"Context-efficient structure"},{"t":"Marketing prose","x":true}]}}),
      notes: "What: Alternate the columns.\nWhy: Human and agent readers need different docs.\nWhen: Last upstream slide.",
    });
  },
});
