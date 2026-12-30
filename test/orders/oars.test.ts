/**
 * Our boats under oars (docs/design/our-boats.md, 3; the user, 2026-12-30: "They should have oars/sweeps that can pull them into the wind or turn them quickly, when needed too"):
 * each side's oars push or back, and the hull, the wind and the stream do the rest.
 */
import { describe, expect, it } from "vitest";
import { norm180, toRad } from "../../src/core/angles.ts";
import { KNOT, toKnots } from "../../src/core/units.ts";
import { boatGoing, putInWater } from "../../src/orders/boats.ts";
import type { BoatOfficer } from "../../src/orders/boat-officer.ts";
import { createWorld, stepWorld, type Vessel, type World } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";

// A jolly boat of the ship's by another name: the world has the one so called up to her davits when she has no work.
const GIG = { ...ALBATROSS, boats: [...ALBATROSS.boats!, { ...ALBATROSS.boats!.find((b) => b.id === "jolly-boat")!, id: "gig" }] };

/** A boat in open water, heading north, her officer told to pull for a point `bearing` from her. */
function rowing(id: "first-cutter" | "gig", opts: { windKn?: number; from?: number; stream?: { east: number; north: number }; bearing?: number; off?: number; load?: number } = {}): { w: World; v: Vessel } {
  const w = createWorld({ cls: GIG, name: "Pelican", preset: "bare poles", heading: 90, speedKn: 0, wind: { from: opts.from ?? 0, kn: opts.windKn ?? 0.1 }, seed: 1, waveHeight: 0.3, weatherliness: { closeHauledTwa: 60, madeGoodTwa: 68 } });
  if (opts.stream) w.current = opts.stream;
  const v = putInWater(w, id, { vessel: id, x: 0, y: 0 }), off = opts.off ?? 50_000, a = toRad(opts.bearing ?? 0);
  Object.assign(v.ship, { x: 5000, y: 5000, u: 0, v: 0, r: 0, heading: 0 });
  const o: BoatOfficer = { kind: "boat", duty: "at-work", since: 0, course: [], leg: 0, plan: "bare poles", clear: true, sheer: 0, standingOff: false, runIn: false, say: [], oars: true, work: { aim: { x: 5000 + off * Math.sin(a), y: 5000 + off * Math.cos(a) }, off, ...(opts.load ? { load: opts.load } : {}) } };
  v.officer = o;
  return { w, v };
}
const run = (w: World, s: number, each: () => boolean | void = () => undefined): number => { for (let i = 0; i < s * 2; i++) { stepWorld(w); if (each() === true) return (i + 1) / 2; } return s; };
const pace = (r: { w: World; v: Vessel }): number => { run(r.w, 90); return toKnots(r.v.ship.u); };

describe("a boat under oars", () => {
  it("makes in a calm what her crew keep up: three knots for the cutter's eight, two and a half for the jolly boat's four", () => {
    expect(pace(rowing("first-cutter"))).toBeGreaterThan(2.8); expect(pace(rowing("first-cutter"))).toBeLessThan(3.1);
    expect(pace(rowing("gig"))).toBeGreaterThan(2.3); expect(pace(rowing("gig"))).toBeLessThan(2.6);
  });
  it("is slower dead into a fresh breeze, and still gets on; in a gale she hardly does", () => {
    for (const id of ["first-cutter", "gig"] as const) {
      const calm = pace(rowing(id)), fresh = pace(rowing(id, { windKn: 18 })), gale = pace(rowing(id, { windKn: 38 }));
      expect(fresh, id).toBeLessThan(calm); expect(fresh, id).toBeGreaterThan(1.2);
      expect(gale, id).toBeLessThan(1.6); expect(gale, id).toBeLessThan(fresh);
    }
  });
  it("is slower with six soldiers in her", () => {
    const light = pace(rowing("gig", { windKn: 12 })), laden = pace(rowing("gig", { windKn: 12, load: 6 }));
    expect(laden).toBeLessThan(light - 0.05); expect(laden).toBeGreaterThan(1);
  });
  it("turns about where she lies, one side pulling and the other backing, inside half a minute", () => {
    for (const id of ["first-cutter", "gig"] as const) {
      const { w, v } = rowing(id, { bearing: 180 }); let room = 0, opposed = false;
      const t = run(w, 90, () => {
        room = Math.max(room, Math.hypot(v.ship.x - 5000, v.ship.y - 5000));
        const { sides } = boatGoing(w, v);
        opposed ||= !!sides && sides.port !== sides.starboard && [sides.port, sides.starboard].includes("back") && [sides.port, sides.starboard].includes("pull");
        return Math.abs(norm180(v.ship.heading - 180)) < 15;
      });
      expect(t, id).toBeLessThan(30); expect(t, id).toBeGreaterThan(6); expect(room, id).toBeLessThan(5); expect(opposed, id).toBe(true);
    }
  });
  it("comes round upon her course without swinging past it and back", () => {
    const { w, v } = rowing("first-cutter", { bearing: 90 }); run(w, 40); let worst = 0;
    run(w, 60, () => { worst = Math.max(worst, Math.abs(norm180(v.ship.heading - 90))); });
    expect(worst).toBeLessThan(6);
  });
  it("lays her head up the stream, and makes a straight track across it", () => {
    const { w, v } = rowing("gig", { stream: { east: KNOT, north: 0 }, off: 400 }); let wide = 0;
    run(w, 400, () => { if (v.ship.y < 5380) wide = Math.max(wide, Math.abs(v.ship.x - 5000)); });
    expect(wide).toBeLessThan(15); expect(v.ship.y).toBeGreaterThan(5380);
  });
});
