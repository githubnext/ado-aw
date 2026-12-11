// 0 of 6 write-token references reach a job that runs a model
// Mechanism (the proxy wall and travelling packets) is illustrative; the bar panel is measured
// (.github/cracktro/refresh/factory-metrics.md, ado-aw v0.54.0 compile · examples/azure-devops-mcp.md · 2026-12-11).
window.CracktroDeck.slide({
  id: "credential-boundary",
  build: (k) => {
    const { h } = window.CracktroDeck;
    const css = `
      .cb .ct-bnd { max-width: 1320px; margin: 0 auto; }
      .cb .ct-zone ul { font-size: 24px; }
      .cb .ct-zone:first-child h3::after { content: " · runs a model"; font: 500 20px/1 var(--mono); color: var(--muted); }
    `;
    const body = h("div", { style: "width: 100%" }, h("style", {}, css),
      k.boundary({
        wall: 50,
        zones: [
          { sub: "AWF sandbox", title: "Agent", list: ["MCP tools and a wrapped az", "receives responses only"] },
          { sub: "trusted sidecar", title: "ado-proxy", list: ["SC_READ_TOKEN over stdin", "deny-by-default read catalog"] },
        ],
        packets: [{ label: "GET work item ✓" }, { label: "raw token ✕", bad: true }],
      }));

    return k.slide({
      id: "credential-boundary",
      group: "product",
      cls: "cb",
      kicker: ["Credential isolation", "ado-proxy · SC_READ_TOKEN · SC_WRITE_TOKEN"],
      title: [k.em("0"), " of 6 write-token references reach a job that runs a model"],
      lede: "The agent asks a trusted proxy for Azure DevOps data; the proxy holds the read token and answers only catalogued requests.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "markdown",
        "title": "Connection roles",
        "file": "README.md",
        "lines": [
          "#### Connection Roles",
          "",
          "| | Read Connection | Write Connection |",
          "|---|---|---|",
          "| **Used by** | Trusted Stage 1 `ado-proxy` process | Stage 3 safe outputs executor |",
          "| **Purpose** | Authenticate catalogued ADO reads from MCP tools and wrapped `az` | Create PRs, work items, link artifacts |",
          "| **Exposed to agent?** | Raw token: no; scoped read tools: yes | No |",
          "| **Token variable** | `SC_READ_TOKEN` | `SC_WRITE_TOKEN` |",
          "| **Front matter field** | `permissions.read` | `permissions.write` |",
          "",
          "The raw Stage 1 token is delivered only to `ado-proxy` over stdin — never to",
          "the Agent, MCPG, Azure DevOps MCP container, or wrapped `az`. The proxy",
          "enforces a deny-by-default read catalog and organization-relative scope tree",
          "before attaching the bearer. Operators must still configure the identity as",
          "least-privileged: the proxy constrains the agent path, while Azure DevOps",
          "remains the upstream authorization boundary. Writes belong in Stage 3",
          "(`SafeOutputs`) after threat analysis."
        ],
        "first": 184,
        "mark": [
          188,
          190,
          194
        ],
        "note": "The raw Stage 1 token is delivered only to ado-proxy over stdin.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/README.md?plain=1#L184-L200"
      })
      ],
      body,
      measured: {
        title: "SC_WRITE_TOKEN references per job, compiled azure-devops-mcp pipeline",
        source: "ado-aw v0.54.0 compile · examples/azure-devops-mcp.md · 2026-12-11",
        lw: 420,
        rows: [
          { label: "Agent · runs a model", value: 0, text: "0", pk: true },
          { label: "Detection · runs a model", value: 0, text: "0", pk: true },
          { label: "SafeOutputs · no model", value: 3, text: "3 refs" },
          { label: "Conclusion · no model", value: 3, text: "3 refs" },
        ],
        peak: "All 6 write-token references sit in the two jobs with no model; the two that run one hold 0.",
        release: "Even the read token reaches 1 of the Agent job's 35 steps, the ado-proxy start, and the copilot step gets none: the agent gets answers, never a token.",
      },
      notes: "What: The agent and ado-proxy split by a wall; a request crosses, the raw token bounces. Then a measured count of where the write token appears in a real compiled pipeline.\nWhy: Credential isolation is what lets the agent read Azure DevOps without being able to leak or misuse a token; the compiled YAML proves it by construction, not by promise.\nWhen: Third product slide, after the three stages and before the authoring lifecycle.\nData: measured counts from factory-metrics.md; mechanism illustrative. Source: ado-aw v0.54.0 compile of examples/azure-devops-mcp.md, 2026-12-11; references counted per job in the generated lock file. Limit: one example pipeline; Azure DevOps itself remains the upstream authorization boundary.",
    });
  },
});
