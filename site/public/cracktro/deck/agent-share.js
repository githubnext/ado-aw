// ado-aw's own 26 agents opened 62% of its pull requests
// Mechanism (agent.md → three jobs) is illustrative; the ring and the PR bar are measured
// (.github/cracktro/refresh/factory-metrics.md, GitHub API · githubnext/ado-aw · 2026-03-06→12-11).
window.CracktroDeck.slide({
  id: "agent-share",
  build: (k) => {
    const { h } = window.CracktroDeck;
    const css = `
      .tt-main { display: grid; grid-template-rows: 1fr auto; gap: 26px; width: 100%; }
      .tt-row { display: grid; grid-template-columns: 320px 180px 330px 130px 330px 1fr; align-items: center; }
      .ct .tt-hide.cr-reveal-item.cr-reveal-future { opacity: 0; transform: none; }
      .tt-file { border: 1px solid var(--line); border-radius: 16px; background: #0d1117e6; padding: 16px 20px 18px; font: 500 19px/1.55 var(--mono); color: #b7c0c9; }
      .tt-file .fn { margin-bottom: 8px; color: var(--ac); font-size: 17px; letter-spacing: .08em; }
      .tt-file .d { color: var(--muted); }
      .tt-arrow { padding: 0 12px; display: grid; justify-items: center; gap: 6px; font: 500 17px/1 var(--mono); color: var(--muted); }
      .tt-arrow i { display: block; width: 100%; height: 3px; background: linear-gradient(90deg, transparent, var(--ac)); position: relative; }
      .tt-arrow i::after { content: ""; position: absolute; right: -2px; top: -7px; border: 8px solid transparent; border-left: 12px solid var(--ac); }
      .tt-jobs { display: grid; gap: 12px; }
      .ct .tt-jobs.cr-reveal-item.cr-reveal-future { opacity: 1; transform: none; }
      .tt-jobs > div { display: grid; grid-template-columns: 34px 1fr; align-items: center; gap: 12px; padding: 12px 16px; border-radius: 14px;
        border: 1px solid var(--line); background: #0d1117e6; transition: transform .6s cubic-bezier(.2,.8,.2,1), opacity .5s; }
      .tt-jobs > div:nth-child(2) { transition-delay: .08s; } .tt-jobs > div:nth-child(3) { transition-delay: .16s; }
      .tt-jobs.cr-reveal-future > div { opacity: 0; transform: translateX(-470px) scale(.55); }
      .tt-jobs b { font: 700 22px/1 var(--mono); color: var(--ac); text-align: center; }
      .tt-jobs h3 { margin: 0; font: 650 25px/1.1 var(--sans); color: #f0f6fc; }
      .tt-jobs p { margin: 2px 0 0; font-size: 18px; line-height: 1.25; color: #9198a1; }
      .tt-jobs > div.w { border-color: color-mix(in srgb, var(--ac) 60%, var(--line)); }
      .tt-ring { position: relative; width: 330px; height: 330px; }
      .ct .tt-ring.cr-reveal-item.cr-reveal-future { opacity: 1; transform: none; }
      .tt-ring i { position: absolute; left: 50%; top: 50%; width: 24px; height: 24px; border-radius: 50%; background: #6e7681;
        transform: translate(-50%, -50%) translate(var(--x), var(--y)); transition: transform .7s cubic-bezier(.2,.8,.2,1), opacity .5s, background .4s, box-shadow .4s; }
      .tt-ring.cr-reveal-future i { opacity: 0; transform: translate(-50%, -50%) scale(.2); }
      .tt-ring .c { position: absolute; inset: 0; display: grid; place-content: center; text-align: center; gap: 4px; transition: opacity .5s .3s; }
      .tt-ring.cr-reveal-future .c { opacity: 0; }
      .tt-ring .c b { margin-bottom: 14px; font: 800 92px/1.1 var(--sans); color: #f0f6fc; font-variant-numeric: tabular-nums; }
      .tt-ring .c span { font: 500 19px/1.3 var(--mono); color: var(--muted); }
      .tt-main:has(.tt-prs:not(.cr-reveal-future)) .tt-ring i.pr { background: var(--ac); box-shadow: 0 0 14px -2px var(--ac); }
      .tt-key { display: grid; gap: 10px; padding-left: 26px; font: 500 20px/1.3 var(--mono); color: var(--muted); }
      .tt-key div { display: flex; align-items: center; gap: 12px; }
      .tt-key i { width: 18px; height: 18px; border-radius: 50%; background: #6e7681; flex: none; }
      .tt-key i.pr { background: var(--ac); }
      .tt-key .rel { margin-top: 10px; display: flex; flex-direction: column; align-items: flex-start; gap: 10px; }
      .tt-key code { font: 500 22px/1 var(--mono); padding: 10px 14px; border-radius: 10px; border: 1px solid var(--ac); background: #0d1117e6; color: #f0f6fc; }
      .tt-prs { display: grid; gap: 10px; }
      .tt-prs header { display: flex; justify-content: space-between; align-items: baseline; gap: 20px; }
      .tt-prs header b { font: 650 26px/1.2 var(--sans); color: #f0f6fc; }
      .tt-prs header span { font: 500 16px/1.2 var(--mono); letter-spacing: .04em; color: var(--muted); }
      .tt-track { display: flex; height: 44px; border-radius: 8px; overflow: hidden; transform-origin: left; transition: transform .9s cubic-bezier(.2,.8,.2,1); }
      .tt-prs.cr-reveal-future .tt-track { transform: scaleX(0); }
      .tt-track span { height: 100%; border-right: 2px solid #010409; }
      .tt-track .m { background: var(--ac); } .tt-track .a { background: color-mix(in srgb, var(--ac) 45%, #30363d); }
      .tt-track .h { background: #8b949e; } .tt-track .p { background: #6e7681; } .tt-track .b { background: #484f58; border-right: 0; }
      .tt-labs { display: flex; font: 500 19px/1.25 var(--mono); color: #b7c0c9; }
      .tt-labs span { padding-left: 6px; border-left: 2px solid var(--line); white-space: nowrap; overflow: hidden; }
      .tt-labs span.hi { color: var(--ac); border-left-color: var(--ac); font-weight: 700; }
      .tt-ann { font: 600 26px/1.3 var(--sans); color: var(--ac); }
      @media (prefers-reduced-motion: reduce) { .tt-jobs > div, .tt-ring i, .tt-ring .c, .tt-track { transition: none; } }
      body.light :is(.tt-file, .tt-jobs > div, .tt-key code) { background: #ffffffe6; }
      body.light :is(.tt-jobs h3, .tt-ring .c b, .tt-prs header b, .tt-key code) { color: #1f2328; }
      body.light :is(.tt-file, .tt-labs) { color: #31373d; }
      body.light .tt-track span { border-right-color: #ffffff; }
    `;
    // 26 workflows on a ring; the 11 that opened pull requests sit on one contiguous arc.
    const N = 26, PR = 11, R = 140;
    const dots = Array.from({ length: N }, (_, i) => {
      const a = -Math.PI / 2 + (2 * Math.PI * i) / N;
      return h("i", { class: i < PR ? "pr" : "", style: `--x: ${(R * Math.cos(a)).toFixed(1)}px; --y: ${(R * Math.sin(a)).toFixed(1)}px` });
    });
    // Pull requests by author, 2026-03-06→12-11 (factory-metrics.md): agents 1,145 (563 merged), maintainer 297, Copilot 243, release 91 + dependabot 71.
    const TOTAL = 1847;
    const segs = [["m", 563, "563 merged", "hi"], ["a", 582, "582 not merged", "hi"], ["h", 297, "maintainer 297"], ["p", 243, "Copilot 243"], ["b", 162, "bots 162"]];
    const pct = v => `${((100 * v) / TOTAL).toFixed(3)}%`;
    const body = h("div", { class: "tt-main" },
      h("style", {}, css),
      h("div", { class: "tt-row" },
        h("pre", { class: "tt-file", "aria-label": "An illustrative agent.md file" },
          h("div", { class: "fn" }, "agent.md"),
          h("div", { class: "d" }, "---"), h("div", {}, "on: daily around 9:00"), h("div", {}, "safe-outputs:"),
          h("div", {}, "  create-pull-request:"), h("div", { class: "d" }, "---"), h("div", {}, "Fix one flaky test.")),
        k.at(1, h("div", { class: "tt-arrow tt-hide" }, h("span", {}, "ado-aw compile"), h("i"))),
        k.at(1, h("div", { class: "tt-jobs", role: "list", "aria-label": "Three compiled jobs" },
          h("div", { role: "listitem" }, h("b", {}, "1"), h("div", {}, h("h3", {}, "Agent"), h("p", {}, "proposes, no write token"))),
          h("div", { role: "listitem" }, h("b", {}, "2"), h("div", {}, h("h3", {}, "Detection"), h("p", {}, "inspects the proposals"))),
          h("div", { role: "listitem", class: "w" }, h("b", {}, "3"), h("div", {}, h("h3", {}, "SafeOutputs"), h("p", {}, "applies them, holds the write"))))),
        k.at(2, h("div", { class: "tt-arrow tt-hide" }, h("span", {}, "maintains"), h("i"))),
        k.at(2, h("div", { class: "tt-ring", role: "img", "aria-label": "26 dots, one per agentic workflow in githubnext/ado-aw; 11 of them opened pull requests" },
          ...dots, h("div", { class: "c" }, h("b", {}, "26"), h("span", {}, "agent workflows"), h("span", {}, "8,123 runs")))),
        h("div", { class: "tt-key" },
          k.at(2, h("div", { class: "tt-hide" }, h("i"), "one dot per workflow")),
          k.at(3, h("div", { class: "tt-hide" }, h("i", { class: "pr" }, ""), "11 opened PRs")),
          k.at(4, h("div", { class: "rel tt-hide" }, h("code", {}, "ado-aw init"), h("code", {}, "ado-aw compile"), h("code", {}, "ado-aw enable"))))),
      k.at(3, h("div", { class: "tt-prs tt-hide", role: "figure", "aria-label": "1,847 pull requests by author: agents 1,145 of which 563 merged, maintainer 297, Copilot coding agent 243, release and dependabot bots 162" },
        h("header", {}, h("b", {}, "1,847 pull requests by author"), h("span", {}, "MEASURED · GitHub API · githubnext/ado-aw · 2026-03-06→12-11")),
        h("div", { class: "tt-track", "aria-hidden": "true" }, ...segs.map(([c, v]) => h("span", { class: c, style: `width: ${pct(v)}` }))),
        h("div", { class: "tt-labs", "aria-hidden": "true" }, ...segs.map(([, v, t, c]) => h("span", { class: c || "", style: `width: ${pct(v)}` }, t))),
        h("div", { class: "tt-ann" }, "Agents opened 1,145 of them (62%); 563 merged."))));

    return k.slide({
      id: "agent-share",
      group: "intro",
      tag: "MEASURED",
      kicker: ["githubnext/ado-aw", "2026-03-06 → 12-11"],
      title: ["ado-aw's own ", k.em("26 agents"), " opened 62% of its pull requests"],
      lede: "Write an agent in markdown; ado-aw compiles it into three guarded Azure DevOps jobs. The repository's own agents work behind the same split.",
      body,
      notes: "What: A markdown agent file compiles into three jobs, then the ring shows the twenty-six agent workflows that maintain this repository, and the bar splits its pull requests by author.\nWhy: The promise of the talk is that propose, inspect and apply is safe enough for agents to do most routine changes; the bar shows how much they already do, not that every change was good.\nWhen: Right after the title, then hand off to what one file compiles into.\nData: measured counts from factory-metrics.md; mechanism illustrative.",
    });
  },
});
