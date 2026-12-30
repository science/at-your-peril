import { describe, expect, it } from "vitest";
import { boatmen, sinksBy } from "../../tools/deck/src/fine/boatmen.ts";
import { oarPoses } from "../../tools/deck/src/oars.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import { smallerBoat, shapeOf } from "../../src/ship/shape.ts";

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

describe("those a boat carries (T288)", () => {
  const clear = (men: ReturnType<typeof boatmen>) => { for (const [i, a] of men.entries()) for (const b of men.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.id} and ${b.id}`).toBeGreaterThan(0.2); };
  it("seats sixteen in the cutter beside her crew, inside her and nobody on another", () => {
    const men = boatmen(cutter, "oars", 8, 0, undefined, { aboard: 16 });
    expect(men.filter((m) => m.id.startsWith("guest"))).toHaveLength(16); clear(men);
    for (const m of men) { expect(Math.abs(m.x)).toBeLessThan(cutter.hull.lwl / 2); expect(Math.abs(m.y)).toBeLessThan(cutter.hull.beam / 2); }
  });
  it("seats six in the jolly boat", () => {
    const jolly = smallerBoat(cutter, 0.64, "jolly"), men = boatmen(jolly, "oars", 4, 0, undefined, { aboard: 6 });
    expect(men.filter((m) => m.id.startsWith("guest"))).toHaveLength(6); for (const m of men) expect(Math.abs(m.x)).toBeLessThan(jolly.hull.lwl / 2);
  });
  it("puts her bowmen in the water at the sand, with whoever is getting in wading toward her", () => {
    const men = boatmen(cutter, "lying", 8, 3, undefined, { aboard: 5, getting: "in", held: true });
    expect(men.filter((m) => m.stands === "still")).toHaveLength(2); const wading = men.filter((m) => m.id.startsWith("wading")); expect(wading).toHaveLength(2);
    for (const m of wading) { expect(m.x).toBeGreaterThan(cutter.hull.lwl / 2); expect(m.facing).toBe(180); expect(m.z).toBeLessThan(0); }
  });
  it("floats deeper for the men in her, by a hand's breadth or more, and keeps her gunwale out of the water", () => {
    expect(sinksBy(cutter, 0)).toBe(0); expect(sinksBy(cutter, 16)).toBeGreaterThan(0.1); expect(sinksBy(cutter, 16)).toBeLessThan(0.2);
  });
});

describe("a jolly boat's size (T288)", () => {
  it("is by Steel's table: sixteen feet long, and six broad where the cutter of twenty-five is six feet ten", () => {
    const jolly = smallerBoat(cutter, 16 / 25, "jolly");
    expect(jolly.hull.lwl / cutter.hull.lwl).toBeCloseTo(0.64, 3); expect(jolly.hull.beam / cutter.hull.beam).toBeCloseTo(72 / 82, 1); expect(jolly.hull.rail / cutter.hull.rail).toBeCloseTo(27 / 32, 1);
    expect(Math.max(...jolly.hull.outline.map(([, y]) => y))).toBeCloseTo(jolly.hull.beam / 2, 3);
  });
});
