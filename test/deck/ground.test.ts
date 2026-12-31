/** Where men may stand on a deck, and where two ships that touch may be crossed (docs/design/boarding-while-fighting.md, B9): the fight's figures go by it. */
import { describe, expect, it } from "vitest";
import { halfBreadthAt } from "../../src/core/shapes.ts";
import { shapeOf } from "../../src/ship/shape.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { crossingAt, groundOf, gunsBetween, inHers, inOurs, outOfThings, placeOf } from "../../tools/deck/src/ground.ts";

const brig = shapeOf(ALBATROSS);
const beside = { ahead: 10, right: 9.3, turned: 0 };

describe("where men may stand", () => {
  it("is inside her bulwarks, clear of her masts, guns and boats, and no two places are one", () => {
    for (const shape of [brig, shapeOf(APOLLO)]) {
      const g = groundOf(shape);
      for (const p of g) {
        expect(Math.abs(p.y)).toBeLessThan(halfBreadthAt(shape.hull.outline, p.x) - 0.35);
        for (const m of shape.masts) expect(Math.hypot(p.x - m.x, p.y)).toBeGreaterThan(m.radius + 0.4);
        for (const gun of shape.guns) if (Math.abs(gun.y) > 0.8 && Math.sign(gun.y) === Math.sign(p.y) && Math.abs(gun.x - p.x) < 0.3) expect(Math.abs(p.y)).toBeLessThan(Math.abs(gun.y) - gun.length * 0.4);
        expect(outOfThings(shape, p.x, p.y)).toEqual({ x: p.x, y: p.y });
      }
      for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) expect(Math.hypot(g[i]!.x - g[j]!.x, g[i]!.y - g[j]!.y)).toBeGreaterThan(0.42);
    }
  });
  it("has room for a boarding party in each part of a brig", () => {
    const n = (place: string) => groundOf(brig).filter((p) => p.place === place).length;
    expect(n("quarterdeck")).toBeGreaterThan(80); expect(n("waist")).toBeGreaterThan(50); expect(n("forecastle")).toBeGreaterThan(12);
    expect(placeOf(brig, -8)).toBe("quarterdeck"); expect(placeOf(brig, 2)).toBe("waist"); expect(placeOf(brig, 11)).toBe("forecastle");
  });
  it("puts a man who has walked into a mast or the boats beside them", () => {
    const main = brig.masts.find((m) => m.id === "main")!;
    expect(Math.hypot(outOfThings(brig, main.x + 0.1, 0).x - main.x, outOfThings(brig, main.x + 0.1, 0).y)).toBeGreaterThan(0.5);
    expect(Math.abs(outOfThings(brig, 2, 0.4).y)).toBeGreaterThan(1.4);
  });
});

describe("where the ships may be crossed", () => {
  it("says how far in the guns stand between two places along a side, and that there are none where there are none", () => {
    const g = brig.guns.filter((q) => q.y > 0.8).sort((a, b) => a.x - b.x), a = g[1]!, b = g[2]!, y = gunsBetween(brig, 1, a.x - 1, b.x + 1)!;
    expect(y).toBeGreaterThan(1); expect(y).toBeLessThan(a.y);
    expect(gunsBetween(brig, 1, a.x + 0.6, b.x - 0.6)).toBeNull(); expect(gunsBetween(brig, -1, b.x + 1, a.x - 1)).toBeCloseTo(y, 1);
  });
  it("takes a place in her to the same place in ours and back", () => {
    const lie = { ahead: 10, right: 9, turned: 20 }, p = { x: -4, y: 3 }, q = inHers(lie, inOurs(lie, p));
    expect(q.x).toBeCloseTo(p.x); expect(q.y).toBeCloseTo(p.y);
    // Turned to starboard, her bow stands farther out to starboard than her stern.
    expect(inOurs(lie, { x: 10, y: 0 }).y).toBeGreaterThan(inOurs(lie, { x: -10, y: 0 }).y);
  });
  it("is where the two sides are nearest, in the parts the way joins", () => {
    const c = crossingAt(brig, brig, beside, { ours: "waist", hers: "quarterdeck" });
    expect(c.gap).toBeLessThan(1);
    expect(placeOf(brig, c.ours.x)).toBe("waist"); expect(placeOf(brig, c.hers.x)).toBe("quarterdeck");
    expect(c.ours.y).toBeGreaterThan(3); expect(c.hers.y).toBeLessThan(-3);
  });
  it("is on the other side when she lies to larboard, and follows her as she swings", () => {
    const c = crossingAt(brig, brig, { ahead: -10, right: -9.3, turned: 0 }, { ours: "quarterdeck", hers: "waist" });
    expect(c.ours.y).toBeLessThan(-2); expect(c.hers.y).toBeGreaterThan(2);
    const swung = crossingAt(brig, brig, { ahead: 10, right: 11.6, turned: 12 }, { ours: "waist", hers: "quarterdeck" });
    expect(swung.hers.x).toBeLessThan(crossingAt(brig, brig, beside, { ours: "waist", hers: "quarterdeck" }).hers.x);
  });
  it("goes over where they do touch when the parts themselves lie apart, and on along her rail", () => {
    const c = crossingAt(brig, brig, beside, { ours: "forecastle", hers: "forecastle" });
    expect(c.gap).toBeLessThan(2.5);
    expect(c.along).toBeDefined();
    expect(placeOf(brig, c.along!.x)).toBe("forecastle");
  });
});
