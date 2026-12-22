import { describe, expect, it } from "vitest";
import type { LandSheet } from "../../src/present/land.ts";
import { ground, groundNear } from "../../tools/deck/src/fine/ground.ts";

/** A headland of blocks 200 m wide: sea on the west, rising to a ridge of 60 m in the east. */
const cols = 24, rows = 24;
const sheet: LandSheet = { v: 1, cell: 200, cols, rows, rocks: [], height: Array.from({ length: cols * rows }, (_, k) => Math.max(-120, Math.min(600, ((k % cols) - 9.5) * 120))) };

describe("the ground between the game's own heights", () => {
  const h = ground(sheet);
  it("leaves the shore where the game has it: nothing by the water is moved", () => {
    for (let y = 700; y < 4000; y += 130) for (let x = 100; x < 4700; x += 37) {
      const i = Math.floor(x / 200 - 0.5), t = x / 200 - 0.5 - i, a = sheet.height[i]! / 10, b = sheet.height[i + 1]! / 10, plain = a + (b - a) * t;
      if (plain < 2) expect(h(x, y)).toBeLessThan(3);
      if (plain > 4) expect(h(x, y)).toBeGreaterThan(2);
    }
  });
  it("is never far from the game's own height, and has faces steeper than the blocks can show", () => {
    let steepest = 0;
    for (let y = 700; y < 4000; y += 210) for (let i = 10; i < 22; i++) expect(Math.abs(h((i + 0.5) * 200, y) - sheet.height[Math.floor(y / 200) * cols + i]! / 10)).toBeLessThan(16);
    for (let y = 700; y < 4000; y += 90) for (let x = 1900; x < 2600; x += 20) steepest = Math.max(steepest, (h(x + 20, y) - h(x, y)) / 20);
    expect(steepest).toBeGreaterThan(0.2);
  });
  it("is made a little at a time, faces up, and only where there is land", () => {
    const made = groundNear(sheet, { dx: -1500, dy: -2400, tide: 5 }, 1500, 25);
    let steps = 0, r = made.next();
    while (!r.done) { steps++; r = made.next(); }
    expect(steps).toBeGreaterThan(20);
    const m = r.value!; expect(m.indices.length).toBeGreaterThan(300);
    for (let k = 1; k < m.normals.length; k += 3) expect(m.normals[k]!).toBeGreaterThan(0);
    const [a, b, c] = [m.indices[0]!, m.indices[1]!, m.indices[2]!].map((q) => [m.positions[3 * q]!, m.positions[3 * q + 2]!]) as [number[], number[], number[]];
    expect((b[1]! - a[1]!) * (c[0]! - a[0]!) - (b[0]! - a[0]!) * (c[1]! - a[1]!)).toBeGreaterThan(0);
  });
});
