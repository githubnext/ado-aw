// /plan looks forward, /scout looks back (ILLUSTRATIVE)
window.CracktroDeck.slide({
  id: "plan-and-scout",
  build: (k) => {

    return k.slide({
      id: "plan-and-scout",
      group: "backlog",
      kicker: ["issue-plan-maker · scout-command","/plan · /scout","copilot"],
      title: ["/plan looks ", k.em("forward"), ", /scout looks back"],
      lede: "Two on-demand issue commands with the same output budget: at most two comments each.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "/plan output",
        "file": ".github/workflows/issue-plan-maker.md",
        "lines": [
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  add-comment:",
          "    max: 2"
        ],
        "first": 20,
        "mark": [
          23,
          24
        ],
        "note": "Two comments at most.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/issue-plan-maker.md?plain=1#L20-L24"
      }),
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "/scout output",
        "file": ".github/workflows/scout-command.md",
        "lines": [
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  add-comment:",
          "    max: 2"
        ],
        "first": 18,
        "mark": [
          21,
          22
        ],
        "note": "Two comments at most.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/scout-command.md?plain=1#L18-L22"
      })
      ],
      body: k.race({"left":{"title":"/plan","sub":"issue-plan-maker · forward","rows":[{"t":"Investigate the issue and the code it names"},{"t":"Draft an implementation plan"},{"t":"No bash, no code changes","x":true}]},"right":{"title":"/scout","sub":"scout-command · backward","rows":[{"t":"Dig through commits and PR history"},{"t":"Explain how the area evolved"},{"t":"No fixes proposed","x":true}]}}),
      notes: "What: Alternate between the two columns.\nWhy: Planning and archaeology are different questions; each has its command.\nWhen: Third backlog slide.",
    });
  },
});
