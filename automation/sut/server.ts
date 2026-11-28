import { createServer } from "node:http";
import { randomUUID } from "node:crypto";

/**
 * System under test: TaskBoard API (in memory).
 * By default it ships with three seeded defects that the QA team finds and reports
 * (see bug-reports/). Start with { fixed: true } (or FIXED=1) to get the corrected behaviour.
 *
 *   BUG-001  cross-user read: GET /tasks/:id returns another user's task      (REQ-007)
 *   BUG-002  title length off-by-one: 101 characters accepted                  (REQ-001)
 *   BUG-003  page size cap missing: limit above 50 is honoured                 (REQ-002)
 */
export interface Task {
  id: string;
  title: string;
  status: "todo" | "in_progress" | "done";
  owner: string;
  createdAt: string;
}

export interface Sut {
  url: string;
  close(): Promise<void>;
}

const TOKENS: Record<string, string> = { "token-alice": "alice", "token-bob": "bob" };
const STATUSES = ["todo", "in_progress", "done"] as const;
const TRANSITIONS: Record<string, string[]> = { todo: ["in_progress"], in_progress: ["todo", "done"], done: [] };

export async function startSut(opts: { fixed?: boolean } = {}): Promise<Sut> {
  const fixed = opts.fixed ?? process.env.FIXED === "1";
  const tasks = new Map<string, Task>();
  let tick = 0;

  const server = createServer((req, res) => {
    const send = (status: number, body?: unknown, headers: Record<string, string> = {}) => {
      res.writeHead(status, body === undefined ? headers : { "content-type": "application/json", ...headers });
      res.end(body === undefined ? undefined : JSON.stringify(body));
    };

    const m = /^Bearer (.+)$/.exec(req.headers.authorization ?? "");
    const user = m ? TOKENS[m[1]] : undefined;
    if (!user) return send(401, { error: "unauthorized" }, { "www-authenticate": "Bearer" });

    const url = new URL(req.url!, "http://x");
    const idMatch = /^\/tasks\/([^/]+)$/.exec(url.pathname);

    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      let body: any = {};
      if (raw) {
        try {
          body = JSON.parse(raw);
        } catch {
          return send(400, { error: "invalid_json" });
        }
      }
      const maxTitle = fixed ? 100 : 101; // BUG-002
      const titleOk = (t: unknown): t is string =>
        typeof t === "string" && t.trim().length >= 1 && t.trim().length <= maxTitle;

      // POST /tasks
      if (req.method === "POST" && url.pathname === "/tasks") {
        if (!titleOk(body.title)) return send(400, { error: "validation_error" });
        const t: Task = {
          id: randomUUID(),
          title: body.title.trim(),
          status: "todo",
          owner: user,
          createdAt: new Date(Date.now() + tick++).toISOString(),
        };
        tasks.set(t.id, t);
        return send(201, t);
      }

      // GET /tasks
      if (req.method === "GET" && url.pathname === "/tasks") {
        const status = url.searchParams.get("status");
        if (status && !(STATUSES as readonly string[]).includes(status)) return send(400, { error: "validation_error" });
        const limitRaw = Number(url.searchParams.get("limit") ?? 10);
        const offset = Number(url.searchParams.get("offset") ?? 0);
        if (!Number.isInteger(limitRaw) || limitRaw < 1 || !Number.isInteger(offset) || offset < 0)
          return send(400, { error: "validation_error" });
        const limit = fixed ? Math.min(limitRaw, 50) : limitRaw; // BUG-003
        const mine = [...tasks.values()]
          .filter((t) => t.owner === user && (!status || t.status === status))
          .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
        return send(200, { items: mine.slice(offset, offset + limit), total: mine.length });
      }

      if (idMatch) {
        const t = tasks.get(idMatch[1]);
        // BUG-001: the broken build skips the owner check on GET
        const visible = t && (t.owner === user || (!fixed && req.method === "GET"));
        if (!t || !visible) return send(404, { error: "not_found" });

        if (req.method === "GET") return send(200, t);

        if (req.method === "DELETE") {
          tasks.delete(t.id);
          return send(204);
        }

        if (req.method === "PATCH") {
          if ("title" in body && !titleOk(body.title)) return send(400, { error: "validation_error" });
          if ("status" in body) {
            if (!(STATUSES as readonly string[]).includes(body.status)) return send(400, { error: "validation_error" });
            if (body.status !== t.status && !TRANSITIONS[t.status].includes(body.status))
              return send(409, { error: "invalid_transition" });
            t.status = body.status;
          }
          if ("title" in body) t.title = body.title.trim();
          return send(200, t);
        }
      }
      return send(404, { error: "not_found" });
    });
  });

  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const port = (server.address() as { port: number }).port;
  return {
    url: `http://127.0.0.1:${port}`,
    close: () => new Promise<void>((r) => (server.closeAllConnections(), server.close(() => r()))),
  };
}
