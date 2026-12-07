import { describe, expect, it } from "vitest";
import { detectContacts, type ContactState } from "../../src/contact/contact.ts";
import { createObject, footprintSegment } from "../../src/objects/objects.ts";
import { capsuleToPolygon } from "../../src/core/shapes.ts";
import { Rng } from "../../src/core/rng.ts";
import { hullPolygon } from "../../src/ship/outline.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { describeEvent } from "../../src/present/text.ts";
import { frigateAtSea, sail } from "../orders/support.ts";
import { ours } from "../../src/orders/world.ts";

const HULL = { lwl: 41.5, beam: 11.68 };
const buoy = (x: number, y: number) => createObject("can", { id: "2", name: "No. 2", x, y });
const north = (y: number, x = 0) => ({ x, y, heading: 0 });
const fresh = (): ContactState => ({ touching: {} });

describe("collisions between the hull and things in the sea", () => {
  it("head-on: the stem strikes a buoy right ahead", () => {
    const r = detectContacts(fresh(), HULL, north(-25), north(-21), 0.5, [buoy(0, 0)]);
    expect(r.started).toHaveLength(1);
    expect(r.started[0]).toMatchObject({ object: "2", part: "stem", side: null });
    expect(r.started[0]!.speedKn).toBeCloseTo((4 / 0.5) / (1852 / 3600), 1);
  });

  it("glancing: a buoy close alongside scrapes down her starboard side", () => {
    const r = detectContacts(fresh(), HULL, north(-2), north(0), 0.5, [buoy(HULL.beam / 2 + 0.4, 0)]);
    expect(r.started[0]).toMatchObject({ part: "side", side: "starboard" });
  });

  it("a miss by a metre is no contact", () => {
    const r = detectContacts(fresh(), HULL, north(-2), north(0), 0.5, [buoy(HULL.beam / 2 + 0.75 + 1, 0)]);
    expect(r.started).toEqual([]);
  });

  it("a step long enough to carry her right past a buoy still finds it", () => {
    const r = detectContacts(fresh(), HULL, north(-40), north(40), 0.5, [buoy(0, 0)]);
    expect(r.started).toHaveLength(1);
  });

  it("one event when a contact starts and one when it ends", () => {
    const st = fresh();
    const b = [buoy(HULL.beam / 2 + 0.4, 0)];
    expect(detectContacts(st, HULL, north(-2), north(0), 0.5, b).started).toHaveLength(1);
    expect(detectContacts(st, HULL, north(0), north(2), 0.5, b).started).toHaveLength(0); // still alongside
    const later = detectContacts(st, HULL, north(40), north(42), 0.5, b);
    expect(later.ended).toEqual(["2"]);
    expect(st.touching).toEqual({});
  });

  it("in the world: sailing onto a buoy raises the contact, reported by the officer of the watch", () => {
    const w = frigateAtSea({ heading: 90, speedKn: 6 }); // heading east on a beam reach
    sail(w, 30);
    // 60 m dead ahead along her track over the ground (she makes leeway).
    const cog = (ours(w).tel!.cogDeg * Math.PI) / 180;
    w.objects.push(buoy(ours(w).ship.x + 60 * Math.sin(cog), ours(w).ship.y + 60 * Math.cos(cog)));
    const events = sail(w, 120, (types) => types.includes("ContactStarted"));
    const hit = events.find((e) => e.type === "ContactStarted")!;
    expect(hit).toMatchObject({ significance: 2, data: { object: "2" } });
    expect(["stem", "bow"]).toContain(hit.data!.part); // her track over the ground runs off the centreline by the leeway
    expect(describeEvent(hit, w)).toMatch(/No\. 2/);
    expect(snapshot(w).objects[0]!.touching).toBe(true);
  });
});

describe("an object out of the hull's reach is passed over without laying down her outline", () => {
  // The same answer as measuring every object against the outline at every pose on the way, which
  // is done here the long way: no contact missed at the edge of her reach, and none invented.
  const kinds = ["can", "mark-boat", "hoy"] as const;
  type P = ReturnType<typeof north>;
  /** Whether the object touches the outline at any of `n` poses from `prev` to `now` (no turn between them). */
  const touchesTheLongWay = (prev: P, now: P, n: number, o: ReturnType<typeof createObject>) => {
    const [a, b] = footprintSegment(o);
    for (let i = 1; i <= n; i++) {
      const pose = { x: prev.x + (now.x - prev.x) * (i / n), y: prev.y + (now.y - prev.y) * (i / n), heading: prev.heading };
      if (capsuleToPolygon(a, b, hullPolygon(HULL.lwl, HULL.beam, pose)) <= o.footprint.radius) return true;
    }
    return false;
  };
  /** An object somewhere between touching her side and well beyond the furthest any part of her reaches. */
  const about = (rng: Rng, kind: (typeof kinds)[number]) => {
    const bearing = rng.next() * 2 * Math.PI, range = 4 + rng.next() * 40;
    return createObject(kind, { id: "x", name: "x", x: range * Math.sin(bearing), y: range * Math.cos(bearing), heading: rng.next() * 360 });
  };

  it("lying still: agrees with the long way for buoys, boats and the hoy all about her", () => {
    const rng = new Rng(7);
    let touching = 0;
    for (let n = 0; n < 3000; n++) {
      const pose = { x: 0, y: 0, heading: rng.next() * 360 }, o = about(rng, kinds[n % 3]!);
      const long = touchesTheLongWay(pose, pose, 1, o);
      expect(detectContacts(fresh(), HULL, pose, pose, 0.5, [o]).started.length, `no. ${n}, a ${o.kind} ${Math.hypot(o.x, o.y).toFixed(1)} m off`).toBe(long ? 1 : 0);
      if (long) touching++;
    }
    expect(touching).toBeGreaterThan(300);
    expect(touching).toBeLessThan(2700);
  });

  it("moving: agrees with the long way for buoys she passes among", () => {
    const rng = new Rng(8);
    let touching = 0;
    for (let n = 0; n < 3000; n++) {
      // 5.9 m in the step, past a buoy of 0.75 m radius: eight poses on the way.
      const heading = rng.next() * 360, way = rng.next() * 2 * Math.PI;
      const prev = { x: -2.95 * Math.sin(way), y: -2.95 * Math.cos(way), heading }, now = { x: 2.95 * Math.sin(way), y: 2.95 * Math.cos(way), heading };
      const o = about(rng, "can");
      const long = touchesTheLongWay(prev, now, 8, o);
      expect(detectContacts(fresh(), HULL, prev, now, 0.5, [o]).started.length, `no. ${n}, ${Math.hypot(o.x, o.y).toFixed(1)} m off`).toBe(long ? 1 : 0);
      if (long) touching++;
    }
    expect(touching).toBeGreaterThan(300);
    expect(touching).toBeLessThan(2700);
  });

  it("a contact ends when the object is left far astern", () => {
    const st = fresh(), b = [buoy(HULL.beam / 2 + 0.4, 0)];
    expect(detectContacts(st, HULL, north(-2), north(0), 0.5, b).started).toHaveLength(1);
    expect(detectContacts(st, HULL, north(400), north(404), 0.5, b).ended).toEqual(["2"]);
    expect(st.touching).toEqual({});
  });

  it("far off, an object costs no outline: a thousand of them are passed in a step as quickly as none", () => {
    const far = Array.from({ length: 1000 }, (_, i) => createObject("can", { id: `b${i}`, name: "far", x: 500 + i, y: 500 }));
    const st = fresh();
    const t0 = performance.now();
    for (let i = 0; i < 200; i++) detectContacts(st, HULL, north(i), north(i + 4), 0.5, far);
    const ms = performance.now() - t0;
    // 200,000 objects passed. With an outline laid down for each, about 20 microseconds apiece: four seconds.
    expect(ms).toBeLessThan(1000);
  });
});
