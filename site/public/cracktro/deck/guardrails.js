// All 26 workflows compile the same five guardrails: 130 of 130 checks pass (MEASURED; mechanism illustrative)
// Data: .github/cracktro/refresh/guardrails.md (compiled .github/workflows/*.lock.yml at 164efbbf, snapshot 2026-12-11):
// per workflow, the agent job's repository scopes, AWF allowDomains count, detection job gating safe_outputs,
// a max on every write type in the safe-outputs config (sum = per-run write budget), and write scopes held by safe_outputs.
window.CracktroDeck.slide({
  id: "guardrails",
  build: (k) => {
    const { h } = window.CracktroDeck;
    // [workflow, allowlisted domains, per-run write budget (sum of max), write types] — sorted by budget
    const rows = [
      ["ado-task-ir-contributor", 52, 1, 1], ["bash-lint-auditor", 52, 1, 1], ["clippy-fixer", 52, 1, 1],
      ["cyclomatic-complexity-reducer", 52, 1, 1], ["doc-freshness-check", 52, 1, 1], ["docs-writer", 76, 1, 1],
      ["frontmatter-aligner", 52, 1, 1], ["prompt-evaluator", 45, 1, 1], ["red-team-security", 52, 1, 1],
      ["risk", 52, 1, 1], ["test-gap-finder", 52, 1, 1],
      ["issue-plan-maker", 47, 2, 1], ["scout-command", 52, 2, 1], ["test-reducer", 52, 2, 2],
      ["update-copilot-models", 45, 7, 3],
      ["issue-triage", 56, 11, 2], ["review-compiler-contract", 76, 11, 2], ["review-rust", 76, 11, 2],
      ["review-security", 76, 11, 2], ["review-tests", 76, 11, 2], ["review-typescript", 76, 11, 2],
      ["update-awf-version", 47, 30, 5], ["issue-arborist", 56, 34, 3], ["stale-bot-issue-janitor", 56, 40, 1],
      ["deps-notes-consolidator", 56, 66, 2], ["pr-sous-chef", 76, 85, 6],
    ];
    const RH = 21;
    const css = `
      .gr { display: grid; grid-template-columns: minmax(0, 1fr) 430px; gap: 36px; width: 100%; align-items: start; }
      .gr-m { display: grid; gap: 8px; }
      .gr-m > header { display: flex; justify-content: space-between; align-items: baseline; gap: 20px; }
      .gr-m > header b { font: 650 22px/1.2 var(--sans); color: #f0f6fc; }
      .gr-m > header span { font: 500 14px/1.2 var(--mono); letter-spacing: .04em; color: var(--muted); }
      .gr-t { display: grid; grid-template-columns: 300px repeat(5, 1fr); column-gap: 6px; font: 500 14px/1 var(--mono); }
      .gr-t > .hd { font: 600 14px/1.15 var(--sans); color: var(--muted); padding: 0 0 6px; text-align: center; align-self: end; }
      .gr-t > .hd small { display: block; font: 500 12px/1.2 var(--mono); opacity: .8; margin-top: 2px; }
      .gr-t > .hd.nm { text-align: left; }
      .gr-t > .nm { height: ${RH}px; display: flex; align-items: center; color: #c9d1d9; white-space: nowrap; border-top: 1px solid #30363d55; }
      .gr-c { height: ${RH - 3}px; margin-top: 3px; border-radius: 4px; display: flex; align-items: center; justify-content: center;
        background: #21262d; color: transparent; transition: background .45s ease, color .45s ease; transition-delay: var(--d, 0s); }
      .gr:has(.gr-s1:not(.cr-reveal-future)) .gr-c.c1,
      .gr:has(.gr-s2:not(.cr-reveal-future)) :is(.gr-c.c2, .gr-c.c3),
      .gr:has(.gr-s3:not(.cr-reveal-future)) :is(.gr-c.c4, .gr-c.c5) { background: #1f6f43; color: #e6ffed; }
      .gr:has(.gr-s4:not(.cr-reveal-future)) .gr-c:not(.c4) { background: #1f6f4355; color: #e6ffed88; }
      .gr:has(.gr-s4:not(.cr-reveal-future)) .gr-c.c4 { background: #1f6f4399; color: #e6ffedcc; }
      .gr:has(.gr-s4:not(.cr-reveal-future)) .gr-c.c4.one { background: #3fb950; color: #04260f; font-weight: 700; }
      .gr:has(.gr-s4:not(.cr-reveal-future)) .gr-c.c4.wide { background: #d29922; color: #1f1300; font-weight: 700; }
      .gr:has(.gr-s4:not(.cr-reveal-future)) .gr-t > .nm.wide { color: #e3b341; }
      .gr-off { font: 600 12px/1 var(--mono); color: #e3b341; margin-left: 8px; opacity: 0; transition: opacity .4s .5s; }
      .gr:has(.gr-s4:not(.cr-reveal-future)) .gr-off { opacity: 1; }
      .ct .gr-hide.cr-reveal-item.cr-reveal-future { opacity: 0; transform: none; }
      .ct .gr-hide.cr-reveal-item { transform: none; }
      .gr-side { display: grid; gap: 10px; align-content: start; padding-top: 34px; }
      .gr-st { display: grid; gap: 4px; padding: 10px 20px; border-radius: 14px; border: 1px solid var(--line); background: #0d1117e6; }
      .gr-st b { font: 750 38px/1 var(--sans); color: #f0f6fc; font-variant-numeric: tabular-nums; }
      .gr-st span { font: 500 16px/1.3 var(--mono); color: var(--muted); }
      .gr-st.cr-reveal-current { border-color: var(--ac); }
      .gr-st.gr-s3 b { color: #3fb950; font-size: 52px; line-height: 1.15; }
      .gr-st.gr-s3.cr-reveal-current { border-color: #3fb950; box-shadow: 0 0 0 1px #3fb950, 0 18px 50px -20px #3fb950; }
      .gr-rel { font: 600 20px/1.3 var(--sans); color: var(--ac); }
      .ct .gr-rel.cr-reveal-current { outline: none; }
      @media (prefers-reduced-motion: reduce) { .gr-c, .gr-off { transition: none; } }
      body.light .gr-c { background: #eaeef2; }
      body.light .gr:has(.gr-s1:not(.cr-reveal-future)) .gr-c.c1,
      body.light .gr:has(.gr-s2:not(.cr-reveal-future)) :is(.gr-c.c2, .gr-c.c3),
      body.light .gr:has(.gr-s3:not(.cr-reveal-future)) :is(.gr-c.c4, .gr-c.c5) { background: #1a7f37; color: #ffffff; }
      body.light .gr:has(.gr-s4:not(.cr-reveal-future)) .gr-c:not(.c4) { background: #1a7f3740; color: #1f2328aa; }
      body.light .gr:has(.gr-s4:not(.cr-reveal-future)) .gr-c.c4 { background: #1a7f3780; color: #1f2328; }
      body.light .gr:has(.gr-s4:not(.cr-reveal-future)) .gr-c.c4.one { background: #1a7f37; color: #ffffff; }
      body.light .gr:has(.gr-s4:not(.cr-reveal-future)) .gr-c.c4.wide { background: #9a6700; color: #ffffff; }
      body.light .gr-t > .nm { color: #1f2328; border-top-color: #d0d7de88; }
      body.light .gr:has(.gr-s4:not(.cr-reveal-future)) .gr-t > .nm.wide, body.light .gr-off { color: #9a6700; }
      body.light .gr-st { background: #ffffffe6; }
      body.light :is(.gr-st b, .gr-m > header b) { color: #1f2328; }
      body.light .gr-st.gr-s3 b { color: #1a7f37; }
    `;
    const heads = [
      ["Read-only agent", "no repo write scope"], ["Network allowlist", "domains"], ["Detection gate", "before writes"],
      ["Every write capped", "budget / run"], ["Writes in own job", "safe_outputs"],
    ];
    const cells = [];
    rows.forEach(([name, doms, budget], i) => {
      const wide = name === "pr-sous-chef";
      cells.push(h("div", { class: `nm${wide ? " wide" : ""}` }, name, wide ? h("span", { class: "gr-off" }, "disabled") : null));
      const vals = ["✓", String(doms), "✓", String(budget), "✓"];
      vals.forEach((v, j) => cells.push(h("div", {
        class: `gr-c c${j + 1}${j === 3 && budget === 1 ? " one" : ""}${j === 3 && wide ? " wide" : ""}`,
        style: `--d: ${(i * 0.025).toFixed(3)}s`,
      }, v)));
    });
    const body = h("div", { class: "gr" },
      h("style", {}, css),
      h("div", { class: "gr-m", role: "figure", "aria-label": "Matrix of 26 compiled workflows by 5 guardrails, sorted by write budget. Every workflow passes all five: the agent job has no repository write scope; the network allowlist names 45 to 76 domains, median 52; a detection job gates the safe-outputs job; every write type has a max; and write permissions sit only in the separate safe-outputs job. 130 of 130 checks pass. Per-run write budgets, the sum of every max, run from 1 to 85, median 2; 11 of 26 workflows may write once per run. The widest budget, 85, belongs to pr-sous-chef, which is disabled. Measured from compiled lock files at commit 164efbbf, 2026-12-11." },
        h("header", {}, h("b", {}, "26 compiled workflows × 5 guardrails"), h("span", {}, "MEASURED · compiled .lock.yml · githubnext/ado-aw @164efbbf · 2026-12-11")),
        h("div", { class: "gr-t", "aria-hidden": "true" },
          h("div", { class: "hd nm" }, "workflow · sorted by write budget"),
          ...heads.map(([a, b]) => h("div", { class: "hd" }, a, h("small", {}, b))),
          ...cells)),
      h("div", { class: "gr-side" },
        k.at(1, h("div", { class: "gr-st gr-s1 gr-hide" }, h("b", {}, "26 of 26"), h("span", {}, "agents run with no repository write scope"))),
        k.at(2, h("div", { class: "gr-st gr-s2 gr-hide" }, h("b", {}, "45–76"), h("span", {}, "allowlisted domains, median 52 · detection gates every write job"))),
        k.at(3, h("div", { class: "gr-st gr-s3 gr-hide" }, h("b", {}, "130 of 130"), h("span", {}, "guardrail checks pass · no exceptions"))),
        k.at(4, h("div", { class: "gr-st gr-s4 gr-hide" }, h("b", {}, "11 of 26"), h("span", {}, "may write once per run · median 2 · widest 85: pr-sous-chef, disabled"))),
        k.at(5, h("div", { class: "gr-rel gr-hide" }, "The guardrails never vary; only the budget does. ado-aw compiles the same five into Azure DevOps."))));

    return k.slide({
      id: "guardrails",
      group: "ops",
      tag: "MEASURED",
      kicker: ["Guardrails", "compiled into every workflow"],
      title: ["All 26 workflows carry the same five guardrails: ", k.em("130 of 130"), " checks pass"],
      lede: "Read from the compiled lock files, not the front matter: what the agent may touch, reach and write.",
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
          5,
          15,
          17,
          20
        ],
        "note": "Read permissions, network allowlist, detection and a capped output: one of the 11 workflows with a write budget of 1.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/red-team-security.md?plain=1#L1-L20"
      })
      ],
      body,
      notes: "What: One row per compiled workflow, one column per guardrail. Column one fills: no agent job holds a repository write scope (copilot-requests is model access). Then the allowlist, 45 to 76 domains, and the detection gate. Then the cap on every write and the separate write job: 130 of 130 green. Finally only the budget column stays lit: 11 workflows may write once per run, the median is 2, and the widest, 85, is pr-sous-chef, which is switched off.\nWhy: The red team asked what holds the line while a finding waits. The answer is structural: the guardrails never vary, only the budget does. That is the shape ado-aw compiles into Azure DevOps pipelines.\nWhen: After red-team, before the repository band.\nData: measured counts from factory-metrics.md and refresh/guardrails.md (compiled lock files at 164efbbf, 2026-12-11); mechanism illustrative (the checks read compiled config, not runtime behaviour). Do not say why pr-sous-chef is disabled.",
    });
  },
});
