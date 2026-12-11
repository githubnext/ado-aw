// 8,123 runs opened 1,569 PRs and issues (MEASURED; lane mapping illustrative)
// Counts: .github/cracktro/refresh/factory-metrics.md, GitHub API, githubnext/ado-aw, 2026-03-06→2026-12-11.
// Runs: 8,123 = 6,231 success + 1,175 skipped + 717 other ("Workflow runs").
// Opened by agents: 1,145 marked PRs ("Pull requests") + 424 issues ("Issues") = 1,569; 563 PRs merged.
// Derived: 8,123 / 1,569 = 5.2 runs per PR or issue; 8,123 / 563 = 14.4 runs per merged PR;
// each PR or issue comes from one run, so at least 8,123 - 1,569 = 6,554 runs (80.7%) opened neither.
window.CracktroDeck.slide({
  id: "one-run",
  build: (k) => {
    const { h } = window.CracktroDeck;
    const css = `
      .or { display: grid; grid-template-columns: 290px minmax(0, 1fr); column-gap: 32px; row-gap: 18px; width: 100%; align-items: center; }
      .or-src { grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: baseline; gap: 20px; }
      .or-src b { font: 650 24px/1.2 var(--sans); color: #f0f6fc; }
      .or-src span { font: 500 16px/1.2 var(--mono); letter-spacing: .04em; color: var(--muted); }
      .or-lane { display: grid; gap: 4px; padding: 12px 18px; border-radius: 14px; border: 1px solid var(--line); background: #0d1117e6; transition: border-color .5s, box-shadow .5s; }
      .or-lane small { font: 600 15px/1.2 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
      .or-lane b { font: 700 27px/1.15 var(--sans); color: #f0f6fc; }
      .or-row { position: relative; height: 64px; display: flex; align-items: center; }
      .or-bar { position: relative; height: 100%; display: flex; border-radius: 8px; overflow: hidden; transition: width 1s cubic-bezier(.5,0,.2,1); }
      .or-seg { height: 100%; display: flex; align-items: center; padding: 0 14px; font: 600 19px/1 var(--mono); color: #f0f6fc; white-space: nowrap; overflow: hidden; transition: flex-basis .9s cubic-bezier(.5,0,.2,1), background .6s; }
      .or-seg.tot { flex: 1 1 100%; background: #6e7681; }
      .or-seg.ok, .or-seg.sk, .or-seg.ot { flex: 0 0 0%; padding: 0; }
      .or-split .or-seg.tot { flex-basis: 0%; padding: 0; }
      .or-split .or-seg.ok { flex-basis: 76.7%; padding: 0 14px; background: color-mix(in srgb, var(--ac2) 55%, #30363d); }
      .or-split .or-seg.sk { flex-basis: 14.5%; padding: 0 12px; background: #484f58; }
      .or-split .or-seg.ot { flex-basis: 8.8%; padding: 0 10px; background: #3d1418; color: #ffb3ad; }
      .or-seg.pr { flex: 0 0 73%; background: var(--ac); color: #0d1117; }
      .or-seg.is { flex: 0 0 27%; background: color-mix(in srgb, var(--ac) 55%, #30363d); }
      .or-seg.mg { flex: 1 1 100%; background: color-mix(in srgb, var(--ac) 40%, #30363d); }
      .or-val { margin-left: 18px; font: 650 30px/1 var(--mono); color: #f0f6fc; font-variant-numeric: tabular-nums; white-space: nowrap; }
      .or-val small { margin-left: 10px; font: 500 18px/1 var(--mono); color: var(--muted); }
      .or-ghost { position: absolute; left: 0; top: 0; height: 100%; width: 100%; border: 1px dashed #30363d; border-radius: 8px; pointer-events: none; }
      .or-seg { min-width: 0; }
      .or-seg.ok { font-size: 0; }
      .or-split .or-seg.ok { font-size: 19px; transition: flex-basis .9s cubic-bezier(.5,0,.2,1), background .6s, font-size 0s .9s; }
      .or-key { grid-column: 2; display: flex; gap: 30px; margin-top: -8px; font: 500 19px/1.2 var(--mono); color: #c9d1d9; }
      .or-key span { display: flex; align-items: center; gap: 10px; }
      .or-key .sw { width: 18px; height: 18px; border-radius: 4px; }
      .or-key .sw.ok { background: color-mix(in srgb, var(--ac2) 55%, #30363d); }
      .or-key .sw.sk { background: #484f58; }
      .or-key .sw.ot { background: #3d1418; border: 1px solid #ffb3ad; }
      body.light .or-key { color: #31373d; }
      body.light .or-key .sw.ok { background: #c5b8ee; }
      body.light .or-key .sw.sk { background: #d0d7de; }
      body.light .or-key .sw.ot { background: #ffebe9; border-color: #a40e26; }
      .or-pk { grid-column: 2; display: flex; align-items: baseline; gap: 18px; margin-top: -6px; }
      .or-pk b { font: 800 46px/1 var(--sans); color: var(--ac); }
      .or-pk span { font: 500 21px/1.3 var(--sans); color: #c9d1d9; }
      .or-rel { grid-column: 1 / -1; margin-top: 6px; font: 600 25px/1.35 var(--sans); color: var(--ac); }
      .or-lane.lit { border-color: var(--ac); box-shadow: 0 0 0 1px var(--ac), 0 18px 50px -20px var(--ac); }
      .ct .or-step.cr-reveal-item, .ct .or-lane.cr-reveal-item { transform: none; outline: none; }
      .ct .or-step.cr-reveal-future, .ct .or-lane.cr-reveal-future { opacity: 0; transform: none; }
      .ct .or-grow.cr-reveal-future .or-bar { width: 0 !important; }
      @media (prefers-reduced-motion: reduce) { .or-bar, .or-seg { transition: none; } }
      body.light .or-lane { background: #ffffffe6; }
      body.light :is(.or-src b, .or-lane b, .or-val, .or-seg) { color: #1f2328; }
      body.light .or-pk span { color: #31373d; }
      body.light .or-seg.tot { background: #afb8c1; }
      body.light .or-split .or-seg.ok { background: #c5b8ee; }
      body.light .or-split .or-seg.sk { background: #d0d7de; }
      body.light .or-split .or-seg.ot { background: #ffebe9; color: #a40e26; }
      body.light .or-seg.pr { background: #8250df; color: #ffffff; }
      body.light .or-seg.is { background: #c5b8ee; }
      body.light .or-seg.mg { background: #d8cdf5; }
      body.light :is(.or-pk b, .or-rel) { color: var(--ac2); }
      body.light .or-ghost { border-color: #d0d7de; }
    `;
    const RUNS = 8123, W = 74;
    const pct = (n) => `${(n / RUNS) * W}%`;
    const lane = (tag, name) => h("div", { class: "or-lane" }, h("small", {}, tag), h("b", {}, name));
    const runsBar = h("div", { class: "or-bar", style: `width:${W}%` },
      h("i", { class: "or-seg tot" }, ""),
      h("i", { class: "or-seg ok" }, "6,231 succeeded · 77%"),
      h("i", { class: "or-seg sk" }, ""),
      h("i", { class: "or-seg ot" }, ""));
    const split = k.at(1, h("div", { class: "or-key or-step" },
      h("span", {}, h("i", { class: "sw sk" }), "1,175 skipped · 14%"),
      h("span", {}, h("i", { class: "sw ot" }), "717 other conclusions · 9%")));
    const writeLane = lane("SafeOutputs lane · opened on GitHub", "PRs and issues");
    const peak = k.at(2, h("div", { class: "or-pk or-step" }, h("b", {}, "≥ 81%"), h("span", {}, "of runs opened no PR or issue: at most 1,569 runs could have opened one, so at least 6,554 of 8,123 did not")));
    const body = h("div", { class: "or", role: "figure", "aria-label": "Outcomes of the 8,123 gh-aw workflow runs in githubnext/ado-aw between 2026-03-06 and 2026-12-11: 6,231 succeeded (77%), 1,175 were skipped and 717 ended otherwise. Over the same window the agents opened 1,569 pull requests and issues (1,145 PRs and 424 issues), about one for every five runs, so at least 6,554 runs (81%) opened neither; 563 of their PRs merged, one for every 14 runs. Measured, GitHub API. The mapping of counts to pipeline lanes is illustrative." },
      h("style", {}, css),
      h("div", { class: "or-src" }, h("b", {}, "Where 8,123 runs end · bars share one scale"), h("span", {}, "MEASURED counts · lane labels illustrative · GitHub API · 2026-03-06→12-11")),
      lane("Agent lane · every run starts here", "Runs"),
      h("div", { class: "or-row" }, runsBar, h("span", { class: "or-val" }, "8,123")),
      split,
      k.at(2, writeLane),
      k.at(2, h("div", { class: "or-row or-step or-grow" },
          h("i", { class: "or-ghost", style: `width:${W}%` }),
          h("div", { class: "or-bar", style: `width:${pct(1569)}` }, h("i", { class: "or-seg pr" }, "1,145 PRs"), h("i", { class: "or-seg is" }, "")),
          h("span", { class: "or-val" }, "1,569", h("small", {}, "424 issues")))),
      peak,
      k.at(3, lane("Review · after the run", "PRs merged")),
      k.at(3, h("div", { class: "or-row or-step or-grow" },
          h("i", { class: "or-ghost", style: `width:${W}%` }),
          h("div", { class: "or-bar", style: `width:${pct(563)}` }, h("i", { class: "or-seg mg" }, "")),
          h("span", { class: "or-val" }, "563", h("small", {}, "1 per 14 runs")))),
      k.at(4, h("div", { class: "or-rel or-step" }, "Every workflow is wired through all three lanes, yet at least four runs in five open nothing for a person to review: reviewers face 1,569 PRs and issues, not 8,123 runs.")),
    );
    // Split the runs bar into outcomes at step 1 and light the write lane with the peak.
    const sync = () => {
      runsBar.classList.toggle("or-split", !split.classList.contains("cr-reveal-future"));
      writeLane.classList.toggle("lit", !peak.classList.contains("cr-reveal-future"));
    };
    const mo = new MutationObserver(sync);
    mo.observe(split, { attributes: true, attributeFilter: ["class"] });
    mo.observe(peak, { attributes: true, attributeFilter: ["class"] });

    return k.slide({
      id: "one-run",
      group: "factory",
      tag: "MEASURED",
      kicker: ["One run", "runs → PRs and issues → merged"],
      title: ["8,123 runs opened ", k.em("1,569"), " PRs and issues: about one for every five runs"],
      lede: "Every workflow is wired agent → detection → safe outputs, yet at least four runs in five open no pull request or issue.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "Detection and one PR",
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
          18,
          20,
          21
        ],
        "note": "threat-detection plus create-pull-request capped at one per run.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/clippy-fixer.md?plain=1#L17-L21"
      })
      ],
      body,
      notes: "What: One grey bar holds all 8,123 gh-aw runs. It splits into outcomes: 6,231 succeeded (77%), 1,175 skipped, 717 ended otherwise. Then, on the same scale, the PRs and issues the agents opened grow beside it: 1,569 (1,145 PRs, 424 issues), about one per five runs; the peak reads that at least 6,554 runs (81%) opened none, and the SafeOutputs lane lights up. Last, 563 merged PRs: one per 14 runs.\nWhy: Every workflow is wired through the same three lanes, but opening a PR or issue is the exception, not the routine. Each PR or issue comes from one run, so at most 1,569 runs opened anything and at least 6,554 opened nothing. Reviewers face 1,569 PRs and issues, not 8,123 runs. A run that proposes nothing writes nothing; whether a quiet run had nothing to say or had a proposal stopped at detection is not measured here.\nWhen: Closes the factory band after workflow-cadence (which runs succeed), and hands off to band-review, the agents that read those PRs.\nData: measured counts from factory-metrics.md; mechanism illustrative. Source: GitHub REST API (actions runs, pulls, issues) for githubnext/ado-aw, 2026-03-06→2026-12-11, snapshot 2026-12-11. Limits: a PR or issue is not tied to the run that opened it, so 'one in five' is a ratio and 81% a lower bound; update-awf-version opened 334 PRs from 269 runs. Comments, labels and reviews are writes too and are not counted here. 211 of the 424 issues are [aw] failure reports. Merges are counted, not attributed.",
    });
  },
});
