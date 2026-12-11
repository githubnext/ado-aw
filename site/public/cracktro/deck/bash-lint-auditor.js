// The auditor shellchecks the bash the compiler emits (ILLUSTRATIVE)
window.CracktroDeck.slide({
  id: "bash-lint-auditor",
  build: (k) => {

    return k.slide({
      id: "bash-lint-auditor",
      group: "improvers",
      kicker: ["bash-lint-auditor","daily on weekdays","copilot"],
      title: ["The auditor ", k.em("shellchecks"), " the bash the compiler emits"],
      lede: "It compiles fixtures, runs shellcheck on every bash body and lands at most one focused fix.",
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
      })
      ],
      body: k.term({"title":"bash-lint-auditor","lines":[{"t":"cargo run -- compile tests/fixtures/*.md","c":"p","s":1},{"t":"shellcheck generated bash: bodies","c":"p","s":2},{"t":"SC2164 cd without || exit","c":"bad","s":2},{"t":"fix generator in src/compile/","c":"ok","s":3},{"t":"create-pull-request (max 1)","c":"p","s":4}],"side":[{"tag":"goal","title":"At most one PR","text":"Exit cleanly when nothing needs fixing."},{"tag":"where","title":"Fix the generator","text":"Never hand-edit the YAML."}]}),
      notes: "What: The transcript is illustrative; the cap and goal are real.\nWhy: Generated shell is a security surface.\nWhen: Third improvers slide.",
    });
  },
});
