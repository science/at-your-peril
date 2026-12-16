/**
 * The career's inspect command for UAT (the-career-frame.md, "The inspect command"): the hidden values
 * the papers never show as numbers, printed whole.
 */
import { describe, expect, it } from "vitest";
import { inspectCareer } from "../../src/cli/career.ts";
import { newCareer } from "../../src/exercise/career.ts";

describe("npx tsx src/cli/career.ts show", () => {
  it("prints his standing, each person's regard, the ledger, the money and where the career stands", () => {
    const c = newCareer("Thomas Hale", "peer");
    const text = inspectCareer(c).join("\n");
    expect(text).toContain("Thomas Hale, commander: a peer's younger son");
    expect(text).toMatch(/social status\s+2/);
    expect(text).toMatch(/seamanship stature\s+0/);
    expect(text).toMatch(/Lord Hatherleigh\s+\+2/);
    expect(text).toMatch(/Vice-Admiral Sir Rowland Thorpe\s+-2/);
    expect(text).toMatch(/Mr Henry Lisle \(second lieutenant\)\s+\+1/);
    expect(text).toMatch(/grudge\s+thorpe: your father took the county's seat/);
    expect(text).toMatch(/private 200/);
    expect(text).toContain("path: first-command");
  });

  it("says when the career has ended", () => {
    const c = { ...newCareer("A"), path: [], ended: "dismissed the service" };
    expect(inspectCareer(c).join("\n")).toContain("ended: dismissed the service");
  });
});
