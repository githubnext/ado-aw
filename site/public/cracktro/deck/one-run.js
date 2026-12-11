// Every run hands off between the same three lanes (ILLUSTRATIVE)
window.CracktroDeck.slide({
  id: "one-run",
  build: (k) => {

    return k.slide({
      id: "one-run",
      group: "factory",
      kicker: ["One run","gh-aw jobs"],
      title: ["Every run ", k.em("hands off"), " between the same three lanes"],
      lede: "Whatever the workflow, the agent proposes into a file, threat detection reads it, and safe-output jobs act on GitHub.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "Detection and one PR",
        "file": ".github/workflows/clippy-fixer.md",
        "lines": [
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  create-pull-request:",
          "    max: 1"
        ],
        "first": 17,
        "mark": [
          18,
          20,
          21
        ],
        "note": "threat-detection plus create-pull-request capped at one per run.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/clippy-fixer.md?plain=1#L17-L21"
      })
      ],
      body: k.lanes({"cols":4,"lanes":["agent","detection","safe outputs"],"items":[{"lane":0,"col":0,"title":"Read the repo","text":"Tools and network allowlist"},{"lane":0,"col":1,"title":"Propose","text":"e.g. create-pull-request"},{"lane":1,"col":2,"title":"Threat scan","text":"Copilot reviews the proposal"},{"lane":2,"col":3,"title":"Act","text":"Open the PR within max"}]}),
      notes: "What: Trace a single proposal down the lanes.\nWhy: The same safety shape as the product applies to the repository's own agents.\nWhen: Last factory slide.",
    });
  },
});
