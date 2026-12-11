// Five guardrails repeat across every workflow (ILLUSTRATIVE)
window.CracktroDeck.slide({
  id: "guardrails",
  build: (k) => {

    return k.slide({
      id: "guardrails",
      group: "ops",
      kicker: ["Guardrails","shared by every workflow"],
      title: ["Five guardrails ", k.em("repeat"), " across every workflow"],
      lede: "Click each guardrail; they appear again and again in the front matter shown in this deck.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "Guardrails in one file",
        "file": ".github/workflows/red-team-security.md",
        "lines": [
          "---",
          "on:",
          "  schedule: every 2 days",
          "description: Red team security audit — scans the codebase for exploitable vulnerabilities CTF-style",
          "permissions:",
          "  contents: read",
          "  issues: read",
          "  pull-requests: read",
          "  copilot-requests: write",
          "tools:",
          "  github:",
          "    toolsets: [default]",
          "  cache-memory: true",
          "network:",
          "  allowed: [defaults, rust, dev.azure.com, learn.microsoft.com]",
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  create-issue:",
          "    max: 1"
        ],
        "first": 1,
        "mark": [
          6,
          15,
          17,
          19
        ],
        "note": "Read permissions, network allowlist, detection and a capped output.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/red-team-security.md?plain=1#L1-L20"
      })
      ],
      body: k.explorer({"items":[{"tag":"permissions","title":"Read-only tokens","text":"Workflows declare contents, issues and pull-requests as read; writes happen only in safe-output jobs."},{"tag":"safe-outputs","title":"Capped outputs","text":"Every write is a named safe output with a max, such as one PR or ten inline comments."},{"tag":"threat-detection","title":"Detection before action","text":"A detection job reviews proposals before any safe output runs."},{"tag":"network","title":"Allowlisted network","text":"network.allowed names ecosystems and hosts such as rust or dev.azure.com."},{"tag":"scoping","title":"Prefixes and allowlists","text":"Title prefixes, label allowlists and allowed-files fence what an output may touch."}]}),
      notes: "What: Click through the five guardrails.\nWhy: These are the same principles the product compiles into ADO pipelines.\nWhen: Last operations slide.",
    });
  },
});
