// Seven reviewers lead the roster, but five keepers ran 3× their runs
// Measured: workflow runs per cluster (.github/cracktro/refresh/factory-metrics.md, GitHub API · githubnext/ado-aw ·
// 2026-03-06→2026-12-11). The five-cluster grouping of the 26 workflows is editorial.
window.CracktroDeck.slide({
  id: "workflow-inventory",
  build: (k) => {
    const { h, s: svg } = window.CracktroDeck;
    const AGENTS = 26, RUNS = 8123;
    // [cluster, agents, runs, member workflows]; runs sum to 8,123 (factory-metrics.md "Workflow runs").
    const C = [
      ["review", 7, 993, "review-rust · review-typescript · review-tests · review-security · review-compiler-contract · risk · prompt-evaluator"],
      ["backlog", 6, 2304, "issue-triage · issue-arborist · issue-plan-maker · scout-command · stale-bot-issue-janitor · deps-notes-consolidator"],
      ["improvers", 6, 1612, "clippy-fixer · cyclomatic-complexity-reducer · bash-lint-auditor · test-gap-finder · test-reducer · ado-task-ir-contributor"],
      ["upstream & docs", 5, 3089, "doc-freshness-check · frontmatter-aligner · docs-writer · update-awf-version · update-copilot-models"],
      ["ops", 2, 125, "red-team-security · pr-sous-chef"],
    ];
    const PK = 3;
    const css = `
      .wi { width: 100%; display: grid; grid-template-rows: auto auto 120px auto 1fr; gap: 0; }
      .wi .src { justify-self: end; font: 500 17px/1.2 var(--mono); color: var(--muted); letter-spacing: .04em; margin-bottom: 14px; }
      .wi .row { display: grid; grid-template-columns: 230px 1fr; gap: 22px; align-items: center; }
      .wi .row > b { font: 650 28px/1.1 var(--sans); color: #f0f6fc; text-align: right; }
      .wi .row > b small { display: block; font: 500 17px/1.3 var(--mono); color: var(--muted); }
      .wi .bar { display: flex; height: 78px; gap: 3px; }
      .wi .seg { position: relative; display: grid; align-content: center; padding: 0 14px; border-radius: 8px; overflow: visible;
        background: #6e768166; color: #d0d7de; font: 500 21px/1.15 var(--mono); white-space: nowrap; transition: background .5s, color .5s, box-shadow .5s; }
      .wi .seg span { font-size: 16px; color: var(--muted); }
      .wi .seg.tail { padding: 0; }
      .wi .seg.tail > div { position: absolute; right: 0; top: calc(100% + 8px); text-align: right; }
      .wi .seg.tail > div > span { margin-left: .5ch; }
      .wi .rb { width: calc(100% - 252px); margin-left: 252px; height: 120px; overflow: visible; }
      .wi .rb path { fill: #6e768133; transition: fill .5s; }
      .wi footer { display: grid; gap: 10px; align-content: start; padding: 40px 0 0 252px; }
      .wi .ann { font: 600 30px/1.3 var(--sans); color: var(--ac); }
      .wi .rel { font: 400 24px/1.35 var(--sans); color: #c9d1d9; }
      .wi .ann.cr-reveal-future, .wi .rel.cr-reveal-future { visibility: hidden; }
      .wi .ann.cr-reveal-current, .wi .rel.cr-reveal-current { outline: none; }
      .wi:has(.ann:not(.cr-reveal-future)) .seg.pk { background: var(--ac); color: #0d1117; box-shadow: 0 0 26px -6px var(--ac); }
      .wi:has(.ann:not(.cr-reveal-future)) .seg.pk span { color: #0d1117cc; }
      .wi:has(.ann:not(.cr-reveal-future)) .rb path.pk { fill: color-mix(in srgb, var(--ac) 45%, transparent); }
      .wi:has(.ann:not(.cr-reveal-future)) .seg.rv { box-shadow: inset 0 0 0 2px #f0f6fc; color: #f0f6fc; }
      body.light .wi .row > b { color: #1f2328; }
      body.light .wi .seg { background: #8c959f44; color: #1f2328; }
      body.light .wi .rb path { fill: #8c959f2e; }
      body.light .wi .rel { color: #31373d; }
      body.light .wi:has(.ann:not(.cr-reveal-future)) .seg.pk { color: #ffffff; }
      body.light .wi:has(.ann:not(.cr-reveal-future)) .seg.pk span { color: #ffffffcc; }
      body.light .wi:has(.ann:not(.cr-reveal-future)) .seg.rv { box-shadow: inset 0 0 0 2px #1f2328; color: #1f2328; }
    `;
    const pct = (v, t) => `${Math.round((100 * v) / t)}%`;
    const fmt = v => v.toLocaleString("en-US");
    const seg = (i, v, t, main, sub) => {
      const tiny = v / t < 0.05;
      const inner = [main, h("span", {}, sub)];
      return h("div", {
        class: `seg ${i === PK ? "pk" : ""} ${i === 0 ? "rv" : ""} ${tiny ? "tail" : ""}`,
        style: `flex: ${v} 1 0`,
        title: C[i][3],
      }, tiny ? h("div", {}, ...inner) : inner);
    };
    // Ribbons: each cluster's slice of the agent bar flows into its slice of the run bar (x in 0–1000).
    const cum = idx => C.reduce((a, c, i) => (a.push(a[i] + c[idx]), a), [0]);
    const ca = cum(1), cr = cum(2);
    const x = (c, i, t) => (1000 * c[i]) / t;
    const rib = svg("svg", { class: "rb", viewBox: "0 0 1000 100", preserveAspectRatio: "none", "aria-hidden": "true" },
      ...C.map((_, i) => {
        const a0 = x(ca, i, AGENTS), a1 = x(ca, i + 1, AGENTS), r0 = x(cr, i, RUNS), r1 = x(cr, i + 1, RUNS);
        return svg("path", {
          class: i === PK ? "pk" : "",
          d: `M${a0},0 L${a1},0 C${a1},50 ${r1},50 ${r1},100 L${r0},100 C${r0},50 ${a0},50 ${a0},0 Z`,
        });
      }));
    const body = h("div", { class: "wi", role: "figure", "aria-label": "Share of the 26 workflows and of their 8,123 runs by cluster. Measured: GitHub API, githubnext/ado-aw, 2026-03-06 to 2026-12-11." },
      h("style", {}, css),
      h("div", { class: "src" }, "GitHub API · githubnext/ado-aw · 2026-03-06→12-11 · runs measured · grouping illustrative"),
      h("div", { class: "row" }, h("b", {}, "26 agents", h("small", {}, "workflow files")),
        h("div", { class: "bar" }, ...C.map((c, i) => seg(i, c[1], AGENTS, c[0], `${c[1]} · ${pct(c[1], AGENTS)}`)))),
      k.at(1, rib),
      k.at(1, h("div", { class: "row" }, h("b", {}, "8,123 runs", h("small", {}, "Actions runs")),
        h("div", { class: "bar" }, ...C.map((c, i) => seg(i, c[2], RUNS, fmt(c[2]), `${c[0]} · ${pct(c[2], RUNS)}`))))),
      h("footer", {},
        k.at(2, h("div", { class: "ann" }, "Upstream & docs: 19% of the agents, 38% of the runs. 618 runs per keeper, 142 per reviewer.")),
        k.at(3, h("div", { class: "rel" }, "The keepers wake on timers, every 4 hours to weekly; the reviewers wait for a pull request to arrive."))));

    return k.slide({
      id: "workflow-inventory",
      group: "factory",
      tag: "MEASURED",
      kicker: ["The factory", "26 workflows · 8,123 runs"],
      title: ["Seven reviewers lead the roster, but five keepers ran ", k.em("3×"), " their runs"],
      lede: "Group the 26 workflows by job, then follow how many runs each job actually made since March.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "A keeper runs on a clock",
        "file": ".github/workflows/doc-freshness-check.md",
        "lines": [
          "---",
          "on:",
          "  schedule: every 4h",
          "description: Maintains agent-facing documentation (AGENTS.md + docs/*) — keeps it accurate, well-structured for agent consumption, and context-efficient"
        ],
        "first": 1,
        "mark": [
          3
        ],
        "note": "doc-freshness-check, the busiest workflow (1,261 runs), fires every four hours.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/doc-freshness-check.md?plain=1#L1-L4"
      }),
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "A reviewer waits for a PR",
        "file": ".github/workflows/review-rust.md",
        "lines": [
          "on:",
          "  pull_request:",
          "    types: [ready_for_review, synchronize]",
          "    draft: false"
        ],
        "first": 5,
        "mark": [
          6
        ],
        "note": "review-rust runs only when a pull request is ready or updated.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/review-rust.md?plain=1#L5-L8"
      })
      ],
      body,
      notes: "What: A bar splits the 26 workflows into five jobs (review 7, backlog 6, improvers 6, upstream & docs 5, ops 2); ribbons then pour each job into a second bar of the 8,123 runs it made; upstream & docs lights up as the peak.\nWhy: Headcount suggests review is the factory's main job; the run log says the five scheduled keepers of docs and dependencies do the most work, 3.1× the reviewers' runs.\nWhen: Opens the factory band after its header and hands off to workflow-cadence, which shows the timers behind the gap.\nData: measured counts from factory-metrics.md; mechanism illustrative. Source: GitHub REST API actions/workflows/{id}/runs for githubnext/ado-aw, 2026-03-06→2026-12-11 (snapshot 2026-12-11). Cluster grouping is editorial. Limits: runs are not outcomes (backlog's 2,304 include 1,128 skipped plan and scout runs); review counts risk (0 runs) and ops counts the disabled pr-sous-chef (1 cancelled run).",
    });
  },
});
