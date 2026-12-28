/**
 * Where the land lies when none of it is in the picture (the agent's play of the pilot's channel from the page, 2026-12-28: coming on deck he looked
 * forward at the sails, with the land astern of him, and nothing said where it was). By day, the land as it is drawn; by night the charted shore has a
 * marker of its own (charted.ts). A direction and no range. Pure: tested in test/deck/ashore.test.ts.
 */
import { curvatureDrop } from "../../../src/core/horizon.ts";
import type { LandPlace, LandSheet } from "../../../src/present/land.ts";
import { offView } from "./edges.ts";

/** Directions of so many degrees each, from north; and land counts from this high above the water (m): a rock awash is no landfall. */
const EACH = 5, LEAST = 2;

/** The nearest land in each direction from her (m east, m north), or none there. */
export type LandBySight = readonly ({ dx: number; dy: number } | null)[];

/** The land that stands over the water within `far` metres of her. */
export function landBySight(sheet: LandSheet, at: LandPlace, far: number): LandBySight {
  const out: ({ dx: number; dy: number } | null)[] = new Array<null>(360 / EACH).fill(null), best = new Array<number>(out.length).fill(far);
  for (let j = 0; j < sheet.rows; j++) for (let i = 0; i < sheet.cols; i++) {
    const h = sheet.height[j * sheet.cols + i]! / 10 - at.tide;
    if (h < LEAST) continue;
    const dx = at.dx + (i + 0.5) * sheet.cell, dy = at.dy + (j + 0.5) * sheet.cell, d = Math.hypot(dx, dy);
    if (d > far || h - curvatureDrop(d) < LEAST) continue;
    const n = Math.floor(((Math.atan2(dx, dy) * 180) / Math.PI + 360) / EACH) % out.length;
    if (d < best[n]!) { best[n] = d; out[n] = { dx, dy }; }
  }
  return out;
}

/** The nearest land, when none of it is within `half` degrees of where he looks (`centre`, true); null when some is, or there is none. */
export function landAway(land: LandBySight, centre: number, half: number): { dx: number; dy: number } | null {
  let near: { dx: number; dy: number } | null = null;
  for (const [n, p] of land.entries()) {
    if (!p) continue;
    if (Math.abs(offView((n + 0.5) * EACH, centre)) < half) return null;
    if (!near || Math.hypot(p.dx, p.dy) < Math.hypot(near.dx, near.dy)) near = p;
  }
  return near;
}
