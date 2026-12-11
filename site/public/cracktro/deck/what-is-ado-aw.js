// One markdown file declares the whole agent (ILLUSTRATIVE)
window.CracktroDeck.slide({
  id: "what-is-ado-aw",
  build: (k) => {

    return k.slide({
      id: "what-is-ado-aw",
      group: "product",
      kicker: ["What it is","markdown → pipeline"],
      title: ["One markdown file ", k.em("declares"), " the whole agent"],
      lede: "Front matter sets the schedule, tools, permissions and safe outputs; the markdown body is the agent's prompt.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "markdown",
        "title": "An example agent definition",
        "file": "examples/azure-devops-mcp.md",
        "lines": [
          "---",
          "name: \"ADO Work Item Triage\"",
          "description: \"Triages work items using the Azure DevOps MCP\"",
          "on:",
          "  schedule: daily around 9:00",
          "tools:",
          "  azure-devops:",
          "    toolsets: [core, work, work-items]",
          "    allowed:",
          "      - core_list_projects",
          "      - wit_my_work_items",
          "      - wit_get_work_item",
          "      - wit_get_work_items_batch_by_ids",
          "      - wit_update_work_item",
          "      - wit_add_work_item_comment",
          "      - search_workitem",
          "permissions:",
          "  read: my-read-arm-connection",
          "  write: my-write-arm-connection",
          "safe-outputs:",
          "  update-work-item:",
          "    status: true",
          "    body: true",
          "    tags: true",
          "    max: 10",
          "    target: \"*\"",
          "  comment-on-work-item:",
          "    max: 10",
          "    target: \"*\""
        ],
        "first": 1,
        "mark": [
          4,
          5,
          17,
          20
        ],
        "note": "Schedule, tools, permissions and safe outputs all sit in the front matter.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/examples/azure-devops-mcp.md?plain=1#L1-L29"
      })
      ],
      body: k.split({"file":"examples/azure-devops-mcp.md","first":1,"outs":[{"tag":"trigger","title":"Runs daily around 9:00","text":"A fuzzy schedule compiles to a scattered cron.","step":1},{"tag":"tools","title":"Reads ADO work items","text":"The azure-devops MCP is the agent's only window.","step":2},{"tag":"permissions","title":"Read and write split","text":"Two service connections, never one token.","step":3},{"tag":"safe outputs","title":"At most 10 updates and 10 comments","text":"Proposals, applied later by a separate job.","step":4}],"lines":[{"t":"---"},{"t":"name: \"ADO Work Item Triage\""},{"t":"description: \"Triages work items using the Azure DevOps MCP\""},{"t":"on:","step":1},{"t":"  schedule: daily around 9:00","step":1},{"t":"tools:","step":2},{"t":"  azure-devops:"},{"t":"    toolsets: [core, work, work-items]"},{"t":"    allowed:"},{"t":"      - core_list_projects"},{"t":"      - wit_my_work_items"},{"t":"      - wit_get_work_item"},{"t":"      - wit_get_work_items_batch_by_ids"},{"t":"      - wit_update_work_item"},{"t":"      - wit_add_work_item_comment"},{"t":"      - search_workitem"},{"t":"permissions:","step":3},{"t":"  read: my-read-arm-connection","step":3},{"t":"  write: my-write-arm-connection","step":3},{"t":"safe-outputs:","step":4},{"t":"  update-work-item:","step":4},{"t":"    status: true"},{"t":"    body: true"},{"t":"    tags: true"},{"t":"    max: 10"},{"t":"    target: \"*\"","step":4},{"t":"  comment-on-work-item:"},{"t":"    max: 10"},{"t":"    target: \"*\""}]}),
      notes: "What: Shows the authoring format with the bundled work-item triage example.\nWhy: Everything the pipeline does is declared up front, so it can be reviewed like code.\nWhen: First product slide.",
    });
  },
});
