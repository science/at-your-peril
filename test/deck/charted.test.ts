/**
 * The coast as the captain knows it, at night (tools/deck/src/charted.ts; the user's UAT, 2026-12-17).
 */
import { describe, expect, it } from "vitest";
import { chartedOpacity, chartedSegments, CHARTED_LIFT } from "../../tools/deck/src/charted.ts";
import { toLatLon } from "../../src/core/geo.ts";

const origin = { lat: 48.6, lon: -2.5 };
/** A segment between two points given in metres east and north of `origin`. */
const seg = (ax: number, ay: number, bx: number, by: number) => {
  const a = toLatLon(origin, { x: ax, y: ay }), b = toLatLon(origin, { x: bx, y: by });
  return [a.lat, a.lon, b.lat, b.lon];
};

describe("the charted shore laid off from the reckoning", () => {
  it("puts a segment where the chart has it from where the master reckons she is", () => {
    const { points, nearest } = chartedSegments(seg(0, 1000, 500, 1000), origin);
    expect(points).toHaveLength(6);
    expect(points[0]).toBeCloseTo(0, 0);
    expect(points[2]).toBeCloseTo(-1000, 0); // the scene's z is south
    expect(points[3]).toBeCloseTo(500, 0);
    expect(points[1]).toBeLessThan(CHARTED_LIFT); // lowered by the curve of the sea, then lifted
    expect(nearest!.dy).toBeCloseTo(1000, 0);
  });

  it("moves with his reckoning: out by 200 m east, the shore is drawn 200 m west of where it lies", () => {
    const off = toLatLon(origin, { x: 200, y: 0 });
    const { points } = chartedSegments(seg(0, 1000, 500, 1000), off);
    expect(points[0]).toBeCloseTo(-200, 0);
  });

  it("leaves out what is beyond its reach", () => {
    expect(chartedSegments(seg(0, 20_000, 0, 21_000), origin).points).toEqual([]);
  });

  it("is not drawn by day, and faintly in the dark", () => {
    expect(chartedOpacity(0)).toBe(0);
    expect(chartedOpacity(0.2)).toBe(0);
    expect(chartedOpacity(1)).toBeCloseTo(0.45);
    expect(chartedOpacity(0.6)).toBeGreaterThan(0);
  });
});
