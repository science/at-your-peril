/**
 * The land from the quarterdeck (the-coast.md, section 8; CS11): the pure parts of drawing it, unit tested here; the
 * picture is in the browser test.
 */
import { describe, expect, it } from "vitest";
import { landHeights, landMesh, rockLooks } from "../../tools/deck/src/land.ts";
import { curvatureDrop } from "../../src/core/horizon.ts";
import type { LandSheet } from "../../src/present/land.ts";

/** Three blocks by two of 200 m: a hill of 30 m at the north-west, a beach a metre above datum, the rest sea. */
const sheet: LandSheet = { v: 1, cell: 200, cols: 3, rows: 2, height: [-50, 10, -80, 300, 10, -120], rocks: [{ x: 500, y: 100, top: 0.5 }, { x: 100, y: 300, top: -0.6 }, { x: 300, y: 300, top: -3 }] };

describe("the land from the quarterdeck (CS11)", () => {
  it("lays a vertex at each block's middle and joins them in triangles", () => {
    const m = landMesh(sheet);
    expect(m.positions.length).toBe(3 * 3 * 2);
    expect(m.indices.length).toBe((3 - 1) * (2 - 1) * 6);
    // East is the scene's x, north its -z, from the sheet's south-west corner.
    expect([m.positions[0], m.positions[2]]).toEqual([100, -100]);
    expect([m.positions[3 * 3 + 0], m.positions[3 * 3 + 2]]).toEqual([100, -300]);
  });

  it("stands each vertex at its height above the water, the earth's curve taken off by its distance from her", () => {
    const m = landMesh(sheet), y = landHeights(sheet, m.positions, { dx: -1000, dy: 0, tide: 2 });
    // The hill's vertex (x 100, z -300), 900 m west and 300 m north of her: 30 m less the tide of 2 m, less the drop.
    expect(y[3]).toBeCloseTo(30 - 2 - curvatureDrop(Math.hypot(900, 300)), 3);
    // Under the sea it is held a few metres down, out of sight beneath the surface.
    expect(y[2]).toBeCloseTo(-4 - curvatureDrop(Math.hypot(500, 100)), 3);
  });

  it("colours the beach as sand, and land higher up green", () => {
    const m = landMesh(sheet), c = landMesh(sheet).colours;
    const colour = (k: number) => [c[3 * k], c[3 * k + 1], c[3 * k + 2]];
    // The beach a metre above datum is sand, the hill green: the green has more green than red, the sand more red.
    expect(colour(1)[0]!).toBeGreaterThan(colour(1)[2]!);
    expect(colour(3)[1]!).toBeGreaterThan(colour(3)[0]!);
    void m;
  });

  it("shows a rock above the water, breaks the sea over one within a metre of it, and hides one deeper", () => {
    const looks = rockLooks(sheet, 0);
    expect(looks).toEqual([{ x: 500, y: 100, kind: "showing" }, { x: 100, y: 300, kind: "breaking" }]);
    expect(rockLooks(sheet, 4)).toEqual([]);
  });
});
