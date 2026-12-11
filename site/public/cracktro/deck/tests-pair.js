// One agent adds tests while another removes them (ILLUSTRATIVE)
window.CracktroDeck.slide({
  id: "tests-pair",
  build: (k) => {

    return k.slide({
      id: "tests-pair",
      group: "improvers",
      kicker: ["test-gap-finder · test-reducer","weekly · every 12h","copilot"],
      title: ["One agent ", k.em("adds"), " tests while another removes them"],
      lede: "test-gap-finder contributes missing cases; test-reducer deletes duplicate, redundant or incorrect ones.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "Gap finder output",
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
      body: k.race({"left":{"title":"test-gap-finder","sub":"weekly on monday around 06:00","rows":[{"t":"Find untested behaviour"},{"t":"Write focused new cases"},{"t":"One PR, allowed files only"}]},"right":{"title":"test-reducer","sub":"every 12h","rows":[{"t":"Duplicate test","x":true},{"t":"Redundant assertion","x":true},{"t":"One PR, or an issue for protected files"}]}}),
      notes: "What: Alternate additions and strike-outs.\nWhy: Coverage and suite health pull in opposite directions; both have an owner.\nWhen: Fourth improvers slide.",
    });
  },
});
