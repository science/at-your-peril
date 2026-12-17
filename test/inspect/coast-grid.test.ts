/**
 * The coast's grid for the god view (docs/design/night-and-boats.md, NB13; T89 item 1).
 */
import { describe, expect, it } from "vitest";
import { coastGrid, MOST_CELLS } from "../../src/inspect/coast-grid.ts";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { createWorld } from "../../src/orders/world.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { F5_WEATHERLINESS, frigateAtSea } from "../orders/support.ts";
import type { Coast } from "../../src/coast/coast.ts";
import type { LatLon } from "../../src/core/geo.ts";
import { fromLatLon } from "../../src/core/geo.ts";

/** A frigate at sea on the coast `c`, with (0, 0) at `origin`. */
const onCoast = (c: Coast, origin: LatLon) => createWorld({
  cls: APOLLO, name: "Apollo", preset: "plain sail", heading: 90, speedKn: 8, wind: { from: 0, kn: 19 }, seed: 1,
  weatherliness: F5_WEATHERLINESS, origin, coast: c,
});

/** A flat coast of `cols` by `rows` cells of `cell` metres, 10 m deep everywhere. */
function flat(cols: number, rows: number, cell: number, origin = { lat: 48.6, lon: -2.5 }): Coast {
  return {
    name: "flat", origin, cell, cols, rows, x0: 0, y0: 0, depth: new Int16Array(cols * rows).fill(100), bottom: new Uint8Array(cols * rows), dangers: [],
  } as Coast;
}

describe("the coast's grid for the god view", () => {
  it("is null with no coast", () => {
    expect(coastGrid(frigateAtSea())).toBeNull();
  });

  it("is the coast's own grid when it is small: the fixture bay, cell for cell", () => {
    const w = landingLevel(1), g = coastGrid(w)!, c = w.coast!;
    expect(g).toMatchObject({ x0: c.x0, y0: c.y0, cell: c.cell, cols: c.cols, rows: c.rows });
    expect(g.depth).toEqual(Array.from(c.depth));
  });

  it("is coarsened to blocks of 100 m when large, each block the shallowest of its cells, dangers folded in", () => {
    const c = flat(400, 300, 50);
    expect(c.cols * c.rows).toBeGreaterThan(MOST_CELLS);
    c.depth[5 * 400 + 3] = -30;
    (c as { dangers: Coast["dangers"] }).dangers = [{ x: 1020, y: 2030, least: 0.4, radius: 5, bottom: "rock" }];
    const w = onCoast(c, c.origin);
    const g = coastGrid(w)!;
    expect(g).toMatchObject({ cell: 100, cols: 200, rows: 150 });
    expect(g.depth[2 * 200 + 1]).toBe(-30);
    expect(g.depth[20 * 200 + 10]).toBe(4);
    expect(g.depth[0]).toBe(100);
  });

  it("is placed in the world's plane when the coast has its own origin", () => {
    const c = flat(10, 10, 50, { lat: 48.7, lon: -2.65 });
    const origin = { lat: 48.65, lon: -2.6 };
    const w = onCoast(c, origin);
    const at = fromLatLon(origin, c.origin), g = coastGrid(w)!;
    expect(g.x0).toBeCloseTo(at.x, 0);
    expect(g.y0).toBeCloseTo(at.y, 0);
  });
});
