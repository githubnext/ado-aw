// Bots filed 271 reports; just 6 are still open (MEASURED; mechanism illustrative)
// Data: .github/cracktro/refresh/factory-metrics.md ([aw] issues, janitor runs) and
// .github/cracktro/refresh/backlog-janitors.md ([deps-release-notes] split, snapshot 2026-12-11).
window.CracktroDeck.slide({
  id: "backlog-janitors",
  build: (k) => {

    return k.slide({
      id: "backlog-janitors",
      group: "backlog",
      kicker: ["stale-bot-issue-janitor · deps-notes-consolidator","weekly","copilot"],
      title: ["Bots filed 271 reports; just ", k.em("6"), " are still open"],
      lede: "Agents keep filing [aw] failure reports and per-release dependency notes. Two weekly janitors may close the superseded ones as not planned.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "Janitor outputs",
        "file": ".github/workflows/stale-bot-issue-janitor.md",
        "lines": [
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  close-issue:",
          "    target: \"*\"",
          "    state-reason: \"not_planned\"",
          "    max: 40",
          "  noop:"
        ],
        "first": 34,
        "mark": [
          37,
          39,
          40
        ],
        "note": "Closes up to 40 issues as not planned.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/stale-bot-issue-janitor.md?plain=1#L34-L41"
      }),
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "Consolidator outputs",
        "file": ".github/workflows/deps-notes-consolidator.md",
        "lines": [
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  update-issue:",
          "    title:",
          "    body:",
          "    target: \"*\"",
          "    required-title-prefix: \"[deps-release-notes] \"",
          "    max: 6",
          "  close-issue:",
          "    target: \"*\"",
          "    required-title-prefix: \"[deps-release-notes] \"",
          "    state-reason: \"not_planned\"",
          "    max: 60",
          "  noop:"
        ],
        "first": 34,
        "mark": [
          41,
          42,
          47
        ],
        "note": "Scoped by title prefix: update six, close sixty.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/deps-notes-consolidator.md?plain=1#L34-L48"
      })
      ],
      body: (() => {
        const h = window.CracktroDeck.h;
        const dots = [];
        const pile = ({ name, filed, np, done, open, names, cols }) => {
          const cells = [...Array(np).fill("np"), ...Array(done).fill("done"), ...Array(open).fill("open")].map(kind => {
            const d = h("i", { "data-kind": kind, style: "display:block;width:22px;height:22px;border-radius:5px;background:var(--ac);opacity:.85;transition:background .6s, opacity .6s, box-shadow .6s;" });
            dots.push(d);
            return d;
          });
          return h("div", { style: "display:grid;gap:14px;align-content:start;" },
            h("div", { style: "font:650 30px/1.2 var(--sans);" }, name, h("span", { style: "font:500 22px/1.2 var(--mono);color:var(--muted);margin-left:14px;" }, `${filed} filed`)),
            h("div", { role: "img", "aria-label": `${filed} ${name} issues: ${np} closed not planned, ${done} closed completed, ${open} open`, style: `display:grid;grid-template-columns:repeat(${cols},22px);gap:7px;` }, ...cells),
            k.at(1, h("div", { style: "font:500 22px/1.3 var(--mono);color:var(--muted);" }, `${np} not planned · ${done} completed · `, h("b", { style: "color:var(--ac);" }, `${open} open`))),
            k.at(2, h("div", { style: "font:600 22px/1.3 var(--mono);color:var(--ac);" }, "open: ", names)));
        };
        const el = h("div", { style: "display:grid;grid-template-columns:auto auto;gap:90px;justify-content:center;align-items:start;padding-top:10px;" },
          pile({ name: "[aw] failure reports", filed: 211, np: 184, done: 24, open: 3, names: "Detection Runs · No-Op Runs · Test Gap Finder", cols: 30 }),
          pile({ name: "[deps-release-notes]", filed: 60, np: 55, done: 2, open: 3, names: "awf · copilot-cli · mcpg", cols: 10 }));
        el.ctStep = i => {
          for (const d of dots) {
            const kind = d.dataset.kind, swept = i >= 1;
            d.style.opacity = !swept ? ".85" : kind === "np" ? ".14" : kind === "done" ? ".55" : "1";
            d.style.background = swept && kind === "done" ? "var(--muted)" : "var(--ac)";
            d.style.boxShadow = swept && kind === "open" ? "0 0 14px 2px var(--ac)" : "none";
          }
        };
        return el;
      })(),
      measured: {
        title: "Agent-filed issues closed as not planned (solid) of filed (ghost)",
        source: "GitHub API · githubnext/ado-aw · 2026-03-06→12-11",
        lw: 420,
        rows: [
          { label: "[aw] failure reports", value: 184, of: 211, text: "184 / 211", pk: true },
          { label: "[deps-release-notes]", value: 55, of: 60, text: "55 / 60", pk: true },
          { label: "all other agent issues", value: 2, of: 153, text: "2 / 153" },
        ],
        peak: "The two janitor-scoped families lost 239 of 271 (88%) as not planned; the 6 left open are three rolling [aw] trackers and one notes issue per dependency.",
        release: "Other agent issues mostly finish: 131 of 153 completed, 2 not planned. Both janitors ran weekly since 2026-07-02, 24 times each, all succeeded; who closed each issue is not attributed.",
      },
      notes: "What: Two piles of bot-filed reports dim to the few still open, then the measured close reasons.\nWhy: Agents that file issues need agents that tidy them; the prefix scoping is what keeps real work untouched.\nWhen: Last backlog slide, after plan-and-scout, before the improvers band.\nData: measured counts from factory-metrics.md and refresh/backlog-janitors.md; mechanism illustrative.",
    });
  },
});
