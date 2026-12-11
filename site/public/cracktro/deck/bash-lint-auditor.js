// The auditor speaks rarely: 22 PRs from 161 runs, every one merged (MEASURED; mechanism illustrative)
// Counts: .github/cracktro/refresh/factory-metrics.md (GitHub API · githubnext/ado-aw · 2026-03-06→12-11):
// bash-lint-auditor 161 runs (144 success), 22 PRs opened, 22 merged; comparator cyclomatic-complexity-reducer 123 PRs opened, 53 merged.
window.CracktroDeck.slide({
  id: "bash-lint-auditor",
  build: (k) => {
    const { h } = window.CracktroDeck;
    const css = `
      .bl { display: grid; grid-template-columns: minmax(0, 1fr) 470px; gap: 44px; width: 100%; align-items: start; }
      .bl-runs { display: grid; gap: 14px; }
      .bl-runs > header { display: flex; justify-content: space-between; align-items: baseline; gap: 20px; }
      .bl-runs > header b { font: 650 28px/1.2 var(--sans); color: #f0f6fc; }
      .bl-runs > header span { font: 500 16px/1.2 var(--mono); letter-spacing: .04em; color: var(--muted); }
      .bl-wf { display: grid; grid-template-columns: repeat(23, 1fr); gap: 8px; }
      .bl-wf i { aspect-ratio: 1; border-radius: 6px; background: #6e7681; transition: background .5s, opacity .5s, box-shadow .5s, transform .5s; }
      .bl:has(.bl-s1:not(.cr-reveal-future)) .bl-wf i.pr { background: var(--ac); box-shadow: 0 0 14px -3px var(--ac); transform: scale(1.08); }
      .bl:has(.bl-s2:not(.cr-reveal-future)) .bl-wf i:not(.pr) { opacity: .28; }
      .bl:has(.bl-s3:not(.cr-reveal-future)) .bl-wf i.pr { background: var(--ok); box-shadow: 0 0 16px -2px var(--ok); }
      .bl-key { display: flex; gap: 28px; flex-wrap: wrap; font: 500 18px/1.2 var(--mono); color: var(--muted); }
      .bl-key span { display: flex; align-items: center; gap: 10px; }
      .bl-key i { width: 16px; height: 16px; border-radius: 4px; background: #6e7681; }
      .bl-key i.pr { background: var(--ac); } .bl-key i.ok { background: var(--ok); }
      .ct .bl-hide.cr-reveal-item.cr-reveal-future { opacity: 0; transform: none; }
      .ct .bl-hide.cr-reveal-item { transform: none; }
      .bl-side { display: grid; gap: 16px; align-content: start; }
      .bl-st { display: grid; gap: 6px; padding: 16px 22px; border-radius: 14px; border: 1px solid var(--line); background: #0d1117e6; }
      .bl-st b { font: 750 54px/1 var(--sans); color: #f0f6fc; font-variant-numeric: tabular-nums; }
      .bl-st span { font: 500 20px/1.3 var(--mono); color: var(--muted); }
      .bl-st p { margin: 0; font-size: 22px; line-height: 1.35; color: #c9d1d9; }
      .bl-st.cr-reveal-current { border-color: var(--ac); }
      .bl-st.bl-s3 b { color: var(--ok); }
      .bl-st.bl-s3.cr-reveal-current { border-color: var(--ok); box-shadow: 0 0 0 1px var(--ok), 0 18px 50px -20px var(--ok); }
      .bl-rel { grid-column: 1 / -1; font: 600 26px/1.35 var(--sans); color: var(--ac); }
      .ct .bl-rel.cr-reveal-current { outline: none; }
      @media (prefers-reduced-motion: reduce) { .bl-wf i { transition: none; } }
      body.light .bl-wf i, body.light .bl-key i { background: #afb8c1; }
      body.light .bl-key i.pr { background: var(--ac); } body.light .bl-key i.ok { background: var(--ok); }
      body.light .bl:has(.bl-s1:not(.cr-reveal-future)) .bl-wf i.pr { background: var(--ac); }
      body.light .bl:has(.bl-s3:not(.cr-reveal-future)) .bl-wf i.pr { background: #1a7f37; }
      body.light .bl-st { background: #ffffffe6; }
      body.light :is(.bl-st b, .bl-runs > header b) { color: #1f2328; }
      body.light .bl-st.bl-s3 b { color: #1a7f37; }
      body.light .bl-st p { color: #31373d; }
    `;
    // One cell per run (161 = 23 × 7); 22 cells mark the PRs. Counts are measured, cell positions are illustrative.
    const RUNS = 161, PRS = 22;
    let seed = 7;
    const order = Array.from({ length: RUNS }, (_, i) => i);
    for (let i = RUNS - 1; i > 0; i--) {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      const j = seed % (i + 1);
      [order[i], order[j]] = [order[j], order[i]];
    }
    const prAt = new Set(order.slice(0, PRS));
    const cells = Array.from({ length: RUNS }, (_, i) => h("i", prAt.has(i) ? { class: "pr" } : {}));

    const body = h("div", { class: "bl" },
      h("style", {}, css),
      h("div", { class: "bl-runs", role: "figure", "aria-label": "161 bash-lint-auditor runs, one cell each; 22 opened a pull request and all 22 merged. Measured, GitHub API, 2026-03-06 to 2026-12-11; cell positions illustrative." },
        h("header", {}, h("b", {}, "161 weekday runs · one cell per run"), h("span", {}, "MEASURED · GitHub API · githubnext/ado-aw · 2026-03-06→12-11")),
        h("div", { class: "bl-wf", "aria-hidden": "true" }, ...cells),
        h("div", { class: "bl-key" },
          h("span", {}, h("i"), "run (144 succeeded)"),
          k.at(1, h("span", { class: "bl-hide" }, h("i", { class: "pr" }), "opened a PR")),
          k.at(3, h("span", { class: "bl-hide" }, h("i", { class: "ok" }), "PR merged")),
          h("span", {}, "positions illustrative"))),
      h("div", { class: "bl-side" },
        k.at(1, h("div", { class: "bl-st bl-s1 bl-hide" }, h("b", {}, "22 PRs"), h("span", {}, "about one per 7 runs"))),
        k.at(2, h("div", { class: "bl-st bl-s2 bl-hide" }, h("span", {}, "why so few"),
          h("p", {}, "No real finding, no PR. And while its last PR is still open, it exits early and waits for the maintainer."))),
        k.at(3, h("div", { class: "bl-st bl-s3 bl-hide" }, h("b", {}, "22 / 22 merged"), h("span", {}, "100% · reducer: 53/123 merged")))),
      k.at(4, h("div", { class: "bl-rel bl-hide" }, "Holding back is the design: one fix at a time, in the generator, so every offer was worth a maintainer's merge.")));

    return k.slide({
      id: "bash-lint-auditor",
      group: "improvers",
      tag: "MEASURED",
      kicker: ["bash-lint-auditor","daily on weekdays","copilot"],
      title: ["The auditor ", k.em("speaks rarely"), ": 22 PRs from 161 runs, every one merged"],
      lede: "Each weekday it shellchecks the bash the compiler emits, and proposes a fix only when it finds a real one.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "One fix PR",
        "file": ".github/workflows/bash-lint-auditor.md",
        "lines": [
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  create-pull-request:",
          "    max: 1"
        ],
        "first": 18,
        "mark": [
          21,
          22
        ],
        "note": "create-pull-request capped at one.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/bash-lint-auditor.md?plain=1#L18-L22"
      }),
      window.CracktroDeck.evidence({
        "kind": "markdown",
        "title": "Wait for the maintainer",
        "file": ".github/workflows/bash-lint-auditor.md",
        "lines": [
          "Your goal each run is to land **at most one** focused, reviewable PR that fixes real issues. If there is nothing to fix, exit cleanly without opening a PR.",
          "",
          "## Step 1 — Load Previous State",
          "",
          "Persistent memory lives at `/tmp/gh-aw/cache-memory/`. Read what the last run did so you do not propose the same change twice:",
          "",
          "```bash",
          "cat /tmp/gh-aw/cache-memory/bash-hygiene-state.json 2>/dev/null || echo '{\"history\":[]}'",
          "```",
          "",
          "If the most recent entry says you proposed something that is still open as a PR, exit early — wait for the maintainer to act before piling on more."
        ],
        "first": 47,
        "mark": [
          47,
          57
        ],
        "note": "No finding, no PR; an open PR means exit early.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/bash-lint-auditor.md?plain=1#L47-L57"
      })
      ],
      body,
      notes: "What: Each cell is one weekday run; twenty-two light up for the pull requests it opened, the rest fade, then all twenty-two turn green because every one merged.\nWhy: The previous slide's reducer had 53 of 123 PRs merged; this agent is built to stay quiet, and its acceptance rate shows what restraint buys. Why each run found nothing is not measured.\nWhen: Third improvers slide, between complexity-reducer and tests-pair.\nData: measured counts from factory-metrics.md; mechanism illustrative (cell positions are not run order).",
    });
  },
});
