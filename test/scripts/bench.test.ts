import { describe, expect, it } from "vitest";
import { BENCHES, benchPar, runBench } from "../../scripts/bench.ts";

describe("the step benchmark", () => {
  it("steps a case for the game time given and says what a step cost", () => {
    const r = runBench("course", 60);
    expect(r.steps).toBe(120);
    expect(r.ms).toBeGreaterThan(0);
    expect(r.usPerStep).toBeCloseTo((1000 * r.ms) / r.steps, 6);
  });

  it("plays the same game every time: the hash is of where she went and what happened", () => {
    expect(runBench("course", 60).hash).toBe(runBench("course", 60).hash);
    expect(runBench("course", 60).hash).not.toBe(runBench("narrows", 60).hash);
  });

  it("has a case with the officers watching, one without, and one among many buoys", () => {
    expect(Object.keys(BENCHES)).toEqual(["watched", "course", "narrows", "false-lights", "false-lights-solid", "two-brigs", "two-brigs-solid"]);
    for (const b of Object.values(BENCHES)) expect(b.seconds).toBeGreaterThanOrEqual(1800);
  });

  it("refuses a case it does not know", () => {
    expect(() => runBench("no-such-case")).toThrow(/no-such-case/);
  });

  it("times the master's own run of a trial, and gives his time with it", () => {
    const r = benchPar("narrows");
    expect(r.ms).toBeGreaterThan(0);
    expect(r.par).toBeGreaterThan(600);
  });
});
