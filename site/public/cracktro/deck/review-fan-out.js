// Re-running on every push, review-rust ran 360 times; its ready-only siblings about 120 each (MEASURED; mechanism illustrative)
// Counts: .github/cracktro/refresh/factory-metrics.md (GitHub API · githubnext/ado-aw · 2026-03-06→12-11):
// review-rust 360 runs (254 success), review-typescript 220 (195), review-security 123 (108),
// review-compiler-contract 122 (106), review-tests 118 (104). Triggers: .github/workflows/review-*.md front matter.
window.CracktroDeck.slide({
  id: "review-fan-out",
  build: (k) => {
    const { h } = window.CracktroDeck;
    const MAX = 360;
    const css = `
      .rf { display: grid; gap: 22px; width: 100%; align-content: start; }
      .rf > header { display: flex; justify-content: space-between; align-items: baseline; gap: 24px; }
      .rf > header b { font: 650 28px/1.2 var(--sans); color: #f0f6fc; }
      .rf > header span { font: 500 16px/1.2 var(--mono); letter-spacing: .04em; color: var(--muted); }
      .rf-rows { display: grid; gap: 14px; }
      .rf-row { display: grid; grid-template-columns: 470px 300px minmax(0, 1fr) 110px; gap: 22px; align-items: center; transition: opacity .5s; }
      .rf-name b { display: block; font: 650 25px/1.15 var(--mono); color: #e6edf3; }
      .rf-name span { display: block; margin-top: 4px; font: 500 17px/1.2 var(--mono); color: var(--muted); }
      .rf-trig { display: flex; gap: 8px; flex-wrap: wrap; }
      .rf-trig i { font: 500 15px/1 var(--mono); font-style: normal; padding: 7px 10px; border-radius: 999px; border: 1px solid var(--line); color: #b7c0c9; }
      .rf-trig i.push { border-color: var(--ac); color: var(--ac); }
      .rf-tr { position: relative; height: 34px; border-radius: 7px; background: #30363d55; }
      .rf-tr i { position: absolute; left: 0; top: 0; bottom: 0; width: var(--w); border-radius: 7px; background: #8b949e;
        transform-origin: left; transform: scaleX(0); transition: transform .8s cubic-bezier(.3,1.1,.4,1), background .5s, box-shadow .5s; }
      .rf-val { text-align: right; font: 700 30px/1 var(--sans); color: #d0d7de; font-variant-numeric: tabular-nums; opacity: 0; transition: opacity .5s; }
      .rf:has(.rf-s1:not(.cr-reveal-future)) .rf-row.ready :is(.rf-tr i) { transform: scaleX(1); }
      .rf:has(.rf-s1:not(.cr-reveal-future)) .rf-row.ready .rf-val { opacity: 1; }
      .rf:has(.rf-s2:not(.cr-reveal-future)) .rf-row.ts .rf-tr i { transform: scaleX(1); }
      .rf:has(.rf-s2:not(.cr-reveal-future)) .rf-row.ts .rf-val { opacity: 1; }
      .rf:has(.rf-s3:not(.cr-reveal-future)) .rf-row.rust .rf-tr i { transform: scaleX(1); background: var(--ac); box-shadow: 0 0 22px -4px var(--ac); }
      .rf:has(.rf-s3:not(.cr-reveal-future)) .rf-row.rust .rf-val { opacity: 1; color: var(--ac); }
      .rf:has(.rf-s3:not(.cr-reveal-future)) .rf-row:not(.rust):not(.ready) { opacity: .45; }
      .rf:has(.rf-s4:not(.cr-reveal-future)) .rf-row { opacity: 1; }
      .rf-foot { display: grid; grid-template-columns: 470px minmax(0, 1fr); gap: 22px; min-height: 120px; }
      .rf-note { font: 500 21px/1.35 var(--mono); color: var(--muted); }
      .rf-ann { font: 600 30px/1.3 var(--sans); color: var(--ac); }
      .rf-rel { margin-top: 10px; font: 400 24px/1.35 var(--sans); color: #c9d1d9; }
      .rf-rel b { color: #f0f6fc; }
      .ct .rf-hide.cr-reveal-item { transform: none; }
      .ct .rf-hide.cr-reveal-item.cr-reveal-future { opacity: 0; }
      .ct .rf-hide.cr-reveal-current { outline: none; }
      .rf-mk { display: none; }
      @media (prefers-reduced-motion: reduce) { .rf-tr i, .rf-val, .rf-row { transition: none; } }
      body.light .rf > header b, body.light .rf-name b, body.light .rf-rel b { color: #1f2328; }
      body.light .rf-trig i { color: #424a53; }
      body.light .rf-trig i.push { color: var(--ac); }
      body.light .rf-tr { background: #d0d7de88; }
      body.light .rf-tr i { background: #8c959f; }
      body.light .rf:has(.rf-s3:not(.cr-reveal-future)) .rf-row.rust .rf-tr i { background: var(--ac); }
      body.light .rf-val { color: #31373d; }
      body.light .rf-rel { color: #31373d; }
    `;
    const rows = [
      { cls: "rust", name: "review-rust", concern: "error context, unwraps, lossy casts", trig: ["ready", "every push"], runs: 360, ok: 254 },
      { cls: "ts", name: "review-typescript", concern: "ado-script rejections, any, secrets", trig: ["ready", "every push"], runs: 220, ok: 195 },
      { cls: "ready", name: "review-security", concern: "injection, token scope, allowlists", trig: ["ready"], runs: 123, ok: 108 },
      { cls: "ready", name: "review-compiler-contract", concern: "schemas, IR, bundle drift, docs", trig: ["ready"], runs: 122, ok: 106 },
      { cls: "ready", name: "review-tests", concern: "weak assertions, untested behaviour", trig: ["ready"], runs: 118, ok: 104 },
    ];
    const row = r => h("div", { class: `rf-row ${r.cls}` },
      h("div", { class: "rf-name" }, h("b", {}, r.name), h("span", {}, r.concern)),
      h("div", { class: "rf-trig" }, ...r.trig.map(t => h("i", t === "every push" ? { class: "push" } : {}, t === "ready" ? "ready_for_review" : t))),
      h("div", { class: "rf-tr", "aria-hidden": "true" }, h("i", { style: `--w:${(r.runs / MAX * 100).toFixed(1)}%` })),
      h("div", { class: "rf-val" }, String(r.runs)));

    const body = h("div", { class: "rf", role: "figure", "aria-label": "Workflow runs per reviewer, githubnext/ado-aw, 2026-03-06 to 2026-12-11, measured from the GitHub API: review-rust 360, review-typescript 220, review-security 123, review-compiler-contract 122, review-tests 118. review-rust and review-typescript also run on every push; the other three run only when a pull request is marked ready for review." },
      h("style", {}, css),
      h("header", {}, h("b", {}, "Workflow runs per reviewer"), h("span", {}, "MEASURED · GitHub API · githubnext/ado-aw · 2026-03-06→12-11")),
      h("div", { class: "rf-rows" }, ...rows.map(row)),
      h("div", { class: "rf-foot" },
        h("div", { class: "rf-note" }, "One /review command and pull_request events fan out to all five; each imports the same review base."),
        h("div", {},
          k.at(1, h("div", { class: "rf-ann rf-hide rf-s1" }, "Ready-only: 118 to 123 runs, in near lockstep.")),
          k.at(2, h("span", { class: "rf-mk rf-s2" })),
          k.at(3, h("div", { class: "rf-rel rf-hide rf-s3" }, h("b", {}, "Same src/** paths, about 3× the runs: "), "review-rust also re-runs on every push.")),
          k.at(4, h("div", { class: "rf-rel rf-hide rf-s4" }, "Whoever runs posts at most 10 inline comments and one review: ", h("b", {}, "COMMENT or REQUEST_CHANGES, never APPROVE."))))));

    return k.slide({
      id: "review-fan-out",
      group: "review",
      tag: "MEASURED",
      kicker: ["/review","pull_request · slash command","copilot"],
      title: ["Re-running on ", k.em("every push"), ", review-rust ran 360 times; its ready-only siblings about 120 each"],
      lede: "Five specialist reviewers share one trigger surface. The trigger type, not the code they watch, sets how often each one reads.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "markdown",
        "title": "Shared review outputs",
        "file": ".github/workflows/shared/pr-review-base.md",
        "lines": [
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  create-pull-request-review-comment:",
          "    side: \"RIGHT\"",
          "    max: 10",
          "  submit-pull-request-review:",
          "    max: 1",
          "    allowed-events: [COMMENT, REQUEST_CHANGES]",
          "    supersede-older-reviews: true",
          "  noop:"
        ],
        "first": 40,
        "mark": [
          45,
          48,
          49
        ],
        "note": "Ten inline comments, one review, COMMENT or REQUEST_CHANGES only.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/shared/pr-review-base.md?plain=1#L40-L50"
      }),
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "review-rust: every push",
        "file": ".github/workflows/review-rust.md",
        "lines": [
          "on:",
          "  pull_request:",
          "    types: [ready_for_review, synchronize]",
          "    draft: false",
          "    paths:",
          "      - \"src/**\"",
          "      - \"ado-aw-derive/**\"",
          "      - \"tests/**\"",
          "      - \"Cargo.toml\"",
          "  slash_command:",
          "    strategy: centralized",
          "    name: review"
        ],
        "first": 5,
        "mark": [
          7,
          10,
          16
        ],
        "note": "synchronize fires on every push to the pull request; /review also dispatches it.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/review-rust.md?plain=1#L5-L16"
      }),
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "review-security: ready only",
        "file": ".github/workflows/review-security.md",
        "lines": [
          "on:",
          "  pull_request:",
          "    types: [ready_for_review]",
          "    draft: false",
          "    paths:",
          "      - \"src/**\"",
          "      - \"ado-aw-derive/**\"",
          "      - \"Cargo.toml\"",
          "      - \"scripts/ado-script/src/**\"",
          "      - \"scripts/ado-script/package.json\"",
          "      - \"scripts/ado-script/package-lock.json\"",
          "      - \".github/workflows/**\""
        ],
        "first": 5,
        "mark": [
          7,
          10
        ],
        "note": "Same src/** paths and more, but only ready_for_review: one run per ready PR.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/review-security.md?plain=1#L5-L16"
      })
      ],
      body,
      notes: "What: Five reviewer rows, sorted by runs. The three ready-only bars grow first and land within five runs of each other; then review-typescript; then review-rust lands at 360, about three times its siblings although all four watch src/**. The last step names the shared cap: ten inline comments, one review, never an approval.\nWhy: The band header asked where review effort concentrates. The answer is the trigger: synchronize re-runs a reviewer on every push, ready_for_review runs it once per ready pull request. Runs are activity, not review quality; comment counts are not measured.\nWhen: Opens the review band after band-review, before risk-verdict.\nData: measured counts from factory-metrics.md; mechanism illustrative (the fan-out wiring and concerns come from workflow front matter, not run logs).",
    });
  },
});
