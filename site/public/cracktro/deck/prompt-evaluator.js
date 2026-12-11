// Prompt changes get a quiet, advisory review (ILLUSTRATIVE)
window.CracktroDeck.slide({
  id: "prompt-evaluator",
  build: (k) => {

    return k.slide({
      id: "prompt-evaluator",
      group: "review",
      kicker: ["prompt-evaluator","pull_request","copilot"],
      title: ["Prompt changes ", k.em("get"), " a quiet, advisory review"],
      lede: "When authoring prompts change, the evaluator compares base and head and posts one comment, hiding its older ones.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "Prompt evaluator outputs",
        "file": ".github/workflows/prompt-evaluator.md",
        "lines": [
          "safe-outputs:",
          "  mentions: false",
          "  allowed-github-references: []",
          "  activation-comments: false",
          "  report-failure-as-issue: false",
          "  missing-tool:",
          "    create-issue: false",
          "  report-incomplete:",
          "    create-issue: false",
          "  threat-detection:",
          "    max-ai-credits: 50",
          "  add-comment:",
          "    max: 1",
          "    hide-older-comments: true",
          "    issues: false",
          "    pull-requests: true",
          "  noop:"
        ],
        "first": 78,
        "mark": [
          79,
          88,
          91
        ],
        "note": "Quiet, capped and replacing its own older comments.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/prompt-evaluator.md?plain=1#L78-L94"
      })
      ],
      body: k.split({"file":".github/workflows/prompt-evaluator.md","outs":[{"tag":"quiet","title":"No mentions or references","text":"No pings, no activation comments.","step":1},{"tag":"budget","title":"Detection with a credit cap","text":"max-ai-credits: 50.","step":2},{"tag":"output","title":"One PR comment","text":"Older comments are hidden on each update.","step":3}],"first":78,"lines":[{"t":"safe-outputs:"},{"t":"  mentions: false","step":1},{"t":"  allowed-github-references: []","step":1},{"t":"  activation-comments: false","step":1},{"t":"  report-failure-as-issue: false"},{"t":"  missing-tool:"},{"t":"    create-issue: false"},{"t":"  report-incomplete:"},{"t":"    create-issue: false"},{"t":"  threat-detection:","step":2},{"t":"    max-ai-credits: 50","step":2},{"t":"  add-comment:","step":3},{"t":"    max: 1","step":3},{"t":"    hide-older-comments: true","step":3},{"t":"    issues: false"},{"t":"    pull-requests: true","step":3},{"t":"  noop:"}]}),
      notes: "What: Step through quiet, budget, output.\nWhy: Prompt changes are product changes in ado-aw; they get their own review.\nWhen: Third review slide.",
    });
  },
});
