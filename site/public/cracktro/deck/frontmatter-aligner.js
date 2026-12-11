// One open issue has gated 869 of the aligner's 870 runs (MEASURED; mechanism illustrative)
// Runs: .github/cracktro/refresh/factory-metrics.md; agent-job reach and issue age: .github/cracktro/refresh/frontmatter-aligner.md
// (GitHub API · githubnext/ado-aw · 2026-03-06→12-11).
window.CracktroDeck.slide({
  id: "frontmatter-aligner",
  build: (k) => {
    const { h } = window.CracktroDeck;
    const N = 870, COLS = 45;
    const css = `
      .fa { width: 100%; display: grid; grid-template-columns: 1030px 1fr; gap: 44px; align-items: start; }
      .fa .lab { font: 500 17px/1.3 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
      .fa .chart { display: grid; gap: 14px; }
      .fa .units { display: grid; grid-template-columns: repeat(${COLS}, 18px); gap: 5px; }
      .fa .units i { width: 18px; height: 18px; border-radius: 3px; border: 1.5px solid var(--line); background: transparent; }
      .fa:has(.s1:not(.cr-reveal-future)) .units i.one { background: var(--ac); border-color: var(--ac); box-shadow: 0 0 14px var(--ac); }
      .fa:has(.s2:not(.cr-reveal-future)) .units i:not(.one) { background: #6e7681; border-color: #6e7681; }
      .fa .legend { display: flex; gap: 28px; font: 500 18px/1 var(--mono); color: var(--muted); }
      .fa .legend span { display: inline-flex; gap: 10px; align-items: center; }
      .fa .legend b { width: 16px; height: 16px; border-radius: 3px; border: 1.5px solid var(--line); }
      .fa .legend .a b { background: var(--ac); border-color: var(--ac); }
      .fa .legend .g b { background: #6e7681; border-color: #6e7681; }
      .fa .src { font: 500 16px/1.3 var(--mono); color: var(--muted); letter-spacing: .03em; }
      .fa .side { display: grid; gap: 14px; align-content: start; }
      .fa .side .ct-card { padding: 16px 22px; } .fa .side .ct-lab { display: block; }
      .fa .side .ct-card p { font-size: 21px; }
      .fa .big { display: flex; align-items: baseline; gap: 14px; margin: 14px 0 4px; white-space: nowrap; }
      .fa .big b { font: 700 72px/1 var(--display, var(--sans)); color: var(--ac); font-variant-numeric: tabular-nums; }
      .fa .big span { font: 600 22px/1.2 var(--mono); color: #d0d7de; }
      .fa code { font: 500 17px/1.3 var(--mono); color: #e5c7ff; }
      .fa .per { margin-top: 8px; font: 500 17px/1.3 var(--mono); color: var(--muted); }
      body.light .fa .big span { color: #1f2328; }
      body.light .fa code { color: #6b46c1; }
      body.light .fa:has(.s2:not(.cr-reveal-future)) .units i:not(.one), body.light .fa .legend .g b { background: #afb8c1; border-color: #afb8c1; }
    `;
    const cells = Array.from({ length: N }, (_, i) => h("i", i === 0 ? { class: "one" } : {}));
    const body = h("div", { class: "fa" }, h("style", {}, css),
      h("div", { class: "chart", role: "img", "aria-label": "Unit chart of 870 frontmatter-aligner runs in order, one square each: run 1 reached the agent and filed issue 451; the other 869 stopped at the skip-if-match gate with the agent job skipped." },
        h("div", { class: "lab" }, "870 scheduled runs, one square each, in order · 2026-05-08 → 12-11"),
        h("div", { class: "units", "aria-hidden": "true" }, ...cells),
        h("div", { class: "legend" },
          h("span", { class: "a" }, h("b"), "agent job ran"),
          h("span", { class: "g" }, h("b"), "agent job skipped at the gate")),
        h("div", { class: "src" }, "MEASURED · GitHub API · githubnext/ado-aw · 2026-03-06→12-11 · counts measured; even spacing illustrative, not to time scale")),
      h("div", { class: "side" },
        k.at(1, h("div", { class: "ct-card s1" }, h("span", { class: "ct-lab" }, "Run 1 · 2026-05-08 01:23 UTC"),
          h("p", {}, "The agent ran once and filed #451: six FrontMatter fields to align with gh-aw."))),
        k.at(2, h("div", { class: "ct-card s2" }, h("span", { class: "ct-lab" }, "Runs 2–870"),
          h("div", { class: "big" }, h("b", {}, "869"), h("span", {}, "skipped the agent")),
          h("p", {}, h("code", {}, "skip-if-match"), " found #451 open on every run."),
          h("div", { class: "per" }, "1 of 870 runs reached the agent. Only doc-freshness-check ran more (1,261)."))),
        k.at(3, h("div", { class: "ct-card s3" }, h("span", { class: "ct-lab" }, "#451 · still open · 217 days"),
          h("p", {}, "No duplicate issues, but no comparison since May either: the next one waits for #451 to close, not for new drift.")))));

    return k.slide({
      id: "frontmatter-aligner",
      group: "upstream",
      tag: "MEASURED",
      kicker: ["frontmatter-aligner","every 6 hours","skip-if-match","copilot"],
      title: ["One open issue has gated ", k.em("869 of 870"), " aligner runs"],
      lede: "Every six hours it first searches for an open alignment issue; only when none exists does the agent compare ado-aw's front matter with gh-aw's.",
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
      body,
      notes: "What: One square per scheduled run. Run 1 reached the agent and filed #451; every later run matched the open issue at skip-if-match and skipped the agent job.\nWhy: The gate that prevents duplicate issues also stops the comparison: since May the aligner has only been confirming that its own issue is still open.\nWhen: Peak of the upstream band, after awf-and-models (replace, not pile up) and before docs-pair.\nData: measured counts from factory-metrics.md; mechanism illustrative. Agent-job reach (1 ran, 869 skipped) and #451's open date (2026-05-08, still open at the 2026-12-11 snapshot) come from frontmatter-aligner.md (GitHub API runs and jobs, githubnext/ado-aw, 2026-03-06 to 2026-12-11). Limit: drift between the schemas since May is not measured; who will close #451 is not attributed.",
    });
  },
});
