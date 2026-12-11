// Twenty-six agents maintain the compiler (ILLUSTRATIVE)
window.CracktroDeck.slide({
  id: "workflow-inventory",
  build: (k) => {

    return k.slide({
      id: "workflow-inventory",
      group: "factory",
      kicker: ["The factory","26 workflows · copilot"],
      title: ["Twenty-six agents ", k.em("maintain"), " the compiler"],
      lede: "ado-aw dogfoods gh-aw: every workflow below is a markdown file in .github/workflows, compiled to a lock file.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "A workflow is a markdown file",
        "file": ".github/workflows/clippy-fixer.md",
        "lines": [
          "---",
          "on:",
          "  schedule: every 8h",
          "description: Runs cargo clippy across the workspace, applies a focused set of fixes for any warnings it surfaces, and opens a PR with the changes."
        ],
        "first": 1,
        "mark": [
          3
        ],
        "note": "Each tile is a file like this one, with its own trigger.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/clippy-fixer.md?plain=1#L1-L4"
      })
      ],
      body: k.grid({"clusters":{"review":["review","#f49cf0"],"backlog":["backlog","#58a6ff"],"improve":["improvers","#3fb950"],"upstream":["upstream & docs","#e3b341"],"ops":["operations","#f85149"]},"cells":[["review-rust","review"],["review-typescript","review"],["review-tests","review"],["review-security","review"],["review-compiler-contract","review"],["risk","review"],["prompt-evaluator","review"],["issue-triage","backlog"],["issue-arborist","backlog"],["issue-plan-maker","backlog"],["scout-command","backlog"],["stale-bot-issue-janitor","backlog"],["deps-notes-consolidator","backlog"],["clippy-fixer","improve"],["cyclomatic-complexity-reducer","improve"],["bash-lint-auditor","improve"],["test-gap-finder","improve"],["test-reducer","improve"],["ado-task-ir-contributor","improve"],["update-awf-version","upstream"],["update-copilot-models","upstream"],["frontmatter-aligner","upstream"],["docs-writer","upstream"],["doc-freshness-check","upstream"],["pr-sous-chef","ops"],["red-team-security","ops"]]}),
      notes: "What: Reveal the five clusters one by one.\nWhy: Frames the rest of the deck: one band per cluster.\nWhen: Opens the factory band.",
    });
  },
});
