// Clippy-fixer opened 25 PRs in its first 15 days, and 14 in the 581 runs since (MEASURED; mechanism illustrative)
// Data: .github/cracktro/refresh/clippy-fixer.md (GitHub API · githubnext/ado-aw · 2026-05-17→12-11, snapshot
// 2026-12-11). Totals match factory-metrics.md: 665 runs, 39 PRs, 32 merged.
window.CracktroDeck.slide({
  id: "clippy-fixer",
  build: (k) => {
    const { h } = window.CracktroDeck;
    const MONTHS = ["May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const RUNS = [84, 90, 93, 93, 90, 93, 90, 32];
    const OPENED = [25, 4, 7, 2, 0, 1, 0, 0];
    const MERGED = [24, 4, 3, 1, 0, 0, 0, 0];
    const css = `
      .cf { display: grid; grid-template-columns: 210px repeat(8, minmax(0, 1fr)); column-gap: 18px; width: 100%; align-items: end; }
      .cf-lab { align-self: end; display: grid; gap: 4px; text-align: right; padding-bottom: 6px; }
      .cf-lab b { font: 650 23px/1.1 var(--sans); color: #c9d1d9; }
      .cf-lab span { font: 500 15px/1.25 var(--mono); color: var(--muted); }
      .cf-col { display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 6px; }
      .cf-runs { height: 118px; }
      .cf-prs { height: 214px; }
      .cf-v { font: 700 22px/1 var(--sans); color: #f0f6fc; font-variant-numeric: tabular-nums; }
      .cf-bar { width: 64%; border-radius: 5px 5px 0 0; transform-origin: bottom; transition: transform .8s cubic-bezier(.2,.7,.2,1); }
      .cf-runs .cf-bar { background: #6e7681; }
      .cf-pr { position: relative; width: 64%; border-radius: 5px 5px 0 0; border: 2px solid #8b949e; border-bottom: 0; transform-origin: bottom; transition: transform .8s cubic-bezier(.2,.7,.2,1); }
      .cf-pr i { position: absolute; left: 0; right: 0; bottom: 0; background: #8b949e; border-radius: 3px 3px 0 0; }
      .cf-late .cf-pr { border-color: var(--ac); }
      .cf-late .cf-pr i { background: var(--ac); }
      .cf-late .cf-v { color: var(--ac); }
      .cf-zero { width: 64%; height: 4px; border-radius: 2px; background: var(--ac); }
      .cf-ax { border-top: 1px solid var(--line); padding-top: 8px; text-align: center; font: 600 18px/1 var(--mono); color: var(--muted); }
      .cf-ax small { display: block; margin-top: 4px; font-size: 12px; letter-spacing: .04em; }
      .cf-gap { grid-column: 1 / -1; height: 18px; }
      .cf-brk { grid-column: 3 / span 7; margin-top: 14px; padding-top: 10px; border-top: 3px solid var(--ac); font: 650 27px/1.3 var(--sans); color: var(--ac); text-align: center; }
      .cf-may { grid-column: 2 / span 1; margin-top: 14px; padding-top: 10px; border-top: 3px solid #8b949e; font: 600 17px/1.3 var(--sans); color: #c9d1d9; text-align: center; }
      .cf-rel { grid-column: 1 / -1; margin-top: 18px; font: 600 24px/1.35 var(--sans); color: #c9d1d9; text-align: center; }
      .cf-rel b { color: var(--ac); }
      .cf-src { grid-column: 1 / -1; margin-top: 10px; font: 500 14px/1.2 var(--mono); letter-spacing: .04em; color: var(--muted); }
      .ct .cf-s.cr-reveal-item { transform: none; }
      .ct .cf-s.cr-reveal-item.cr-reveal-future { opacity: 0; }
      .ct .cf-s.cr-reveal-future :is(.cf-pr, .cf-bar) { transform: scaleY(0); }
      .ct .cf-s.cr-reveal-current { outline: none; }
      @media (prefers-reduced-motion: reduce) { :is(.cf-bar, .cf-pr) { transition: none; } }
      body.light :is(.cf-v, .cf-lab b, .cf-rel, .cf-may) { color: #1f2328; }
      body.light .cf-runs .cf-bar { background: #afb8c1; }
      body.light .cf-pr { border-color: #6e7781; }
      body.light .cf-pr i { background: #6e7781; }
      body.light .cf-late .cf-pr { border-color: var(--ac); }
      body.light .cf-late .cf-pr i { background: var(--ac); }
      body.light .cf-late .cf-v { color: var(--ac); }
    `;
    // Separate scales per row: runs (max 93 → 84px) and PRs (max 25 → 180px)
    const runCol = (n) => h("div", { class: "cf-col cf-runs" }, h("div", { class: "cf-v" }, String(n)), h("div", { class: "cf-bar", style: `height: ${(n / 93) * 84}px` }));
    const prCol = (i) => {
      const o = OPENED[i];
      const late = i > 0;
      const mark = o === 0
        ? h("div", { class: "cf-zero" })
        : h("div", { class: "cf-pr", style: `height: ${(o / 25) * 180}px` }, h("i", { style: `height: ${(MERGED[i] / o) * 100}%` }));
      const col = h("div", { class: `cf-col cf-prs cf-s${late ? " cf-late" : ""}` }, h("div", { class: "cf-v" }, String(o)), mark);
      return k.at(late ? 2 : 1, col);
    };
    const partial = { 0: "from 17th", 7: "to 11th" };
    const body = h("div", { class: "cf", role: "figure", "aria-label": "clippy-fixer, githubnext/ado-aw, May to December 2026. Runs per month stay steady: 84, 90, 93, 93, 90, 93, 90 and 32 (May from the 17th, December to the 11th), 665 in all. Pull requests opened per month: 25 in May, then 4, 7, 2, 0, 1, 0 and 0; merged: 24, 4, 3, 1, 0, 0, 0, 0. From June on, 581 runs produced 14 pull requests, one per 41 runs. Median pull request: 18 changed lines in 1 file. Measured, GitHub API." },
      h("style", {}, css),
      h("div", { class: "cf-lab" }, h("b", {}, "Runs"), h("span", {}, "per month · schedule")),
      ...RUNS.map(runCol),
      h("div", { class: "cf-gap" }),
      k.at(1, h("div", { class: "cf-lab cf-s" }, h("b", {}, "Pull requests"), h("span", {}, "opened · solid = merged"))),
      ...MONTHS.map((_, i) => prCol(i)),
      h("div", {}),
      ...MONTHS.map((m, i) => h("div", { class: "cf-ax" }, m, partial[i] ? h("small", {}, partial[i]) : h("small", {}, "\u00a0"))),
      h("div", {}),
      k.at(1, h("div", { class: "cf-may cf-s" }, "25 in 15 days")),
      k.at(2, h("div", { class: "cf-brk cf-s" }, "Then 581 runs, 14 PRs: one per 41 runs")),
      k.at(3, h("div", { class: "cf-rel cf-s" }, "When it does speak, it is small: ", h("b", {}, "median 18 lines in 1 file"), ", and 32 of the 39 merged.")),
      h("div", { class: "cf-src" }, "MEASURED · GitHub API · githubnext/ado-aw · 2026-05-17→12-11 · runs and PRs on separate scales"));

    return k.slide({
      id: "clippy-fixer",
      group: "improvers",
      tag: "MEASURED",
      kicker: ["clippy-fixer", "every 8h", "copilot"],
      title: ["Clippy-fixer opened 25 PRs in its first 15 days, ", k.em("then 14 in 581 runs")],
      lede: "Every 8 hours it runs cargo clippy and may open one fix PR. Once the early backlog was cleared, the pull requests all but stopped.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "One PR per run",
        "file": ".github/workflows/clippy-fixer.md",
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
        "note": "create-pull-request capped at one.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/clippy-fixer.md?plain=1#L17-L21"
      }),
      window.CracktroDeck.evidence({
        "kind": "markdown",
        "title": "Silence is allowed",
        "file": ".github/workflows/clippy-fixer.md",
        "lines": [
          "free of `clippy` warnings. The PR gate already runs",
          "`cargo clippy --all-targets --all-features` and blocks regressions; your job is",
          "the *proactive* layer that runs daily and clears warnings as they appear (e.g.",
          "from a new clippy lint level on a freshly published toolchain, or from a",
          "warning that slipped in via a previously-lint-clean code path).",
          "",
          "Your goal each run is to land **at most one** focused, reviewable PR that",
          "addresses real clippy findings. If there is nothing to fix, exit cleanly without",
          "opening a PR."
        ],
        "first": 37,
        "mark": [
          38,
          44
        ],
        "note": "The PR gate blocks new warnings; with nothing to fix, the run exits without a PR.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/clippy-fixer.md?plain=1#L37-L45"
      })
      ],
      body,
      notes: "What: Top row, runs per month: steady, about 90 a month, 665 in all (May counts from the first run on the 17th, December stops at the 11th). Then the pull-request row: 25 opened in its first 15 days, 24 merged. Then the peak, the accent bars: June to December, 581 runs opened only 14 pull requests, one per 41 runs; nothing since 6 October. Last, the size: median 18 changed lines in 1 file, and 32 of the 39 merged.\nWhy: The band asks which improvers land. Clippy-fixer's answer is that a lint fixer's job shrinks: it cleared the backlog in two weeks and has mostly stayed quiet since, because the PR gate already runs clippy and blocks new warnings. Quiet runs are not all clean runs: the workflow also exits early while its own PR is open, and the 6 October PR stayed open until 24 November. Do not claim the workspace is warning-free; that is not measured.\nWhen: Opens the improvers band after band-improvers; hands off to complexity-reducer, which always has a refactor to propose.\nData: measured counts from factory-metrics.md and refresh/clippy-fixer.md (GitHub API, clippy-fixer runs and pull requests, 2026-05-17 to 2026-12-11, snapshot 2026-12-11); mechanism illustrative. Runs and pull requests use separate scales.",
    });
  },
});
