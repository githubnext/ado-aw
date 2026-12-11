// Two updaters pin upstream versions and models (ILLUSTRATIVE)
window.CracktroDeck.slide({
  id: "awf-and-models",
  build: (k) => {

    return k.slide({
      id: "awf-and-models",
      group: "upstream",
      kicker: ["update-awf-version · update-copilot-models","daily · weekly","copilot"],
      title: ["Two updaters ", k.em("pin"), " upstream versions and models"],
      lede: "One tracks firewall, CLI and gateway releases; the other keeps the Copilot model catalog current.",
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
      })
      ],
      body: k.lanes({"cols":4,"lanes":["update-awf-version","update-copilot-models"],"items":[{"lane":0,"col":0,"title":"Check releases","text":"gh-aw-firewall, copilot-cli, gh-aw-mcpg"},{"lane":0,"col":1,"title":"PR","text":"chore(deps): …, max 4"},{"lane":0,"col":2,"title":"Notes","text":"[deps-release-notes] issues"},{"lane":1,"col":1,"title":"Check models","text":"src/inspect/catalog.rs"},{"lane":1,"col":2,"title":"PR","text":"only catalog.rs, max 1"},{"lane":1,"col":3,"title":"Close stale","text":"older model PRs, max 5"}]}),
      notes: "What: Read the two lanes.\nWhy: Pinned versions stay current without manual chores.\nWhen: Opens the upstream band.",
    });
  },
});
