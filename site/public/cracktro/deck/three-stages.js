// Writes run last, in the smallest job (MEASURED; mechanism illustrative)
// Counts: .github/cracktro/refresh/factory-metrics.md, "Compiler (ado-aw v0.54.0)":
// steps per job from `ado-aw graph dump examples/<name>.md`, 2026-12-11.
// Agent / Detection / SafeOutputs: sample-agent 22/16/9, lean-verifier 31/16/13,
// azure-devops-mcp 35/16/10, dogfood-failure-reporter 34/16/9.
window.CracktroDeck.slide({
  id: "three-stages",
  build: (k) => {
    const { h } = window.CracktroDeck;
    const css = `
      .ts { display: grid; grid-template-columns: 300px repeat(3, minmax(0, 1fr)); column-gap: 28px; row-gap: 12px; width: 100%; align-items: center; }
      .ts-src { grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: baseline; gap: 20px; margin-bottom: 4px; }
      .ts-src b { font: 650 24px/1.2 var(--sans); color: #f0f6fc; }
      .ts-src span { font: 500 16px/1.2 var(--mono); letter-spacing: .04em; color: var(--muted); }
      .ts-stage { display: grid; gap: 4px; padding: 14px 20px; border-radius: 14px; border: 1px solid var(--line); background: #0d1117e6; transition: border-color .5s, box-shadow .5s; }
      .ts-stage small { font: 600 16px/1.2 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
      .ts-stage b { font: 700 30px/1.1 var(--sans); color: #f0f6fc; }
      .ts-stage span { font: 500 18px/1.3 var(--mono); color: var(--muted); }
      .ts-stage span i { font-style: normal; color: #c9d1d9; }
      .ts-stage.w span i { color: var(--ac); }
      .ts-corner { font: 500 17px/1.3 var(--mono); color: var(--muted); }
      .ts-track { grid-column: 2 / -1; position: relative; height: 92px; border-radius: 27px; background: repeating-linear-gradient(90deg, #30363d 0 14px, transparent 14px 26px) center / 100% 2px no-repeat; }
      .ts-pk { position: absolute; top: 7px; height: 40px; padding: 0 16px; display: flex; align-items: center; gap: 8px; border-radius: 20px; font: 600 18px/1 var(--mono); white-space: nowrap; transform: translateX(-50%); transition: left 1.4s cubic-bezier(.5,0,.2,1), opacity .5s; }
      .ts-pk.ok { background: color-mix(in srgb, var(--ac2) 30%, #0d1117); border: 1px solid var(--ac2); color: #f0f6fc; left: 16.6%; top: 2px; }
      .ts-pk.bad { background: #3d1418; border: 1px solid #f85149; color: #ffb3ad; left: 16.6%; top: 50px; }
      .ct .ts-pk.cr-reveal-item, .ct .ts-pk.cr-reveal-item.cr-reveal-future { opacity: 1; transform: translateX(-50%); outline: none; }
      .ts-pk.ok:not(.cr-reveal-future) { left: 83.3%; }
      .ts-pk.bad:not(.cr-reveal-future) { left: 50%; }
      .ts-pk.bad .x { opacity: 0; transition: opacity .3s 1.3s; color: #ff7b72; font-weight: 800; }
      .ts-pk.bad:not(.cr-reveal-future) .x { opacity: 1; }
      .ts-tag { grid-column: 1; font: 500 15px/1.25 var(--mono); letter-spacing: .06em; text-transform: uppercase; color: var(--muted); }
      .ts-ex { font: 500 20px/1.2 var(--mono); color: #c9d1d9; }
      .ts-cell { display: flex; align-items: center; gap: 12px; height: 38px; }
      .ts-bar { height: 100%; border-radius: 6px; background: #6e7681; transition: width .7s, background .5s, box-shadow .5s; }
      .ts-cell em { font: 650 24px/1 var(--mono); font-style: normal; color: #f0f6fc; font-variant-numeric: tabular-nums; }
      .ct .ts-cell.cr-reveal-item { transform: none; }
      .ct .ts-cell.cr-reveal-future { opacity: 0; }
      .ct .ts-cell.cr-reveal-future .ts-bar { width: 0 !important; }
      .ts-cell.det .ts-bar { background: color-mix(in srgb, var(--ac2) 45%, #6e7681); }
      .ts-cell.wr .ts-bar { background: var(--ac); box-shadow: 0 0 18px -3px var(--ac); }
      .ts-cell.wr em { color: var(--ac); }
      .ts-note { font: 500 19px/1.3 var(--sans); color: var(--muted); align-self: start; }
      .ts-note b { color: #f0f6fc; font-weight: 650; }
      .ts-note.pk b { color: var(--ac); font-size: 26px; }
      .ct .ts-note.cr-reveal-item.cr-reveal-future, .ct .ts-rel.cr-reveal-item.cr-reveal-future { opacity: 0; transform: none; }
      .ct .ts-note.cr-reveal-item, .ct .ts-rel.cr-reveal-item { transform: none; outline: none; }
      .ts-rel { grid-column: 1 / -1; margin-top: 8px; font: 600 26px/1.35 var(--sans); color: var(--ac); }
      .ts-stage.w.lit { border-color: var(--ac); box-shadow: 0 0 0 1px var(--ac), 0 18px 50px -20px var(--ac); }
      @media (prefers-reduced-motion: reduce) { .ts-pk, .ts-bar { transition: none; } }
      body.light .ts-stage { background: #ffffffe6; }
      body.light :is(.ts-src b, .ts-stage b, .ts-cell em, .ts-note b, .ts-pk.ok) { color: #1f2328; }
      body.light :is(.ts-ex, .ts-stage span i) { color: #31373d; }
      body.light .ts-stage.w span i, body.light .ts-cell.wr em, body.light .ts-note.pk b { color: var(--ac2); }
      body.light .ts-bar { background: #afb8c1; }
      body.light .ts-cell.det .ts-bar { background: #a89cc8; }
      body.light .ts-cell.wr .ts-bar { background: #8250df; box-shadow: none; }
      body.light .ts-pk.ok { background: #f3eefc; }
      body.light .ts-pk.bad { background: #ffebe9; color: #a40e26; border-color: #cf222e; }
      body.light .ts-pk.bad .x { color: #a40e26; }
      body.light .ts-rel { color: var(--ac2); }
    `;
    const MAX = 35, W = 78;
    const cell = (cls, n, step) => k.at(step, h("div", { class: `ts-cell ${cls}` }, h("i", { class: "ts-bar", style: `width:${(n / MAX) * W}%` }), h("em", {}, String(n))));
    const ex = [["sample-agent", 22, 16, 9], ["lean-verifier", 31, 16, 13], ["azure-devops-mcp", 35, 16, 10], ["dogfood-failure-reporter", 34, 16, 9]];
    const stage = (n, name, verb, model, cls) => h("div", { class: `ts-stage ${cls || ""}` }, h("small", {}, `job ${n}`), h("b", {}, name), h("span", {}, verb, " · ", h("i", {}, model)));
    const writer = stage(3, "SafeOutputs", "writes", "no model", "w");
    const peak = k.at(4, h("div", { class: "ts-note pk" }, h("b", {}, "9–13 steps"), h("br"), "the smallest job holds the write token"));
    const body = h("div", { class: "ts", role: "figure", "aria-label": "Steps per job in four bundled examples compiled by ado-aw v0.54.0. Agent: 22, 31, 35 and 34 steps. Detection: 16 in every example. SafeOutputs, the only job that writes and runs no model: 9, 13, 10 and 9 steps. Measured, ado-aw graph dump, 2026-12-11. The moving proposals are illustrative." },
      h("style", {}, css),
      h("div", { class: "ts-src" }, h("b", {}, "Steps per job · four bundled examples"), h("span", {}, "MEASURED · ado-aw v0.54.0 graph dump · 2026-12-11")),
      h("div", { class: "ts-corner" }, "Every compiled pipeline runs three jobs in order"),
      stage(1, "Agent", "proposes", "runs a model"),
      stage(2, "Detection", "inspects", "runs a model"),
      writer,
      h("div", { class: "ts-tag" }, "illustrative proposals"),
      h("div", { class: "ts-track" },
        k.at(1, h("div", { class: "ts-pk ok" }, "create PR ✓")),
        k.at(1, h("div", { class: "ts-pk bad" }, "PR with leaked secret", h("span", { class: "x" }, "✕")))),
      ...ex.flatMap(([name, a, d, s]) => [
        h("div", { class: "ts-ex" }, name),
        cell("ag", a, 2), cell("det", d, 3), cell("wr", s, 4),
      ]),
      h("div"),
      k.at(2, h("div", { class: "ts-note" }, h("b", {}, "22–35 steps"), h("br"), "the job that varies by example")),
      k.at(3, h("div", { class: "ts-note" }, h("b", {}, "16, every time"), h("br"), "the same check for every agent")),
      peak,
      k.at(5, h("div", { class: "ts-rel" }, "Review the 9 to 13 steps that can write, not the 35 that think: the job that can change things is short enough to read in a sitting.")));
    // Light the writer's header with the peak.
    const sync = () => writer.classList.toggle("lit", !peak.classList.contains("cr-reveal-future"));
    new MutationObserver(sync).observe(peak, { attributes: true, attributeFilter: ["class"] });

    return k.slide({
      id: "three-stages",
      group: "product",
      tag: "MEASURED",
      kicker: ["Architecture", "Agent · Detection · SafeOutputs"],
      title: ["Writes run last, in the ", k.em("smallest"), " job: 9 to 13 steps, no model"],
      lede: "A proposal must get past a second agent before a job without a model applies it.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "markdown",
        "title": "The three-stage model",
        "file": "README.md",
        "lines": [
          "can use. The `ado-aw` compiler transforms that file into a production-ready Azure",
          "DevOps pipeline built around three core security stages:",
          "",
          "```",
          "┌────────────────────────┐     ┌──────────────────────┐     ┌───────────────────────┐",
          "│  Agent                 │────▶│  Detection           │────▶│  SafeOutputs          │",
          "│  (Stage 1 — Agent)     │     │  (Stage 2 — Threats) │     │  (Stage 3 — Executor) │",
          "│                        │     │                      │     │                       │",
          "│  • Runs inside AWF     │     │  • Reviews proposed  │     │  • Creates PRs        │",
          "│    network sandbox     │     │    actions for safety│     │  • Creates work items │",
          "│  • Scoped ADO tools     │     │  • Checks for prompt │     │  • Write ADO token    │",
          "│  • Produces safe       │     │    injection, leaks  │     │  • Never exposed to   │",
          "│    output proposals    │     │                      │     │    the agent          │",
          "└────────────────────────┘     └──────────────────────┘     └───────────────────────┘",
          "```",
          "",
          "The agent never has direct write access. All mutations (pull requests, work items)",
          "go through a **safe outputs** pipeline where they are threat-analyzed and then",
          "executed with a separate, scoped write token."
        ],
        "first": 17,
        "mark": [
          33,
          34,
          35
        ],
        "note": "All mutations flow through the safe outputs pipeline with a separate write token.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/README.md?plain=1#L17-L35"
      })
      ],
      body,
      notes: "What: The three job headers stand first. Two illustrative proposals travel: one reaches SafeOutputs, the other stops at Detection. Then the measured step counts fill in column by column: Agent 22 to 35, Detection 16 in all four examples, and SafeOutputs 9 to 13 lit in the accent.\nWhy: The write side is not just isolated, it is small: under half the Agent job's steps in every example, and it never runs a model. Detection is identical across examples, so the inspection does not depend on how the agent was configured. Step counts measure pipeline size, not how often Detection rejects anything; rejection rates are not measured here.\nWhen: After what-is-ado-aw opens the pipeline, before credential-boundary shows where each token goes.\nData: measured counts from factory-metrics.md; mechanism illustrative.",
    });
  },
});
