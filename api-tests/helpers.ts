import { it } from "vitest";

export const ALICE = "token-alice";
export const BOB = "token-bob";

/**
 * Tests for an open defect. While the defect exists the assertion is expected to FAIL (it.fails),
 * so the suite stays green and the bug stays visible. With FIXED=1 they run as normal tests,
 * and if the bug is fixed without this marker being removed the suite goes red.
 */
export const knownBug = (bugId: string, name: string, fn: () => Promise<void>) =>
  (process.env.FIXED === "1" ? it : it.fails)(`${name} (known ${bugId})`, fn);

export class Api {
  constructor(private base: string) {}

  call(method: string, path: string, opts: { token?: string | null; body?: unknown; rawBody?: string; headers?: Record<string, string> } = {}) {
    const headers: Record<string, string> = { ...opts.headers };
    if (opts.token) headers.authorization = `Bearer ${opts.token}`;
    let body: string | undefined = opts.rawBody;
    if (opts.body !== undefined) {
      body = JSON.stringify(opts.body);
      headers["content-type"] = "application/json";
    }
    return fetch(`${this.base}${path}`, { method, headers, body });
  }

  async create(token: string, title = "task") {
    const r = await this.call("POST", "/tasks", { token, body: { title } });
    if (r.status !== 201) throw new Error(`setup failed: create returned ${r.status}`);
    return (await r.json()) as { id: string; title: string; status: string; owner: string; createdAt: string };
  }

  patch(token: string, id: string, body: unknown) {
    return this.call("PATCH", `/tasks/${id}`, { token, body });
  }
}
