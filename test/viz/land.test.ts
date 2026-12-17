/**
 * The land in the god view (docs/design/night-and-boats.md, NB13): its pixels by the tide and its place on screen.
 */
import { describe, expect, it } from "vitest";
import { LAND_RGBA, landPixels, landPlacement, SHOAL_RGBA, tideKey } from "../../tools/viz/src/land.ts";
import { worldToScreen } from "../../tools/viz/src/geometry.ts";

// Two columns, two rows from the south: south-west dries 2 m at datum, south-east 1 m deep, the north row 5 m deep.
const g = { x0: -10, y0: -10, cell: 10, cols: 2, rows: 2, depth: [-20, 10, 50, 50] };
const at = (px: Uint8ClampedArray, i: number, row: number) => Array.from(px.slice((row * 2 + i) * 4, (row * 2 + i) * 4 + 4));

describe("the land's pixels", () => {
  it("are the land where the ground stands above the tide, shoal water faintly, north at the top", () => {
    const px = landPixels(g, 0);
    expect(at(px, 0, 1)).toEqual([...LAND_RGBA]);
    expect(at(px, 1, 1)).toEqual([...SHOAL_RGBA]);
    expect(at(px, 0, 0)).toEqual([0, 0, 0, 0]);
  });

  it("move with the tide: at three metres the drying ground is shoal water", () => {
    expect(at(landPixels(g, 3), 0, 1)).toEqual([...SHOAL_RGBA]);
    expect(at(landPixels(g, 3), 1, 1)).toEqual([0, 0, 0, 0]);
    expect(tideKey(3.04)).toBe(tideKey(2.96));
  });
});

describe("the land's place on screen", () => {
  it("puts the grid's north-west corner where the camera puts that point, scaled and turned with it", () => {
    for (const rotation of [0, 90, 210]) {
      const c = { cx: 5, cy: -5, scale: 2, rotation, width: 200, height: 100 };
      const p = landPlacement(g, c), nw = worldToScreen(c, { x: -10, y: 10 });
      expect(p.x).toBeCloseTo(nw.x);
      expect(p.y).toBeCloseTo(nw.y);
      expect(p.scale).toBe(20);
      // The image's east edge, one column along, falls where the camera puts the grid's north-east corner.
      const ne = worldToScreen(c, { x: 10, y: 10 });
      expect(p.x + 2 * p.scale * Math.cos(p.rotation)).toBeCloseTo(ne.x);
      expect(p.y + 2 * p.scale * Math.sin(p.rotation)).toBeCloseTo(ne.y);
    }
  });
});
