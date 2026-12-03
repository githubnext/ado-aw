import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, it } from "vitest";

import {
  startFakeMcpServer,
  type FakeServer,
} from "../src/mcp-probe/__tests__/fake-mcp-server.js";

// Runs the ncc-built bundle as a separate process, as the pipeline does, so
// a bundling regression (ESM output, a dependency ncc failed to inline) is
// caught here rather than in the first pipeline that runs it.
const bundle = resolve(dirname(fileURLToPath(import.meta.url)), "../mcp-probe.js");
const KEY = "smoke-mcpg-key-41b7";

function runBundle(env: Record<string, string>): Promise<{ code: number | null; stdout: string }> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(process.execPath, [bundle], {
      env: { PATH: process.env.PATH ?? "", ...env },
    });
    let stdout = "";
    child.stdout.on("data", (d: Buffer) => (stdout += d.toString()));
    child.stderr.on("data", (d: Buffer) => (stdout += d.toString()));
    child.on("error", reject);
    child.on("close", (code) => resolvePromise({ code, stdout }));
  });
}

let server: FakeServer | undefined;
afterEach(async () => {
  await server?.close();
  server = undefined;
});

describe.skipIf(!existsSync(bundle))("mcp-probe.js bundle", () => {
  const base = (gatewayUrl: string): Record<string, string> => ({
    MCPG_API_KEY: KEY,
    MCP_PROBE_MODE: "require",
    MCP_PROBE_GATEWAY_URL: gatewayUrl,
    MCP_PROBE_SERVERS: "safeoutputs",
    MCP_PROBE_REQUIRED_TOOLS: "noop missing-tool",
    MCP_PROBE_TIMEOUT_SECONDS: "0",
    MCP_PROBE_REQUEST_TIMEOUT_SECONDS: "5",
  });

  it("exits 0 and lists the tools when the backend is ready", async () => {
    server = await startFakeMcpServer({
      format: "sse",
      requireAuth: KEY,
      tools: { safeoutputs: ["safeoutputs___noop", "missing-tool"] },
    });
    const { code, stdout } = await runBundle(base(server.gatewayUrl));
    expect(stdout).toContain("✓ MCP backend 'safeoutputs' is ready on attempt 1: 2 tool(s)");
    expect(stdout).toContain("  - safeoutputs___noop");
    expect(code).toBe(0);
  });

  it("exits 1 when a required tool is missing", async () => {
    server = await startFakeMcpServer({ requireAuth: KEY, tools: { safeoutputs: ["noop"] } });
    const { code, stdout } = await runBundle({
      ...base(server.gatewayUrl),
      MCP_PROBE_FAILURE_VARIABLE: "PROBE_FAILED",
    });
    expect(stdout).toContain("missing required tool(s): missing-tool");
    expect(stdout).toContain("##vso[task.setvariable variable=PROBE_FAILED]true");
    expect(stdout).not.toContain(KEY);
    expect(code).toBe(1);
  });
});
