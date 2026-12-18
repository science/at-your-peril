/**
 * The French attention (docs/design/the-week.md, model 3; WK3).
 */
import { describe, expect, it } from "vitest";
import { NOISE, quietDay, raise, REST, restingAttention, roused } from "../../src/exercise/week-attention.ts";

describe("the French attention", () => {
  it("rests at the coast's ordinary watch in every district", () => {
    const a = restingAttention();
    expect(Object.values(a)).toEqual([REST, REST, REST, REST, REST, REST]);
    expect(roused(a)).toBeCloseTo(6 * REST);
  });

  it("rises most where a raid is made, less in the districts beside it, and draws troops away from the far cove", () => {
    const a = restingAttention();
    raise(a, "brehat", "raid");
    expect(a.brehat).toBeCloseTo(REST + NOISE.raid);
    expect(a["saint-quay"]).toBeCloseTo(REST + NOISE.raid / 3);
    expect(a["saint-brieuc"]).toBeCloseTo(REST + NOISE.raid / 9);
    expect(a.erquy).toBeCloseTo(REST - NOISE.raid / 10);
    expect(a["saint-cast"]).toBe(REST);
  });

  it("rises at the cove itself when the noise is made there or beside it", () => {
    const a = restingAttention();
    raise(a, "erquy", "raid");
    expect(a.erquy).toBeCloseTo(REST + NOISE.raid);
    const b = restingAttention();
    raise(b, "frehel", "seen-by-day");
    expect(b.erquy).toBeCloseTo(REST + NOISE["seen-by-day"] / 3);
  });

  it("is never more than 1 nor less than 0", () => {
    const a = restingAttention();
    for (let i = 0; i < 10; i++) raise(a, "erquy", "on-the-beach");
    expect(a.erquy).toBe(1);
    for (let i = 0; i < 40; i++) raise(a, "brehat", "destroyed");
    expect(a.erquy).toBeGreaterThanOrEqual(0);
  });

  it("drifts half way back on each quiet day, and holds where something was done", () => {
    const a = restingAttention();
    raise(a, "saint-quay", "raid");
    const after = a["saint-quay"];
    quietDay(a, ["saint-quay"]);
    expect(a["saint-quay"]).toBe(after);
    for (let i = 0; i < 3; i++) quietDay(a, []);
    expect(a["saint-quay"] - REST).toBeCloseTo((after - REST) / 8);
  });
});
