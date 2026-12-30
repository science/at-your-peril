/** A boat's oars drawn (T167, the user's UAT). */
import { describe, expect, it } from "vitest";
import { oarPoses, splashOf, STROKE_S, SWEEP_DEG } from "../../tools/deck/src/oars.ts";

describe("a boat's oars (T167)", () => {
  it("none while she sails; her oars in pairs, a side each, while pulled or lying on them: fewer for the jolly boat than the cutter", () => {
    expect(oarPoses(8, 6.9, "sail", 0)).toEqual([]);
    expect(oarPoses(8, 6.9, "oars", 0)).toHaveLength(8);
    expect(oarPoses(4, 4.4, "lying", 0)).toHaveLength(4);
    expect(oarPoses(8, 6.9, "oars", 0).filter((o) => o.side === 1)).toHaveLength(4);
  });

  it("pulled, they sweep slowly with the stroke; lying on her oars, they stay square and still", () => {
    const at = (t: number) => oarPoses(8, 6.9, "oars", t)[0]!.swing;
    expect(Math.abs(at(STROKE_S / 4))).toBeCloseTo(SWEEP_DEG, 6);
    expect(at(STROKE_S / 4)).toBeCloseTo(-at((3 * STROKE_S) / 4), 6);
    expect(STROKE_S).toBeGreaterThanOrEqual(2);
    for (const t of [0, 0.7, 1.9]) expect(oarPoses(4, 4.4, "lying", t).every((o) => o.swing === 0 && o.dip === 0)).toBe(true);
  });

  it("each blade breaks the water on the pull, and not on the recovery nor while they lie on them (T221)", () => {
    const at = (t: number) => splashOf(oarPoses(8, 6.9, "oars", t)[0]!);
    expect(at(0)).toBeCloseTo(1, 6); expect(at(STROKE_S / 2)).toBe(0);
    expect(splashOf(oarPoses(8, 6.9, "lying", 0)[0]!)).toBe(0);
  });

  it("the pairs stand along her middle half, forward to aft", () => {
    const xs = oarPoses(8, 6.9, "oars", 0).filter((o) => o.side === 1).map((o) => o.x);
    expect(xs[0]).toBeCloseTo(6.9 / 4, 6);
    expect(xs.at(-1)).toBeCloseTo(-6.9 / 4, 6);
  });

  it("one side backing while the other pulls, the blades of each go through the water the way that side drives (T288)", () => {
    const sides = { port: "pull", starboard: "back" } as const, at = (t: number, side: 1 | -1) => oarPoses(8, 6.9, "oars", t, sides).find((o) => o.side === side)!;
    // Going aft through the water to larboard, and forward through it to starboard: each blade is in it for its own half of the swing.
    expect(at(0, -1).dip).toBeGreaterThan(0.9); expect(at(0, 1).dip).toBeLessThan(-0.9);
    expect(at(STROKE_S / 2, -1).dip).toBeLessThan(-0.9); expect(at(STROKE_S / 2, 1).dip).toBeGreaterThan(0.9);
    const held = oarPoses(8, 6.9, "oars", 0.7, { port: "hold", starboard: "pull" }).filter((o) => o.side === -1);
    expect(held.every((o) => o.swing === 0 && o.dip > 0)).toBe(true);
  });
});
