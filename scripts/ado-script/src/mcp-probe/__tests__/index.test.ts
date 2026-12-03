import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { main } from "../index.js";
import { matchesTool, missingTools, probeOnce, probeWithRetry, type Clock } from "../probe.js";
import { startFakeMcpServer, unusedPort, type FakeServer } from "./fake-mcp-server.js";

const KEY = "mcpg-key-7c1f0d2e9b";
const ALWAYS_ON = "noop missing-data missing-tool report-incomplete";
const SAFE_OUTPUT_TOOLS = ["noop", "missing-data", "missing-tool", "report-incomplete", "create-work-item"];

/** Virtual clock: `sleep` advances time instantly, so retry windows cost nothing. */
function fakeClock(): Clock & { sleeps: number[] } {
  let t = 0;
  const sleeps: number[] = [];
  return {
    sleeps,
    now: () => t,
    sleep: async (ms) => {
      sleeps.push(ms);
      t += ms;
    },
  };
}

let stdout: string[];
let servers: FakeServer[];

beforeEach(() => {
  stdout = [];
  servers = [];
  vi.spyOn(process.stdout, "write").mockImplementation((chunk: string | Uint8Array) => {
    stdout.push(String(chunk));
    return true;
  });
});

afterEach(async () => {
  vi.restoreAllMocks();
  await Promise.all(servers.map((s) => s.close()));
});

async function fake(opts: Parameters<typeof startFakeMcpServer>[0]): Promise<FakeServer> {
  const s = await startFakeMcpServer({ requireAuth: KEY, ...opts });
  servers.push(s);
  return s;
}

function requireEnv(gatewayUrl: string, extra: Record<string, string> = {}): NodeJS.ProcessEnv {
  return {
    MCPG_API_KEY: KEY,
    MCP_PROBE_MODE: "require",
    MCP_PROBE_GATEWAY_URL: gatewayUrl,
    MCP_PROBE_SERVERS: "safeoutputs",
    MCP_PROBE_REQUIRED_TOOLS: ALWAYS_ON,
    MCP_PROBE_TIMEOUT_SECONDS: "60",
    MCP_PROBE_INTERVAL_SECONDS: "3",
    MCP_PROBE_REQUEST_TIMEOUT_SECONDS: "5",
    MCP_PROBE_FAILURE_VARIABLE: "ADO_AW_SAFEOUTPUTS_PROBE_FAILED",
    ...extra,
  };
}

const output = (): string => stdout.join("");

describe("tool matching", () => {
  it("accepts exact and gateway-prefixed names only", () => {
    expect(matchesTool("noop", "noop")).toBe(true);
    expect(matchesTool("safeoutputs___noop", "noop")).toBe(true);
    expect(matchesTool("___noop", "noop")).toBe(false);
    expect(matchesTool("noop2", "noop")).toBe(false);
    expect(matchesTool("xnoop", "noop")).toBe(false);
    expect(missingTools(["a___noop", "missing-tool"], ["noop", "missing-tool", "missing-data"])).toEqual([
      "missing-data",
    ]);
  });
});

describe("probeOnce over real HTTP", () => {
  it.each(["json", "sse"] as const)("succeeds over %s responses", async (format) => {
    const s = await fake({ format, tools: { safeoutputs: SAFE_OUTPUT_TOOLS } });
    const r = await probeOnce(new URL(`${s.gatewayUrl}/mcp/safeoutputs`), KEY, ALWAYS_ON.split(" "), 5000);
    expect(r).toEqual({ ok: true, tools: SAFE_OUTPUT_TOOLS });
    expect(s.requests.map((q) => q.method)).toEqual([
      "initialize",
      "notifications/initialized",
      "tools/list",
    ]);
  });

  it("follows tools/list pagination", async () => {
    const s = await fake({ tools: { safeoutputs: SAFE_OUTPUT_TOOLS }, pageSize: 2 });
    const r = await probeOnce(new URL(`${s.gatewayUrl}/mcp/safeoutputs`), KEY, ALWAYS_ON.split(" "), 5000);
    expect(r).toEqual({ ok: true, tools: SAFE_OUTPUT_TOOLS });
    expect(s.requests.filter((q) => q.method === "tools/list")).toHaveLength(3);
  });

  it("rejects a response without an Mcp-Session-Id", async () => {
    const s = await fake({ omitSessionId: true, tools: { safeoutputs: SAFE_OUTPUT_TOOLS } });
    const r = await probeOnce(new URL(`${s.gatewayUrl}/mcp/safeoutputs`), KEY, [], 5000);
    expect(r).toMatchObject({ ok: false, error: "initialize did not return an Mcp-Session-Id header" });
  });

  it("reports a non-2xx initialize with its status", async () => {
    const s = await fake({ failInitializeTimes: 1, failStatus: 503 });
    const r = await probeOnce(new URL(`${s.gatewayUrl}/mcp/safeoutputs`), KEY, [], 5000);
    expect(r.ok).toBe(false);
    expect(r.ok ? "" : r.error).toMatch(/^initialize failed: HTTP 503: .*backend starting/);
  });

  it("reports a non-2xx tools/list with its status", async () => {
    const s = await fake({ toolsListStatus: 500 });
    const r = await probeOnce(new URL(`${s.gatewayUrl}/mcp/safeoutputs`), KEY, [], 5000);
    expect(r.ok ? "" : r.error).toMatch(/^tools\/list failed: HTTP 500: .*tools unavailable/);
  });

  it("reports an unreachable gateway", async () => {
    const port = await unusedPort();
    const r = await probeOnce(new URL(`http://127.0.0.1:${port}/mcp/safeoutputs`), KEY, [], 5000);
    expect(r.ok ? "" : r.error).toMatch(/^initialize failed: .*ECONNREFUSED/);
  });
});

describe("probeWithRetry", () => {
  it("retries until the probe succeeds", async () => {
    const clock = fakeClock();
    let calls = 0;
    const failures: string[] = [];
    const r = await probeWithRetry(
      async () => (++calls < 3 ? { ok: false, error: `e${calls}`, tools: [] } : { ok: true, tools: ["noop"] }),
      60_000,
      3_000,
      (n, e) => failures.push(`${n}:${e}`),
      clock,
    );
    expect(r).toEqual({ ok: true, attempts: 3, tools: ["noop"], error: "" });
    expect(failures).toEqual(["1:e1", "2:e2"]);
    expect(clock.sleeps).toEqual([3_000, 3_000]);
  });

  it("stops at the deadline without sleeping past it", async () => {
    const clock = fakeClock();
    const r = await probeWithRetry(
      async () => ({ ok: false, error: "down", tools: [] }),
      7_000,
      3_000,
      () => undefined,
      clock,
    );
    expect(r).toMatchObject({ ok: false, attempts: 4, error: "down" });
    expect(clock.sleeps).toEqual([3_000, 3_000, 1_000]);
  });

  it("makes exactly one attempt with a zero window", async () => {
    const clock = fakeClock();
    const r = await probeWithRetry(async () => ({ ok: false, error: "x", tools: [] }), 0, 3_000, () => undefined, clock);
    expect(r.attempts).toBe(1);
    expect(clock.sleeps).toEqual([]);
  });
});

describe("main — require mode (fail closed)", () => {
  it("prints the tool list and exits 0 when the backend is ready", async () => {
    const s = await fake({ format: "sse", tools: { safeoutputs: SAFE_OUTPUT_TOOLS } });
    const code = await main(requireEnv(s.gatewayUrl), { clock: fakeClock() });
    expect(code).toBe(0);
    const out = output();
    expect(out).toContain("✓ MCP backend 'safeoutputs' is ready on attempt 1: 5 tool(s)");
    for (const tool of SAFE_OUTPUT_TOOLS) expect(out).toContain(`  - ${tool}\n`);
    expect(out).not.toContain("##vso[task.logissue");
    expect(out).not.toContain("ADO_AW_SAFEOUTPUTS_PROBE_FAILED");
  });

  it("accepts gateway-prefixed tool names", async () => {
    const prefixed = SAFE_OUTPUT_TOOLS.map((t) => `safeoutputs___${t}`);
    const s = await fake({ tools: { safeoutputs: prefixed } });
    expect(await main(requireEnv(s.gatewayUrl), { clock: fakeClock() })).toBe(0);
    expect(output()).toContain("  - safeoutputs___noop\n");
  });

  it("succeeds once the backend becomes ready after N attempts", async () => {
    const s = await fake({ failInitializeTimes: 4, tools: { safeoutputs: SAFE_OUTPUT_TOOLS } });
    const clock = fakeClock();
    expect(await main(requireEnv(s.gatewayUrl), { clock })).toBe(0);
    const out = output();
    expect(out).toContain("Attempt 1: initialize failed: HTTP 502");
    expect(out).toContain("Attempt 4: initialize failed: HTTP 502");
    expect(out).toContain("is ready on attempt 5: 5 tool(s)");
    expect(clock.sleeps).toEqual([3_000, 3_000, 3_000, 3_000]);
  });

  it("fails with an error and the failure variable when a required tool is missing", async () => {
    const s = await fake({ tools: { safeoutputs: ["noop", "missing-data", "create-work-item"] } });
    const code = await main(requireEnv(s.gatewayUrl), { clock: fakeClock() });
    expect(code).toBe(1);
    const out = output();
    expect(out).toMatch(
      /##vso\[task\.logissue type=error;\]MCP backend 'safeoutputs' is not available through MCPG after 21 attempt\(s\) \(60s\): tools\/list is missing required tool\(s\): missing-tool report-incomplete\./,
    );
    expect(out).toContain("Advertised tools (3):");
    expect(out).toContain("##vso[task.setvariable variable=ADO_AW_SAFEOUTPUTS_PROBE_FAILED]true");
  });

  it("fails when the backend advertises no tools", async () => {
    const s = await fake({ tools: { safeoutputs: [] } });
    expect(await main(requireEnv(s.gatewayUrl), { clock: fakeClock() })).toBe(1);
    expect(output()).toContain("tools/list returned no tools");
  });

  it("fails when initialize returns no session id", async () => {
    const s = await fake({ omitSessionId: true, tools: { safeoutputs: SAFE_OUTPUT_TOOLS } });
    expect(await main(requireEnv(s.gatewayUrl), { clock: fakeClock() })).toBe(1);
    expect(output()).toContain("initialize did not return an Mcp-Session-Id header");
  });

  it("times out with exit 1 when the backend never becomes ready", async () => {
    const s = await fake({ failInitializeTimes: Number.MAX_SAFE_INTEGER });
    const clock = fakeClock();
    expect(await main(requireEnv(s.gatewayUrl), { clock })).toBe(1);
    const out = output();
    expect(out).toContain("Attempt 21: initialize failed: HTTP 502");
    expect(out).not.toContain("Attempt 22");
    expect(out).toMatch(
      /type=error;\]MCP backend 'safeoutputs' is not available through MCPG after 21 attempt\(s\) \(60s\): initialize failed: HTTP 502/,
    );
    expect(clock.sleeps.reduce((a, b) => a + b, 0)).toBe(60_000);
  });

  it("sends the key only as the Authorization header and never logs it", async () => {
    const s = await fake({
      tools: { safeoutputs: SAFE_OUTPUT_TOOLS },
      failInitializeTimes: 2,
      echoAuthInErrors: true,
    });
    expect(await main(requireEnv(s.gatewayUrl), { clock: fakeClock() })).toBe(0);
    expect(s.authHeaders.length).toBeGreaterThan(0);
    expect(new Set(s.authHeaders)).toEqual(new Set([KEY]));
    expect(output()).toContain("backend starting (***)");
    expect(output()).not.toContain(KEY);
  });

  it("does not leak the key when the server rejects it", async () => {
    const s = await fake({ requireAuth: "the-right-key", echoAuthInErrors: true });
    expect(
      await main(requireEnv(s.gatewayUrl, { MCP_PROBE_TIMEOUT_SECONDS: "0" }), { clock: fakeClock() }),
    ).toBe(1);
    expect(output()).toContain("HTTP 401");
    expect(output()).not.toContain(KEY);
  });

  it.each([
    ["MCPG_API_KEY", ""],
    ["MCP_PROBE_MODE", "enforce"],
    ["MCP_PROBE_GATEWAY_URL", "file:///etc/passwd"],
    ["MCP_PROBE_SERVERS", "safe outputs;rm"],
    ["MCP_PROBE_TIMEOUT_SECONDS", "-1"],
    ["MCP_PROBE_INTERVAL_SECONDS", "0"],
  ])("fails closed on invalid %s", async (key, value) => {
    const code = await main(requireEnv("http://127.0.0.1:1", { [key]: value }));
    expect(code).toBe(1);
    expect(output()).toContain("##vso[task.logissue type=error;]mcp-probe configuration error");
  });
});

describe("main — warn mode (debug probe of every backend)", () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "mcp-probe-"));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  function warnEnv(gatewayUrl: string, servers: string[]): NodeJS.ProcessEnv {
    const config = join(dir, "mcp-config.json");
    writeFileSync(
      config,
      JSON.stringify({ mcpServers: Object.fromEntries(servers.map((n) => [n, { type: "http" }])) }),
    );
    return {
      MCPG_API_KEY: KEY,
      MCP_PROBE_MODE: "warn",
      MCP_PROBE_GATEWAY_URL: gatewayUrl,
      MCP_PROBE_SERVERS_FROM_CONFIG: config,
      MCP_PROBE_TIMEOUT_SECONDS: "0",
    };
  }

  it("warns (exit 0) about a backend that lists zero tools and reports healthy ones", async () => {
    const s = await fake({ tools: { safeoutputs: SAFE_OUTPUT_TOOLS, empty: [] } });
    const health = vi.fn(async (u: URL) => `HTTP 200 {"url":"${u.pathname}"}`);
    const code = await main(warnEnv(s.gatewayUrl, ["safeoutputs", "empty"]), {
      clock: fakeClock(),
      fetchHealth: health,
    });
    expect(code).toBe(0);
    const out = output();
    expect(out).toContain("✓ MCP backend 'safeoutputs' is ready on attempt 1: 5 tool(s)");
    expect(out).toContain(
      "##vso[task.logissue type=warning;]MCP backend 'empty' failed the readiness probe: tools/list returned no tools",
    );
    expect(out).toContain("1 MCP backend(s) failed the readiness probe (empty)");
    expect(out).toContain('MCPG health after probes: HTTP 200 {"url":"/health"}');
    expect(out).not.toContain("type=error");
  });

  it("never fails the job, even when the gateway is down or misconfigured", async () => {
    const port = await unusedPort();
    expect(
      await main(warnEnv(`http://127.0.0.1:${port}`, ["safeoutputs"]), {
        fetchHealth: async () => {
          throw new Error("connect ECONNREFUSED");
        },
      }),
    ).toBe(0);
    expect(output()).toContain("type=warning;]MCP backend 'safeoutputs' failed the readiness probe");
    expect(output()).toContain("MCPG health after probes: unavailable (connect ECONNREFUSED)");

    stdout.length = 0;
    expect(await main({ ...warnEnv("http://127.0.0.1:1", []), MCP_PROBE_SERVERS_FROM_CONFIG: join(dir, "missing.json") })).toBe(0);
    expect(output()).toContain("type=warning;]mcp-probe configuration error: cannot read MCP config");
  });
});
