/**
 * The anchor gear on the deck (anchoring.md, A11): a cable hangs from her hawse on the bearing it leads, steep at the
 * hawse and lying flat on the bottom at the anchor; a hawser to the launch laying one out sags into the water.
 */
import { describe, expect, it } from "vitest";
import { cablePoints, hawserPoints, painterPoints } from "../../tools/deck/src/anchors3d.ts";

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

  it("straining (taut 1), it runs out nearly straight, so it meets the water well ahead of the hawse", () => {
    // Where it meets the water, between the two points either side of it.
    const into = (p: { x: number; y: number; z: number }[]) => {
      const i = p.findIndex((q) => q.y <= 0), a = p[i - 1]!, b = p[i]!;
      return -(a.z + ((b.z - a.z) * a.y) / (a.y - b.y));
    };
    const slack = cablePoints({ x: 0, y: 3, z: 0 }, 0, 110, 16), taut = cablePoints({ x: 0, y: 3, z: 0 }, 0, 110, 16, 1);
    expect(into(taut)).toBeGreaterThan(into(slack) * 2.5);
    expect(into(taut)).toBeGreaterThan(12);
    expect(taut.at(-1)!.y).toBeCloseTo(-16, 6);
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

describe("a boat's painter (T289)", () => {
  it("runs from our taffrail to her stem, sagging between, and never under the water", () => {
    const p = painterPoints({ x: 0, y: 2.6, z: 0 }, { x: 0, y: 0.6, z: 15 });
    expect(p[0]).toEqual({ x: 0, y: 2.6, z: 0 });
    expect(p.at(-1)!.z).toBe(15);
    expect(p[12]!.y).toBeLessThan(1.6);
    expect(Math.min(...p.map((q) => q.y))).toBeGreaterThan(-0.05);
  });
});
