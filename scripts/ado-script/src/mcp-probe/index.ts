/**
 * mcp-probe — verify that MCP servers behind MCPG are actually serving tools.
 *
 * MCPG's `/health` endpoint reports healthy even when the gateway refused to
 * launch a backend (for example a mount-policy rejection of the SafeOutputs
 * stdio container), and an agent without safe-output tools otherwise
 * "succeeds" with zero proposals. This bundle performs the real MCP handshake
 * and `tools/list` through the gateway instead.
 *
 * Two modes (see `config.ts` for the full env contract):
 *
 * - `require` — the always-on, fail-closed SafeOutputs check. Retries for a
 *   bounded window while MCPG launches the backend, requires at least one tool
 *   plus every `MCP_PROBE_REQUIRED_TOOLS` entry, and exits 1 on failure. When
 *   `MCP_PROBE_FAILURE_VARIABLE` is set it is raised to `true` first, so a
 *   failure-only diagnostics step can dump the MCPG container state (this
 *   bundle deliberately does not need Docker).
 * - `warn` — the `--debug-pipeline` probe of every configured backend.
 *   Problems become warnings and the step always exits 0.
 *
 * `MCPG_API_KEY` is sent only as the `Authorization` header and is redacted
 * from every line this bundle prints.
 */

import { logError, logInfo, logWarning, setVar } from "../shared/vso-logger.js";
import { gatewayEndpoint, readConfig, serverUrl, type ProbeConfig } from "./config.js";
import {
  probeOnce,
  probeWithRetry,
  realClock,
  type AttemptResult,
  type Clock,
} from "./probe.js";

export type ProbeOnceFn = (
  url: URL,
  apiKey: string,
  requiredTools: readonly string[],
  requestTimeoutMs: number,
) => Promise<AttemptResult>;

export interface MainDeps {
  clock?: Clock;
  probe?: ProbeOnceFn;
  fetchHealth?: (url: URL) => Promise<string>;
}

const HEALTH_TIMEOUT_MS = 10_000;
const MAX_HEALTH_CHARS = 2000;

async function defaultFetchHealth(url: URL): Promise<string> {
  const res = await fetch(url, { signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS) });
  const body = (await res.text()).slice(0, MAX_HEALTH_CHARS);
  return `HTTP ${res.status} ${body}`;
}

function redactor(secret: string): (text: string) => string {
  if (secret.length === 0) return (text) => text;
  return (text) => text.split(secret).join("***");
}

function seconds(ms: number): string {
  return `${Math.round(ms / 1000)}s`;
}

async function run(config: ProbeConfig, deps: MainDeps): Promise<number> {
  const redact = redactor(config.apiKey);
  const info = (msg: string): void => logInfo(redact(msg));
  const warn = (msg: string): void => logWarning(redact(msg));
  const error = (msg: string): void => logError(redact(msg));
  const probe = deps.probe ?? probeOnce;
  const clock = deps.clock ?? realClock;
  const failing: string[] = [];

  for (const server of config.servers) {
    const url = serverUrl(config.gatewayUrl, server);
    info(`Probing MCP backend '${server}' through MCPG (${url.href})`);
    if (config.requiredTools.length > 0) {
      info(`Required tools: ${config.requiredTools.join(" ")}`);
    }
    const result = await probeWithRetry(
      () => probe(url, config.apiKey, config.requiredTools, config.requestTimeoutMs),
      config.timeoutMs,
      config.intervalMs,
      (attempt, err) => info(`Attempt ${attempt}: ${err}`),
      clock,
    );

    if (result.ok) {
      info(
        `✓ MCP backend '${server}' is ready on attempt ${result.attempts}: ${result.tools.length} tool(s)`,
      );
      for (const tool of result.tools) info(`  - ${tool}`);
      continue;
    }

    failing.push(server);
    if (config.mode === "require") {
      error(
        `MCP backend '${server}' is not available through MCPG after ${result.attempts} attempt(s) (${seconds(config.timeoutMs)}): ${result.error}. The agent would run without this backend's tools, so the job fails instead of silently producing no outputs.`,
      );
    } else {
      warn(`MCP backend '${server}' failed the readiness probe: ${result.error}`);
    }
    if (result.tools.length > 0) {
      info(`Advertised tools (${result.tools.length}):`);
      for (const tool of result.tools) info(`  - ${tool}`);
    }
  }

  if (config.mode === "warn") {
    const fetchHealth = deps.fetchHealth ?? defaultFetchHealth;
    const healthUrl = gatewayEndpoint(config.gatewayUrl, "health");
    try {
      info(`MCPG health after probes: ${await fetchHealth(healthUrl)}`);
    } catch (err) {
      info(`MCPG health after probes: unavailable (${err instanceof Error ? err.message : String(err)})`);
    }
    if (failing.length > 0) {
      warn(
        `${failing.length} MCP backend(s) failed the readiness probe (${failing.join(", ")}); check the log above`,
      );
    }
    return 0;
  }

  if (failing.length > 0) {
    if (config.failureVariable) setVar(config.failureVariable, "true");
    return 1;
  }
  return 0;
}

export async function main(
  env: NodeJS.ProcessEnv = process.env,
  deps: MainDeps = {},
): Promise<number> {
  // Fail closed unless the caller explicitly asked for the diagnostic mode.
  const warnOnly = env.MCP_PROBE_MODE === "warn";
  const redact = redactor(env.MCPG_API_KEY ?? "");
  let config: ProbeConfig;
  try {
    config = readConfig(env);
  } catch (err) {
    const msg = redact(
      `mcp-probe configuration error: ${err instanceof Error ? err.message : String(err)}`,
    );
    if (warnOnly) {
      logWarning(msg);
      return 0;
    }
    logError(msg);
    return 1;
  }
  try {
    return await run(config, deps);
  } catch (err) {
    const msg = redact(
      `mcp-probe failed unexpectedly: ${err instanceof Error ? err.message : String(err)}`,
    );
    if (warnOnly) {
      logWarning(msg);
      return 0;
    }
    logError(msg);
    if (config.failureVariable) setVar(config.failureVariable, "true");
    return 1;
  }
}

if (typeof process !== "undefined" && process.argv[1]?.endsWith("mcp-probe.js")) {
  void main().then(
    (code) => {
      process.exitCode = code;
    },
    () => {
      process.exitCode = process.env.MCP_PROBE_MODE === "warn" ? 0 : 1;
    },
  );
}
