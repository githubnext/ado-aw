/**
 * Env contract for the `mcp-probe` bundle.
 *
 * Every input is read from the step's `env:` block, which the compiler writes
 * explicitly; nothing is passed on argv. Malformed or contradictory input is a
 * configuration error: in `require` mode the probe must never degrade into a
 * check that passes by default.
 *
 * | Variable                             | Required | Meaning                                                   |
 * |--------------------------------------|----------|-----------------------------------------------------------|
 * | `MCPG_API_KEY`                       | yes      | MCPG gateway key, sent as the `Authorization` header (secret) |
 * | `MCP_PROBE_MODE`                     | yes      | `require` (fail closed) or `warn` (diagnostic only)       |
 * | `MCP_PROBE_GATEWAY_URL`              | yes      | MCPG base URL, e.g. `http://localhost:8080`               |
 * | `MCP_PROBE_SERVERS`                  | one of   | Whitespace-separated MCPG server names                    |
 * | `MCP_PROBE_SERVERS_FROM_CONFIG`      | one of   | Path to an MCP config JSON; probes every `mcpServers` key |
 * | `MCP_PROBE_REQUIRED_TOOLS`           | no       | Whitespace-separated tools every server must advertise    |
 * | `MCP_PROBE_TIMEOUT_SECONDS`          | no (60)  | Retry window per server; `0` means a single attempt       |
 * | `MCP_PROBE_INTERVAL_SECONDS`         | no (3)   | Pause between attempts                                    |
 * | `MCP_PROBE_REQUEST_TIMEOUT_SECONDS`  | no (30)  | Per-request timeout for `initialize` and `tools/list`     |
 * | `MCP_PROBE_FAILURE_VARIABLE`         | no       | Same-job variable set to `true` when a `require` probe fails |
 */

import { readFileSync } from "node:fs";

export type ProbeMode = "require" | "warn";

export interface ProbeConfig {
  mode: ProbeMode;
  gatewayUrl: URL;
  apiKey: string;
  servers: string[];
  requiredTools: string[];
  timeoutMs: number;
  intervalMs: number;
  requestTimeoutMs: number;
  failureVariable?: string;
}

export class ConfigError extends Error {}

const NAME_RE = /^[A-Za-z0-9][A-Za-z0-9_.-]*$/;
const VARIABLE_RE = /^[A-Za-z_][A-Za-z0-9_.]*$/;

function words(raw: string | undefined): string[] {
  return (raw ?? "").split(/\s+/).filter((w) => w.length > 0);
}

function names(raw: string | undefined, what: string): string[] {
  const out = words(raw);
  for (const n of out) {
    if (!NAME_RE.test(n)) {
      throw new ConfigError(`${what} contains an invalid name: '${n}'`);
    }
  }
  return out;
}

function seconds(
  env: NodeJS.ProcessEnv,
  key: string,
  fallback: number,
  { allowZero }: { allowZero: boolean },
): number {
  const raw = env[key];
  if (raw === undefined || raw.trim() === "") return fallback * 1000;
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    throw new ConfigError(`${key} must be a whole number of seconds, got '${raw}'`);
  }
  const value = Number(trimmed);
  if (!allowZero && value === 0) {
    throw new ConfigError(`${key} must be greater than zero`);
  }
  if (value > 3600) {
    throw new ConfigError(`${key} must be at most 3600 seconds, got ${value}`);
  }
  return value * 1000;
}

/** Read server names from the `mcpServers` keys of an MCP client config. */
export function serversFromConfigFile(path: string): string[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(path, "utf8"));
  } catch (err) {
    throw new ConfigError(
      `cannot read MCP config '${path}': ${err instanceof Error ? err.message : String(err)}`,
    );
  }
  const servers =
    parsed !== null && typeof parsed === "object"
      ? (parsed as { mcpServers?: unknown }).mcpServers
      : undefined;
  if (servers === null || typeof servers !== "object" || Array.isArray(servers)) {
    throw new ConfigError(`MCP config '${path}' has no 'mcpServers' object`);
  }
  return names(Object.keys(servers).join(" "), `MCP config '${path}'`);
}

export function readConfig(env: NodeJS.ProcessEnv): ProbeConfig {
  const apiKey = env.MCPG_API_KEY ?? "";
  if (apiKey.trim() === "") {
    throw new ConfigError("MCPG_API_KEY is not set");
  }

  const mode = env.MCP_PROBE_MODE;
  if (mode !== "require" && mode !== "warn") {
    throw new ConfigError(
      `MCP_PROBE_MODE must be 'require' or 'warn', got '${mode ?? ""}'`,
    );
  }

  const rawUrl = env.MCP_PROBE_GATEWAY_URL ?? "";
  let gatewayUrl: URL;
  try {
    gatewayUrl = new URL(rawUrl);
  } catch {
    throw new ConfigError(`MCP_PROBE_GATEWAY_URL is not a valid URL: '${rawUrl}'`);
  }
  if (gatewayUrl.protocol !== "http:" && gatewayUrl.protocol !== "https:") {
    throw new ConfigError(`MCP_PROBE_GATEWAY_URL must be http(s), got '${rawUrl}'`);
  }
  if (gatewayUrl.username !== "" || gatewayUrl.password !== "") {
    throw new ConfigError("MCP_PROBE_GATEWAY_URL must not embed credentials");
  }

  const listed = env.MCP_PROBE_SERVERS;
  const fromConfig = env.MCP_PROBE_SERVERS_FROM_CONFIG;
  const hasListed = listed !== undefined && listed.trim() !== "";
  const hasConfig = fromConfig !== undefined && fromConfig.trim() !== "";
  if (hasListed === hasConfig) {
    throw new ConfigError(
      "set exactly one of MCP_PROBE_SERVERS or MCP_PROBE_SERVERS_FROM_CONFIG",
    );
  }
  const servers = hasListed
    ? names(listed, "MCP_PROBE_SERVERS")
    : serversFromConfigFile((fromConfig ?? "").trim());
  if (servers.length === 0) {
    throw new ConfigError("no MCP servers to probe");
  }

  const failureVariable = env.MCP_PROBE_FAILURE_VARIABLE?.trim() || undefined;
  if (failureVariable !== undefined && !VARIABLE_RE.test(failureVariable)) {
    throw new ConfigError(
      `MCP_PROBE_FAILURE_VARIABLE is not a valid variable name: '${failureVariable}'`,
    );
  }

  return {
    mode,
    gatewayUrl,
    apiKey,
    servers,
    requiredTools: names(env.MCP_PROBE_REQUIRED_TOOLS, "MCP_PROBE_REQUIRED_TOOLS"),
    timeoutMs: seconds(env, "MCP_PROBE_TIMEOUT_SECONDS", 60, { allowZero: true }),
    intervalMs: seconds(env, "MCP_PROBE_INTERVAL_SECONDS", 3, { allowZero: false }),
    requestTimeoutMs: seconds(env, "MCP_PROBE_REQUEST_TIMEOUT_SECONDS", 30, {
      allowZero: false,
    }),
    failureVariable,
  };
}

/** Resolve `path` under the gateway URL, preserving any base path on it. */
export function gatewayEndpoint(gatewayUrl: URL, path: string): URL {
  const base = gatewayUrl.href.endsWith("/") ? gatewayUrl.href : `${gatewayUrl.href}/`;
  return new URL(path, base);
}

/** `<gateway>/mcp/<server>`. */
export function serverUrl(gatewayUrl: URL, server: string): URL {
  return gatewayEndpoint(gatewayUrl, `mcp/${encodeURIComponent(server)}`);
}
