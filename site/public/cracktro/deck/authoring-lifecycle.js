// Four commands take an idea to a running pipeline (ILLUSTRATIVE)
window.CracktroDeck.slide({
  id: "authoring-lifecycle",
  build: (k) => {

    return k.slide({
      id: "authoring-lifecycle",
      group: "product",
      kicker: ["Lifecycle","CLI"],
      title: ["Four commands take an idea to a ", k.em("running"), " pipeline"],
      lede: "init scaffolds an authoring agent, compile emits the YAML, and the lifecycle commands register and run it.",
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
      body: k.timeline({"events":[{"tag":"init","title":"Scaffold","text":"Adds an ado-aw authoring agent and skill to the repository.","crew":[".github/agents/ado-aw.agent.md"]},{"tag":"author","title":"Describe","text":"Write the markdown agent with front matter.","crew":["dependency-updater.md"]},{"tag":"compile","title":"Generate","text":"Emit pipeline YAML; -o picks the output path.","crew":["*.lock.yml","agents/*.md"]},{"tag":"enable · run","title":"Operate","text":"Register the definition, queue builds, audit runs.","crew":["enable","run","audit"]}]}),
      notes: "What: Step through init, author, compile, operate.\nWhy: Shows the whole loop is a CLI, so it fits existing repository practice.\nWhen: Last product slide before the factory band.",
    });
  },
});
