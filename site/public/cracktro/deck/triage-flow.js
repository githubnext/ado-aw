// Agents filed 184 issues and woke triage 0 times (MEASURED; mechanism illustrative)
// Data: .github/cracktro/refresh/triage-flow.md (GitHub API · githubnext/ado-aw · issue-triage runs
// 2026-07-01→12-11, snapshot 2026-12-11): 588 runs = 98 issue events + 489 schedule (every 8h) + 1 manual.
// All 98 issue-event runs were triggered by a person (User account), 0 by a bot. Issues filed in the same
// window (from the first triage run): 273 = 89 by people + 184 by agents (github-actions bot).
window.CracktroDeck.slide({
  id: "triage-flow",
  build: (k) => {
    const { h } = window.CracktroDeck;
    const css = `
      .tf { display: grid; grid-template-columns: 200px minmax(0, 1fr) minmax(0, 1.5fr); column-gap: 28px; row-gap: 18px; width: 100%; align-items: center; }
      .tf-hd { font: 650 22px/1.25 var(--sans); color: #f0f6fc; padding-bottom: 6px; border-bottom: 1px solid var(--line); }
      .tf-hd span { display: block; font: 500 15px/1.3 var(--mono); letter-spacing: .04em; color: var(--muted); margin-top: 4px; }
      .tf-who { display: grid; gap: 4px; text-align: right; }
      .tf-who b { font: 650 24px/1 var(--sans); color: #c9d1d9; }
      .tf-who span { font: 500 15px/1.2 var(--mono); color: var(--muted); }
      .tf-cell { display: flex; align-items: center; gap: 14px; min-height: 54px; }
      .tf-bar { height: 40px; border-radius: 6px; background: #8b949e; transform-origin: left; transition: transform .8s cubic-bezier(.2,.7,.2,1); }
      .tf-v { font: 750 34px/1 var(--sans); color: #f0f6fc; font-variant-numeric: tabular-nums; white-space: nowrap; }
      .tf-v small { font: 500 16px/1 var(--mono); color: var(--muted); margin-left: 8px; }
      .tf-none { font: 500 18px/1 var(--mono); color: var(--muted); }
      .ct .tf-s.cr-reveal-item { transform: none; }
      .ct .tf-s.cr-reveal-item.cr-reveal-future { opacity: 0; }
      .ct .tf-s.cr-reveal-future .tf-bar { transform: scaleX(0); }
      .tf-zero .tf-v { font-size: 64px; color: var(--ac); }
      .tf-zero .tf-tick { width: 6px; height: 54px; border-radius: 3px; background: var(--ac); box-shadow: 0 0 18px 3px color-mix(in srgb, var(--ac) 55%, transparent); }
      .tf-note { font: 600 19px/1.3 var(--sans); color: var(--ac); max-width: 460px; }
      .tf-clock .tf-bar { background: #c9d1d9; }
      .tf-rel { grid-column: 1 / -1; font: 600 25px/1.35 var(--sans); color: var(--ac); margin-top: 6px; }
      .ct .tf-rel.cr-reveal-current, .ct .tf-s.cr-reveal-current { outline: none; }
      .tf-src { grid-column: 1 / -1; font: 500 14px/1.2 var(--mono); letter-spacing: .04em; color: var(--muted); }
      @media (prefers-reduced-motion: reduce) { .tf-bar { transition: none; } }
      body.light :is(.tf-hd, .tf-v) { color: #1f2328; }
      body.light .tf-who b { color: #1f2328; }
      body.light .tf-bar { background: #8c959f; }
      body.light .tf-clock .tf-bar { background: #57606a; }
      body.light .tf-zero .tf-v { color: var(--ac); }
      body.light .tf-zero .tf-tick { box-shadow: none; }
    `;
    // Two independent scales: issues filed (max 184) and triage runs (max 489); widths in % of each column
    const ib = (n) => h("div", { class: "tf-bar", style: `width: ${(n / 184) * 70}%` });
    const rb = (n) => h("div", { class: "tf-bar", style: `width: ${(n / 489) * 62}%` });
    const body = h("div", { class: "tf", role: "figure", "aria-label": "issue-triage, githubnext/ado-aw, 2026-07-01 to 2026-12-11. Left: issues filed, 89 by people and 184 by agents. Right: triage runs by what started them. People's issue events (opened, reopened or edited) started 98 runs; agents' issues started 0. The 8-hour schedule started 489 of the 588 runs (83%); 1 was manual. Measured, GitHub API." },
      h("style", {}, css),
      h("div", {}),
      h("div", { class: "tf-hd" }, "Issues filed", h("span", {}, "since triage began")),
      h("div", { class: "tf-hd" }, "Triage runs they started", h("span", {}, "issue opened · reopened · edited")),
      h("div", { class: "tf-who" }, h("b", {}, "People"), h("span", {}, "maintainers & users")),
      h("div", { class: "tf-cell" }, ib(89), h("div", { class: "tf-v" }, "89")),
      k.at(1, h("div", { class: "tf-cell tf-s" }, rb(98), h("div", { class: "tf-v" }, "98", h("small", {}, "runs")))),
      h("div", { class: "tf-who" }, h("b", {}, "Agents"), h("span", {}, "github-actions bot")),
      h("div", { class: "tf-cell" }, ib(184), h("div", { class: "tf-v" }, "184")),
      k.at(2, h("div", { class: "tf-cell tf-s tf-zero" }, h("div", { class: "tf-tick" }), h("div", { class: "tf-v" }, "0"), h("div", { class: "tf-note" }, "not one agent-filed issue started a run"))),
      k.at(3, h("div", { class: "tf-who tf-s" }, h("b", {}, "The clock"), h("span", {}, "schedule: every 8h"))),
      k.at(3, h("div", { class: "tf-cell tf-s" }, h("div", { class: "tf-none" }, "files nothing"))),
      k.at(3, h("div", { class: "tf-cell tf-s tf-clock" }, rb(489), h("div", { class: "tf-v" }, "489", h("small", {}, "of 588 runs")))),
      k.at(3, h("div", { class: "tf-rel tf-s" }, "Issues agents file wait for the 8-hour sweep, and the sweep is 83% of triage's work.")),
      h("div", { class: "tf-src" }, "MEASURED · GitHub API · githubnext/ado-aw · 2026-07-01→12-11 · bar scales differ per column"));

    return k.slide({
      id: "triage-flow",
      group: "backlog",
      tag: "MEASURED",
      kicker: ["issue-triage", "issues · every 8h", "copilot"],
      title: ["Agents filed 184 issues and ", k.em("woke triage 0 times")],
      lede: "Triage listens for new and edited issues, then labels them from a fixed allowlist. Only people's issues ever rang that bell.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "Triage triggers",
        "file": ".github/workflows/issue-triage.md",
        "lines": [
          "on:",
          "  issues:",
          "    types: [opened, reopened, edited]",
          "  schedule: every 8h",
          "  workflow_dispatch:"
        ],
        "first": 4,
        "mark": [
          5,
          7
        ],
        "note": "Two doors: issue events, and an 8-hour sweep.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/issue-triage.md?plain=1#L4-L8"
      }),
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
      body,
      notes: "What: Left column, issues filed since triage began on 2026-07-01: 89 by people, 184 by agents. Right column, the triage runs those issues started. People's opens, reopens and edits started 98 runs. Then the peak: agents' 184 issues started none, zero. Last, the third row: the 8-hour schedule, which files nothing, started 489 of the 588 runs, 83%.\nWhy: The band asks who keeps the pile in check. Triage labels from a fixed allowlist, but it only hears about the issues people file; two thirds of new issues come from agents, and they reach triage only through the sweep. The likely reason is GitHub's documented rule that events made with the workflow GITHUB_TOKEN do not start new workflow runs; that is the mechanism, not something measured here. The data does not say which run applied which label, so do not claim the sweep labelled the agent issues; most agent issues arrive already labelled by the workflow that filed them.\nWhen: Opens the backlog band after band-backlog; hands off to issue-arborist, which looks across issues rather than at one at a time.\nData: measured counts from factory-metrics.md and refresh/triage-flow.md (GitHub API, issue-triage runs and issues, 2026-07-01 to 2026-12-11, snapshot 2026-12-11); mechanism illustrative. Bar scales differ between the two columns.",
    });
  },
});
