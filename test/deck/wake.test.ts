/**
 * Wakes (docs/design/the-deck-drawn.md, model 3): a ship's track kept in the water, and the foam along it.
 */
import { describe, expect, it } from "vitest";
import { bowWave, foamAt, quarterWave, Track, WAKE_LIFE } from "../../tools/deck/src/wake.ts";
import { shapeOf } from "../../src/ship/shape.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { halfBreadthAt } from "../../src/core/shapes.ts";

describe("a ship's wake", () => {
  it("lays a point every few metres she runs, and works out her speed from them", () => {
    const tr = new Track();
    for (let t = 0; t <= 20; t += 0.5) tr.add(4 * t, 0, t);
    expect(tr.points.length).toBeGreaterThan(5);
    expect(tr.points.length).toBeLessThan(40);
    expect(tr.speed()).toBeCloseTo(4, 6);
  });

  it("forgets foam older than its life", () => {
    const tr = new Track();
    for (let t = 0; t <= WAKE_LIFE + 60; t += 2) tr.add(3 * t, 0, t);
    expect(tr.points[0]!.t).toBeGreaterThanOrEqual(60);
  });

  it("starts again when the game goes back or she jumps further than she could sail", () => {
    const tr = new Track();
    for (let t = 0; t <= 10; t += 2) tr.add(3 * t, 0, t);
    tr.add(0, 0, 1);
    expect(tr.points).toHaveLength(1);
    tr.add(5000, 0, 3);
    expect(tr.points).toHaveLength(1);
  });

  it("lays no new point while she lies still, and so leaves no wake", () => {
    const tr = new Track();
    tr.add(0, 0, 0);
    tr.add(0.5, 0, 1);
    expect(tr.points).toHaveLength(1);
    expect(foamAt(10, 11, 0).white).toBe(0);
  });

  it("is as broad as her beam at her stern, widens behind her, and whiter the faster she goes", () => {
    const near = foamAt(1, 11, 4), far = foamAt(60, 11, 4);
    expect(near.half).toBeGreaterThan(0.4 * 11);
    expect(near.half).toBeLessThan(0.6 * 11);
    expect(far.half).toBeGreaterThan(near.half);
    expect(far.white).toBeLessThan(foamAt(8, 11, 4).white);
    expect(foamAt(8, 11, 5).white).toBeGreaterThan(foamAt(8, 11, 1.5).white);
    expect(foamAt(WAKE_LIFE, 11, 5).white).toBeLessThan(0.05);
  });

  it("stands a bow wave at her stem when she has way on, outside her side, spreading aft and whiter the faster she goes", () => {
    const { outline, lwl } = shapeOf(APOLLO).hull;
    expect(bowWave(outline, lwl, 0.2, 1)).toEqual([]);
    for (const side of [1, -1] as const) {
      const w = bowWave(outline, lwl, 4, side);
      expect(w[0]!.x).toBeCloseTo(lwl / 2, 6);
      for (const p of w) {
        const hull = halfBreadthAt(outline, Math.max(-lwl / 2, Math.min(lwl / 2, p.x)));
        expect(side * p.inner).toBeGreaterThanOrEqual(hull - 1e-9);
        expect(side * p.outer).toBeGreaterThan(side * p.inner);
      }
      const stand = (p: { x: number; inner: number }) => side * p.inner - halfBreadthAt(outline, p.x);
      expect(stand(w.at(-1)!)).toBeGreaterThan(stand(w[1]!));
    }
    const white = (v: number) => Math.max(...bowWave(outline, lwl, v, 1).map((p) => p.white));
    expect(white(5)).toBeGreaterThan(white(1.5));
    expect(bowWave(outline, lwl, 5, 1).at(-1)!.x).toBeLessThan(bowWave(outline, lwl, 1.5, 1).at(-1)!.x);
  });

  it("raises a quarter wave where her run narrows aft, outside her side and spreading past her stern, whiter the faster she goes and never whiter than her bow wave (T17)", () => {
    const { outline, lwl } = shapeOf(APOLLO).hull;
    expect(quarterWave(outline, lwl, 0.5, 1)).toEqual([]);
    for (const side of [1, -1] as const) {
      const w = quarterWave(outline, lwl, 4, side);
      // It begins on her quarter, forward of the stern, and runs on past it.
      expect(w[0]!.x).toBeLessThan(-lwl / 4 + 1e-9);
      expect(w[0]!.x).toBeGreaterThan(-lwl / 2);
      expect(w.at(-1)!.x).toBeLessThan(-lwl / 2 - 0.1 * lwl);
      for (const p of w) {
        const hull = halfBreadthAt(outline, Math.max(-lwl / 2, Math.min(lwl / 2, p.x)));
        expect(side * p.inner).toBeGreaterThanOrEqual(hull - 1e-9);
        expect(side * p.outer).toBeGreaterThan(side * p.inner);
      }
      // It spreads: the last point stands further out than the first.
      expect(side * w.at(-1)!.outer).toBeGreaterThan(side * w[0]!.outer);
    }
    const white = (v: number) => Math.max(...quarterWave(outline, lwl, v, 1).map((p) => p.white));
    expect(white(5)).toBeGreaterThan(white(2));
    for (const v of [2, 4, 6]) expect(white(v)).toBeLessThan(Math.max(...bowWave(outline, lwl, v, 1).map((p) => p.white)));
  });
});
