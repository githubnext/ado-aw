/**
 * Minimal Streamable-HTTP MCP server for exercising the probe over real HTTP.
 * Implements just enough of the protocol (initialize, the initialized
 * notification, tools/list with optional pagination, GET → 405, DELETE) and
 * lets each test inject the failure it needs.
 */

import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";

export interface FakeServerOptions {
  /** Tool names returned by tools/list, per server name. */
  tools?: Record<string, string[]>;
  /** Response encoding for JSON-RPC results. */
  format?: "json" | "sse";
  /** Omit the Mcp-Session-Id header on initialize. */
  omitSessionId?: boolean;
  /** Fail this many initialize requests (per server) before answering. */
  failInitializeTimes?: number;
  /** Status code used for injected initialize failures. */
  failStatus?: number;
  /** Fixed status for every tools/list request. */
  toolsListStatus?: number;
  /** Required Authorization header; anything else gets 401. */
  requireAuth?: string;
  /** Echo the received Authorization header in error bodies. */
  echoAuthInErrors?: boolean;
  /** Split tools/list across pages of this size. */
  pageSize?: number;
}

export interface FakeServer {
  gatewayUrl: string;
  authHeaders: string[];
  requests: Array<{ server: string; method: string }>;
  close(): Promise<void>;
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = "";
    req.setEncoding("utf8");
    req.on("data", (chunk: string) => (data += chunk));
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

function send(
  res: ServerResponse,
  format: "json" | "sse",
  message: unknown,
  headers: Record<string, string> = {},
): void {
  const body = JSON.stringify(message);
  if (format === "sse") {
    res.writeHead(200, { ...headers, "Content-Type": "text/event-stream" });
    res.end(`event: message\ndata: ${body}\n\n`);
  } else {
    res.writeHead(200, { ...headers, "Content-Type": "application/json" });
    res.end(body);
  }
}

export async function startFakeMcpServer(opts: FakeServerOptions = {}): Promise<FakeServer> {
  const format = opts.format ?? "json";
  const initFailures = new Map<string, number>();
  const authHeaders: string[] = [];
  const requests: FakeServer["requests"] = [];
  let sessionCounter = 0;

  const server = createServer((req, res) => {
    void (async () => {
      const match = /^\/mcp\/([^/?]+)/.exec(req.url ?? "");
      if (!match) {
        res.writeHead(404).end("not found");
        return;
      }
      const name = decodeURIComponent(match[1] ?? "");
      const auth = req.headers.authorization ?? "";
      authHeaders.push(auth);
      if (opts.requireAuth !== undefined && auth !== opts.requireAuth) {
        res.writeHead(401, { "Content-Type": "text/plain" });
        res.end(opts.echoAuthInErrors ? `unauthorized: ${auth}` : "unauthorized");
        return;
      }
      if (req.method === "GET") {
        res.writeHead(405).end();
        return;
      }
      if (req.method === "DELETE") {
        res.writeHead(200).end();
        return;
      }
      const msg = JSON.parse(await readBody(req)) as {
        id?: number;
        method: string;
        params?: { protocolVersion?: string; cursor?: string };
      };
      requests.push({ server: name, method: msg.method });

      if (msg.method === "initialize") {
        const failed = initFailures.get(name) ?? 0;
        if (failed < (opts.failInitializeTimes ?? 0)) {
          initFailures.set(name, failed + 1);
          res.writeHead(opts.failStatus ?? 502, { "Content-Type": "text/plain" });
          res.end(opts.echoAuthInErrors ? `backend starting (${auth})` : "backend starting");
          return;
        }
        const headers: Record<string, string> = {};
        if (!opts.omitSessionId) headers["Mcp-Session-Id"] = `session-${++sessionCounter}`;
        send(
          res,
          format,
          {
            jsonrpc: "2.0",
            id: msg.id,
            result: {
              protocolVersion: msg.params?.protocolVersion ?? "2025-03-26",
              capabilities: { tools: {} },
              serverInfo: { name: `fake-${name}`, version: "1.0.0" },
            },
          },
          headers,
        );
        return;
      }
      if (msg.method === "notifications/initialized") {
        res.writeHead(202).end();
        return;
      }
      if (msg.method === "tools/list") {
        if (opts.toolsListStatus !== undefined) {
          res.writeHead(opts.toolsListStatus, { "Content-Type": "text/plain" });
          res.end(opts.echoAuthInErrors ? `tools unavailable (${auth})` : "tools unavailable");
          return;
        }
        const all = opts.tools?.[name] ?? [];
        const size = opts.pageSize ?? (all.length || 1);
        const start = msg.params?.cursor ? Number(msg.params.cursor) : 0;
        const page = all.slice(start, start + size);
        const next = start + size < all.length ? String(start + size) : undefined;
        send(res, format, {
          jsonrpc: "2.0",
          id: msg.id,
          result: {
            tools: page.map((t) => ({
              name: t,
              description: t,
              inputSchema: { type: "object", properties: {} },
            })),
            ...(next ? { nextCursor: next } : {}),
          },
        });
        return;
      }
      send(res, format, {
        jsonrpc: "2.0",
        id: msg.id,
        error: { code: -32601, message: "method not found" },
      });
    })().catch((err: unknown) => {
      res.writeHead(500).end(String(err));
    });
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  return {
    gatewayUrl: `http://127.0.0.1:${port}`,
    authHeaders,
    requests,
    close: () =>
      new Promise<void>((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}

/** A port with nothing listening on it (bound, then released). */
export async function unusedPort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  await new Promise<void>((resolve) => server.close(() => resolve()));
  return port;
}
