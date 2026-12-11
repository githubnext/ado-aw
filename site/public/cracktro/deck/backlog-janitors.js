// Two weekly janitors sweep bot-filed duplicates (ILLUSTRATIVE)
window.CracktroDeck.slide({
  id: "backlog-janitors",
  build: (k) => {

    return k.slide({
      id: "backlog-janitors",
      group: "backlog",
      kicker: ["stale-bot-issue-janitor · deps-notes-consolidator","weekly","copilot"],
      title: ["Two weekly janitors ", k.em("sweep"), " bot-filed duplicates"],
      lede: "Automated workflows file repeated issues; these two agents keep the newest and close the rest as not planned.",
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
      body: k.timeline({"events":[{"tag":"bots file","title":"Duplicates pile up","text":"[aw] failure reports and per-release dependency notes.","crew":["[aw] …","[deps-release-notes] …"]},{"tag":"janitor","title":"Keep the newest","text":"close-issue, not_planned, max 40.","crew":["stale-bot-issue-janitor"]},{"tag":"consolidator","title":"One rolling issue per dependency","text":"update-issue max 6, close-issue max 60.","crew":["deps-notes-consolidator"]},{"tag":"result","title":"A readable backlog","text":"Only canonical issues stay open.","crew":["noop when clean"]}]}),
      notes: "What: Walk the timeline left to right.\nWhy: Agents that file issues need agents that tidy them.\nWhen: Last backlog slide.",
    });
  },
});
