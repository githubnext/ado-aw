// Five commands run the whole loop, and compile answers in under 100 ms
// Mechanism (the terminal session and its printed output) is illustrative; the bar panel is measured
// (.github/cracktro/refresh/factory-metrics.md, ado-aw v0.54.0 compile · examples/*.md · 2026-12-11, mean of 5 runs).
window.CracktroDeck.slide({
  id: "authoring-lifecycle",
  build: (k) => {
    const { h } = window.CracktroDeck;
    const css = `
      .al .ct-con { grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr); gap: 32px; }
      .al .ct-term { font-size: 22px; }
      .al .ct-term .tl.gap { height: 10px; padding: 0; }
      .al .ct-side .ct-card h3 { font-size: 27px; }
      .al .ct-side .ct-card p { font-size: 20px; }
      .al .ct-bar .tr i.of { background: #8b949e55; }
      body.light .al .ct-bar .tr i.of { background: #8c959f44; }
    `;
    // s = step; c = line class (p = prompt, ok = artifact, dim = note).
    const lines = [
      { s: 1, c: "p", t: "ado-aw init" },
      { s: 1, c: "ok", t: "+ .github/agents/ado-aw.agent.md" },
      { s: 1, c: "ok", t: "+ .github/skills/ado-aw/SKILL.md" },
      { s: 1, c: "dim", t: "# write azure-devops-mcp.md with the agent's help" },
      { s: 2, c: "gap", t: "" },
      { s: 2, c: "p", t: "ado-aw compile azure-devops-mcp.md" },
      { s: 2, c: "ok", t: "+ azure-devops-mcp.lock.yml   1,785 lines · 98 ms" },
      { s: 3, c: "gap", t: "" },
      { s: 3, c: "p", t: "ado-aw enable && ado-aw run" },
      { s: 3, c: "ok", t: "registered · build queued in Azure DevOps" },
      { s: 4, c: "gap", t: "" },
      { s: 4, c: "p", t: "ado-aw audit <build-id>" },
      { s: 4, c: "ok", t: "agent · detection · safe outputs · firewall" },
    ];
    const body = h("div", { style: "width: 100%" }, h("style", {}, css),
      k.term({
        title: "one repository · one CLI · output illustrative",
        lines,
        side: [
          { tag: "author", title: "An agent writes the agent", text: "init installs the authoring agent and skill." },
          { tag: "build", title: "Markdown in, pipeline out", text: "The only step you repeat while editing." },
          { tag: "operate", title: "Same tool, live pipeline", text: "Register the definition and queue a build." },
          { tag: "learn", title: "The run comes back as data", text: "audit pulls every stage's artifacts." },
        ],
      }));

    return k.slide({
      id: "authoring-lifecycle",
      group: "product",
      cls: "al",
      kicker: ["Lifecycle", "init · compile · enable · run · audit"],
      title: ["Five commands run the whole loop, and compile answers in under ", k.em("100 ms")],
      lede: "One CLI takes an empty repository to a queued Azure DevOps build and back to an audited run.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "markdown",
        "title": "ado-aw init",
        "file": "README.md",
        "lines": [
          "### 2. Initialize Your Repository",
          "",
          "```bash",
          "ado-aw init",
          "```",
          "",
          "This creates a Copilot agent at `.github/agents/ado-aw.agent.md` that helps you create, update, and debug agentic workflows. The agent automatically downloads the ado-aw compiler and handles compilation."
        ],
        "first": 68,
        "mark": [
          70
        ],
        "note": "init scaffolds the authoring agent in the repository.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/README.md?plain=1#L68-L74"
      }),
      window.CracktroDeck.evidence({
        "kind": "markdown",
        "title": "ado-aw compile",
        "file": "README.md",
        "lines": [
          "### 4. Compile to a Pipeline",
          "",
          "```bash",
          "# Simple form — generates a `.lock.yml` alongside the source `.md`",
          "ado-aw compile dependency-updater.md",
          "",
          "# Or specify a custom output location",
          "ado-aw compile dependency-updater.md -o path/to/dependency-updater.lock.yml",
          "```",
          "",
          "This generates a complete Azure DevOps pipeline YAML file. The compiler also"
        ],
        "first": 128,
        "mark": [
          131
        ],
        "note": "compile turns the markdown definition into pipeline YAML.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/README.md?plain=1#L128-L138"
      })
      ],
      body,
      measured: {
        title: "Compile time per bundled example, ms (track = 100 ms)",
        source: "ado-aw v0.54.0 compile · examples/*.md · 2026-12-11 · mean of 5 runs",
        lw: 470,
        rows: [
          { label: "sample-agent · 22 → 1,048 lines", value: 92, of: 100, text: "92 ms" },
          { label: "lean-verifier · 39 → 1,325 lines", value: 94, of: 100, text: "94 ms" },
          { label: "dogfood-failure-reporter · 51 → 1,667", value: 96, of: 100, text: "96 ms" },
          { label: "azure-devops-mcp · 45 → 1,785 lines", value: 98, of: 100, text: "98 ms", pk: true },
        ],
        peak: "The biggest pipeline, 1,785 lines, is 1.7× the smallest and costs only 6 ms more: 98 ms.",
        release: "Every edit → compile turn stays under 0.1 s, so the inner loop is the author's typing; enable, run and audit close it in Azure DevOps.",
      },
      notes: "What: A terminal session walks the five ado-aw commands, each printing the artifact it leaves behind; then a measured bar of compile time for the four bundled examples against a 100 ms track.\nWhy: The guardrails of the previous slides cost the author nothing at edit time; the command an author repeats returns faster than a keystroke round-trip, and the same tool operates and audits the result.\nWhen: Band close of the product band, after the credential boundary and before the factory band.\nData: measured counts from factory-metrics.md; mechanism illustrative. Source: ado-aw v0.54.0 compile of examples/*.md on darwin-arm64, 2026-12-11, mean of 5 runs. Terminal output is illustrative; the 1,785 lines and 98 ms on it are the measured azure-devops-mcp values. Limit: four examples on one machine; enable, run and audit are not timed (they wait on Azure DevOps).",
    });
  },
});
