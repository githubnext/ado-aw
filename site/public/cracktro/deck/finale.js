// Agents landed 563 of 1,145 PRs; start yours with three commands
// Merge rates are measured (.github/cracktro/refresh/factory-metrics.md, GitHub API · githubnext/ado-aw ·
// 2026-03-06→12-11); the init → compile → enable chain replays the title's mechanism and is illustrative.
window.CracktroDeck.slide({
  id: "finale",
  build: (k) => {
    const { h } = window.CracktroDeck;
    const css = `
      .fn-main { display: grid; grid-template-rows: auto auto 1fr; gap: 22px; width: 100%; }
      .ct .fn-hide.cr-reveal-item.cr-reveal-future { opacity: 0; transform: none; }
      .ct .fn-hide.cr-reveal-current { outline: none; }
      .fn-chart { display: grid; gap: 14px; }
      .fn-chart header { display: flex; justify-content: space-between; align-items: baseline; gap: 20px; }
      .fn-chart header b { font: 650 28px/1.2 var(--sans); color: #f0f6fc; }
      .fn-chart header span { font: 500 16px/1.2 var(--mono); letter-spacing: .04em; color: var(--muted); }
      .fn-row { display: grid; grid-template-columns: 430px 1fr 300px; gap: 20px; align-items: center; font: 500 24px/1.2 var(--mono); color: #b7c0c9; }
      .fn-row small { display: block; font-size: 17px; color: var(--muted); margin-top: 3px; }
      .fn-tr { position: relative; height: 38px; border-radius: 7px; background: #30363d88; overflow: hidden; }
      .fn-tr i { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 7px; transform-origin: left; transition: transform .9s cubic-bezier(.2,.8,.2,1), opacity .5s; }
      .fn-tr i.v { background: #8b949e; }
      .fn-row.ag .fn-tr i.v { background: var(--ac); box-shadow: 0 0 22px -4px var(--ac); }
      .ct .fn-tr i.cr-reveal-item { opacity: 1; }
      .ct .fn-tr i.cr-reveal-item.cr-reveal-future { opacity: 1; transform: scaleX(0); }
      .ct .fn-tr i.cr-reveal-current { outline: none; }
      .fn-row .val { text-align: right; font-variant-numeric: tabular-nums; color: #d0d7de; }
      .fn-row.ag { color: #f0f6fc; }
      .fn-row.ag .val b { color: var(--ac); font-size: 30px; }
      .fn-ann { font: 600 28px/1.3 var(--sans); color: var(--ac); }
      .fn-cta { display: grid; grid-template-columns: repeat(3, 1fr); gap: 26px; align-self: end; }
      .fn-cta > div { display: grid; gap: 12px; padding: 18px 22px; border-radius: 16px; border: 1px solid color-mix(in srgb, var(--ac) 60%, var(--line)); background: #0d1117e6; }
      .fn-cta code { font: 600 30px/1 var(--mono); color: #f0f6fc; }
      .fn-cta code::before { content: "$ "; color: var(--muted); }
      .fn-cta span { font: 500 21px/1.3 var(--sans); color: #c9d1d9; }
      .fn-cta > div:nth-child(2) { transition-delay: .12s; } .fn-cta > div:nth-child(3) { transition-delay: .24s; }
      .fn-foot { display: flex; justify-content: space-between; font: 500 22px/1.2 var(--mono); color: var(--muted); }
      .fn-foot b { color: var(--ac); font-weight: 600; }
      @media (prefers-reduced-motion: reduce) { .fn-tr i, .fn-cta > div { transition: none; } }
      body.light :is(.fn-cta > div) { background: #ffffffe6; }
      body.light :is(.fn-chart header b, .fn-row.ag, .fn-cta code) { color: #1f2328; }
      body.light :is(.fn-row, .fn-row .val, .fn-cta span) { color: #31373d; }
      body.light .fn-tr { background: #d0d7de88; }
    `;
    // Merged of opened, 2026-03-06→12-11 (factory-metrics.md, Pull requests table).
    const row = (cls, label, sub, merged, opened, step) => h("div", { class: `fn-row ${cls}` },
      h("span", {}, label, h("small", {}, sub)),
      h("span", { class: "fn-tr", "aria-hidden": "true" }, k.at(step, h("i", { class: "v", style: `width: ${(100 * merged / opened).toFixed(2)}%` }))),
      k.at(step, h("span", { class: "val fn-hide" }, h("b", {}, `${Math.round(100 * merged / opened)}%`), ` · ${merged.toLocaleString("en-US")} / ${opened.toLocaleString("en-US")}`)));
    const body = h("div", { class: "fn-main" },
      h("style", {}, css),
      h("div", { class: "fn-chart", role: "figure", "aria-label": "Share of opened pull requests that merged: agentic workflows 563 of 1,145 (49%), Copilot coding agent 212 of 243 (87%), maintainer 275 of 297 (93%). Measured, GitHub API, 2026-03-06 to 2026-12-11." },
        h("header", {}, h("b", {}, "Pull requests merged, of those opened"), h("span", {}, "MEASURED · GitHub API · githubnext/ado-aw · 2026-03-06→12-11")),
        row("ag", "26 agentic workflows", "1,145 PRs opened", 563, 1145, 1),
        k.at(2, h("div", { class: "fn-hide" }, row("", "Copilot coding agent", "243 PRs opened", 212, 243, 2))),
        k.at(2, h("div", { class: "fn-hide" }, row("", "maintainer", "297 PRs opened", 275, 297, 2)))),
      k.at(2, h("div", { class: "fn-ann fn-hide" }, "Agents land half as often as people. The 582 misses were proposals a reviewer declined or left open; the agent never held the write token.")),
      k.at(3, h("div", { class: "fn-cta fn-hide", role: "list", "aria-label": "Three commands to start: ado-aw init, ado-aw compile, ado-aw enable" },
        h("div", { role: "listitem" }, h("code", {}, "ado-aw init"), h("span", {}, "scaffolds the agent that helps you write agent.md")),
        h("div", { role: "listitem" }, h("code", {}, "ado-aw compile"), h("span", {}, "turns it into Agent, Detection and SafeOutputs jobs")),
        h("div", { role: "listitem" }, h("code", {}, "ado-aw enable"), h("span", {}, "registers the pipeline in Azure DevOps and turns it on")))),
      k.at(3, h("div", { class: "fn-foot fn-hide" }, h("span", {}, "flow illustrative · counts measured"), h("b", {}, "github.com/githubnext/ado-aw"))));

    return k.slide({
      id: "finale",
      group: "finale",
      tag: "MEASURED",
      kicker: ["githubnext/ado-aw", "Call to action"],
      title: ["Agents landed ", k.em("563 of 1,145"), " PRs; start yours with three commands"],
      lede: "The factory's agents propose more than people do and merge less often. The three-job split keeps that cheap: the agent proposes, and only a later job holds the write token.",
      ev: [
        window.CracktroDeck.evidence({
          "kind": "yaml",
          "title": "The agent reads; it only proposes the PR",
          "file": ".github/workflows/clippy-fixer.md",
          "lines": [
            "permissions:",
            "  contents: read",
            "  pull-requests: read",
            "  issues: read",
            "  copilot-requests: write",
            "tools:",
            "  github:",
            "    toolsets: [default]",
            "  bash: [\"*\"]",
            "  cache-memory: true",
            "network:",
            "  allowed: [defaults, rust, dev.azure.com, learn.microsoft.com]",
            "safe-outputs:",
            "  threat-detection:",
            "    max-ai-credits: -1",
            "  create-pull-request:",
            "    max: 1"
          ],
          "first": 5,
          "mark": [6, 7, 20, 21],
          "note": "Every agentic PR counted here was a proposal like this one: read-only permissions for the agent, one create-pull-request applied by a later job after threat detection. Merge counts: GitHub API, githubnext/ado-aw, 2026-03-06→12-11.",
          "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/clippy-fixer.md?plain=1#L5-L21"
        })
      ],
      body,
      notes: "What: The agents' merge rate against the Copilot coding agent's and the maintainer's, then the three commands that start your own.\nWhy: Close on the honest number. Agents miss more often, and that is affordable only because every miss was a proposal behind the same three-job split.\nWhen: Last slide, after the authorship split; end on the commands.\nData: measured counts from factory-metrics.md; mechanism illustrative.",
    });
  },
});
