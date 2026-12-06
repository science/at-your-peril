import { describe, expect, it } from "vitest";
import { compareGolden, goldenRun, type GoldenRun } from "../../scripts/golden.ts";

describe("the golden-hash check", () => {
  it("plays a scenario to the same hash every time", () => {
    const a = goldenRun("demo");
    const b = goldenRun("demo");
    expect(a.hash).toBe(b.hash);
    expect(a.t).toBeGreaterThan(600);
    expect(a.lines[0]).toBe("> make sail plain sail");
  });

  it("gives another hash when the game differs", () => {
    expect(goldenRun("demo", 2).hash).not.toBe(goldenRun("demo", 1).hash);
  });

  it("refuses a scenario it does not know", () => {
    expect(() => goldenRun("no-such-scenario")).toThrow(/no-such-scenario/);
  });

  const run = (over: Partial<GoldenRun>): GoldenRun => ({ name: "demo", t: 100, hash: "aa", lines: ["> tack", "Ready about!"], ...over });

  it("finds nothing to report when the runs agree", () => {
    expect(compareGolden([run({})], [run({})])).toEqual([]);
  });

  it("names the first printed line that differs", () => {
    const d = compareGolden([run({})], [run({ hash: "bb", lines: ["> tack", "Helm's a-lee!"] })]);
    expect(d).toHaveLength(1);
    expect(d[0]).toContain("demo");
    expect(d[0]).toContain("line 2");
    expect(d[0]).toContain("Ready about!");
    expect(d[0]).toContain("Helm's a-lee!");
  });

  it("says so when only the frames differ", () => {
    const d = compareGolden([run({})], [run({ hash: "bb" })]);
    expect(d[0]).toMatch(/printed lines agree/);
  });

  it("reports a scenario added or gone", () => {
    expect(compareGolden([run({})], [])[0]).toMatch(/demo.*no longer/);
    expect(compareGolden([], [run({})])[0]).toMatch(/demo.*not in the baseline/);
  });
});
