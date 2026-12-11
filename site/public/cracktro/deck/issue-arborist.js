// Its 9 parent issues now hold 241 sub-issues (MEASURED; mechanism illustrative)
// Data: .github/cracktro/refresh/factory-metrics.md (164 runs, 9 issues filed) and
// .github/cracktro/refresh/issue-arborist.md (sub-issue totals per [Parent], snapshot 2026-12-11).
window.CracktroDeck.slide({
  id: "issue-arborist",
  build: (k) => {

    return k.slide({
      id: "issue-arborist",
      group: "backlog",
      kicker: ["issue-arborist","daily","copilot"],
      title: ["Its 9 parent issues now ", k.em("hold"), " 241 sub-issues"],
      lede: "Daily it clusters related issues: at most three [Parent] issues and 30 sub-issue links per run. Click a node.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "Arborist outputs",
        "file": ".github/workflows/issue-arborist.md",
        "lines": [
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  create-issue:",
          "    title-prefix: \"[Parent] \"",
          "    max: 3",
          "    group: true",
          "  link-sub-issue:",
          "    max: 30",
          "  create-discussion:",
          "    title-prefix: \"[Issue Arborist] \"",
          "    category: \"General\"",
          "    close-older-discussions: true",
          "    max: 1",
          "  noop:"
        ],
        "first": 34,
        "mark": [
          38,
          42,
          46
        ],
        "note": "Parent issues, sub-issue links and a single rolling discussion.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/issue-arborist.md?plain=1#L34-L48"
      })
      ],
      body: k.graphx({"w":740,"hgt":400,"intro":["Three of its nine real parents","Steps grow them from the measured tree; click a node for its count."],"nodes":{
        "p1":{"x":130,"y":50,"label":"[Parent] workflow failures","kind":"create-issue","text":"Recurring agentic-workflow failures (non-rate-limit): 95 sub-issues, all 95 closed.","parent":true,"step":1},
        "p2":{"x":370,"y":150,"label":"[Parent] compiler internals","kind":"create-issue","text":"Compiler internals and pipeline generation: 24 sub-issues, 4 closed.","parent":true,"step":1},
        "p3":{"x":610,"y":50,"label":"[Parent] MCPG tooling","kind":"create-issue","text":"MCPG infrastructure and safe-output tooling: 18 sub-issues, 7 closed.","parent":true,"step":1},
        "c1":{"x":130,"y":250,"label":"95 sub-issues","kind":"sub-issues","text":"Measured on 2026-12-11; who linked or closed each sub-issue is not attributed.","step":2},
        "c2":{"x":370,"y":300,"label":"24 sub-issues","kind":"sub-issues","text":"Measured on 2026-12-11; who linked or closed each sub-issue is not attributed.","step":2},
        "c3":{"x":610,"y":250,"label":"18 sub-issues","kind":"sub-issues","text":"Measured on 2026-12-11; who linked or closed each sub-issue is not attributed.","step":2}},
        "edges":[["p1","c1"],["p2","c2"],["p3","c3"]]}),
      measured: {
        title: "Sub-issues under each [Parent] it filed: closed (solid) of total (ghost)",
        source: "GitHub API · githubnext/ado-aw · 2026-03-06→12-11",
        lw: 400,
        rows: [
          { label: "recurring workflow failures", value: 95, of: 95, text: "95 / 95", pk: true },
          { label: "upstream release-note actions", value: 28, of: 31, text: "28 / 31" },
          { label: "AI-credits rate limits", value: 29, of: 29, text: "29 / 29" },
          { label: "failure incidents (closed)", value: 26, of: 26, text: "26 / 26" },
          { label: "compiler internals & IR", value: 4, of: 24, text: "4 / 24" },
          { label: "MCPG & safe-output tooling", value: 7, of: 18, text: "7 / 18" },
          { label: "agent runtime pipeline", value: 2, of: 7, text: "2 / 7" },
          { label: "executor E2E coverage", value: 3, of: 6, text: "3 / 6" },
          { label: "self-optimization follow-ups", value: 0, of: 5, text: "0 / 5" },
        ],
        peak: "164 runs filed only 9 issues, yet those 9 parents now hold 241 sub-issues: about 27 per issue filed.",
        release: "194 of the 241 are closed, 150 of them under the three failure-tracking parents. Who linked or closed each one is not measured.",
      },
      notes: "What: Grow three real parents and their sub-issue counts, then open the measured tree of all nine.\nWhy: The arborist files almost nothing; its value is the structure it leaves for maintainers.\nWhen: Second backlog slide, between triage-flow and plan-and-scout.\nData: measured counts from factory-metrics.md and refresh/issue-arborist.md; mechanism illustrative.",
    });
  },
});
