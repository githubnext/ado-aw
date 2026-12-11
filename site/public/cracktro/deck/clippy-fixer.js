// Clippy-fixer turns warnings into one small PR (ILLUSTRATIVE)
window.CracktroDeck.slide({
  id: "clippy-fixer",
  build: (k) => {

    return k.slide({
      id: "clippy-fixer",
      group: "improvers",
      kicker: ["clippy-fixer","every 8h","copilot"],
      title: ["Clippy-fixer ", k.em("turns"), " warnings into one small PR"],
      lede: "Every eight hours it runs cargo clippy, applies a focused set of fixes and opens at most one pull request.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "One PR per run",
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
          20,
          21
        ],
        "note": "create-pull-request capped at one.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/clippy-fixer.md?plain=1#L17-L21"
      })
      ],
      body: k.split({"file":".github/workflows/clippy-fixer.md","outs":[{"tag":"schedule","title":"every 8h","text":"Runs without being asked.","step":1},{"tag":"guard","title":"Threat detection","text":"Every proposal is scanned first.","step":2},{"tag":"output","title":"create-pull-request max 1","text":"One reviewable PR per run.","step":3}],"first":1,"lines":[{"t":"---"},{"t":"on:"},{"t":"  schedule: every 8h","step":1},{"t":"description: Runs cargo clippy across the workspace, applies a focused set of fixes for any warnings it surfaces, and opens a PR with the changes."},{"t":"permissions:"},{"t":"  contents: read"},{"t":"  pull-requests: read"},{"t":"  issues: read"},{"t":"  copilot-requests: write"},{"t":"tools:"},{"t":"  github:"},{"t":"    toolsets: [default]"},{"t":"  bash: [\"*\"]"},{"t":"  cache-memory: true"},{"t":"network:"},{"t":"  allowed: [defaults, rust, dev.azure.com, learn.microsoft.com]"},{"t":"safe-outputs:","step":2},{"t":"  threat-detection:","step":2},{"t":"    max-ai-credits: -1"},{"t":"  create-pull-request:","step":3},{"t":"    max: 1","step":3}]}),
      notes: "What: Step from schedule to output.\nWhy: Small capped PRs are easy to review.\nWhen: Opens the improvers band.",
    });
  },
});
