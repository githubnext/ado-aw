// The comment router ran 1,830 times and dispatched /risk 0 times (MEASURED; mechanism illustrative)
// Counts: .github/cracktro/refresh/factory-metrics.md (GitHub API · githubnext/ado-aw):
// agentic_commands.yml 1,830 runs 2026-07-31→12-11 (1,339 success); router workflow_dispatch runs since then:
// review-rust 68, issue-plan-maker (/plan) 0, scout-command (/scout) 0, risk (/risk) 0. risk: 0 runs 2026-03-06→12-11.
window.CracktroDeck.slide({
  id: "risk-verdict",
  build: (k) => {
    const { h } = window.CracktroDeck;
    const MAX = 68;
    const css = `
      .rv { display: grid; gap: 22px; width: 100%; align-content: start; }
      .rv > header { display: flex; justify-content: space-between; align-items: baseline; gap: 24px; }
      .rv > header b { font: 650 28px/1.2 var(--sans); color: #f0f6fc; }
      .rv > header span { font: 500 16px/1.2 var(--mono); letter-spacing: .04em; color: var(--muted); }
      .rv-board { display: grid; grid-template-columns: 360px minmax(0, 1fr); gap: 0; align-items: stretch; }
      .rv-hub { display: grid; align-content: center; gap: 12px; padding: 26px 28px; border: 2px solid var(--line); border-radius: 14px; background: #161b2288; }
      .rv-hub small { font: 500 16px/1.2 var(--mono); color: var(--muted); letter-spacing: .04em; }
      .rv-hub b { font: 750 76px/1.2 var(--sans); color: #f0f6fc; font-variant-numeric: tabular-nums; }
      .rv-hub span { font: 500 19px/1.3 var(--mono); color: #b7c0c9; }
      .rv-ports { display: grid; gap: 14px; padding: 8px 0; }
      .rv-port { display: grid; grid-template-columns: 70px minmax(0, 1fr) 250px 100px; align-items: center; gap: 18px; opacity: .18; transition: opacity .5s; }
      .rv-wire { height: 3px; background: var(--line); }
      .rv-tr { position: relative; height: 34px; border-radius: 7px; background: #30363d55; }
      .rv-tr i { position: absolute; left: 0; top: 0; bottom: 0; width: var(--w); border-radius: 7px; background: #8b949e;
        transform-origin: left; transform: scaleX(0); transition: transform .8s cubic-bezier(.3,1.1,.4,1); }
      .rv-port.zero .rv-tr { background: none; border: 2px dashed #6e768180; }
      .rv-name b { display: block; font: 650 25px/1.15 var(--mono); color: #e6edf3; }
      .rv-name span { display: block; margin-top: 4px; font: 500 16px/1.2 var(--mono); color: var(--muted); }
      .rv-val { text-align: right; font: 700 34px/1 var(--sans); color: #d0d7de; font-variant-numeric: tabular-nums; }
      .rv:has(.rv-s1:not(.cr-reveal-future)) .rv-port.rust { opacity: 1; }
      .rv:has(.rv-s1:not(.cr-reveal-future)) .rv-port.rust .rv-tr i { transform: scaleX(1); }
      .rv:has(.rv-s1:not(.cr-reveal-future)) .rv-port.rust .rv-wire { background: #8b949e; }
      .rv:has(.rv-s2:not(.cr-reveal-future)) .rv-port.cmd { opacity: 1; }
      .rv:has(.rv-s3:not(.cr-reveal-future)) .rv-port.risk { opacity: 1; }
      .rv:has(.rv-s3:not(.cr-reveal-future)) .rv-port.risk .rv-tr { border-color: var(--ac); box-shadow: 0 0 22px -6px var(--ac); }
      .rv:has(.rv-s3:not(.cr-reveal-future)) .rv-port.risk :is(.rv-val, .rv-name b) { color: var(--ac); }
      .rv:has(.rv-s3:not(.cr-reveal-future)) .rv-port:not(.risk) { opacity: .45; }
      .rv:has(.rv-s4:not(.cr-reveal-future)) .rv-port { opacity: 1; }
      .rv-foot { display: grid; grid-template-columns: 360px minmax(0, 1fr); gap: 22px; min-height: 110px; }
      .rv-note { font: 500 19px/1.35 var(--mono); color: var(--muted); }
      .rv-ann { font: 600 30px/1.3 var(--sans); color: var(--ac); }
      .rv-rel { margin-top: 10px; font: 400 24px/1.35 var(--sans); color: #c9d1d9; }
      .rv-rel b { color: #f0f6fc; }
      .ct .rv-hide.cr-reveal-item { transform: none; }
      .ct .rv-hide.cr-reveal-item.cr-reveal-future { opacity: 0; }
      .ct .rv-hide.cr-reveal-current { outline: none; }
      .rv-mk { display: none; }
      @media (prefers-reduced-motion: reduce) { .rv-tr i, .rv-port { transition: none; } }
      body.light .rv > header b, body.light .rv-hub b, body.light .rv-name b, body.light .rv-rel b { color: #1f2328; }
      body.light .rv-hub { background: #f6f8fa; }
      body.light .rv-hub span { color: #424a53; }
      body.light .rv-tr { background: #d0d7de88; }
      body.light .rv-tr i { background: #8c959f; }
      body.light .rv-val, body.light .rv-rel { color: #31373d; }
    `;
    const ports = [
      { cls: "rust", name: "/review", target: "→ review-rust", n: 68 },
      { cls: "cmd zero", name: "/plan", target: "→ issue-plan-maker", n: 0 },
      { cls: "cmd zero", name: "/scout", target: "→ scout-command", n: 0 },
      { cls: "risk zero", name: "/risk", target: "→ risk", n: 0 },
    ];
    const port = p => h("div", { class: `rv-port ${p.cls}` },
      h("div", { class: "rv-wire", "aria-hidden": "true" }),
      h("div", { class: "rv-tr", "aria-hidden": "true" }, h("i", { style: `--w:${(p.n / MAX * 100).toFixed(1)}%` })),
      h("div", { class: "rv-name" }, h("b", {}, p.name), h("span", {}, p.target)),
      h("div", { class: "rv-val" }, String(p.n)));

    const body = h("div", { class: "rv", role: "figure", "aria-label": "Comment router dispatches, githubnext/ado-aw, 2026-07-31 to 2026-12-11, measured from the GitHub API: the agentic_commands.yml router ran 1,830 times (1,339 succeeded). It dispatched review-rust for /review 68 times, and issue-plan-maker for /plan, scout-command for /scout and risk for /risk 0 times each. The risk workflow ran 0 times in the whole window from 2026-03-06." },
      h("style", {}, css),
      h("header", {}, h("b", {}, "Workflow runs dispatched by the comment router"), h("span", {}, "MEASURED · GitHub API · githubnext/ado-aw · 2026-07-31→12-11")),
      h("div", { class: "rv-board" },
        h("div", { class: "rv-hub" },
          h("small", {}, "agentic_commands.yml"),
          h("b", {}, "1,830"),
          h("span", {}, "router runs · 1,339 succeeded")),
        h("div", { class: "rv-ports" }, ...ports.map(port))),
      h("div", { class: "rv-foot" },
        h("div", { class: "rv-note" }, "Comments and opened or edited issues and pull requests wake the router; it dispatches only on a matching slash command."),
        h("div", {},
          k.at(1, h("div", { class: "rv-ann rv-hide rv-s1" }, "/review is the line that carries traffic: 68 dispatches of review-rust.")),
          k.at(2, h("span", { class: "rv-mk rv-s2" })),
          k.at(3, h("div", { class: "rv-rel rv-hide rv-s3" }, h("b", {}, "/risk: 0 runs, not just since the router: 0 since 2026-03-06. "), "A reviewer nobody calls.")),
          k.at(4, h("div", { class: "rv-rel rv-hide rv-s4" }, "Wired, permissioned and capped at one comment, it costs nothing until someone types it: ", h("b", {}, "on demand means no demand, no verdict."))))));

    return k.slide({
      id: "risk-verdict",
      group: "review",
      tag: "MEASURED",
      kicker: ["/risk","slash command · router","copilot"],
      title: ["The comment router ran 1,830 times and called ", k.em("/risk"), " 0 times"],
      lede: "/risk waits behind the same router as /review. Counting what the router actually dispatched shows which commands people type.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "The router's command table",
        "file": ".github/workflows/agentic_commands.yml",
        "lines": [
          "# Routing summary (sorted):",
          "#   slash commands:",
          "#     /plan -> issue-plan-maker [issue_comment,issues] reaction=eyes",
          "#     /review -> review-compiler-contract [pull_request_comment,pull_request_review_comment] reaction=eyes",
          "#     /review -> review-rust [pull_request_comment,pull_request_review_comment] reaction=eyes",
          "#     /review -> review-security [pull_request_comment,pull_request_review_comment] reaction=eyes",
          "#     /review -> review-tests [pull_request_comment,pull_request_review_comment] reaction=eyes",
          "#     /review -> review-typescript [pull_request_comment,pull_request_review_comment] reaction=eyes",
          "#     /risk -> risk [pull_request,pull_request_comment] reaction=eyes",
          "#     /scout -> scout-command [issue_comment,issues] reaction=eyes"
        ],
        "first": 2,
        "mark": [
          6,
          10
        ],
        "note": "/risk is routed like /review; the router is generated by gh aw compile.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/agentic_commands.yml?plain=1#L2-L11"
      }),
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "The /risk workflow",
        "file": ".github/workflows/risk.md",
        "lines": [
          "---",
          "on:",
          "  slash_command:",
          "    strategy: centralized",
          "    name: risk",
          "    events: [pull_request, pull_request_comment]",
          "description: Assesses PRs for breaking change risk and approves or requests changes",
          "permissions:",
          "  contents: read",
          "  pull-requests: read",
          "  issues: read",
          "  copilot-requests: write",
          "tools:",
          "  github:",
          "    toolsets: [default]",
          "network:",
          "  allowed: [defaults, rust, dev.azure.com, learn.microsoft.com]",
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  add-comment:",
          "    max: 1"
        ],
        "first": 1,
        "mark": [
          5,
          7,
          22
        ],
        "note": "Triggered by /risk; one comment carries the verdict.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/risk.md?plain=1#L1-L22"
      })
      ],
      body,
      notes: "What: A switchboard. The router node holds its 1,830 runs since 2026-07-31; four command lines leave it. /review lights first with 68 dispatches of review-rust; /plan and /scout follow as empty, dashed lines; then /risk turns accent at 0, and 0 across the whole window, not only since the router. The last step names the trade: an on-demand assessor costs nothing and delivers nothing until someone asks.\nWhy: The previous slide said no reviewer can approve and a verdict belongs to a different command. This is that command, and the data says nobody has used it. Runs measure demand, not quality; why people do not type /risk is not measured.\nWhen: Peak of the review band, after review-fan-out, before prompt-evaluator.\nData: measured counts from factory-metrics.md; mechanism illustrative (the routing table and the one-comment cap come from workflow sources, not run logs).",
    });
  },
});
