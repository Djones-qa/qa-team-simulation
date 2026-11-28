import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSut, type Sut } from "../automation/sut/server";
import { ALICE, BOB, Api, knownBug } from "./helpers";

let sut: Sut;
let api: Api;
beforeAll(async () => {
  sut = await startSut();
  api = new Api(sut.url);
});
afterAll(() => sut.close());

// Each test uses its own tasks. Tests that count tasks use a dedicated user-visible filter or a fresh title prefix.

describe("REQ-001 create", () => {
  it("[TC-001] creates a task with a valid title", async () => {
    const r = await api.call("POST", "/tasks", { token: ALICE, body: { title: "Write test plan" } });
    expect(r.status).toBe(201);
    const t = await r.json();
    expect(t).toMatchObject({ title: "Write test plan", status: "todo", owner: "alice" });
    expect(t.id).toBeTruthy();
    expect(Number.isNaN(Date.parse(t.createdAt))).toBe(false);
  });

  it("[TC-002] trims the title", async () => {
    expect((await api.create(ALICE, "  padded  ")).title).toBe("padded");
  });

  it.each(["", "   "])("[TC-003] rejects blank title %j", async (title) => {
    const r = await api.call("POST", "/tasks", { token: ALICE, body: { title } });
    expect(r.status).toBe(400);
    expect(await r.json()).toEqual({ error: "validation_error" });
  });

  it("[TC-004] accepts a title of exactly 100 characters", async () => {
    const r = await api.call("POST", "/tasks", { token: ALICE, body: { title: "x".repeat(100) } });
    expect(r.status).toBe(201);
  });

  knownBug("BUG-002", "[TC-005] rejects a title of 101 characters", async () => {
    const r = await api.call("POST", "/tasks", { token: ALICE, body: { title: "x".repeat(101) } });
    expect(r.status).toBe(400);
  });

  it.each([[{}], [{ title: 42 }], [{ title: null }]])("[TC-006] rejects non-string title %j", async (body) => {
    const r = await api.call("POST", "/tasks", { token: ALICE, body });
    expect(r.status).toBe(400);
  });
});

describe("REQ-002 list", () => {
  // Users are shared across the file, so list tests use a fresh bearer-token-free approach:
  // they only assert relative facts (order, ownership, filters) on tasks they create with unique titles.
  const uniq = () => `t-${Math.random().toString(36).slice(2, 10)}`;

  it("[TC-007] returns only own tasks, newest first", async () => {
    const [a, b] = [uniq(), uniq()];
    await api.create(ALICE, a);
    await api.create(ALICE, b);
    const c = uniq();
    await api.create(BOB, c);
    const r = await (await api.call("GET", "/tasks?limit=50", { token: ALICE })).json();
    const titles: string[] = r.items.map((t: any) => t.title);
    expect(titles).not.toContain(c);
    expect(titles.indexOf(b)).toBeLessThan(titles.indexOf(a));
    expect(r.items.every((t: any) => t.owner === "alice")).toBe(true);
  });

  it("[TC-008] filters by status", async () => {
    const moved = await api.create(ALICE, uniq());
    await api.create(ALICE, uniq());
    await api.patch(ALICE, moved.id, { status: "in_progress" });
    const r = await (await api.call("GET", "/tasks?status=in_progress&limit=50", { token: ALICE })).json();
    expect(r.items.map((t: any) => t.id)).toContain(moved.id);
    expect(r.items.every((t: any) => t.status === "in_progress")).toBe(true);
  });

  it("[TC-009] rejects an unknown status filter", async () => {
    expect((await api.call("GET", "/tasks?status=blocked", { token: ALICE })).status).toBe(400);
  });

  describe("pagination (dedicated server so counts are exact)", () => {
    let local: Sut;
    let la: Api;
    beforeAll(async () => {
      local = await startSut();
      la = new Api(local.url);
    });
    afterAll(() => local.close());

    it("[TC-010] default page size is 10 and total ignores pagination", async () => {
      for (let i = 0; i < 12; i++) await la.create(ALICE, `p${i}`);
      const r = await (await la.call("GET", "/tasks", { token: ALICE })).json();
      expect(r.items).toHaveLength(10);
      expect(r.total).toBe(12);
    });

    knownBug("BUG-003", "[TC-011] caps the page size at 50", async () => {
      for (let i = 0; i < 45; i++) await la.create(ALICE, `q${i}`); // 12 + 45 = 57 tasks
      const r = await (await la.call("GET", "/tasks?limit=1000", { token: ALICE })).json();
      expect(r.total).toBe(57);
      expect(r.items).toHaveLength(50);
    });

    it("[TC-012] offset beyond total returns an empty page", async () => {
      const r = await (await la.call("GET", "/tasks?offset=500", { token: ALICE })).json();
      expect(r.items).toEqual([]);
      expect(r.total).toBeGreaterThan(0);
    });
  });
});

describe("REQ-003 read", () => {
  it("[TC-013] reads own task", async () => {
    const t = await api.create(ALICE, "read me");
    const r = await api.call("GET", `/tasks/${t.id}`, { token: ALICE });
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual(t);
  });

  it("[TC-014] returns 404 for an unknown id", async () => {
    expect((await api.call("GET", "/tasks/does-not-exist", { token: ALICE })).status).toBe(404);
  });
});

describe("REQ-004 update", () => {
  it("[TC-015] updates the title and validates it", async () => {
    const t = await api.create(ALICE, "old");
    const ok = await api.patch(ALICE, t.id, { title: "New" });
    expect(ok.status).toBe(200);
    expect((await ok.json()).title).toBe("New");
    expect((await api.patch(ALICE, t.id, { title: "" })).status).toBe(400);
  });

  it("[TC-016] allows the documented status transitions", async () => {
    const t = await api.create(ALICE, "flow");
    for (const s of ["in_progress", "todo", "in_progress", "done"]) {
      const r = await api.patch(ALICE, t.id, { status: s });
      expect(r.status, `-> ${s}`).toBe(200);
      expect((await r.json()).status).toBe(s);
    }
  });

  it("[TC-017] rejects skipping a state (todo to done)", async () => {
    const t = await api.create(ALICE, "skip");
    const r = await api.patch(ALICE, t.id, { status: "done" });
    expect(r.status).toBe(409);
    expect(await r.json()).toEqual({ error: "invalid_transition" });
  });

  it("[TC-018] done is terminal", async () => {
    const t = await api.create(ALICE, "final");
    await api.patch(ALICE, t.id, { status: "in_progress" });
    await api.patch(ALICE, t.id, { status: "done" });
    for (const s of ["todo", "in_progress"]) expect((await api.patch(ALICE, t.id, { status: s })).status).toBe(409);
  });
});

describe("REQ-005 delete", () => {
  it("[TC-019] deletes a task, then it is gone", async () => {
    const t = await api.create(ALICE, "bye");
    expect((await api.call("DELETE", `/tasks/${t.id}`, { token: ALICE })).status).toBe(204);
    expect((await api.call("GET", `/tasks/${t.id}`, { token: ALICE })).status).toBe(404);
  });

  it("[TC-020] returns 404 when deleting an unknown task", async () => {
    expect((await api.call("DELETE", "/tasks/does-not-exist", { token: ALICE })).status).toBe(404);
  });
});

describe("REQ-006 authentication", () => {
  const cases: [string, string, Record<string, string>][] = [
    ["no header", "", {}],
    ["wrong scheme", "", { authorization: "Basic abc" }],
    ["unknown token", "nope", {}],
  ];
  const routes: [string, string][] = [
    ["GET", "/tasks"],
    ["POST", "/tasks"],
    ["GET", "/tasks/x"],
    ["PATCH", "/tasks/x"],
    ["DELETE", "/tasks/x"],
  ];
  for (const [label, token, headers] of cases) {
    it.each(routes)(`[TC-021] ${label}: %s %s returns 401`, async (method, path) => {
      const r = await api.call(method, path, { token: token || null, headers, body: method === "GET" ? undefined : {} });
      expect(r.status).toBe(401);
      expect(r.headers.get("www-authenticate")).toBe("Bearer");
    });
  }
});

describe("REQ-007 data isolation", () => {
  knownBug("BUG-001", "[TC-022] another user cannot read my task", async () => {
    const t = await api.create(ALICE, "private");
    const theirs = await api.call("GET", `/tasks/${t.id}`, { token: BOB });
    expect(theirs.status).toBe(404);
    const missing = await api.call("GET", "/tasks/does-not-exist", { token: BOB });
    expect(await theirs.json()).toEqual(await missing.json()); // indistinguishable from "missing"
  });

  it("[TC-023] another user cannot modify or delete my task", async () => {
    const t = await api.create(ALICE, "mine");
    expect((await api.patch(BOB, t.id, { title: "hacked" })).status).toBe(404);
    expect((await api.call("DELETE", `/tasks/${t.id}`, { token: BOB })).status).toBe(404);
    const after = await (await api.call("GET", `/tasks/${t.id}`, { token: ALICE })).json();
    expect(after.title).toBe("mine");
  });
});

describe("REQ-008 malformed requests", () => {
  it("[TC-024] returns 400 for invalid JSON and 404 for unknown routes", async () => {
    const bad = await api.call("POST", "/tasks", { token: ALICE, rawBody: "{bad", headers: { "content-type": "application/json" } });
    expect(bad.status).toBe(400);
    expect(await bad.json()).toEqual({ error: "invalid_json" });
    expect((await api.call("GET", "/nope", { token: ALICE })).status).toBe(404);
  });
});
