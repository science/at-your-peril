/**
 * Contact with a vessel that moves (docs/design/the-hoy.md): its speed is measured relative to
 * her, and she gives way before the frigate's greater mass, so the hulls never pass through.
 */
import { describe, expect, it } from "vitest";
import { KNOT } from "../../src/core/units.ts";
import { capsuleToPolygon } from "../../src/core/shapes.ts";
import { detectContacts, separate, type ContactState } from "../../src/contact/contact.ts";
import { footprintSegment, createObject } from "../../src/objects/objects.ts";
import { stepMotion, underWay } from "../../src/objects/motion.ts";
import { hullPolygon } from "../../src/ship/outline.ts";

const HULL = { lwl: 41.5, beam: 11.68 };
const fresh = (): ContactState => ({ touching: {} });
/** A hoy heading north at `kn`, her centre `x` m east of the frigate's. */
function hoyAt(x: number, y: number, kn: number) {
  const o = createObject("hoy", { id: "hoy", name: "the hoy", x, y, heading: 0 });
  underWay(o, 0, kn * KNOT);
  return o;
}

describe("contact with a vessel under way", () => {
  it("alongside at the same speed, closing slowly sideways, the contact is gentle: its speed is relative to her", () => {
    const o = hoyAt(HULL.beam / 2 + 3 + 0.1, 0, 4);
    const d = 4 * KNOT * 0.5; // both run 1 m north in the step; the frigate closes 0.15 m sideways
    const r = detectContacts(fresh(), HULL, { x: 0, y: 0, heading: 0 }, { x: 0.15, y: d, heading: 0 }, 0.5, [o]);
    expect(r.started).toHaveLength(1);
    expect(r.started[0]!.speedKn).toBeLessThan(0.7);
    expect(r.started[0]!.speedKn).toBeGreaterThan(0.4);
  });

  it("overtaking her fast, the same touch is hard", () => {
    const o = hoyAt(HULL.beam / 2 + 3 + 0.1, 0, 0);
    const r = detectContacts(fresh(), HULL, { x: 0, y: 0, heading: 0 }, { x: 0.15, y: 4 * KNOT * 0.5, heading: 0 }, 0.5, [o]);
    expect(r.started[0]!.speedKn).toBeGreaterThan(3.5);
  });

  it("pressed by the frigate, she is pushed clear: the hulls do not overlap", () => {
    const o = hoyAt(HULL.beam / 2 + 1, 0, 4); // 2 m into the frigate's side
    const pose = { x: 0, y: 0, heading: 0 };
    separate(HULL, pose, o);
    const [a, b] = footprintSegment(o);
    expect(capsuleToPolygon(a, b, hullPolygon(HULL.lwl, HULL.beam, pose))).toBeGreaterThanOrEqual(o.footprint.radius - 0.01);
    expect(o.x).toBeGreaterThan(HULL.beam / 2 + 1);
  });

  it("a buoy is never pushed: moored things stay where they are", () => {
    const buoy = createObject("can", { id: "b", name: "b", x: HULL.beam / 2, y: 0 });
    separate(HULL, { x: 0, y: 0, heading: 0 }, buoy);
    expect([buoy.x, buoy.y]).toEqual([HULL.beam / 2, 0]);
  });

  it("left alone after the push, she sails on as before", () => {
    const o = hoyAt(HULL.beam / 2 + 1, 0, 4);
    separate(HULL, { x: 0, y: 0, heading: 0 }, o);
    const x = o.x;
    for (let i = 0; i < 20; i++) stepMotion(o, 0.5, { east: 0, north: 0 });
    expect(o.x).toBeCloseTo(x, 6);
    expect(o.y).toBeCloseTo(4 * KNOT * 10, 3);
  });
});

describe("pressed alongside", () => {
  it("she is left just touching, so one contact lasts as long as the pressing does: no flicker of new contacts", () => {
    const o = createObject("hoy", { id: "hoy", name: "the hoy", x: HULL.beam / 2 + 2.5, y: 0, heading: 0 });
    underWay(o, 0, 0);
    const st = fresh();
    let started = 0;
    for (let i = 0; i < 40; i++) {
      const prev = { x: i * 0.01, y: 0, heading: 0 }, now = { x: (i + 1) * 0.01, y: 0, heading: 0 }; // she presses sideways, a centimetre a step
      started += detectContacts(st, HULL, prev, now, 0.5, [o]).started.length;
      separate(HULL, now, o);
    }
    expect(started).toBe(1);
  });
});

describe("how hard: the closing speed into her side", () => {
  it("sliding along her side at two knots while closing slowly is a gentle closing, though the hulls pass fast", () => {
    const o = hoyAt(HULL.beam / 2 + 3 + 0.1, 0, 2); // she makes 2 knots north; the frigate 4
    const r = detectContacts(fresh(), HULL, { x: 0, y: 0, heading: 0 }, { x: 0.15, y: 4 * KNOT * 0.5, heading: 0 }, 0.5, [o]);
    expect(r.started[0]!.speedKn).toBeGreaterThan(1.9);
    expect(r.started[0]!.closingKn).toBeLessThan(0.7);
    expect(r.started[0]!.closingKn).toBeGreaterThan(0.4);
  });
});
