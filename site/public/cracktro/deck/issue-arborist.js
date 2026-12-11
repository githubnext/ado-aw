// The arborist grows related issues into trees (ILLUSTRATIVE)
window.CracktroDeck.slide({
  id: "issue-arborist",
  build: (k) => {

    return k.slide({
      id: "issue-arborist",
      group: "backlog",
      kicker: ["issue-arborist","daily","copilot"],
      title: ["The arborist ", k.em("grows"), " related issues into trees"],
      lede: "Daily, it clusters related issues, creates up to three [Parent] issues and links up to 30 sub-issues. Click a node to inspect it.",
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
      body: k.graphx({"w":740,"hgt":400,"intro":["Illustrative tree","Steps grow one cluster; the issue names are invented."],"nodes":{"p":{"x":370,"y":40,"label":"[Parent] proxy policy","kind":"create-issue","text":"A parent issue with the [Parent] prefix; up to three per run.","parent":true,"step":1},"a":{"x":110,"y":200,"label":"catalog gap","kind":"link-sub-issue","text":"Linked as a sub-issue of the parent.","step":2},"b":{"x":370,"y":200,"label":"scope test","kind":"link-sub-issue","text":"Linked as a sub-issue of the parent.","step":2},"c":{"x":630,"y":200,"label":"docs drift","kind":"link-sub-issue","text":"Linked as a sub-issue of the parent.","step":3},"dsc":{"x":370,"y":360,"label":"[Issue Arborist] report","kind":"create-discussion","text":"One discussion per run; older ones are closed.","step":4}},"edges":[["p","a"],["p","b"],["p","c"],["b","dsc"]]}),
      notes: "What: Grow the tree, then click nodes.\nWhy: Linking turns a flat backlog into navigable clusters.\nWhen: Second backlog slide.",
    });
  },
});
