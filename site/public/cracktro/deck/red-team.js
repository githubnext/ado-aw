// A red team attacks the compiler every two days (ILLUSTRATIVE)
window.CracktroDeck.slide({
  id: "red-team",
  build: (k) => {

    return k.slide({
      id: "red-team",
      group: "ops",
      kicker: ["red-team-security","every 2 days","copilot"],
      title: ["A red team ", k.em("attacks"), " the compiler every two days"],
      lede: "CTF-style, it hunts for exploitable paths in the compiler and files at most one issue per run.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "Red team front matter",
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
          3,
          19,
          20
        ],
        "note": "Every two days, at most one issue.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/red-team-security.md?plain=1#L1-L20"
      })
      ],
      body: k.boundary({"wall":50,"zones":[{"sub":"attacker","title":"Red team agent","list":["reads src/ like an adversary","crafts inputs","read-only tokens"]},{"sub":"target","title":"ado-aw compiler","list":["front-matter parsing","generated shell","safe-output validation"]},{"sub":"report","title":"One issue","list":["create-issue max 1","after threat detection"]}],"packets":[{"label":"probe"},{"label":"write access ✕","bad":true}]}),
      notes: "What: Probes cross; write access does not.\nWhy: Continuous adversarial review of a security-sensitive compiler.\nWhen: Second operations slide.",
    });
  },
});
