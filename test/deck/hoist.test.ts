/** A signal flying in any vessel, as the deck page draws it (tools/deck/src/hoist.ts): where its halyard runs, and where its flags are as it goes up. */
import { describe, expect, it } from "vitest";
import { shapeOf } from "../../src/ship/shape.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { halyardOf, headsOf } from "../../tools/deck/src/hoist.ts";

const SHAPE = shapeOf(ALBATROSS), yard = SHAPE.sails.find((s) => s.id === "main-topgallant")!.yard!;
describe("a signal flying", () => {
  it("is on the end of her main topgallant yard, on the side nearer the eye, and goes with the yard as it is braced", () => {
    const a = halyardOf(SHAPE, "main-topgallant", { "main-topgallant": 90 }, 1), b = halyardOf(SHAPE, "main-topgallant", {}, -1);
    expect(a.top[1]).toBeCloseTo(0.49 * yard.length, 1); expect(b.top[1]).toBeCloseTo(-0.49 * yard.length, 1); expect(a.top[2]).toBeCloseTo(yard.z - 0.15, 2);
    const group = SHAPE.sails.find((s) => s.id === "main-topgallant")!.group, sharp = halyardOf(SHAPE, "main-topgallant", { [group]: 45 }, 1);
    expect(Math.abs(sharp.top[1])).toBeLessThan(a.top[1]); expect(Math.abs(sharp.top[0] - a.top[0])).toBeGreaterThan(1);
  });
  it("is run up from the rail, one flag under another, and close up is at the yard", () => {
    const line = halyardOf(SHAPE, "main-topgallant", {}, 1), low = headsOf(line, 3, 1.9, 0), up = headsOf(line, 3, 1.9, 1);
    expect(up[0]).toEqual(line.top); expect(up[0]![2] - up[1]![2]).toBeGreaterThan(1.9); expect(up[1]![2] - up[2]![2]).toBeGreaterThan(1.9);
    expect(low[0]![2]).toBeLessThan(up[2]![2]); expect(low[2]![2]).toBeGreaterThanOrEqual(line.foot[2]);
  });
});
