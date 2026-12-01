/**
 * One MCP readiness probe against a server behind MCPG, plus the bounded
 * retry loop around it.
 *
 * The probe uses the official MCP TypeScript SDK client, so the handshake
 * (`initialize` → `notifications/initialized` → `tools/list`), protocol
 * version negotiation, `Mcp-Session-Id` propagation and both response shapes
 * (`application/json` and `text/event-stream`) follow the spec rather than a
 * hand-maintained subset of it.
 */

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import {
  StreamableHTTPClientTransport,
  StreamableHTTPError,
} from "@modelcontextprotocol/sdk/client/streamableHttp.js";

export type AttemptResult =
  | { ok: true; tools: string[] }
  | { ok: false; error: string; tools: string[] };

/** Upper bound on `tools/list` pages, so a server that keeps returning a
 *  cursor cannot hold the probe forever. */
const MAX_TOOL_PAGES = 50;
const MAX_ERROR_CHARS = 300;

/**
 * True when `advertised` is `tool` itself or `tool` behind a gateway prefix
 * (`<prefix>___<tool>`, with a non-empty prefix).
 */
export function matchesTool(advertised: string, tool: string): boolean {
  if (advertised === tool) return true;
  const suffix = `___${tool}`;
  return advertised.length > suffix.length && advertised.endsWith(suffix);
}

export function missingTools(advertised: readonly string[], required: readonly string[]): string[] {
  return required.filter((tool) => !advertised.some((name) => matchesTool(name, tool)));
}

function oneLine(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > MAX_ERROR_CHARS ? `${flat.slice(0, MAX_ERROR_CHARS)}…` : flat;
}

/** Human-readable, single-line description of an SDK / fetch failure. */
export function describeError(err: unknown): string {
  if (err instanceof StreamableHTTPError) {
    // `code` is the HTTP status for request failures.
    const status = typeof err.code === "number" && err.code > 0 ? `HTTP ${err.code}: ` : "";
    return oneLine(`${status}${err.message}`);
  }
  if (err instanceof Error) {
    const cause = (err as { cause?: unknown }).cause;
    const code =
      cause !== null && typeof cause === "object" && "code" in cause
        ? String((cause as { code: unknown }).code)
        : undefined;
    return oneLine(code ? `${err.message} (${code})` : err.message);
  }
  return oneLine(String(err));
}

/**
 * Run the MCP handshake and `tools/list` once. Never throws: every failure is
 * returned as `{ ok: false, error }` so the caller decides whether to retry.
 */
export async function probeOnce(
  url: URL,
  apiKey: string,
  requiredTools: readonly string[],
  requestTimeoutMs: number,
): Promise<AttemptResult> {
  const transport = new StreamableHTTPClientTransport(url, {
    requestInit: { headers: { Authorization: apiKey } },
    // A probe must not linger reconnecting a dropped stream; the caller's
    // retry loop owns every retry.
    reconnectionOptions: {
      maxRetries: 0,
      initialReconnectionDelay: 1000,
      maxReconnectionDelay: 1000,
      reconnectionDelayGrowFactor: 1,
    },
  });
  const client = new Client({ name: "ado-aw-mcp-probe", version: "1.0.0" });
  const tools: string[] = [];
  try {
    try {
      await client.connect(transport, { timeout: requestTimeoutMs });
    } catch (err) {
      return { ok: false, error: `initialize failed: ${describeError(err)}`, tools };
    }
    if (!transport.sessionId) {
      return {
        ok: false,
        error: "initialize did not return an Mcp-Session-Id header",
        tools,
      };
    }

    let cursor: string | undefined;
    for (let page = 0; page < MAX_TOOL_PAGES; page++) {
      try {
        const result = await client.listTools(cursor ? { cursor } : undefined, {
          timeout: requestTimeoutMs,
        });
        tools.push(...result.tools.map((t) => t.name));
        cursor = result.nextCursor;
      } catch (err) {
        return { ok: false, error: `tools/list failed: ${describeError(err)}`, tools };
      }
      if (!cursor) break;
    }

    if (tools.length === 0) {
      return { ok: false, error: "tools/list returned no tools", tools };
    }
    const missing = missingTools(tools, requiredTools);
    if (missing.length > 0) {
      return {
        ok: false,
        error: `tools/list is missing required tool(s): ${missing.join(" ")}`,
        tools,
      };
    }
    return { ok: true, tools };
  } finally {
    await client.close().catch(() => undefined);
  }
}

export interface Clock {
  now(): number;
  sleep(ms: number): Promise<void>;
}

export const realClock: Clock = {
  now: () => Date.now(),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
};

export interface RetryResult {
  ok: boolean;
  attempts: number;
  tools: string[];
  /** The last attempt's error; empty when `ok`. */
  error: string;
}

export type ProbeFn = () => Promise<AttemptResult>;

/**
 * Retry `probe` until it succeeds or `timeoutMs` has elapsed, pausing
 * `intervalMs` between attempts. Always makes at least one attempt, and never
 * sleeps past the deadline.
 */
export async function probeWithRetry(
  probe: ProbeFn,
  timeoutMs: number,
  intervalMs: number,
  onAttemptFailed: (attempt: number, error: string) => void,
  clock: Clock = realClock,
): Promise<RetryResult> {
  const deadline = clock.now() + timeoutMs;
  let attempts = 0;
  for (;;) {
    attempts++;
    const result = await probe();
    if (result.ok) {
      return { ok: true, attempts, tools: result.tools, error: "" };
    }
    onAttemptFailed(attempts, result.error);
    const remaining = deadline - clock.now();
    if (remaining <= 0) {
      return { ok: false, attempts, tools: result.tools, error: result.error };
    }
    await clock.sleep(Math.min(intervalMs, remaining));
  }
}
