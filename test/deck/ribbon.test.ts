/**
 * The ribbon of bearings (tools/deck/src/ribbon.ts; the user's UAT of the first command, 2026-12-17):
 * its ticks and words in the picture's field and in the glass's, and her head and the course she steers
 * marked on it, pinned to its ends when out of its span.
 */
import { describe, expect, it } from "vitest";
import { courseGlide, GLIDE_S, ribbonAt, ribbonTicks, type Glide } from "../../tools/deck/src/ribbon.ts";

describe("the ribbon's ticks", () => {
  it("in the picture's field: a tick and a name at every point of the compass", () => {
    const ticks = ribbonTicks(0, 80);
    expect(ticks.every((t) => Math.abs(t.bearing / 11.25 - Math.round(t.bearing / 11.25)) < 1e-9)).toBe(true);
    expect(ticks.find((t) => Math.abs(t.bearing) < 1e-9)!.label).toBe("N");
    expect(ticks.filter((t) => t.label).length).toBe(ticks.length);
  });

  it("with the glass up: a tick every degree, its figure every five, and the points named where they fall", () => {
    const ticks = ribbonTicks(272, 10);
    const bearings = ticks.map((t) => t.bearing);
    expect(bearings).toContain(268);
    expect(bearings).toContain(276);
    expect(ticks.find((t) => t.bearing === 270)!.label).toBe("W");
    expect(ticks.find((t) => t.bearing === 275)!.label).toBe("275°");
    // A point that falls between the degrees: W by N, at 281.25, is named in a field that holds it.
    const wide = ribbonTicks(280, 12);
    expect(wide.find((t) => Math.abs(t.bearing - 281.25) < 1e-9)!.label).toBe("WbN");
    // The figure for 280 stands clear of the point's name, not beside it.
    expect(wide.find((t) => t.bearing === 280)!.label).toBeNull();
  });

  it("never names more than fits: no labels closer than a degree and a half in the glass", () => {
    const named = ribbonTicks(5, 12).filter((t) => t.label).map((t) => t.bearing).sort((a, b) => a - b);
    for (let i = 1; i < named.length; i++) expect(named[i]! - named[i - 1]!).toBeGreaterThanOrEqual(1.5);
  });
});

describe("a bearing marked on the ribbon", () => {
  const W = 1400;
  it("stands at its place in the span, the centre at the middle", () => {
    expect(ribbonAt(90, 90, 80, W)).toEqual({ x: 700, pinned: 0 });
    expect(ribbonAt(110, 90, 80, W).x).toBeCloseTo(700 + 20 * (W / 80));
    expect(ribbonAt(70, 90, 80, W).pinned).toBe(0);
  });

  it("is pinned to the end nearer it by bearing when out of the span, the short way round", () => {
    expect(ribbonAt(200, 90, 80, W)).toEqual({ x: W - 12, pinned: 1 });
    expect(ribbonAt(350, 90, 80, W)).toEqual({ x: 12, pinned: -1 });
    expect(ribbonAt(5, 350, 10, W).pinned).toBe(1);
  });
});

describe("the course mark glides (T165 item 6, the user: 'have it glide slowly as the course is adjusted')", () => {
  const d = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
  const run = (aims: (t: number) => number, key: (t: number) => string, until: number, from = 0) => {
    const out: { t: number; shown: number }[] = [];
    let g: Glide | null = null;
    for (let t = from; t <= until + 1e-9; t += 1 / 60) {
      const r = courseGlide(g, aims(t), key(t), t);
      g = r.glide;
      out.push({ t, shown: r.shown });
    }
    return out;
  };

  it("a wandering aim, as the master works her full and by, gives a smooth path: no jump from frame to frame", () => {
    // The aim wanders 6 degrees either way, changing each frame.
    const path = run((t) => 40 + 6 * Math.sin(t * 3.1) + 2 * Math.sin(t * 17), () => "master:full and by", 30);
    let most = 0;
    for (let i = 1; i < path.length; i++) most = Math.max(most, d(path[i]!.shown, path[i - 1]!.shown));
    expect(most).toBeLessThan(0.3);
    // It still follows her: never further than the wander from the mean.
    expect(path.every((p) => d(p.shown, 40) <= 8.5)).toBe(true);
    expect(GLIDE_S).toBeGreaterThanOrEqual(2);
  });

  it("a new order from the captain moves it within half a second", () => {
    const path = run((t) => (t < 5 ? 40 : 200), (t) => (t < 5 ? "captain:40" : "captain:200"), 7);
    const at = path.find((p) => p.t >= 5.5 - 1e-9)!;
    expect(d(at.shown, 200)).toBeLessThan(0.5);
  });

  it("from 359 to 1 it goes the short way round", () => {
    const path = run((t) => (t < 3 ? 359 : 1), (t) => (t < 3 ? "captain:359" : "captain:1"), 5);
    expect(path.every((p) => d(p.shown, 0) <= 1.01)).toBe(true);
    expect(d(path[path.length - 1]!.shown, 1)).toBeLessThan(0.01);
  });

  it("starts where the first aim is", () => {
    expect(courseGlide(null, 123, "master:station", 0).shown).toBe(123);
  });
});
