/**
 * The anchor gear on the deck (anchoring.md, A11): a cable hangs from her hawse on the bearing it leads, steep at the
 * hawse and lying flat on the bottom at the anchor; a hawser to the launch laying one out sags into the water.
 */
import { describe, expect, it } from "vitest";
import { cablePoints, hawserPoints } from "../../tools/deck/src/anchors3d.ts";

describe("the cable drawn (A11)", () => {
  it("leaves the hawse at its height, and ends on the bottom at the anchor's distance along the bearing", () => {
    // Due north (bearing 0) is the scene's −z; 40 m of cable in 10 m of water: 38.7 m along the bottom.
    const p = cablePoints({ x: 0, y: 3, z: 0 }, 0, 40, 10);
    expect(p[0]).toEqual({ x: 0, y: 3, z: 0 });
    const end = p[p.length - 1]!;
    expect(end.x).toBeCloseTo(0, 6);
    expect(end.z).toBeCloseTo(-Math.sqrt(40 * 40 - 10 * 10), 3);
    expect(end.y).toBeCloseTo(-10, 6);
  });

  it("steep at the hawse, flat at the anchor", () => {
    const p = cablePoints({ x: 0, y: 3, z: 0 }, 90, 60, 8);
    const slope = (a: { x: number; y: number }, b: { x: number; y: number }) => (b.y - a.y) / (b.x - a.x);
    expect(Math.abs(slope(p[0]!, p[1]!))).toBeGreaterThan(Math.abs(slope(p[p.length - 2]!, p[p.length - 1]!)) * 5);
    // East is the scene's +x.
    expect(p[p.length - 1]!.x).toBeGreaterThan(50);
  });

  it("a cable up and down (no more out than the depth) hangs straight down", () => {
    const end = cablePoints({ x: 1, y: 3, z: 2 }, 45, 8, 10).at(-1)!;
    expect(end.x).toBeCloseTo(1, 6);
    expect(end.z).toBeCloseTo(2, 6);
  });

  it("a hawser to the launch sags below the water between the two", () => {
    const p = hawserPoints({ x: 0, y: 3, z: 0 }, { x: 0, y: 0.5, z: -100 });
    expect(p[0]).toEqual({ x: 0, y: 3, z: 0 });
    expect(p.at(-1)).toEqual({ x: 0, y: 0.5, z: -100 });
    expect(Math.min(...p.map((q) => q.y))).toBeLessThan(0);
  });
});
