// Built for 96 runs a day, the sous chef ran once in 133 days (MEASURED; mechanism illustrative)
// Counts: .github/cracktro/refresh/pr-sous-chef.md and factory-metrics.md (GitHub API · githubnext/ado-aw):
// source added 2026-07-31; every 15m = 96 slots/day × 133 days to 2026-12-11 = 12,768 declared slots;
// 1 run (2026-07-31, schedule, cancelled), 0 successful; workflow state disabled_manually.
window.CracktroDeck.slide({
  id: "pr-sous-chef",
  build: (k) => {
    const { h } = window.CracktroDeck;
    const DAYS = 133, SLOTS = 96, CW = 7, RH = 4;
    const css = `
      .sc { display: grid; grid-template-columns: minmax(0, 1fr) 450px; gap: 40px; width: 100%; align-items: start; }
      .sc-cal { display: grid; gap: 12px; }
      .sc-cal > header { display: flex; justify-content: space-between; align-items: baseline; gap: 20px; }
      .sc-cal > header b { font: 650 26px/1.2 var(--sans); color: #f0f6fc; }
      .sc-cal > header span { font: 500 15px/1.2 var(--mono); letter-spacing: .04em; color: var(--muted); }
      .sc-plot { display: grid; grid-template-columns: 64px ${DAYS * CW}px; gap: 10px; }
      .sc-y { position: relative; font: 500 15px/1 var(--mono); color: var(--muted); }
      .sc-y span { position: absolute; right: 0; transform: translateY(-50%); }
      .sc-f { position: relative; width: ${DAYS * CW}px; height: ${SLOTS * RH}px; border-left: 1px solid var(--line); border-bottom: 1px solid var(--line); }
      .sc-f > i { position: absolute; top: 0; left: 0; height: 100%; display: block;
        background: repeating-linear-gradient(90deg, var(--c) 0 ${CW - 1}px, transparent ${CW - 1}px ${CW}px);
        -webkit-mask: repeating-linear-gradient(180deg, #000 0 ${RH - 1}px, transparent ${RH - 1}px ${RH}px);
        mask: repeating-linear-gradient(180deg, #000 0 ${RH - 1}px, transparent ${RH - 1}px ${RH}px);
        transition: opacity .6s, width .9s ease-out; }
      .sc-f > .sc-frame { --c: #30363d; width: 100%; opacity: .55; }
      .sc-f > .sc-day { --c: var(--ac); width: ${CW}px; opacity: 0; }
      .sc-f > .sc-all { --c: var(--ac); width: ${CW}px; opacity: 0; }
      .sc:has(.sc-s1:not(.cr-reveal-future)) .sc-day { opacity: 1; }
      .sc:has(.sc-s2:not(.cr-reveal-future)) .sc-all { opacity: .6; width: 100%; }
      .sc:has(.sc-s3:not(.cr-reveal-future)) :is(.sc-all, .sc-day) { opacity: 0; }
      .sc-run { position: absolute; left: -2px; top: ${82 * RH - 4}px; width: ${CW + 4}px; height: ${RH + 8}px; border-radius: 3px;
        background: var(--bad, #f85149); box-shadow: 0 0 0 3px #f8514955, 0 0 22px 4px #f85149; opacity: 0; transition: opacity .5s; }
      .sc:has(.sc-s3:not(.cr-reveal-future)) .sc-run { opacity: 1; animation: sc-pulse 1.6s ease-in-out infinite; }
      @keyframes sc-pulse { 50% { box-shadow: 0 0 0 6px #f8514933, 0 0 30px 8px #f85149; } }
      .sc-tag { position: absolute; left: 24px; top: ${82 * RH - 26}px; font: 600 20px/1.2 var(--mono); color: #ff7b72; white-space: nowrap; opacity: 0; transition: opacity .5s; }
      .sc:has(.sc-s3:not(.cr-reveal-future)) .sc-tag { opacity: 1; }
      .sc-off { position: absolute; inset: 0; display: grid; place-items: center; font: 800 64px/1 var(--sans); letter-spacing: .12em; color: var(--muted); opacity: 0; transition: opacity .6s; }
      .sc:has(.sc-rel:not(.cr-reveal-future)) .sc-off { opacity: .5; }
      .sc-x { display: flex; justify-content: space-between; margin-left: 74px; width: ${DAYS * CW}px; font: 500 15px/1 var(--mono); color: var(--muted); }
      .sc-note { font: 500 15px/1.2 var(--mono); color: var(--muted); }
      .ct .sc-hide.cr-reveal-item.cr-reveal-future { opacity: 0; transform: none; }
      .ct .sc-hide.cr-reveal-item { transform: none; }
      .sc-side { display: grid; gap: 14px; align-content: start; }
      .sc-st { display: grid; gap: 6px; padding: 14px 22px; border-radius: 14px; border: 1px solid var(--line); background: #0d1117e6; }
      .sc-st b { font: 750 50px/1 var(--sans); color: #f0f6fc; font-variant-numeric: tabular-nums; }
      .sc-st span { font: 500 19px/1.3 var(--mono); color: var(--muted); }
      .sc-st.cr-reveal-current { border-color: var(--ac); }
      .sc-st.sc-s3 b { color: #ff7b72; }
      .sc-st.sc-s3.cr-reveal-current { border-color: #f85149; box-shadow: 0 0 0 1px #f85149, 0 18px 50px -20px #f85149; }
      .sc-rel { grid-column: 1 / -1; font: 600 26px/1.35 var(--sans); color: var(--ac); }
      .ct .sc-rel.cr-reveal-current { outline: none; }
      @media (prefers-reduced-motion: reduce) { .sc-f > i, .sc-run, .sc-tag, .sc-off { transition: none; animation: none !important; } }
      body.light .sc-f > .sc-frame { --c: #d0d7de; opacity: .8; }
      body.light .sc-st { background: #ffffffe6; }
      body.light :is(.sc-st b, .sc-cal > header b) { color: #1f2328; }
      body.light .sc-st.sc-s3 b, body.light .sc-tag { color: #cf222e; }
    `;
    const hours = ["00:00", "06:00", "12:00", "18:00", "24:00"];
    const body = h("div", { class: "sc" },
      h("style", {}, css),
      h("div", { class: "sc-cal", role: "figure", "aria-label": "Every 15-minute slot pr-sous-chef's schedule declared from 2026-07-31 to 2026-12-11: 96 a day for 133 days, 12,768 in all. One run happened, on 2026-07-31, and it was cancelled; the workflow is disabled. Measured, GitHub API and git log; the run's position within the day is illustrative." },
        h("header", {}, h("b", {}, "One column per day · one cell per 15-minute slot"), h("span", {}, "MEASURED · GitHub API + git log · 2026-07-31→12-11")),
        h("div", { class: "sc-plot" },
          h("div", { class: "sc-y", "aria-hidden": "true" }, ...hours.map((t, i) => h("span", { style: `top: ${i * 25}%` }, t))),
          h("div", { class: "sc-f", "aria-hidden": "true" },
            h("i", { class: "sc-frame" }), h("i", { class: "sc-all" }), h("i", { class: "sc-day" }),
            h("div", { class: "sc-run" }), h("div", { class: "sc-tag" }, "← 1 run · cancelled"),
            h("div", { class: "sc-off" }, "disabled"))),
        h("div", { class: "sc-x", "aria-hidden": "true" }, h("span", {}, "2026-07-31 · added"), h("span", {}, "133 days"), h("span", {}, "2026-12-11")),
        h("div", { class: "sc-note" }, "slots = days × 96, as declared · run's time of day illustrative")),
      h("div", { class: "sc-side" },
        k.at(1, h("div", { class: "sc-st sc-s1 sc-hide" }, h("b", {}, "96 a day"), h("span", {}, "schedule: every 15m"))),
        k.at(2, h("div", { class: "sc-st sc-s2 sc-hide" }, h("b", {}, "12,768 slots"), h("span", {}, "133 days since it was added"))),
        k.at(3, h("div", { class: "sc-st sc-s3 sc-hide" }, h("b", {}, "1 run"), h("span", {}, "2026-07-31 · cancelled · 0 succeeded")))),
      k.at(4, h("div", { class: "sc-rel sc-hide" }, "State: disabled_manually. The four-nudge cap and the 30-minute cooldown are written, but never had a clock to run on.")));

    return k.slide({
      id: "pr-sous-chef",
      group: "ops",
      tag: "MEASURED",
      kicker: ["pr-sous-chef", "every 15m · /souschef", "copilot"],
      title: ["Built for 96 runs a day, the sous chef ", k.em("ran once"), " in 133 days"],
      lede: "It was written to nudge @copilot on stuck pull requests every quarter hour. The clock barely started.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "Every 15 minutes",
        "file": ".github/workflows/pr-sous-chef.md",
        "lines": [
          "on:",
          "  schedule: every 15m",
          "  workflow_dispatch:",
          "  slash_command:",
          "    strategy: centralized",
          "    name: souschef",
          "    events: [pull_request_comment]",
          "  skip-if-no-match: \"is:pr is:open -is:draft\""
        ],
        "first": 5,
        "mark": [
          6
        ],
        "note": "Declared clock: every 15 minutes, 96 slots a day.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/pr-sous-chef.md?plain=1#L5-L12"
      }),
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "Sous chef outputs",
        "file": ".github/workflows/pr-sous-chef.md",
        "lines": [
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  add-comment:",
          "    max: 4",
          "    target: \"*\"",
          "  resolve-pull-request-review-thread:",
          "    max: 40",
          "  dismiss-pull-request-review:",
          "    max: 20",
          "    target: \"*\"",
          "  update-pull-request:",
          "    title: false",
          "    body: true",
          "    operation: append",
          "    update-branch: true",
          "    max: 10",
          "    target: \"*\""
        ],
        "first": 174,
        "mark": [
          178,
          181,
          189
        ],
        "note": "Nudges, thread resolution, review dismissal and branch updates, each capped.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/pr-sous-chef.md?plain=1#L174-L191"
      })
      ],
      body,
      notes: "What: An empty calendar, one column per day since the workflow was added and one cell per 15-minute slot. The first day fills with its 96 slots, then all 133 days fill to 12,768; then everything fades except a single red cell, the one run, which was cancelled. The workflow is now disabled.\nWhy: The previous band header promised a look at who watches the factory; this is the honest answer for the unsticker. Why it was disabled is not recorded in the data, so do not guess.\nWhen: Opens the operations band, before red-team.\nData: measured counts from factory-metrics.md and refresh/pr-sous-chef.md (slots = days × 96 as declared); mechanism illustrative (the run's time of day is not plotted from data).",
    });
  },
});
