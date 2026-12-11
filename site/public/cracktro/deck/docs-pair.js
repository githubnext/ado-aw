// Two doc agents, one pace: an accepted change every 6 to 7 runs (MEASURED; mechanism illustrative)
// Counts: .github/cracktro/refresh/factory-metrics.md (GitHub API · githubnext/ado-aw · 2026-03-06→12-11):
// docs-writer 661 runs, 96 PRs merged (issues not separated in the snapshot);
// doc-freshness-check 1,261 runs, 116 PRs merged, 101 issues filed, 98 closed as completed.
window.CracktroDeck.slide({
  id: "docs-pair",
  build: (k) => {
    const { h } = window.CracktroDeck;
    const css = `
      .dp { display: grid; grid-template-columns: minmax(0, 1fr) 460px; gap: 44px; width: 100%; align-items: start; }
      .dp-chart { display: grid; gap: 30px; }
      .dp-chart > header { display: flex; justify-content: space-between; align-items: baseline; gap: 20px; }
      .dp-chart > header b { font: 650 26px/1.2 var(--sans); color: #f0f6fc; }
      .dp-chart > header span { font: 500 16px/1.2 var(--mono); letter-spacing: .04em; color: var(--muted); }
      .dp-lane { display: grid; gap: 10px; }
      .dp-lane h3 { margin: 0; font: 650 26px/1.2 var(--sans); color: #f0f6fc; }
      .dp-lane h3 small { margin-left: 12px; font: 500 18px/1.2 var(--mono); color: var(--muted); }
      .dp-row { display: grid; grid-template-columns: 150px minmax(0, 1fr); gap: 16px; align-items: center; }
      .dp-row > span { font: 500 17px/1.2 var(--mono); color: var(--muted); text-transform: uppercase; letter-spacing: .08em; }
      .dp-track { position: relative; display: flex; align-items: center; height: 40px; }
      .dp-bar { height: 100%; border-radius: 0; transition: opacity .5s, box-shadow .5s; }
      .dp-bar:first-child { border-radius: 6px 0 0 6px; } .dp-bar:last-of-type { border-radius: 0 6px 6px 0; }
      .dp-bar:only-of-type { border-radius: 6px; }
      .dp-bar.run { background: #6e7681; }
      .dp-bar.pr { background: color-mix(in srgb, var(--ac2) 55%, #6e7681); }
      .dp-bar.iss { background: var(--ac); box-shadow: 0 0 18px -3px var(--ac); }
      .dp-track em { margin-left: 14px; font: 600 22px/1 var(--mono); font-style: normal; color: #f0f6fc; white-space: nowrap; font-variant-numeric: tabular-nums; }
      .dp-track em.iss { color: var(--ac); }
      .dp-track em.na { color: var(--muted); font-weight: 500; font-size: 18px; }
      .ct .dp-hide.cr-reveal-item.cr-reveal-future { opacity: 0; transform: none; }
      .ct .dp-hide.cr-reveal-item { transform: none; }
      .ct .dp-bar.iss { transition: width .6s, opacity .5s; }
      .ct .dp-bar.iss.cr-reveal-future { width: 0 !important; }
      .dp-side { display: grid; gap: 16px; align-content: start; }
      .dp-st { display: grid; gap: 4px; padding: 14px 22px; border-radius: 14px; border: 1px solid var(--line); background: #0d1117e6; }
      .dp-st b { font: 750 46px/1 var(--sans); color: #f0f6fc; font-variant-numeric: tabular-nums; }
      .dp-st span { font: 500 19px/1.3 var(--mono); color: var(--muted); }
      .dp-st p { margin: 0; font-size: 22px; line-height: 1.35; color: #c9d1d9; }
      .dp-st.cr-reveal-current { border-color: var(--ac); }
      .dp-st.dp-peak b { color: var(--ac); }
      .dp-st.dp-peak.cr-reveal-current { box-shadow: 0 0 0 1px var(--ac), 0 18px 50px -20px var(--ac); }
      .dp-rel { margin-top: 6px; font: 600 25px/1.35 var(--sans); color: var(--ac); }
      .ct .dp-rel.cr-reveal-current { outline: none; }
      @media (prefers-reduced-motion: reduce) { .dp-bar { transition: none; } }
      body.light .dp-bar.run { background: #afb8c1; }
      body.light .dp-bar.pr { background: #a89cc8; }
      body.light .dp-bar.iss { background: #8250df; }
      body.light .dp-st { background: #ffffffe6; }
      body.light :is(.dp-st b, .dp-chart > header b, .dp-lane h3, .dp-track em) { color: #1f2328; }
      body.light .dp-track em.iss, body.light .dp-st.dp-peak b { color: var(--ac2); }
      body.light .dp-track em.na { color: #59636e; }
      body.light .dp-st p { color: #31373d; }
    `;
    // Every bar shares one scale: the longest run count (1,261) fills the track minus room for its label.
    const MAX = 1261, W = 84;
    const pct = (n) => `${(n / MAX) * W}%`;
    const bar = (cls, n) => h("i", { class: `dp-bar ${cls}`, style: `width:${pct(n)}` });
    const row = (label, ...kids) => h("div", { class: "dp-row" }, h("span", {}, label), h("div", { class: "dp-track" }, ...kids));

    const writer = h("div", { class: "dp-lane" },
      h("h3", {}, "docs-writer", h("small", {}, "for people · README, site · every 8h")),
      row("runs", bar("run", 661), h("em", {}, "661")),
      k.at(2, h("div", { class: "dp-hide" }, row("accepted", bar("pr", 96), h("em", {}, "96 PRs merged")))));
    const fresh = h("div", { class: "dp-lane" },
      h("h3", {}, "doc-freshness-check", h("small", {}, "for agents · AGENTS.md, docs/ · every 4h")),
      row("runs", bar("run", 1261), h("em", {}, "1,261")),
      k.at(2, h("div", { class: "dp-hide" }, row("accepted",
        bar("pr", 116),
        k.at(3, h("i", { class: "dp-bar iss dp-hide", style: `width:${pct(98)}` })),
        h("em", {}, "116 PRs merged"),
        k.at(3, h("em", { class: "iss dp-hide" }, "+ 98 issues done"))))));

    const body = h("div", { class: "dp" },
      h("style", {}, css),
      h("div", { class: "dp-chart", role: "figure", "aria-label": "Runs and accepted outputs on one scale. docs-writer: 661 runs, 96 pull requests merged. doc-freshness-check: 1,261 runs, 116 pull requests merged plus 98 issues closed as completed. Measured, GitHub API, 2026-03-06 to 2026-12-11." },
        h("header", {}, h("b", {}, "Runs vs accepted changes · one scale"), h("span", {}, "MEASURED · GitHub API · githubnext/ado-aw · 2026-03-06→12-11")),
        writer, fresh,
        k.at(4, h("div", { class: "dp-rel dp-hide" }, "Two audiences, two outlets, one pace: judge a docs agent by what lands, not by its pull requests alone."))),
      h("div", { class: "dp-side" },
        k.at(1, h("div", { class: "dp-st dp-hide" }, h("b", {}, "1,261 vs 661"), h("span", {}, "runs · agent docs vs people docs"))),
        k.at(2, h("div", { class: "dp-st dp-hide" }, h("b", {}, "10.9 vs 6.9"), h("span", {}, "runs per merged PR · agent vs people"),
          h("p", {}, "On pull requests alone, the agent writer looks slower."))),
        k.at(3, h("div", { class: "dp-st dp-peak dp-hide" }, h("b", {}, "5.9 vs 6.9"), h("span", {}, "runs per accepted change · agent vs people"),
          h("p", {}, "98 of its 101 issues closed as completed. Count them and it keeps pace.")))),
      );

    return k.slide({
      id: "docs-pair",
      group: "upstream",
      tag: "MEASURED",
      kicker: ["docs-writer · doc-freshness-check","every 8h · every 4h","copilot"],
      title: ["Two doc agents, ", k.em("one pace"), ": an accepted change every 6 to 7 runs"],
      lede: "docs-writer keeps the README and site current for people; doc-freshness-check keeps AGENTS.md and docs/ accurate for agents.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "docs-writer output",
        "file": ".github/workflows/docs-writer.md",
        "lines": [
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  create-pull-request:",
          "    max: 1"
        ],
        "first": 17,
        "mark": [
          20,
          21
        ],
        "note": "One PR per run.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/docs-writer.md?plain=1#L17-L21"
      }),
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "doc-freshness-check output",
        "file": ".github/workflows/doc-freshness-check.md",
        "lines": [
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  create-pull-request:",
          "    max: 1"
        ],
        "first": 15,
        "mark": [
          18,
          19
        ],
        "note": "One PR per run.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/doc-freshness-check.md?plain=1#L15-L19"
      }),
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "Issue fallback",
        "file": ".github/workflows/doc-freshness-check.md",
        "lines": [
          "  create-pull-request:",
          "    max: 1",
          "    protected-files:",
          "      policy: fallback-to-issue",
          "      exclude:",
          "        - AGENTS.md",
          "    allowed-files:",
          "      - AGENTS.md",
          "      - docs/**",
          "      - prompts/**"
        ],
        "first": 18,
        "mark": [
          20,
          21
        ],
        "note": "Protected-file changes fall back to an issue.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/doc-freshness-check.md?plain=1#L18-L27"
      })
      ],
      body,
      notes: "What: One scale for both lanes. First the run counts, then the merged pull requests, then ninety-eight completed issues extend the agent-docs bar in the accent.\nWhy: The previous band slide showed merge rates; this one asks how often each run lands something. On pull requests alone doc-freshness-check needs 10.9 runs per merge against 6.9; counting the issues it filed and maintainers completed, it needs 5.9. Which issues came from the protected-file fallback is not measured, and docs-writer issues are not separated in the snapshot, so its rate counts merged PRs only.\nWhen: Last upstream slide, after frontmatter-aligner and before band-ops.\nData: measured counts from factory-metrics.md; mechanism illustrative.",
    });
  },
});
