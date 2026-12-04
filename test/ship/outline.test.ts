import { describe, expect, it } from "vitest";
import { pointInPolygon } from "../../src/core/shapes.ts";
import { hullOutline, hullPolygon, hullRegion } from "../../src/ship/outline.ts";

describe("the hull's plan outline at the waterline", () => {
  it("has a pointed bow forward, full sides and a transom aft", () => {
    const pts = hullOutline(40, 12);
    expect(Math.max(...pts.map((p) => p[0]))).toBe(20);
    expect(Math.min(...pts.map((p) => p[0]))).toBe(-20);
    expect(Math.max(...pts.map((p) => p[1]))).toBeCloseTo(6);
  });

  it("is placed in the world at her position and heading", () => {
    const poly = hullPolygon(40, 12, { x: 100, y: 50, heading: 90 }); // heading east
    const xs = poly.map((p) => p.x), ys = poly.map((p) => p.y);
    expect(Math.max(...xs)).toBeCloseTo(120); // her stem, 20 m east
    expect(Math.min(...ys)).toBeCloseTo(44); // starboard side, to the south
    expect(pointInPolygon({ x: 100, y: 50 }, poly)).toBe(true);
  });

  it("names the part of the hull nearest a point, and the side", () => {
    expect(hullRegion(40, 12, 20.5, 0)).toEqual({ part: "stem", side: null });
    expect(hullRegion(40, 12, 15, 4)).toEqual({ part: "bow", side: "starboard" });
    expect(hullRegion(40, 12, 0, -7)).toEqual({ part: "side", side: "larboard" });
    expect(hullRegion(40, 12, -15, 6)).toEqual({ part: "quarter", side: "starboard" });
    expect(hullRegion(40, 12, -20.5, 1)).toEqual({ part: "stern", side: null });
  });
});
