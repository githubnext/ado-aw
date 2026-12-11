// The raw token stops at the proxy (ILLUSTRATIVE)
window.CracktroDeck.slide({
  id: "credential-boundary",
  build: (k) => {

    return k.slide({
      id: "credential-boundary",
      group: "product",
      kicker: ["Isolation","ado-proxy"],
      title: ["The raw token ", k.em("stops"), " at the proxy"],
      lede: "Stage 1 reaches Azure DevOps through a trusted ado-proxy that holds the read token; the agent sees only allowed responses.",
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
      body: k.boundary({"wall":50,"zones":[{"sub":"AWF sandbox","title":"Agent","list":["MCP tools","wrapped az CLI","no raw token"]},{"sub":"trusted sidecar","title":"ado-proxy","list":["SC_READ_TOKEN over stdin","deny-by-default catalog","scoped read policy"]},{"sub":"Stage 3 only","title":"Executor","list":["SC_WRITE_TOKEN","applies safe outputs","never runs a model"]}],"packets":[{"label":"GET work item ✓"},{"label":"raw token ✕","bad":true}]}),
      notes: "What: Show the request packet crossing and the token packet bouncing off the wall.\nWhy: Credential isolation is what lets the agent read without being able to exfiltrate the token.\nWhen: Third product slide.",
    });
  },
});
