import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildTraceability } from "../automation/traceability";

describe("requirements traceability", () => {
  const t = buildTraceability(join(__dirname, ".."));

  it("every requirement has a test case, every automated case has a test, no dangling references", () => {
    expect(t.problems).toEqual([]);
  });

  it("parses the documents it checks", () => {
    expect(t.requirements).toHaveLength(8);
    expect(t.cases.length).toBeGreaterThanOrEqual(25);
  });
});
