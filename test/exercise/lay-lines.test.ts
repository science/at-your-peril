/**
 * The master beats to a gate by its lay lines (ticket T64): he holds his board until the gate's middle can be
 * fetched on the other tack, by where she really goes, and tacks once. The user's own run at seed 5 took 12
 * minutes from the start line to the gate with one tack; the master's took 34 with four, and touched the left
 * gate buoy. Seeds 9 to 16 are in lay-lines-b.test.ts, so that the two halves run side by side.
 */
import { describe, expect, it } from "vitest";
import { cleanAtTheGate, mastersRun } from "./masters-run.ts";

describe("the master beats to the windward gate by its lay lines (T64)", () => {
  it("at seed 5 he tacks at most twice before the gate and touches neither buoy", () => {
    const run = mastersRun(5);
    expect(run.finished).toBe(true);
    expect(run.turnsToGate).toBeLessThanOrEqual(2);
    expect(run.touches).toEqual([]);
    expect(run.warnings).toEqual([]);
  });

  it("at seeds 1 to 8 he passes the gate both ways with no touch and no warning of its buoys", () => {
    expect(cleanAtTheGate([1, 2, 3, 4, 6, 7, 8])).toEqual([]);
  });
});
