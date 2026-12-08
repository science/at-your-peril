/**
 * The master's estimate of another vessel's course and speed (docs/design/keeping-station.md,
 * K2): bearings by compass and ranges by the angle of her masthead, taken every few seconds and
 * fitted over a minute and a half. No chance: the error is rounding and lag.
 */
import { describe, expect, it } from "vitest";
import { createEstimate, fixIn, observe, type VesselEstimate } from "../../src/crew/estimate.ts";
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

  // The watch on vessels, V2: the time to a first figure depends on her range.
  const firstFigure = (range: number) => {
    const est = createEstimate();
    let at = -1;
    const me = { x: 0, y: 0 }, it = { x: range * Math.sin(toRad(40)), y: range * Math.cos(toRad(40)) };
    for (let t = 0; t < 400 && at < 0; t += DT) {
      it.x += Math.sin(toRad(100)) * 4 * KNOT * DT; it.y += Math.cos(toRad(100)) * 4 * KNOT * DT;
      me.x += 5 * KNOT * DT;
      observe(est, t, me, it);
      if (est.ready) at = t;
    }
    return { at, est };
  };

  it("within seven cables he has her figure in three quarters of a minute; at a mile in one; at three miles in two and a half", () => {
    expect(firstFigure(30).at).toBe(45);
    expect(firstFigure(1300).at).toBe(45);
    expect(firstFigure(1852).at).toBe(60);
    expect(firstFigure(3 * 1852).at).toBe(145);
  });

  it("the first figure is good to a quarter of a knot, near or far", () => {
    for (const range of [30, 500, 1300, 1852, 2 * 1852, 3 * 1852]) expect(Math.abs(kn(firstFigure(range).est) - 4), `${range} m`).toBeLessThan(0.25);
  });

  it("says how much longer a figure will take, falling to nothing as the sightings come in", () => {
    const est = createEstimate();
    const her = { x: 1300, y: 0 };
    expect(fixIn(est, 1300)).toBe(50); // not yet sighted: the sightings' span, and up to one interval before the first
    observe(est, 0, { x: 0, y: 0 }, her);
    expect(fixIn(est, 1300)).toBe(45);
    for (let t = 5; t <= 20; t += 5) observe(est, t, { x: 0, y: 0 }, her);
    expect(fixIn(est, 1300)).toBe(25);
    expect(fixIn(est, 2 * 1852)).toBe(85); // further off, more is wanted
    for (let t = 25; t <= 45; t += 5) observe(est, t, { x: 0, y: 0 }, her);
    expect(est.ready).toBe(true);
    expect(fixIn(est, 1300)).toBe(0);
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
