/**
 * The ribbon of bearings (tools/deck/src/ribbon.ts; the user's UAT of the first command, 2026-12-17):
 * its ticks and words in the picture's field and in the glass's, and her head and the course she steers
 * marked on it, pinned to its ends when out of its span.
 */
import { describe, expect, it } from "vitest";
import { ribbonAt, ribbonTicks } from "../../tools/deck/src/ribbon.ts";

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
