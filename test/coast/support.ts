/**
 * A small coast for tests (the-coast.md, CS1): no file, built in memory.
 *
 * Two kilometres square in 50 m cells, about the origin given (the default world's unless named):
 * - land in the south, rising to 10 m above datum at the southern edge;
 * - a sandy shore that dries below y = -200 and deepens northward to 20 m at the northern edge;
 * - a sandbank round (400, 400) with a metre over it at low water springs;
 * - a rock that dries a metre, filling the cell whose centre is (-275, 275);
 * - a pinnacle at (0, 600) with half a metre over it, smaller than a cell, kept as a danger.
 */
import type { LatLon } from "../../src/core/geo.ts";
import { type Bottom, type Coast, BOTTOMS } from "../../src/coast/coast.ts";

export const TEST_ORIGIN: LatLon = { lat: 50, lon: -(4 + 20 / 60) };

export const BANK = { x: 400, y: 400, r: 150, depth: 1 };
export const ROCK_CELL = { x: -275, y: 275, depth: -1 };
export const PINNACLE = { x: 0, y: 600, least: 0.5 };

/** The depth below datum (m) the bare shore has at a northing, before the bank and the rock. */
export function shoreDepth(y: number): number {
  return y >= -200 ? (20 * (y + 200)) / 1200 : (y + 200) / 80;
}

export function testCoast(origin: LatLon = TEST_ORIGIN): Coast {
  const cell = 50, cols = 40, rows = 40, x0 = -1000, y0 = -1000;
  const depth = new Int16Array(cols * rows);
  const bottom = new Uint8Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = x0 + (i + 0.5) * cell, y = y0 + (j + 0.5) * cell;
      let d = shoreDepth(y);
      let kind: Bottom = d < -1 ? "rock" : "sand";
      if (Math.hypot(x - BANK.x, y - BANK.y) < BANK.r) d = Math.min(d, BANK.depth);
      if (x === ROCK_CELL.x && y === ROCK_CELL.y) { d = ROCK_CELL.depth; kind = "rock"; }
      depth[j * cols + i] = Math.round(d * 10);
      bottom[j * cols + i] = BOTTOMS.indexOf(kind);
    }
  }
  return {
    name: "test bay", origin, cell, cols, rows, x0, y0, depth, bottom,
    dangers: [{ x: PINNACLE.x, y: PINNACLE.y, least: PINNACLE.least, radius: 8, bottom: "rock" }],
  };
}

/** The fixture bay, a cove with a beach between rocky points and a tide (night-and-boats.md, model 9), is the game's own. */
export { FIXTURE_BEACH, FIXTURE_ORIGIN, FIXTURE_POINTS, fixtureBay, shoreProfile } from "../../src/coast/fixture-bay.ts";
