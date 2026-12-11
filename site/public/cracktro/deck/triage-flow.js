// Triage labels every new issue from a fixed list (ILLUSTRATIVE)
window.CracktroDeck.slide({
  id: "triage-flow",
  build: (k) => {

    return k.slide({
      id: "triage-flow",
      group: "backlog",
      kicker: ["issue-triage","issues · every 8h","copilot"],
      title: ["Triage ", k.em("labels"), " every new issue from a fixed list"],
      lede: "On open, reopen or edit, the agent picks labels from an allowlist and may leave one comment.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "Triage outputs",
        "file": ".github/workflows/issue-triage.md",
        "lines": [
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  add-labels:",
          "    max: 10",
          "    allowed:",
          "      - bug",
          "      - enhancement",
          "      - documentation",
          "      - question",
          "      - good first issue",
          "      - help wanted",
          "      - dependencies",
          "      - security",
          "      - refactor",
          "      - test",
          "      - rust",
          "      - javascript",
          "      - docs",
          "      - agentic-workflows",
          "  add-comment:",
          "    max: 1",
          "  noop:"
        ],
        "first": 20,
        "mark": [
          23,
          25,
          40
        ],
        "note": "Labels must come from the allowlist; one comment at most.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/issue-triage.md?plain=1#L20-L42"
      })
      ],
      body: k.pipeline({"stages":[{"tag":"event","title":"Issue opened","text":"Also reopened, edited, or the 8-hour sweep."},{"tag":"agent","title":"Read and classify","text":"Issues toolset only; bash disabled."},{"tag":"safe output","title":"Label","text":"add-labels, max 10, allowlist only.","list":["bug · enhancement","security · test","rust · docs"]},{"tag":"safe output","title":"Comment","text":"add-comment, max 1."}]}),
      notes: "What: Follow an issue through the stages.\nWhy: Allowlisted labels keep the taxonomy stable.\nWhen: Opens the backlog band.",
    });
  },
});
