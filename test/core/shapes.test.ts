import { describe, expect, it } from "vitest";
import {
  capsuleToPolygon, pointInPolygon, pointToPolygon, pointToSegment, polygonsOverlap, segmentCrossing, sideOf, type Pt,
} from "../../src/core/shapes.ts";

const square: Pt[] = [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }];

describe("segments", () => {
  it("finds where two segments cross, as fractions along each", () => {
    const c = segmentCrossing({ x: 0, y: -1 }, { x: 0, y: 1 }, { x: -2, y: 0 }, { x: 2, y: 0 })!;
    expect(c.t).toBeCloseTo(0.5);
    expect(c.u).toBeCloseTo(0.5);
    expect(segmentCrossing({ x: 0, y: 1 }, { x: 0, y: 2 }, { x: -2, y: 0 }, { x: 2, y: 0 })).toBeNull();
    expect(segmentCrossing({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 })).toBeNull(); // parallel
  });

  it("tells which side of a directed line a point lies (+1 to the left, −1 to the right)", () => {
    const a = { x: 0, y: 0 }, b = { x: 0, y: 10 }; // pointing north
    expect(sideOf(a, b, { x: -3, y: 5 })).toBe(1); // west is to the left
    expect(sideOf(a, b, { x: 3, y: 5 })).toBe(-1);
    expect(sideOf(a, b, { x: 0, y: 20 })).toBe(0);
  });

  it("measures the distance from a point to a segment", () => {
    expect(pointToSegment({ x: 0, y: 5 }, { x: -1, y: 0 }, { x: 1, y: 0 })).toBeCloseTo(5);
    expect(pointToSegment({ x: 4, y: 3 }, { x: -1, y: 0 }, { x: 1, y: 0 })).toBeCloseTo(Math.hypot(3, 3));
  });
});

describe("polygons", () => {
  it("knows inside from outside", () => {
    expect(pointInPolygon({ x: 0, y: 0 }, square)).toBe(true);
    expect(pointInPolygon({ x: 2, y: 0 }, square)).toBe(false);
  });

  it("the distance from a point to a polygon is zero inside it", () => {
    expect(pointToPolygon({ x: 0.5, y: 0 }, square)).toBe(0);
    expect(pointToPolygon({ x: 4, y: 0 }, square)).toBeCloseTo(3);
  });

  it("a capsule (a segment with a radius; a circle when the segment is a point) touches a polygon", () => {
    const at = (x: number, y: number) => ({ x, y });
    expect(capsuleToPolygon(at(3, 0), at(3, 0), square)).toBeCloseTo(2);
    expect(capsuleToPolygon(at(-3, 3), at(3, 3), square)).toBeCloseTo(2); // a segment passing above
    expect(capsuleToPolygon(at(0, -3), at(0, 3), square)).toBe(0); // straight through it
  });

  it("two polygons overlap when an edge crosses or one lies inside the other", () => {
    const shifted = (dx: number, s = 1) => square.map((p) => ({ x: p.x * s + dx, y: p.y * s }));
    expect(polygonsOverlap(square, shifted(1.5))).toBe(true);
    expect(polygonsOverlap(square, shifted(2.5))).toBe(false);
    expect(polygonsOverlap(square, shifted(0, 0.2))).toBe(true); // contained
  });
});
