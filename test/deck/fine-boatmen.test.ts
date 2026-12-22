import { describe, expect, it } from "vitest";
import { boatmen } from "../../tools/deck/src/fine/boatmen.ts";
import { oarPoses } from "../../tools/deck/src/oars.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import { shapeOf } from "../../src/ship/shape.ts";

const cutter = shapeOf(SHIP_CLASSES.find((c) => c.id === "cutter")!);
describe("the people in a boat", () => {
  it("has a man to every oar, facing aft and sitting forward of it, and a coxswain facing forward", () => {
    const men = boatmen(cutter, "oars", 8, 0.7), row = men.filter((m) => m.id.startsWith("oar"));
    expect(row).toHaveLength(8); oarPoses(8, cutter.hull.lwl, "oars", 0.7).forEach((o, i) => { expect(row[i]!.facing).toBe(180); expect(row[i]!.x).toBeGreaterThan(o.x + 0.3); expect(Math.sign(row[i]!.y)).toBe(o.side); });
    expect(men.find((m) => m.id === "coxswain")!.facing).toBe(0);
  });
  it("bends forward as his hands go aft to the catch, and back at the finish", () => {
    const at = (t: number) => boatmen(cutter, "oars", 8, t)[0]!, all = Array.from({ length: 25 }, (_, i) => at(i / 10)), by = [...all].sort((a, b) => a.hands![0][0] - b.hands![0][0]);
    expect(by[0]!.lean).toBeGreaterThan(by.at(-1)!.lean + 0.5);
  });
  it("keeps his hands within his reach, inboard, all through the stroke", () => {
    for (let t = 0; t < 2.5; t += 0.1) for (const m of boatmen(cutter, "oars", 8, t).filter((x) => x.id.startsWith("oar"))) for (const p of m.hands!) {
      const shoulder = [m.x - 0.5 * Math.sin(m.lean), m.y, m.z + 0.54 + 0.5 * Math.cos(m.lean)] as const;
      expect(Math.hypot(p[0] - shoulder[0], Math.max(0, Math.abs(p[1] - shoulder[1]) - 0.18), p[2] - shoulder[2])).toBeLessThan(0.56); expect(Math.abs(p[1])).toBeLessThan(0.8);
    }
  });
  it("rests his hands on his knees while she sails", () => { for (const m of boatmen(cutter, "sail", 8, 0)) if (m.id.startsWith("oar")) expect(m.hands).toBeNull(); });
});
