import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export interface Trace {
  requirements: string[];
  cases: { id: string; covers: string[]; automated: boolean; title: string }[];
  /** TC id -> test files that mention [TC-id] */
  tests: Record<string, string[]>;
  problems: string[];
}

export function buildTraceability(root: string): Trace {
  const read = (p: string) => readFileSync(join(root, p), "utf8");
  const requirements = [...read("requirements/requirements.md").matchAll(/^## (REQ-\d+)/gm)].map((m) => m[1]);

  const cases: Trace["cases"] = [];
  for (const block of read("test-cases/test-cases.md").split(/^### /m).slice(1)) {
    const head = /^(TC-\d+) (.+)/.exec(block);
    if (!head) continue;
    const covers = (/^- Covers: (.+)$/m.exec(block)?.[1] ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    const automated = /^- Automated: yes$/m.test(block);
    cases.push({ id: head[1], title: head[2], covers, automated });
  }

  const tests: Record<string, string[]> = {};
  for (const f of readdirSync(join(root, "api-tests")).filter((f) => f.endsWith(".spec.ts") && f !== "traceability.spec.ts")) {
    for (const m of read(`api-tests/${f}`).matchAll(/\[(TC-\d+)\]/g)) (tests[m[1]] ??= []).includes(f) || tests[m[1]].push(f);
  }

  const problems: string[] = [];
  const caseIds = new Set(cases.map((c) => c.id));
  for (const r of requirements) if (!cases.some((c) => c.covers.includes(r))) problems.push(`${r} has no test case`);
  for (const c of cases) {
    if (c.covers.length === 0) problems.push(`${c.id} covers no requirement`);
    for (const r of c.covers) if (!requirements.includes(r)) problems.push(`${c.id} covers unknown ${r}`);
    if (c.automated && !tests[c.id]) problems.push(`${c.id} is marked automated but has no test`);
    if (!c.automated && tests[c.id]) problems.push(`${c.id} has a test but is marked manual`);
  }
  for (const id of Object.keys(tests)) if (!caseIds.has(id)) problems.push(`test references unknown ${id}`);
  return { requirements, cases, tests, problems };
}

export function matrix(t: Trace): string {
  const rows = t.requirements.map((r) => {
    const cs = t.cases.filter((c) => c.covers.includes(r));
    const auto = cs.filter((c) => c.automated).length;
    return `| ${r} | ${cs.map((c) => c.id).join(", ")} | ${auto}/${cs.length} |`;
  });
  return ["| Requirement | Test cases | Automated |", "| --- | --- | --- |", ...rows].join("\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const t = buildTraceability(resolve(fileURLToPath(import.meta.url), "..", ".."));
  console.log(matrix(t));
  if (t.problems.length) {
    console.error("\nProblems:\n- " + t.problems.join("\n- "));
    process.exit(1);
  }
}
