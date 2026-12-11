// Timer agents succeeded on 97% of 5,037 runs; command agents on 1% of 1,504
// Measured: runs and successful runs per workflow (.github/cracktro/refresh/factory-metrics.md, GitHub API ·
// githubnext/ado-aw · 2026-03-06→2026-12-11). Declared intervals come from each workflow's front matter.
window.CracktroDeck.slide({
  id: "workflow-cadence",
  build: (k) => {
    const { h, s: svg } = window.CracktroDeck;
    // [workflow, declared interval in minutes, runs, successful runs]; the 15 timer-only workflows sum to 5,037 runs.
    const T = [
      ["doc-freshness-check", 240, 1261, 1204],
      ["ado-task-ir-contributor", 240, 102, 100],
      ["frontmatter-aligner", 360, 870, 868],
      ["clippy-fixer", 480, 665, 648],
      ["docs-writer", 480, 661, 645],
      ["test-reducer", 720, 414, 407],
      ["issue-arborist", 1440, 164, 159],
      ["update-awf-version", 1440, 269, 262],
      ["bash-lint-auditor", 2016, 161, 144],
      ["cyclomatic-complexity-reducer", 2016, 179, 166],
      ["red-team-security", 2880, 124, 121],
      ["test-gap-finder", 10080, 91, 75],
      ["update-copilot-models", 10080, 28, 28],
      ["stale-bot-issue-janitor", 10080, 24, 24],
      ["deps-notes-consolidator", 10080, 24, 24],
    ];
    // Command-only agents, parked off the time axis: [slash command, workflow, runs, successful runs].
    const C = [["/plan", "issue-plan-maker", 752, 14], ["/scout", "scout-command", 752, 0], ["/risk", "risk", 0, 0]];
    const W = 1600, Y0 = 470, Y1 = 40, MAX = 1300;
    const lx = m => 150 + ((Math.log10(m) - Math.log10(15)) / (Math.log10(10080) - Math.log10(15))) * 1060;
    const y = v => Y0 - (v / MAX) * (Y0 - Y1);
    const CX = [1390, 1470, 1550];
    const fmt = v => v.toLocaleString("en-US");
    const css = `
      .wc { width: 100%; display: grid; grid-template-rows: auto 1fr auto; }
      .wc .src { justify-self: end; font: 500 17px/1.2 var(--mono); color: var(--muted); letter-spacing: .04em; }
      .wc svg { width: 100%; height: 100%; min-height: 0; overflow: visible; }
      .wc svg text { font: 500 19px var(--mono); fill: #9198a1; }
      .wc svg .ax line, .wc svg .ax path { stroke: #6e7681; stroke-width: 1.5; fill: none; }
      .wc svg .grid line { stroke: #30363d; stroke-width: 1; stroke-dasharray: 3 6; }
      .wc svg .tk { font-size: 18px; }
      .wc svg .lb { font: 600 20px var(--mono); fill: #d0d7de; }
      .wc svg .yl { font: 600 18px var(--mono); fill: #9198a1; letter-spacing: .06em; }
      .wc svg .yl .s { display: none; }
      .wc svg .dot .mv circle { fill: #8b949e; stroke: #0d1117; stroke-width: 2; }
      .wc svg .dot.off circle { fill: none; stroke: #8b949e; stroke-width: 2.5; stroke-dasharray: 4 4; }
      .wc svg .mv { transition: transform 1.1s cubic-bezier(.5,0,.2,1); }
      .wc svg .ghost { fill: none; stroke: #8b949e; stroke-width: 2; stroke-dasharray: 5 5; opacity: 0; transition: opacity .6s .5s; }
      .wc svg .drop { stroke: var(--ac); stroke-width: 2; stroke-dasharray: 4 6; opacity: 0; transition: opacity .6s .5s; }
      .wc svg .zone rect { fill: #6e768118; stroke: #6e768155; stroke-dasharray: 6 6; }
      .wc svg .cmd .mv circle, .wc svg .cmd.zero circle { fill: #d0d7de; transition: fill .5s; }
      .wc svg .cmd.zero circle { fill: none; stroke: #d0d7de; stroke-width: 2.5; }
      .wc svg .layer.cr-reveal-item { transform: none; outline: none; }
      .wc svg .layer.cr-reveal-future { opacity: 0; }
      .wc footer { display: grid; gap: 8px; padding-left: 7%; min-height: 96px; }
      .wc .ann { font: 600 28px/1.3 var(--sans); color: var(--ac); }
      .wc .rel { font: 400 23px/1.35 var(--sans); color: #c9d1d9; }
      .wc .ann.cr-reveal-item, .wc .rel.cr-reveal-item { transform: none; outline: none; }
      .wc .ann.cr-reveal-future, .wc .rel.cr-reveal-future { visibility: hidden; }
      .wc:has(.ann:not(.cr-reveal-future)) .mv { transform: translateY(var(--dy)); }
      .wc:has(.ann:not(.cr-reveal-future)) .ghost, .wc:has(.ann:not(.cr-reveal-future)) .drop { opacity: 1; }
      .wc:has(.ann:not(.cr-reveal-future)) .cmd .mv circle { fill: var(--ac); }
      .wc:has(.ann:not(.cr-reveal-future)) .cmd.zero circle { fill: none; stroke: var(--ac); }
      .wc:has(.ann:not(.cr-reveal-future)) .yl .r { display: none; }
      .wc:has(.ann:not(.cr-reveal-future)) .yl .s { display: inline; fill: var(--ac); }
      @media (prefers-reduced-motion: reduce) { .wc svg .mv { transition: none; } }
      body.light .wc svg text { fill: #59636e; }
      body.light .wc svg .lb { fill: #1f2328; }
      body.light .wc svg .dot .mv circle { fill: #6e7781; stroke: #ffffff; }
      body.light .wc svg .dot.off circle { fill: none; stroke: #6e7781; }
      body.light .wc svg .cmd .mv circle { fill: #1f2328; }
      body.light .wc svg .cmd.zero circle { fill: none; stroke: #1f2328; }
      body.light .wc svg .grid line { stroke: #d0d7de; }
      body.light .wc .rel { color: #31373d; }
    `;
    const r = v => 9 + Math.sqrt(v) / 3.2;
    const mover = (cx, runs, ok, cls, title) => svg("g", { class: `dot ${cls}` },
      svg("title", {}, title),
      svg("circle", { class: "ghost", cx, cy: y(runs), r: r(runs) }),
      svg("line", { class: "drop", x1: cx, x2: cx, y1: y(runs) + r(runs), y2: y(ok) - r(runs) }),
      svg("g", { class: "mv", style: `--dy: ${y(ok) - y(runs)}px` }, svg("circle", { cx, cy: y(runs), r: r(runs) })));
    // Two timer workflows share an interval and nearly the same count (clippy 665, docs 661): nudge them apart.
    const nudge = { "clippy-fixer": -12, "docs-writer": 12, "bash-lint-auditor": -10, "cyclomatic-complexity-reducer": 10,
      "test-gap-finder": -18, "update-copilot-models": -6, "stale-bot-issue-janitor": 6, "deps-notes-consolidator": 18 };
    const ticks = [[15, "15m"], [60, "1h"], [240, "4h"], [480, "8h"], [1440, "1 day"], [2016, "weekdays"], [10080, "1 week"]];
    const label = (x, yy, text, anchor = "start") => svg("text", { class: "lb", x, y: yy, "text-anchor": anchor }, text);
    const chart = svg("svg", { viewBox: `0 0 ${W} 540`, preserveAspectRatio: "xMidYMid meet", role: "img",
      "aria-label": "Scatter of declared trigger interval against workflow runs. Timer agents keep nearly all their runs as successes; command agents fall from 752 runs to 14 and 0 successes." },
      svg("g", { class: "grid" }, ...[250, 500, 750, 1000, 1250].map(v => svg("line", { x1: 120, x2: W - 10, y1: y(v), y2: y(v) }))),
      svg("g", { class: "ax" },
        svg("line", { x1: 120, x2: 1250, y1: Y0, y2: Y0 }),
        svg("line", { x1: 120, x2: 120, y1: Y1 - 10, y2: Y0 }),
        ...ticks.map(([m]) => svg("line", { x1: lx(m), x2: lx(m), y1: Y0, y2: Y0 + 8 }))),
      ...ticks.map(([m, t]) => svg("text", { class: "tk", x: lx(m), y: Y0 + (m === 2016 ? 50 : 32), "text-anchor": "middle" }, t)),
      ...[0, 250, 500, 750, 1000, 1250].map(v => svg("text", { class: "tk", x: 108, y: y(v) + 6, "text-anchor": "end" }, fmt(v))),
      svg("text", { class: "yl", x: 120, y: Y1 - 18 }, svg("tspan", { class: "r" }, "RUNS"), svg("tspan", { class: "s" }, "SUCCESSFUL RUNS")),
      svg("text", { class: "tk", x: 685, y: Y0 + 64, "text-anchor": "middle" }, "declared schedule, log scale → slower"),
      // pr-sous-chef: the fastest declared clock (every 15m) ran once, cancelled, and is disabled.
      svg("g", { class: "dot off" }, svg("title", {}, "pr-sous-chef · every 15m · 1 run (cancelled) · disabled"),
        svg("circle", { cx: lx(15), cy: y(1), r: 10 })),
      label(lx(15) + 18, y(1) - 18, "pr-sous-chef · 1 run · disabled"),
      ...T.map(([n, m, runs, ok]) => mover(lx(m) + (nudge[n] || 0), runs, ok, "", `${n} · ${fmt(runs)} runs · ${fmt(ok)} successful`)),
      label(lx(240) + 30, y(1261) + 7, "doc-freshness-check · every 4h · 1,261"),
      label(lx(360) + 28, y(870) + 7, "frontmatter-aligner · 6h · 870"),
      label(lx(480) + 34, y(663) + 7, "clippy-fixer 665 · docs-writer 661 · 8h"),
      label(lx(720) + 24, y(414) + 7, "test-reducer · 12h · 414"),
      label(lx(10080), y(91) - 30, "4 weekly · 24–91", "middle"),
      k.at(1, svg("g", { class: "layer" },
        svg("g", { class: "zone" }, svg("rect", { x: 1325, y: Y1 - 10, width: 270, height: Y0 - Y1 + 50, rx: 14 })),
        svg("text", { class: "yl", x: 1460, y: Y1 - 18, "text-anchor": "middle" }, "ON COMMAND · NO CLOCK"),
        ...C.map(([cmd, wf, runs, ok], i) => svg("g", { class: `cmd ${runs ? "" : "zero"}` },
          runs ? mover(CX[i], runs, ok, "", `${wf} · ${fmt(runs)} runs · ${fmt(ok)} successful`)
            : svg("g", {}, svg("title", {}, `${wf} · 0 runs`), svg("circle", { cx: CX[i], cy: y(0), r: 10 })),
          svg("text", { class: "lb", x: CX[i], y: Y0 + 32, "text-anchor": "middle" }, cmd))),
        label(1470, y(752) - 44, "752 · 752", "middle"))));
    const body = h("div", { class: "wc", role: "figure",
      "aria-label": "Declared trigger cadence against measured runs for 18 gh-aw workflows. Measured: GitHub API, githubnext/ado-aw, 2026-03-06 to 2026-12-11." },
      h("style", {}, css),
      h("div", { class: "src" }, "GitHub API · githubnext/ado-aw · 2026-03-06→12-11 · runs measured · intervals from front matter"),
      chart,
      h("footer", {},
        k.at(2, h("div", { class: "ann" }, "Count only successes: timers keep 4,875 of 5,037 runs (97%); commands keep 14 of 1,504 (1%), and 1,128 were skipped.")),
        k.at(3, h("div", { class: "rel" }, "All 1,504 predate the comment router of 2026-07-31; since then /plan, /scout and /risk have run 0 times."))));

    return k.slide({
      id: "workflow-cadence",
      group: "factory",
      tag: "MEASURED",
      kicker: ["Cadence", "15 timers · 3 commands"],
      title: ["Timer agents succeeded on ", k.em("97%"), " of 5,037 runs; command agents on 1% of 1,504"],
      lede: "Place every agent by its declared clock and its run count, then keep only the runs that succeeded.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "A clock trigger",
        "file": ".github/workflows/clippy-fixer.md",
        "lines": [
          "---",
          "on:",
          "  schedule: every 8h"
        ],
        "first": 1,
        "mark": [
          3
        ],
        "note": "clippy-fixer fires every eight hours: 665 runs, 648 successful.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/clippy-fixer.md?plain=1#L1-L3"
      }),
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "A command trigger",
        "file": ".github/workflows/issue-plan-maker.md",
        "lines": [
          "---",
          "on:",
          "  slash_command:",
          "    strategy: centralized",
          "    name: plan",
          "    events: [issues, issue_comment]"
        ],
        "first": 1,
        "mark": [
          4,
          5
        ],
        "note": "issue-plan-maker has no clock: it waits for /plan, now routed centrally through agentic_commands.yml.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/issue-plan-maker.md?plain=1#L1-L6"
      }),
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "The fastest clock",
        "file": ".github/workflows/pr-sous-chef.md",
        "lines": [
          "---",
          "name: PR Sous Chef",
          "emoji: \"👨‍🍳\"",
          "description: Keeps open non-draft PRs moving by posting targeted Copilot nudges, resolving answered review threads and pushing formatter fixes",
          "on:",
          "  schedule: every 15m",
          "  workflow_dispatch:",
          "  slash_command:",
          "    strategy: centralized",
          "    name: souschef",
          "    events: [pull_request_comment]",
          "  skip-if-no-match: \"is:pr is:open -is:draft\""
        ],
        "first": 1,
        "mark": [
          6,
          10,
          12
        ],
        "note": "Every 15 minutes, on /souschef, and only while open non-draft PRs exist; the workflow is disabled and ran once.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/pr-sous-chef.md?plain=1#L1-L12"
      })
      ],
      body,
      notes: "What: A scatter places the 15 timer-only workflows by declared schedule (log axis, 4 hours to weekly) and by runs; pr-sous-chef sits alone at 15 minutes with 1 cancelled run. Step 1 parks the three command-only agents off the axis: /plan and /scout at 752 runs each, /risk at 0. At the peak every dot drops to its successful runs: timers barely move (4,875 of 5,037, 97%) while /plan falls to 14 and /scout to 0 (14 of 1,504, 1%; 1,128 skipped). The release dates the command runs before the 2026-07-31 router.\nWhy: Run counts make the command agents look as busy as an 8-hour clock; counting successes shows nearly all their runs never got going.\nWhen: Follows workflow-inventory (timers vs reviewers) and hands off to one-run, which follows one successful run through its three lanes.\nData: measured counts from factory-metrics.md; mechanism illustrative. Source: GitHub REST API actions/workflows/{id}/runs for githubnext/ado-aw, 2026-03-06→2026-12-11 (snapshot 2026-12-11). Intervals are the declared front-matter schedules (weekdays placed at 7/5 days). Limits: excludes issue-triage (588 runs) and the pull_request agents (993 runs); why pre-router command runs were skipped is not measured.",
    });
  },
});
