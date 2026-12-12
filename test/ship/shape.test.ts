import { describe, expect, it } from "vitest";
import { drawnArea, shapeOf } from "../../src/ship/shape.ts";
import { chasePortBody } from "../../src/ship/guns.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { mastStation } from "../../src/ship/ship.ts";
import { halfBreadthAt as halfBreadth } from "../../src/core/shapes.ts";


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

      it("carries every gun of her armament at its port, inside her side, and every boat she has (the-deck-drawn.md, model 4)", () => {
        expect(shape.guns).toHaveLength(cls.armament?.length ?? 0);
        for (const g of shape.guns) {
          const half = halfBreadth(shape.hull.outline, g.x);
          expect(Math.abs(g.y), `${g.x}`).toBeLessThan(half);
          expect(Math.abs(g.y)).toBeGreaterThan(half - 2.5);
          expect(Math.sign(g.y)).toBe(g.side === "starboard" ? 1 : -1);
          expect(g.z).toBeGreaterThan(g.deck);
          expect(g.length).toBeGreaterThan(g.carronade ? 0.8 : 1.5);
        }
        expect(shape.boats.map((b) => b.length)).toEqual((cls.boats ?? []).map((b) => b.lengthFt * 0.3048));
      });

      it("names each gun, and stands each chase gun at its port, its carriage inboard of it on the centre line's side (T17)", () => {
        expect(shape.guns.map((g) => g.id)).toEqual((cls.armament ?? []).map((g) => g.id));
        expect(shape.chase.map((c) => c.gun)).toEqual((cls.chasers ?? []).map((c) => c.gun));
        const half = shape.hull.lwl / 2;
        for (const c of shape.chase) {
          const g = shape.guns.find((x) => x.id === c.gun)!;
          const port = chasePortBody(shape.hull.lwl, g.side, c.port);
          expect(Math.sign(c.y)).toBe(g.side === "starboard" ? 1 : -1);
          expect(c.y).toBeCloseTo(port.y, 6);
          if (c.port === "bow") { expect(c.x).toBeLessThan(port.x); expect(c.x).toBeGreaterThan(port.x - g.length); expect(port.x).toBeCloseTo(half - 1, 6); }
          else { expect(c.x).toBeGreaterThan(port.x); expect(c.x).toBeLessThan(port.x + g.length); expect(port.x).toBeCloseTo(-(half - 0.5), 6); }
        }
      });

      it("puts her rail above the water and her masts in order from forward", () => {
        expect(shape.hull.rail).toBeGreaterThan(0.3);
        const xs = shape.masts.map((m) => m.x);
        expect([...xs].sort((a, b) => b - a)).toEqual(xs);
      });
    });
  }

  it("arms the frigate with long guns in the waist and carronades on the quarterdeck, each standing on its own deck", () => {
    const s = shapeOf(APOLLO);
    const upper = s.guns.filter((g) => g.deckId === "upper"), qd = s.guns.filter((g) => g.deckId === "quarterdeck");
    expect(upper).toHaveLength(26);
    expect(upper.every((g) => !g.carronade && g.deck === s.hull.deck)).toBe(true);
    expect(qd.filter((g) => g.carronade)).toHaveLength(10);
    expect(qd.every((g) => g.deck === s.hull.raised!.deck)).toBe(true);
    // A long 18-pounder is about nine feet; a 32-pounder carronade about four.
    expect(upper[0]!.length).toBeGreaterThan(2.4);
    expect(upper[0]!.length).toBeLessThan(3);
    expect(qd.find((g) => g.carronade)!.length).toBeLessThan(1.6);
  });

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
