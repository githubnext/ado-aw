// The aligner compares two schemas and files the difference (ILLUSTRATIVE)
window.CracktroDeck.slide({
  id: "frontmatter-aligner",
  build: (k) => {

    return k.slide({
      id: "frontmatter-aligner",
      group: "upstream",
      kicker: ["frontmatter-aligner","every 6 hours","copilot"],
      title: ["The aligner ", k.em("compares"), " two schemas and files the difference"],
      lede: "It reads ado-aw and gh-aw front matter side by side and files one issue with a concrete Rust change, skipping while one is open.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "Aligner front matter",
        "file": ".github/workflows/frontmatter-aligner.md",
        "lines": [
          "---",
          "on:",
          "  schedule: every 6 hours",
          "  skip-if-match: \"is:issue is:open label:frontmatter-alignment\"",
          "description: Compares ado-aw front matter schema with gh-aw and files an issue with a concrete Rust change proposal to align the two",
          "permissions:",
          "  contents: read",
          "  pull-requests: read",
          "  issues: read",
          "  copilot-requests: write",
          "tools:",
          "  github:",
          "    toolsets: [default]",
          "  bash: [\"*\"]",
          "  web-fetch:",
          "network:",
          "  allowed: [defaults, rust, dev.azure.com, learn.microsoft.com]",
          "runtimes:",
          "  rust:",
          "    version: \"stable\"",
          "    action-repo: \"actions-rust-lang/setup-rust-toolchain\"",
          "    action-version: \"v1\"",
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  create-issue:",
          "    max: 1",
          "    labels: [frontmatter-alignment]"
        ],
        "first": 1,
        "mark": [
          3,
          4,
          26,
          28
        ],
        "note": "Skips while an alignment issue is open; files at most one.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/frontmatter-aligner.md?plain=1#L1-L28"
      })
      ],
      body: k.trace({"panels":[{"file":"gh-aw front matter","hit":1,"lines":["safe-outputs:","  add-labels:","    max: 3","    allowed: [...]"]},{"file":"ado-aw types.rs","hit":2,"lines":["pub struct SafeOutputs {","  // …","  // add-labels missing","}"]},{"file":"issue proposal","hit":1,"lines":["label: frontmatter-alignment","Add AddLabelsConfig","with max + allowed","to SafeOutputs"]}]}),
      notes: "What: The excerpts are illustrative; the trigger and skip rule are real.\nWhy: Keeps the two front-matter dialects converging.\nWhen: Second upstream slide.",
    });
  },
});
