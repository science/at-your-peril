/**
 * Two hulls meeting (src/contact/hulls.ts; boarding-while-fighting.md, B3): tested by their true outlines, each given a
 * shove and a turn by the masses and by where the blow falls. Momentum is kept, energy is only ever lost, the hulls are
 * never left one in the other, and a heavy ship is not sailed through.
 */
import { describe, expect, it } from "vitest";
import { KNOT } from "../../src/core/units.ts";
import { collide, kineticEnergy, momentum, overlap, part, type Moving, type Shape } from "../../src/contact/hulls.ts";
import { hullOutline } from "../../src/ship/outline.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import type { ShipClass } from "../../src/ship/types.ts";

const DT = 0.5;
/** A ship of this class at (x, y) heading so, with so much way (knots ahead, and to starboard) and turning (deg/s). */
function ship(cls: ShipClass, x: number, y: number, heading: number, kn = 0, leeKn = 0, turn = 0): Moving {
  const m = cls.hull.displacement, h = (heading * Math.PI) / 180, u = kn * KNOT, v = leeKn * KNOT;
  return {
    x, y, heading, east: u * Math.sin(h) + v * Math.cos(h), north: u * Math.cos(h) - v * Math.sin(h), r: (turn * Math.PI) / 180,
    mx: m * (1 + cls.hull.addedMassSurge), my: m * (1 + cls.hull.addedMassSway), iz: m * cls.hull.yawGyration ** 2,
  };
}
const hull = (cls: ShipClass): Shape => ({ body: hullOutline(cls.hull.lwl, cls.hull.beam) });
const on = (m: Moving, dt: number): Moving => ({ ...m, x: m.x + m.east * dt, y: m.y + m.north * dt, heading: m.heading + ((m.r * 180) / Math.PI) * dt });

/** Both run on, step by step, meeting as they will: what the first blow did, and how deep they were ever left one in the other. */
function run(a: Moving, b: Moving, A: ShipClass, B: ShipClass, seconds: number) {
  let deepest = 0, first: ReturnType<typeof collide>[number] | null = null, blows = 0;
  let lost = 0, gained = 0, shoved = 0;
  for (let t = 0; t < seconds; t += DT) {
    const a1 = on(a, DT), b1 = on(b, DT);
    const a2 = { ...a1 }, b2 = { ...b1 };
    const met = collide(a, a1, b, b1, DT, [{ a: hull(A), b: hull(B) }]);
    for (const m of met) { first ??= m; blows++; }
    if (met.length) {
      // Judged on the headings they met on, for the water carried along weighs more sideways than ahead.
      const at = (m: Moving, h: number) => ({ ...m, heading: h }), hA = met[0]!.poseA.heading, hB = met[0]!.poseB.heading;
      const e = kineticEnergy(at(a2, hA)) + kineticEnergy(at(b2, hB)) - kineticEnergy(at(a1, hA)) - kineticEnergy(at(b1, hB));
      const p = momentum(at(a2, hA), at(b2, hB)), q = momentum(at(a1, hA), at(b1, hB));
      lost += Math.max(0, e); gained = Math.max(gained, -e);
      shoved = Math.max(shoved, Math.hypot(p.east - q.east, p.north - q.north) / Math.hypot(p.east, p.north));
    }
    a = a1; b = b1;
    part(a, b, [{ a: hull(A), b: hull(B) }]);
    deepest = Math.max(deepest, overlap(a, hull(A), b, hull(B)));
  }
  return { a, b, deepest, first, blows, lost, gained, shoved };
}

const CASES: [string, () => [Moving, Moving, ShipClass, ShipClass]][] = [
  ["bow into her side amidships", () => [ship(ALBATROSS, -25, 0, 90, 4), ship(ALBATROSS, 0, 0, 0), ALBATROSS, ALBATROSS]],
  ["bow into her quarter, both with way on", () => [ship(ALBATROSS, -22, -25, 45, 4), ship(ALBATROSS, 0, 0, 0, 1), ALBATROSS, ALBATROSS]],
  ["side to side", () => [ship(ALBATROSS, -11, 2, 0, 2, 1), ship(ALBATROSS, 0, 0, 5, 1), ALBATROSS, ALBATROSS]],
  ["a brig into a frigate", () => [ship(ALBATROSS, -25, 5, 90, 4), ship(APOLLO, 0, 0, 0), ALBATROSS, APOLLO]],
  ["a frigate into a brig, turning", () => [ship(APOLLO, -35, 6, 90, 3, 0, 1), ship(ALBATROSS, 0, 0, 20, 2), APOLLO, ALBATROSS]],
  ["stem to stem", () => [ship(ALBATROSS, 0.5, -30, 0, 3), ship(ALBATROSS, 0, 0, 180, 2), ALBATROSS, ALBATROSS]],
];

describe("two hulls meeting", () => {
  it.each(CASES)("%s: they meet, momentum is kept, energy is lost and never gained, and they are never left one in the other", (_name, make) => {
    const r = run(...make(), 40);
    expect(r.blows).toBeGreaterThan(0);
    expect(r.shoved).toBeLessThan(0.002);
    expect(r.lost).toBeGreaterThan(0);
    expect(r.gained).toBeLessThan(r.lost * 1e-3);
    expect(r.first!.lost).toBeGreaterThan(0);
    expect(r.deepest).toBeLessThan(0.03);
  });

  it("the blow itself keeps momentum to the last figure, and turns each by its moment about her own centre", () => {
    let a = ship(ALBATROSS, -18, -3, 75, 4), b = ship(APOLLO, 0, 0, 0, 1);
    for (let i = 0; i < 20; i++) {
      const a1 = on(a, DT), b1 = on(b, DT), a2 = { ...a1 }, b2 = { ...b1 };
      const [blow] = collide(a, a1, b, b1, DT, [{ a: hull(ALBATROSS), b: hull(APOLLO) }]);
      if (!blow) { a = a1; b = b1; continue; }
      const at = (m: Moving, h: number) => ({ ...m, heading: h }), hA = blow.poseA.heading, hB = blow.poseB.heading;
      const p = momentum(at(a2, hA), at(b2, hB)), q = momentum(at(a1, hA), at(b1, hB));
      expect(q.east).toBeCloseTo(p.east, 3);
      expect(q.north).toBeCloseTo(p.north, 3);
      const moment = (o: { x: number; y: number }) => blow.impulse.east * (blow.at.y - o.y) - blow.impulse.north * (blow.at.x - o.x);
      expect(a1.iz * a1.r).toBeCloseTo(-moment(blow.poseA), 0);
      expect(b1.iz * b1.r).toBeCloseTo(moment(blow.poseB), 0);
      // And what it says was lost is what they no longer have.
      const had = kineticEnergy(at(a2, hA)) + kineticEnergy(at(b2, hB)), have = kineticEnergy(at(a1, hA)) + kineticEnergy(at(b1, hB));
      expect(blow.lost).toBeCloseTo(had - have, 1);
      return;
    }
    throw new Error("they never met");
  });

  it("a brig of 400 tonnes straight into the stern of another at one knot: they lose about the plan's 26 thousand joules, and sixteen times it at four", () => {
    const at = (kn: number) => { const r = run(ship(ALBATROSS, 0, -30, 0, kn), ship(ALBATROSS, 0, 0, 0), ALBATROSS, ALBATROSS, 60); return r.first!.lost; };
    expect(at(1) / 1000).toBeGreaterThan(24);
    expect(at(1) / 1000).toBeLessThan(30);
    expect(at(4) / at(1)).toBeCloseTo(16, 1);
  });

  it("a brig does not sail through a frigate: she is stopped, and the frigate hardly moved", () => {
    const r = run(ship(ALBATROSS, -25, 2, 90, 4), ship(APOLLO, 0, 0, 0), ALBATROSS, APOLLO, 60);
    expect(r.a.x).toBeLessThan(0);
    expect(r.a.east).toBeLessThan(1.5 * KNOT);
    expect(r.b.east).toBeLessThan(1.5 * KNOT);
  });

  it("a glancing blow turns both, takes some of the way and not all", () => {
    // She comes up on the other's larboard quarter at a small angle, and strikes with her starboard bow.
    const r = run(ship(ALBATROSS, -13, -14, 20, 4), ship(ALBATROSS, 0, 0, 0, 1), ALBATROSS, ALBATROSS, 12);
    expect(r.blows).toBeGreaterThan(0);
    const way = Math.hypot(r.a.east, r.a.north) / KNOT;
    expect(way).toBeLessThan(3.9);
    expect(way).toBeGreaterThan(2);
    expect(r.a.r).toBeLessThan(0); // her head is thrown off, to larboard
    expect(r.b.r).toBeLessThan(0); // the other's quarter is shoved to starboard, so her head goes to larboard
  });

  it("one that cannot be moved (aground) is not, and takes no way", () => {
    const b = { ...ship(ALBATROSS, 0, 0, 0), fixed: true };
    const r = run(ship(ALBATROSS, -25, 0, 90, 3), b, ALBATROSS, ALBATROSS, 40);
    expect([r.b.x, r.b.y, r.b.heading, r.b.east, r.b.north, r.b.r]).toEqual([0, 0, 0, 0, 0, 0]);
    expect(r.a.east).toBeLessThanOrEqual(0);
  });

  it("fast ships are not passed one through the other between two steps", () => {
    const r = run(ship(ALBATROSS, -40, 0, 90, 12), ship(ALBATROSS, 0, 0, 0), ALBATROSS, ALBATROSS, 20);
    expect(r.blows).toBeGreaterThan(0);
    expect(r.deepest).toBeLessThan(0.03);
  });

  it("a blow limited to what a spar will bear before it breaks takes that much and no more", () => {
    const a = ship(ALBATROSS, -18, 0, 90, 4), b = ship(ALBATROSS, 0, 0, 0), a1 = on(a, 1), b1 = on(b, 1);
    const met = collide(a, a1, b, b1, 1, [{ a: hull(ALBATROSS), b: hull(ALBATROSS), bears: 5000 }]);
    expect(met[0]!.broke).toBe(true);
    expect(met[0]!.lost).toBeCloseTo(5000, 0);
    expect(a1.east).toBeGreaterThan(3.8 * KNOT);
  });
});
