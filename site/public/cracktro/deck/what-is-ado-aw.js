// A 45-line agent file compiles to 1,785 pipeline lines
// Mechanism (the collapsed front matter) is illustrative; the bar panel is measured
// (.github/cracktro/refresh/factory-metrics.md, ado-aw v0.54.0 compile · examples/*.md · 2026-12-11, mean of 5 runs).
window.CracktroDeck.slide({
  id: "what-is-ado-aw",
  build: (k) => {
    const { h } = window.CracktroDeck;
    const css = `
      .wa .ct-split { grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); }
      .wa .ct-code { font-size: 22px; }
      .wa .ct-code .ln > span:first-child { color: #8b949e; }
      body.light .wa .ct-code .ln > span:first-child { color: #57606a; }
      .wa .ct-code .ln.fold > span:last-child { color: var(--muted); font-style: italic; }
      .wa .ct-outs { align-content: center; gap: 20px; }
      .wa .ct-outs .ct-card h3 { font-size: 28px; }
      .wa .ct-bar .tr i.of { background: #8b949e55; }
      body.light .wa .ct-bar .tr i.of { background: #8c959f44; }
      .wa .ct-code .yk { color: #7ee787; }
      .wa .ct-code .ys { color: #a5d6ff; }
      .wa .ct-code .yd { color: #ff7b72; }
      body.light .wa .ct-code .yk { color: #116329; }
      body.light .wa .ct-code .ys { color: #0a3069; }
      body.light .wa .ct-code .yd { color: #cf222e; }
    `;
    // Basic YAML colouring: `---` markers, keys and quoted strings.
    const yaml = t => {
      if (t === "---") return h("span", { class: "yd" }, t);
      const m = /^(\s*)([\w-]+)(:)(.*)$/.exec(t);
      if (!m) return t;
      const v = m[4].trim();
      const val = !v ? "" : /^".*"$/.test(v) ? h("span", { class: "ys" }, v) : v;
      return [m[1], h("span", { class: "yk" }, m[2]), m[3], v ? " " : "", val];
    };
    // Real line numbers of examples/azure-devops-mcp.md; folded runs keep the count honest.
    const L = [
      [1, "---"], [2, 'name: "ADO Work Item Triage"'],
      [4, "on:", 1], [5, "  schedule: daily around 9:00", 1],
      [6, "tools:", 2], [7, "  azure-devops:", 2], [9, "    allowed: 7 tool names", 2, "fold"],
      [17, "permissions:", 2], [18, "  read: my-read-arm-connection", 2], [19, "  write: my-write-arm-connection", 2],
      [20, "safe-outputs:", 3], [21, "  update-work-item: max 10", 3, "fold"], [27, "  comment-on-work-item: max 10", 3, "fold"],
      [30, "---"], [31, "+ 15 lines of prompt", null, "fold"],
    ];
    const file = h("pre", { class: "ct-code", "aria-label": "Collapsed excerpt of examples/azure-devops-mcp.md, 45 lines" },
      h("div", { class: "fn" }, "examples/azure-devops-mcp.md · 45 lines"),
      ...L.map(([n, t, step, cls]) => k.at(step, h("div", { class: `ln ${cls || ""}` }, h("span", {}, String(n)), h("span", {}, yaml(t))))));
    const outs = h("div", { class: "ct-outs" },
      k.card({ tag: "when", title: "Daily, around 9:00", text: "A fuzzy schedule, not a cron line." }, 1),
      k.card({ tag: "what it may read", title: "Seven ADO tools, one read connection", text: "The write connection is named, never handed over." }, 2),
      k.card({ tag: "what it may propose", title: "At most 10 updates and 10 comments", text: "Proposals only; a later job applies them." }, 3));
    const body = h("div", { class: "ct-split" }, h("style", {}, css), file, outs);

    return k.slide({
      id: "what-is-ado-aw",
      group: "product",
      cls: "wa",
      kicker: ["What it is", "markdown → pipeline"],
      title: ["A 45-line agent file compiles to ", k.em("1,785"), " pipeline lines"],
      lede: "Authors review three blocks: when it runs, what it may read, what it may propose. The compiler writes everything else.",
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
      body,
      measured: {
        title: "What you write (bright) inside the pipeline it compiles to (track), in lines",
        source: "ado-aw v0.54.0 compile · examples/*.md · 2026-12-11 · mean of 5 runs",
        lw: 360,
        rows: [
          { label: "azure-devops-mcp", value: 45, of: 1785, text: "45 → 1,785 · 40×", pk: true },
          { label: "dogfood-failure-reporter", value: 51, of: 1667, text: "51 → 1,667 · 33×" },
          { label: "lean-verifier", value: 39, of: 1325, text: "39 → 1,325 · 34×" },
          { label: "sample-agent", value: 22, of: 1048, text: "22 → 1,048 · 48×" },
        ],
        peak: "The file you just read is that sliver: 45 lines became 1,785, forty times longer, in 98 ms.",
        release: "All four examples compile in 92–98 ms at 33–48×, so review happens on the short file, not the generated YAML.",
      },
      notes: "What: The work-item triage example collapsed to its three decisions, then a measured bar of what each bundled example compiles to.\nWhy: Reviewers judge a short declaration; the compiler, not a person, writes the long pipeline the same way every time.\nWhen: First product slide, before the three stages inside that pipeline.\nData: measured counts from factory-metrics.md; mechanism illustrative. Source: ado-aw v0.54.0 compile of examples/*.md, 2026-12-11, mean of 5 runs.",
    });
  },
});
