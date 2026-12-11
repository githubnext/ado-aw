// One /review fans out to five specialists (ILLUSTRATIVE)
window.CracktroDeck.slide({
  id: "review-fan-out",
  build: (k) => {

    return k.slide({
      id: "review-fan-out",
      group: "review",
      kicker: ["/review","pull_request · slash command","copilot"],
      title: ["One /review ", k.em("fans out"), " to five specialists"],
      lede: "Each reviewer owns one concern and shares the same capped review outputs: up to 10 inline comments and one batched review.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "markdown",
        "title": "Shared review outputs",
        "file": ".github/workflows/shared/pr-review-base.md",
        "lines": [
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  create-pull-request-review-comment:",
          "    side: \"RIGHT\"",
          "    max: 10",
          "  submit-pull-request-review:",
          "    max: 1",
          "    allowed-events: [COMMENT, REQUEST_CHANGES]",
          "    supersede-older-reviews: true",
          "  noop:"
        ],
        "first": 40,
        "mark": [
          45,
          48,
          49
        ],
        "note": "Ten inline comments, one review, COMMENT or REQUEST_CHANGES only.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/shared/pr-review-base.md?plain=1#L40-L50"
      }),
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "review-rust trigger",
        "file": ".github/workflows/review-rust.md",
        "lines": [
          "---",
          "name: Rust Code Quality Reviewer",
          "emoji: \"🦀\"",
          "description: Reviews Rust changes for correctness, error handling and maintainability, posting inline review comments",
          "on:",
          "  pull_request:",
          "    types: [ready_for_review, synchronize]",
          "    draft: false",
          "    paths:",
          "      - \"src/**\"",
          "      - \"ado-aw-derive/**\"",
          "      - \"tests/**\"",
          "      - \"Cargo.toml\"",
          "  slash_command:",
          "    strategy: centralized",
          "    name: review",
          "    events: [pull_request_comment, pull_request_review_comment]",
          "permissions:",
          "  contents: read",
          "  pull-requests: read",
          "  issues: read",
          "  copilot-requests: write",
          "imports:",
          "  - uses: shared/pr-review-base.md",
          "    with:",
          "      min-integrity: approved",
          "  - shared/pr-diff-data-fetch.md",
          "cache:",
          "  key: pr-prefetch-full-v1-${{ github.event.pull_request.number || fromJSON(github.event.inputs.aw_context || github.event.client_payload.aw_context || '{}').item_number }}-${{ github.event.pull_request.head.sha || github.run_id }}",
          "  path: /tmp/gh-aw/agent",
          "  restore-keys:",
          "    - pr-prefetch-full-v1-${{ github.event.pull_request.number || fromJSON(github.event.inputs.aw_context || github.event.client_payload.aw_context || '{}').item_number }}-",
          "safe-outputs:",
          "  messages:"
        ],
        "first": 1,
        "mark": [
          7,
          16,
          24
        ],
        "note": "Runs on ready_for_review and every push, or on /review.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/review-rust.md?plain=1#L1-L34"
      })
      ],
      body: k.hub({"core":{"tag":"shared/pr-review-base.md","title":"/review","text":"Centralized command router, one shared safe-output block."},"spokes":[{"title":"review-rust","text":"anyhow context, unwraps, lossy casts"},{"title":"review-typescript","text":"ado-script rejections, any, secrets"},{"title":"review-tests","text":"weak assertions, untested behaviour"},{"title":"review-compiler-contract","text":"schemas, IR, bundle drift, docs"},{"title":"review-security","text":"injection, token scope, allowlists"}]}),
      notes: "What: Light each spoke in turn.\nWhy: Specialists do not overlap, so comments do not repeat.\nWhen: Opens the review band.",
    });
  },
});
