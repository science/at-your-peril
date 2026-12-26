import { describe, expect, it } from "vitest";
import { between, stand } from "../../../tools/cutter/src/between.ts";
import { startRun, STEP, stepRun } from "../../../src/exercise/cutter/run.ts";

describe("what is drawn between two steps of the rules", () => {
  it("lies part of the way from the last step to this one, boat and seas alike, and leaves the run itself alone", () => {
    const r = startRun("moderate", 3);
    for (let t = 0; t < 20; t += STEP) stepRun(r, { helm: 0.4 });
    const was = stand(r), x0 = r.boat.x, h0 = r.boat.heading, c0 = r.seas.crests[1]!.x, t0 = r.t;
    stepRun(r, { helm: 0.4 });
    const x1 = r.boat.x, c1 = r.seas.crests[1]!.x, d = between(was, r, 0.25);
    expect(d.boat.x).toBeCloseTo(x0 + 0.25 * (x1 - x0), 9);
    expect(d.boat.heading).toBeCloseTo(h0 + 0.25 * (r.boat.heading - h0), 9);
    expect(d.seas.crests[1]!.x).toBeCloseTo(c0 + 0.25 * (c1 - c0), 9);
    expect(d.t).toBeCloseTo(t0 + 0.25 * STEP, 9);
    expect(r.boat.x).toBe(x1); expect(r.seas.crests[1]!.x).toBe(c1);
  });
  it("draws a sea that has only now come in where it is, and the same sea as the same thing from frame to frame", () => {
    const r = startRun("moderate", 3), was = stand(r);
    r.seas.crests.push({ n: 900, x: 300, height: 1, speed: 8, angle: 0, heavy: true, broken: false, brokeAt: 0 });
    const a = between(was, r, 0.5).seas.crests.at(-1)!, b = between(was, r, 0.9).seas.crests.at(-1)!;
    expect(a.x).toBe(300);
    expect(b).toBe(a);
  });
  it("draws her where she is when there is no step before", () => {
    const r = startRun("moderate", 3);
    expect(between(null, r, 0.3).boat.x).toBe(r.boat.x);
  });
});
