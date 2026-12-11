// The evaluator posted 43 comments on 4 pull requests, then hid 39 of them (MEASURED; mechanism illustrative)
// Data: .github/cracktro/refresh/prompt-evaluator.md (GitHub API · githubnext/ado-aw · prompt-evaluator
// runs 2026-07-29→10-27, snapshot 2026-12-11): 50 runs on 6 PRs; 43 posted a comment (each traced to its
// run id in the gh-aw footer); 39 of those are minimized as OUTDATED, 4 visible, one per PR, always the latest.
// 7 runs posted nothing: 4 failed, 2 cancelled, 1 succeeded without a comment.
window.CracktroDeck.slide({
  id: "prompt-evaluator",
  build: (k) => {
    const { h } = window.CracktroDeck;
    // One string per PR, one letter per run in time order: h = comment now hidden, v = visible comment,
    // f = failed, c = cancelled, n = succeeded, no comment
    const prs = [
      [2222, "hhhhhhhhhhhhhchhfhhv", "Sep 28→Oct 27"],
      [2315, "hchhhhhhhhhhhhhhv", "Oct 8→Oct 27"],
      [2189, "hhhhv", "Sep 17 → 18"],
      [1710, "fhhhv", "Jul 29"],
      [2164, "nf", "Sep 14"],
      [2154, "f", "Sep 13"],
    ];
    const css = `
      .pe { display: grid; grid-template-columns: minmax(0, 1fr) 400px; gap: 40px; width: 100%; align-items: start; }
      .pe-chart { display: grid; gap: 14px; }
      .pe-chart > header { display: flex; justify-content: space-between; align-items: baseline; gap: 20px; }
      .pe-chart > header b { font: 650 24px/1.2 var(--sans); color: #f0f6fc; }
      .pe-chart > header span { font: 500 15px/1.2 var(--mono); letter-spacing: .04em; color: var(--muted); }
      .pe-row { display: grid; grid-template-columns: 210px 1fr; gap: 16px; align-items: center; }
      .pe-lab { display: grid; gap: 3px; text-align: right; }
      .pe-lab b { font: 650 21px/1 var(--mono); color: #c9d1d9; }
      .pe-lab span { font: 500 14px/1.1 var(--mono); color: var(--muted); white-space: nowrap; }
      .pe-cells { display: flex; gap: 7px; }
      .pe-c { position: relative; width: 34px; height: 44px; border-radius: 6px; border: 2px solid #484f58; background: transparent;
        display: grid; place-items: center; font: 700 16px/1 var(--mono); color: #6e7681; transition: background .5s, border-color .5s, opacity .5s, box-shadow .5s; }
      .pe:has(.pe-s1:not(.cr-reveal-future)) .pe-c.pe-k { background: #c9d1d9; border-color: #c9d1d9; }
      .pe:has(.pe-s2:not(.cr-reveal-future)) .pe-c.pe-h { opacity: .28; }
      .pe:has(.pe-s2:not(.cr-reveal-future)) .pe-c.pe-h::after { content: ""; position: absolute; inset: 4px; background:
        linear-gradient(to top right, transparent calc(50% - 1.5px), #0d1117 calc(50% - 1.5px) calc(50% + 1.5px), transparent calc(50% + 1.5px)); }
      .pe:has(.pe-s2:not(.cr-reveal-future)) .pe-c.pe-v { background: var(--ac); border-color: var(--ac); box-shadow: 0 0 16px 2px color-mix(in srgb, var(--ac) 55%, transparent); }
      .pe-tag { font: 600 15px/1 var(--mono); color: var(--ac); margin-left: 10px; align-self: center; white-space: nowrap; opacity: 0; transition: opacity .5s .3s; }
      .pe:has(.pe-s2:not(.cr-reveal-future)) .pe-tag { opacity: 1; }
      .pe-key { display: flex; flex-wrap: wrap; gap: 22px; margin-left: 226px; font: 500 15px/1.2 var(--mono); color: var(--muted); }
      .pe-key i { display: inline-block; width: 12px; height: 16px; border-radius: 3px; margin-right: 7px; vertical-align: -3px; border: 2px solid #484f58; }
      .pe-key i.pe-ik { background: #c9d1d9; border-color: #c9d1d9; }
      .pe-key i.pe-iv { background: var(--ac); border-color: var(--ac); }
      .ct .pe-hide.cr-reveal-item.cr-reveal-future { opacity: 0; transform: none; }
      .ct .pe-hide.cr-reveal-item { transform: none; }
      .pe-side { display: grid; gap: 14px; align-content: start; }
      .pe-st { display: grid; gap: 6px; padding: 14px 22px; border-radius: 14px; border: 1px solid var(--line); background: #0d1117e6; }
      .pe-st b { font: 750 46px/1 var(--sans); color: #f0f6fc; font-variant-numeric: tabular-nums; }
      .pe-st span { font: 500 18px/1.3 var(--mono); color: var(--muted); }
      .pe-st.cr-reveal-current { border-color: var(--ac); }
      .pe-st.pe-s2 b { color: var(--ac); }
      .pe-rel { grid-column: 1 / -1; font: 600 25px/1.35 var(--sans); color: var(--ac); }
      .ct .pe-rel.cr-reveal-current { outline: none; }
      @media (prefers-reduced-motion: reduce) { .pe-c, .pe-tag { transition: none; } }
      body.light .pe-st { background: #ffffffe6; }
      body.light :is(.pe-st b, .pe-chart > header b) { color: #1f2328; }
      body.light .pe-lab b { color: #1f2328; }
      body.light .pe-c { border-color: #8c959f; color: #57606a; }
      body.light .pe:has(.pe-s1:not(.cr-reveal-future)) .pe-c.pe-k, body.light .pe-key i.pe-ik { background: #57606a; border-color: #57606a; }
      body.light .pe:has(.pe-s2:not(.cr-reveal-future)) .pe-c.pe-h::after { background:
        linear-gradient(to top right, transparent calc(50% - 1.5px), #ffffff calc(50% - 1.5px) calc(50% + 1.5px), transparent calc(50% + 1.5px)); }
      body.light .pe:has(.pe-s2:not(.cr-reveal-future)) .pe-c.pe-v { background: var(--ac); border-color: var(--ac); box-shadow: none; }
      body.light .pe-st.pe-s2 b { color: var(--ac); }
    `;
    const glyph = { f: "✕", c: "–", n: "○" };
    const rows = prs.map(([n, runs, when]) => h("div", { class: "pe-row" },
      h("div", { class: "pe-lab" }, h("b", {}, `PR #${n}`), h("span", {}, `${runs.length} run${runs.length > 1 ? "s" : ""} · ${when}`)),
      h("div", { class: "pe-cells" },
        ...[...runs].map((r) => h("div", { class: `pe-c${"hv".includes(r) ? " pe-k" : ""}${r === "h" ? " pe-h" : ""}${r === "v" ? " pe-v" : ""}` }, glyph[r] || "")),
        runs.includes("v") ? h("span", { class: "pe-tag" }, "← the one left") : null)));
    const body = h("div", { class: "pe" },
      h("style", {}, css),
      h("div", { class: "pe-chart", role: "figure", "aria-label": "One row per pull request that triggered prompt-evaluator, one box per run in time order: 50 runs on 6 pull requests between 2026-07-29 and 2026-10-27. 43 runs posted a comment; 7 posted nothing (4 failed, 2 cancelled, 1 had nothing to say). Of the 43 comments, 39 are now hidden as outdated and 4 remain visible, one per pull request, always from the latest run. PR #2222 took 20 runs over a month and shows one comment. Measured, GitHub API." },
        h("header", {}, h("b", {}, "Every prompt-evaluator run · one box per run, one row per PR"), h("span", {}, "MEASURED · GitHub API · 2026-07-29→12-11")),
        ...rows,
        h("div", { class: "pe-key" },
          h("span", {}, h("i", { class: "pe-ik" }), "posted a comment"),
          h("span", {}, h("i", { class: "pe-iv" }), "still visible"),
          h("span", {}, "✕ failed · – cancelled · ○ nothing to say"))),
      h("div", { class: "pe-side" },
        k.at(1, h("div", { class: "pe-st pe-s1 pe-hide" }, h("b", {}, "43 comments"), h("span", {}, "from 50 runs on 6 pull requests"))),
        k.at(2, h("div", { class: "pe-st pe-s2 pe-hide" }, h("b", {}, "4 visible"), h("span", {}, "39 hidden as outdated · one live comment per PR, always the latest")))),
      k.at(3, h("div", { class: "pe-rel pe-hide" }, "PR #2222 was evaluated 20 times over a month. Its thread shows one comment, not eighteen.")));

    return k.slide({
      id: "prompt-evaluator",
      group: "review",
      tag: "MEASURED",
      kicker: ["prompt-evaluator", "pull_request · prompt paths", "copilot"],
      title: ["The evaluator posted 43 comments on 4 pull requests, ", k.em("then hid 39"), " of them"],
      lede: "It wakes only when authoring prompts change, and each new review replaces the last.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "Prompt evaluator outputs",
        "file": ".github/workflows/prompt-evaluator.md",
        "lines": [
          "safe-outputs:",
          "  mentions: false",
          "  allowed-github-references: []",
          "  activation-comments: false",
          "  report-failure-as-issue: false",
          "  missing-tool:",
          "    create-issue: false",
          "  report-incomplete:",
          "    create-issue: false",
          "  threat-detection:",
          "    max-ai-credits: 50",
          "  add-comment:",
          "    max: 1",
          "    hide-older-comments: true",
          "    issues: false",
          "    pull-requests: true",
          "  noop:"
        ],
        "first": 78,
        "mark": [
          90,
          91
        ],
        "note": "One comment per run; each new one hides the older ones.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/prompt-evaluator.md?plain=1#L78-L94"
      })
      ],
      body,
      notes: "What: One row per pull request that woke the evaluator, one box per run, oldest first: 50 runs on just 6 pull requests. Boxes fill where a run posted its advisory comment, 43 of them; the empty boxes failed, were cancelled, or had nothing to say. Then the older comments are struck through: 39 hidden as outdated, and one box per row stays lit, always the newest. PR #2222 was evaluated 20 times over a month, and shows one comment.\nWhy: The band asks how review stays useful at volume. The reviewers before this ran hundreds of times; the evaluator is narrow and self-cleaning, so repeated pushes don't bury the pull request. Hidden is GitHub's minimized state with reason outdated; the data does not say whether authors acted on any comment, so do not claim it.\nWhen: After risk-verdict, closing the review band before band-backlog.\nData: measured counts from factory-metrics.md and refresh/prompt-evaluator.md (GitHub API, runs 2026-07-29 to 2026-10-27, snapshot 2026-12-11); mechanism illustrative (box order is run order, spacing is not time).",
    });
  },
});
