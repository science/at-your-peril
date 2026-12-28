/**
 * Where the land lies when none of it is in the picture (the agent's play of the pilot's channel from the page, 2026-12-28; ashore.ts): coming on deck he
 * looked forward at the sails, with the land astern of him, and nothing said so.
 */
import { describe, expect, it } from "vitest";
import type { LandSheet } from "../../src/present/land.ts";
import { landAway, landBySight } from "../../tools/deck/src/ashore.ts";

/** Ten blocks by ten of 200 m, all sea but the row to the south, 20 m high; and one block in it a hill. */
const height = new Array<number>(100).fill(-100);
for (let i = 0; i < 10; i++) height[i] = 200;
const sheet: LandSheet = { v: 1, cell: 200, cols: 10, rows: 10, height, rocks: [] };
/** Two kilometres north of the middle of that shore. */
const at = { dx: -1000, dy: -2100, tide: 0 };

describe("the land by sight", () => {
  it("is known by its nearest part in each direction, as far as can be seen", () => {
    const seen = landBySight(sheet, at, 9000), near = landAway(seen, 0, 40)!;
    expect(Math.hypot(near.dx, near.dy)).toBeGreaterThan(1990); expect(Math.hypot(near.dx, near.dy)).toBeLessThan(2030);
    expect(near.dy).toBeLessThan(0);
    expect(landAway(landBySight(sheet, at, 1500), 0, 40)).toBeNull();
  });
  it("is pointed to only when none of it is in the picture", () => {
    const seen = landBySight(sheet, at, 9000);
    expect(landAway(seen, 0, 40)).not.toBeNull();
    expect(landAway(seen, 180, 40)).toBeNull();
    expect(landAway(seen, 200, 40)).toBeNull();
    expect(landAway(seen, 280, 40)).not.toBeNull();
  });
  it("is none where the tide covers it", () => {
    expect(landAway(landBySight(sheet, { ...at, tide: 19.5 }, 9000), 0, 40)).toBeNull();
  });
});
