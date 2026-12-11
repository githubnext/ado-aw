// Three stages keep writes away from the agent (ILLUSTRATIVE)
window.CracktroDeck.slide({
  id: "three-stages",
  build: (k) => {

    return k.slide({
      id: "three-stages",
      group: "product",
      kicker: ["Architecture","three jobs"],
      title: ["Three stages keep ", k.em("writes"), " away from the agent"],
      lede: "The agent proposes, a detector inspects, and only a non-agent executor holds the write token.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "markdown",
        "title": "The three-stage model",
        "file": "README.md",
        "lines": [
          "can use. The `ado-aw` compiler transforms that file into a production-ready Azure",
          "DevOps pipeline built around three core security stages:",
          "",
          "```",
          "┌────────────────────────┐     ┌──────────────────────┐     ┌───────────────────────┐",
          "│  Agent                 │────▶│  Detection           │────▶│  SafeOutputs          │",
          "│  (Stage 1 — Agent)     │     │  (Stage 2 — Threats) │     │  (Stage 3 — Executor) │",
          "│                        │     │                      │     │                       │",
          "│  • Runs inside AWF     │     │  • Reviews proposed  │     │  • Creates PRs        │",
          "│    network sandbox     │     │    actions for safety│     │  • Creates work items │",
          "│  • Scoped ADO tools     │     │  • Checks for prompt │     │  • Write ADO token    │",
          "│  • Produces safe       │     │    injection, leaks  │     │  • Never exposed to   │",
          "│    output proposals    │     │                      │     │    the agent          │",
          "└────────────────────────┘     └──────────────────────┘     └───────────────────────┘",
          "```",
          "",
          "The agent never has direct write access. All mutations (pull requests, work items)",
          "go through a **safe outputs** pipeline where they are threat-analyzed and then",
          "executed with a separate, scoped write token."
        ],
        "first": 17,
        "mark": [
          33,
          34,
          35
        ],
        "note": "All mutations flow through the safe outputs pipeline with a separate write token.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/README.md?plain=1#L17-L35"
      })
      ],
      body: k.pipeline({"stages":[{"tag":"Stage 1 · Agent","title":"Propose","text":"Runs inside the AWF network sandbox.","list":["read-only ADO access","writes safe-output proposals"]},{"tag":"Stage 2 · Detection","title":"Inspect","text":"A separate agent reviews the proposals.","list":["prompt injection","secret leaks"]},{"tag":"Stage 3 · SafeOutputs","title":"Apply","text":"Plain executor, no model involved.","list":["scoped write token","creates PRs, comments, work items"]}]}),
      notes: "What: Walk the three jobs left to right as the packets travel.\nWhy: This split is the core safety property of ado-aw.\nWhen: Second product slide.",
    });
  },
});
