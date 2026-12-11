// The version updater opened 334 PRs, the most of any agent, yet only 21% merged (MEASURED; mechanism illustrative)
// Counts: .github/cracktro/refresh/factory-metrics.md (GitHub API · githubnext/ado-aw · 2026-03-06→12-11).
window.CracktroDeck.slide({
  id: "awf-and-models",
  build: (k) => {
    const { h } = window.CracktroDeck;
    const css = `
      .am { width: 100%; display: grid; grid-template-rows: auto auto; gap: 26px; align-content: center; }
      .am .lane { display: grid; grid-template-columns: 300px 1fr; gap: 24px; align-items: center; }
      .am .who b { display: block; font: 650 26px/1.2 var(--mono); color: #f0f6fc; }
      .am .who span { font: 500 18px/1.3 var(--mono); color: var(--muted); }
      .am .row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
      .am .pr { border: 1px solid var(--line); border-radius: 14px; padding: 14px 18px; background: #0d1117e6; }
      .am .pr i { display: block; font: 500 16px/1 var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); margin-bottom: 8px; font-style: normal; }
      .am .pr b { display: block; font: 600 21px/1.3 var(--mono); color: #d0d7de; }
      .am .pr em { display: block; margin-top: 8px; font: 600 18px/1.2 var(--mono); font-style: normal; }
      .am .pr.old { opacity: .55; }
      .am .pr.old b { text-decoration: line-through; text-decoration-color: var(--bad); }
      .am .pr.old em { color: var(--bad); }
      .am .pr.new { border-color: var(--ac); }
      .am .pr.new em { color: var(--ac); }
      .am .one { grid-column: 1 / span 2; }
      .am .note { grid-column: 3; align-self: center; font: 500 18px/1.35 var(--mono); color: var(--muted); }
      .am .lab { font: 500 16px/1 var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
      body.light .am .pr { background: #ffffffe6; }
      body.light .am .pr b, body.light .am .who b { color: #1f2328; }
    `;
    const pr = (cls, tag, title, fate) => h("div", { class: `pr ${cls}` }, h("i", {}, tag), h("b", {}, title), h("em", {}, fate));
    const body = h("div", { class: "am" }, h("style", {}, css),
      k.at(1, h("div", { class: "lane" },
        h("div", { class: "who" }, h("b", {}, "update-awf-version"), h("span", {}, "daily · 3 pinned versions")),
        h("div", { class: "row" },
          pr("old", "release n", "chore(deps): update AWF_VERSION to n", "✕ superseded, closed"),
          pr("old", "release n+1", "chore(deps): update AWF_VERSION to n+1", "✕ superseded, closed"),
          pr("new", "release n+2", "chore(deps): update AWF_VERSION to n+2", "● the one that can merge")))),
      k.at(2, h("div", { class: "lane" },
        h("div", { class: "who" }, h("b", {}, "update-copilot-models"), h("span", {}, "weekly · 1 file")),
        h("div", { class: "row" },
          h("div", { class: "one" }, pr("new", "model catalog", "chore(deps): update copilot model list", "● src/inspect/catalog.rs only · max 1 PR")),
          h("div", { class: "note" }, h("span", { class: "lab" }, "illustrative"), h("br"), "version labels n, n+1, n+2 are placeholders")))));

    return k.slide({
      id: "awf-and-models",
      group: "upstream",
      kicker: ["update-awf-version · update-copilot-models","daily · weekly","copilot"],
      title: ["The version updater opened ", k.em("334 PRs"), ", the most of any agent, yet only 21% merged"],
      lede: "When a newer upstream release lands, its prompt closes the outdated bump and opens a fresh one; the model updater may touch only one file.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "Version updater outputs",
        "file": ".github/workflows/update-awf-version.md",
        "lines": [
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  create-pull-request:",
          "    title-prefix: \"chore(deps): \"",
          "    max: 4",
          "  close-pull-request:",
          "    required-title-prefix: \"chore(deps): \"",
          "    target: \"*\"",
          "    max: 10",
          "  create-issue:",
          "    title-prefix: \"[deps-release-notes] \"",
          "    labels: [automation, dependencies]",
          "    max: 3",
          "  add-comment:",
          "    target: \"*\"",
          "    required-title-prefix: \"[deps-release-notes] \"",
          "    max: 3",
          "  close-issue:",
          "    target: \"*\"",
          "    required-title-prefix: \"[deps-release-notes] \"",
          "    max: 10"
        ],
        "first": 15,
        "mark": [
          19,
          20,
          26
        ],
        "note": "chore(deps) PRs and release-notes issues.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/update-awf-version.md?plain=1#L15-L36"
      }),
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "Model updater outputs",
        "file": ".github/workflows/update-copilot-models.md",
        "lines": [
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  create-pull-request:",
          "    title-prefix: \"chore(deps): \"",
          "    max: 1",
          "    allowed-files:",
          "      - src/inspect/catalog.rs",
          "  close-pull-request:",
          "    required-title-prefix: \"chore(deps): update copilot model list\"",
          "    target: \"*\"",
          "    max: 5",
          "  create-issue:",
          "    title-prefix: \"[copilot-models] \"",
          "    labels: [automation, dependencies]",
          "    max: 1",
          "  noop:"
        ],
        "first": 23,
        "mark": [
          28,
          30,
          34
        ],
        "note": "One PR touching only catalog.rs.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/update-copilot-models.md?plain=1#L23-L39"
      }),
      window.CracktroDeck.evidence({
        "kind": "markdown",
        "title": "Outdated bumps are replaced",
        "file": ".github/workflows/update-awf-version.md",
        "lines": [
          "Before proceeding, search for any open PRs whose titles start with the item-specific prefix listed below (see Step 4 for the per-item prefix). For each match:",
          "",
          "- If the PR's title matches the **expected** title for the latest version exactly, **skip this dependency** — an up-to-date PR is already open.",
          "- Otherwise the PR is an **outdated** version-bump PR for the same constant. Emit a `close-pull-request` safe output for its PR number with a short comment explaining that it is superseded by a newer version bump. Then continue to Step 4 to open the fresh PR."
        ],
        "first": 83,
        "mark": [
          86
        ],
        "note": "A newer release closes the outdated bump and opens a fresh PR.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/update-awf-version.md?plain=1#L83-L86"
      }),
      ],
      body,
      measured: {
        title: "Upstream-keeper PRs: merged (solid) of opened (ghost)",
        source: "GitHub API · githubnext/ado-aw · 2026-03-06→12-11",
        lw: 340,
        rows: [
          { label: "update-awf-version", value: 71, of: 334, text: "71 / 334 · 21%", pk: true },
          { label: "doc-freshness-check", value: 116, of: 310, text: "116 / 310 · 37%" },
          { label: "docs-writer", value: 96, of: 104, text: "96 / 104 · 92%" },
          { label: "update-copilot-models", value: 1, of: 12, text: "1 / 12 · 8%" },
        ],
        peak: "More PRs than runs: 269 runs opened 334 PRs, and 263 did not merge (21% against 49% for all 1,145 agent PRs).",
        release: "A low rate need not mean waste: only the newest bump can merge, so older ones are closed by design. How many closed as superseded is not measured; its 49 release-notes issues saw 2 completed.",
      },
      notes: "What: One release after another replaces the open version bump; the model updater stays inside one file. Then the measured merge rate of the four upstream keepers.\nWhy: The busiest PR producer in the factory is also the one whose PRs are meant to be thrown away; read its merge rate as churn by design, not failure.\nWhen: Opens the upstream band, after the 760-PR band header and before frontmatter-aligner.\nData: measured counts from factory-metrics.md; mechanism illustrative. Source: GitHub API, githubnext/ado-aw, 2026-03-06 to 2026-12-11 (runs: update-awf-version 269, update-copilot-models 28). Limit: closure reasons and closers are not attributed; version labels n, n+1, n+2 are placeholders.",
    });
  },
});
