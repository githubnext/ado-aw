// Schedules and slash commands set the factory's rhythm (ILLUSTRATIVE)
window.CracktroDeck.slide({
  id: "workflow-cadence",
  build: (k) => {

    return k.slide({
      id: "workflow-cadence",
      group: "factory",
      kicker: ["Cadence","schedules & commands"],
      title: ["Schedules and slash commands ", k.em("set"), " the factory's rhythm"],
      lede: "Real triggers from the front matter: some agents run every 15 minutes, some weekly, some only when a person types a command.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "The fastest trigger",
        "file": ".github/workflows/pr-sous-chef.md",
        "lines": [
          "---",
          "name: PR Sous Chef",
          "emoji: \"👨‍🍳\"",
          "description: Keeps open non-draft PRs moving by posting targeted Copilot nudges, resolving answered review threads and pushing formatter fixes",
          "on:",
          "  schedule: every 15m",
          "  workflow_dispatch:",
          "  slash_command:",
          "    strategy: centralized",
          "    name: souschef",
          "    events: [pull_request_comment]",
          "  skip-if-no-match: \"is:pr is:open -is:draft\""
        ],
        "first": 1,
        "mark": [
          6,
          10,
          12
        ],
        "note": "Every 15 minutes, on /souschef, and only while open non-draft PRs exist.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/pr-sous-chef.md?plain=1#L1-L12"
      })
      ],
      body: k.dash({"cols":4,"groups":["fast","daily","weekly","command"],"tiles":[{"g":"fast","name":"pr-sous-chef","every":"every 15m","spin":2},{"g":"fast","name":"ado-task-ir-contributor","every":"every 4h","spin":4},{"g":"fast","name":"doc-freshness-check","every":"every 4h","spin":4},{"g":"fast","name":"frontmatter-aligner","every":"every 6 hours","spin":5},{"g":"fast","name":"clippy-fixer","every":"every 8h","spin":6},{"g":"fast","name":"docs-writer","every":"every 8h","spin":6},{"g":"fast","name":"test-reducer","every":"every 12h","spin":8},{"g":"daily","name":"issue-arborist","every":"daily","spin":12},{"g":"daily","name":"update-awf-version","every":"daily around 11:00","spin":12},{"g":"daily","name":"bash-lint-auditor","every":"daily on weekdays","spin":13},{"g":"daily","name":"red-team-security","every":"every 2 days","spin":16},{"g":"weekly","name":"test-gap-finder","every":"weekly on monday","spin":24},{"g":"weekly","name":"update-copilot-models","every":"weekly on monday","spin":24},{"g":"weekly","name":"stale-bot-issue-janitor","every":"weekly","spin":24},{"g":"command","name":"/review · /risk","every":"on command","spin":40},{"g":"command","name":"/plan · /scout · /souschef","every":"on command","spin":40}]}),
      notes: "What: Dials spin at relative speeds; the numbers are the declared triggers.\nWhy: Shows the agents are scheduled infrastructure, not ad hoc bots.\nWhen: Second factory slide.",
    });
  },
});
