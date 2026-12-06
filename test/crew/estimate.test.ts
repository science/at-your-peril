/**
 * The master's estimate of another vessel's course and speed (docs/design/keeping-station.md,
 * K2): bearings by compass and ranges by the angle of her masthead, taken every few seconds and
 * fitted over a minute and a half. No chance: the error is rounding and lag.
 */
import { describe, expect, it } from "vitest";
import { createEstimate, observe, type VesselEstimate } from "../../src/crew/estimate.ts";
import { KNOT } from "../../src/core/units.ts";

const DT = 0.5;
const toRad = (d: number) => (d * Math.PI) / 180;

/** Watch a vessel from a frigate for `seconds`; each moves on its own course and speed (kn), which may change with time. */
function watch(seconds: number, her: (t: number) => { course: number; kn: number }, us = { course: 90, kn: 5 }, start = { x: 300, y: 400 }, est: VesselEstimate = createEstimate()) {
  const me = { x: 0, y: 0 }, it = { ...start };
  for (let t = 0; t < seconds; t += DT) {
    const h = her(t);
    it.x += Math.sin(toRad(h.course)) * h.kn * KNOT * DT; it.y += Math.cos(toRad(h.course)) * h.kn * KNOT * DT;
    me.x += Math.sin(toRad(us.course)) * us.kn * KNOT * DT; me.y += Math.cos(toRad(us.course)) * us.kn * KNOT * DT;
    observe(est, t, me, it);
  }
  return est;
}
const kn = (e: VesselEstimate) => e.speed! / KNOT;
const angleOff = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

describe("the master's estimate of her course and speed", () => {
  it("has no figure until he has watched her for most of a minute", () => {
    const e = watch(30, () => ({ course: 100, kn: 4 }));
    expect(e.ready).toBe(false);
    expect(e.speed).toBeUndefined();
  });

  it("then has her speed within a fifth of a knot, and her course within a few degrees", () => {
    const e = watch(120, () => ({ course: 100, kn: 4 }));
    expect(e.ready).toBe(true);
    expect(Math.abs(kn(e) - 4)).toBeLessThan(0.2);
    expect(angleOff(e.course!, 100)).toBeLessThan(4);
  });

  it("is as good two miles off as a cable off, near enough", () => {
    const e = watch(120, () => ({ course: 100, kn: 4 }), { course: 90, kn: 5 }, { x: 3000, y: 2500 });
    expect(Math.abs(kn(e) - 4)).toBeLessThan(0.4);
  });

  it("lags when she alters course, and catches up within a couple of minutes", () => {
    const her = (t: number) => ({ course: t < 180 ? 100 : 160, kn: 4 });
    const soon = watch(195, her);
    expect(angleOff(soon.course!, 160)).toBeGreaterThan(20); // fifteen seconds after: still mostly the old course
    const later = watch(180 + 120, her);
    expect(angleOff(later.course!, 160)).toBeLessThan(5);
  });

  it("gives the same figures every time", () => {
    const a = watch(150, () => ({ course: 230, kn: 3.5 })), b = watch(150, () => ({ course: 230, kn: 3.5 }));
    expect([a.east, a.north]).toEqual([b.east, b.north]);
  });
});
