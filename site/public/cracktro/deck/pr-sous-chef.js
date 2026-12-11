// The sous chef keeps open pull requests moving (ILLUSTRATIVE)
window.CracktroDeck.slide({
  id: "pr-sous-chef",
  build: (k) => {

    return k.slide({
      id: "pr-sous-chef",
      group: "ops",
      kicker: ["pr-sous-chef","every 15m · /souschef","copilot"],
      title: ["The sous chef ", k.em("keeps"), " open pull requests moving"],
      lede: "Every 15 minutes it nudges @copilot with what blocks each PR, resolves answered threads and refreshes branches.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "Sous chef outputs",
        "file": ".github/workflows/pr-sous-chef.md",
        "lines": [
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  add-comment:",
          "    max: 4",
          "    target: \"*\"",
          "  resolve-pull-request-review-thread:",
          "    max: 40",
          "  dismiss-pull-request-review:",
          "    max: 20",
          "    target: \"*\"",
          "  update-pull-request:",
          "    title: false",
          "    body: true",
          "    operation: append",
          "    update-branch: true",
          "    max: 10",
          "    target: \"*\""
        ],
        "first": 174,
        "mark": [
          178,
          181,
          189
        ],
        "note": "Nudges, thread resolution, review dismissal and branch updates, each capped.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/pr-sous-chef.md?plain=1#L174-L191"
      })
      ],
      body: k.dash({"cols":4,"groups":["nudge","tidy","update"],"tiles":[{"g":"nudge","name":"add-comment","every":"max 4 nudges","spin":3},{"g":"tidy","name":"resolve thread","every":"max 40","spin":5},{"g":"tidy","name":"dismiss review","every":"max 20","spin":6},{"g":"update","name":"update branch","every":"max 10","spin":8}]}),
      notes: "What: Reveal nudge, tidy, update.\nWhy: Copilot-authored PRs stall without a prompt; the sous chef supplies it.\nWhen: Opens the operations band.",
    });
  },
});
