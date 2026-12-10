import { describe, expect, it } from "vitest";
import { drawnArea, shapeOf } from "../../src/ship/shape.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { mastStation } from "../../src/ship/ship.ts";

describe("a ship's shape for the captain's view (the-captains-view.md, model 6)", () => {
  for (const cls of SHIP_CLASSES) {
    describe(cls.id, () => {
      const shape = shapeOf(cls);

      it("yields a shape with every sail the class has", () => {
        expect(shape.sails.map((s) => s.id).sort()).toEqual(cls.sails.map((s) => s.id).sort());
      });

      it("draws each sail with the class's own area", () => {
        for (const s of shape.sails) expect(drawnArea(s) / s.area, s.id).toBeCloseTo(1, 1);
      });

      it("stands each mast above its highest sail, where the physics puts it", () => {
        for (const m of shape.masts) {
          const highest = Math.max(...shape.sails.filter((s) => s.mast === m.id).flatMap((s) => s.points.map((p) => p[2])));
          expect(m.tops.at(-1)!, `${m.id}`).toBeGreaterThanOrEqual(highest - 0.5);
          expect(m.x).toBeCloseTo(mastStation(cls, m.id), 6);
        }
      });

      it("puts her rail above the water and her masts in order from forward", () => {
        expect(shape.hull.rail).toBeGreaterThan(0.3);
        const xs = shape.masts.map((m) => m.x);
        expect([...xs].sort((a, b) => b - a)).toEqual(xs);
      });
    });
  }

  it("rigs the frigate to Steel's proportions, within a sixth", () => {
    const s = shapeOf(APOLLO);
    const main = s.masts.find((m) => m.id === "main")!;
    // Her main truck about her waterline length above the water (ship-shapes.md, 4.2, item 15).
    expect(main.tops.at(-1)! / APOLLO.hull.lwl).toBeGreaterThan(0.85);
    expect(main.tops.at(-1)! / APOLLO.hull.lwl).toBeLessThan(1.2);
    // Her main yard some 2.1 to 2.2 beams long; drawn as long as its sail's head, it may be a little more (item 6, item 20).
    const course = s.sails.find((x) => x.id === "main-course")!;
    expect(course.yard!.length / APOLLO.hull.beam).toBeGreaterThan(1.9);
    expect(course.yard!.length / APOLLO.hull.beam).toBeLessThan(2.6);
    // The topsail yard about 5/7 of the course's (item 8).
    const topsail = s.sails.find((x) => x.id === "main-topsail")!;
    expect(topsail.yard!.length / course.yard!.length).toBeGreaterThan(0.6);
    expect(topsail.yard!.length / course.yard!.length).toBeLessThan(0.9);
    // The fore mast shorter than the main (item 2).
    expect(s.masts.find((m) => m.id === "fore")!.tops.at(-1)!).toBeLessThan(main.tops.at(-1)!);
  });

  it("rigs the brig-sloop taller for her length than the frigate (item 15)", () => {
    const brig = shapeOf(ALBATROSS), frigate = shapeOf(APOLLO);
    const ratio = (sh: typeof brig, lwl: number) => Math.max(...sh.masts.map((m) => m.tops.at(-1)!)) / lwl;
    expect(ratio(brig, ALBATROSS.hull.lwl)).toBeGreaterThan(ratio(frigate, APOLLO.hull.lwl));
  });
});
