// /risk weighs a pull request for breaking change (ILLUSTRATIVE)
window.CracktroDeck.slide({
  id: "risk-verdict",
  build: (k) => {

    return k.slide({
      id: "risk-verdict",
      group: "review",
      kicker: ["risk","/risk","copilot"],
      title: ["/risk ", k.em("weighs"), " a pull request for breaking change"],
      lede: "A person types /risk; the assessor reads the diff and leaves a single comment with its verdict.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "The /risk workflow",
        "file": ".github/workflows/risk.md",
        "lines": [
          "---",
          "on:",
          "  slash_command:",
          "    strategy: centralized",
          "    name: risk",
          "    events: [pull_request, pull_request_comment]",
          "description: Assesses PRs for breaking change risk and approves or requests changes",
          "permissions:",
          "  contents: read",
          "  pull-requests: read",
          "  issues: read",
          "  copilot-requests: write",
          "tools:",
          "  github:",
          "    toolsets: [default]",
          "network:",
          "  allowed: [defaults, rust, dev.azure.com, learn.microsoft.com]",
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  add-comment:",
          "    max: 1"
        ],
        "first": 1,
        "mark": [
          5,
          7,
          22
        ],
        "note": "Triggered by /risk; one comment carries the verdict.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/risk.md?plain=1#L1-L22"
      })
      ],
      body: k.term({"title":"pull request · comment","lines":[{"t":"/risk","c":"p","s":1},{"t":"reading diff: front matter schema, safe-output params","c":"dim","s":2},{"t":"public field renamed without codemod","c":"bad","s":3},{"t":"docs updated in the same PR","c":"ok","s":3},{"t":"verdict: request changes · 1 comment","c":"p","s":4}],"side":[{"tag":"trigger","title":"slash_command: risk","text":"Events: pull_request, pull_request_comment.","step":1},{"tag":"output","title":"add-comment max 1","text":"One verdict per invocation.","step":4}]}),
      notes: "What: The console run is illustrative; the trigger and limit are real.\nWhy: Shows an on-demand second opinion on compatibility.\nWhen: Second review slide.",
    });
  },
});
