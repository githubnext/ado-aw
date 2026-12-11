// The IR contributor types one ADO task at a time (ILLUSTRATIVE)
window.CracktroDeck.slide({
  id: "task-ir-contributor",
  build: (k) => {

    return k.slide({
      id: "task-ir-contributor",
      group: "improvers",
      kicker: ["ado-task-ir-contributor","every 4h","copilot"],
      title: ["The IR contributor ", k.em("types"), " one ADO task at a time"],
      lede: "It crawls the Azure DevOps task docs, adds a typed builder for an uncovered task and converts raw YAML usages.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "IR contributor output",
        "file": ".github/workflows/ado-task-ir-contributor.md",
        "lines": [
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  create-pull-request:",
          "    max: 1",
          "    protected-files: fallback-to-issue",
          "    allowed-files:"
        ],
        "first": 18,
        "mark": [
          21,
          22,
          23
        ],
        "note": "One PR; protected files fall back to an issue.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/ado-task-ir-contributor.md?plain=1#L18-L24"
      })
      ],
      body: k.pipeline({"stages":[{"tag":"crawl","title":"learn.microsoft.com","text":"Built-in task reference pages."},{"tag":"pick","title":"Uncovered task","text":"Not yet in src/compile/ir/tasks/."},{"tag":"type","title":"Builder struct","text":"new(), typed setters, into_step()."},{"tag":"propose","title":"One PR","text":"Protected files fall back to an issue."}]}),
      notes: "What: Follow one task from docs to builder.\nWhy: Typed builders replace raw YAML, one task per run.\nWhen: Last improvers slide.",
    });
  },
});
