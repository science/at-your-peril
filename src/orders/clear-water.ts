/**
 * Whether the water between two points is clear of the ground for a boat's draught, as the tide stands now: the
 * landing's way in and out (night-and-boats.md, T87) and a boat's way home on a coast (NB14) look at it the same way.
 */
import * as Maths from "../core/maths.ts";
import type { Pt } from "../core/shapes.ts";
import { depthAt, type Coastal } from "../coast/coast.ts";

/** The water she wants under her keel to call a line clear (m). ESTIMATE. */
export const CLEAR_UNDER = 0.3;
/** The step along the line (m). */
const CLEAR_STEP = 10;

/** Whether the water from one point to another is clear of the ground for `draught`, as the tide stands now. */
export function clearTo(world: Coastal, from: Pt, to: Pt, draught: number): boolean {
  const d = Maths.hypot(to.x - from.x, to.y - from.y);
  for (let m = CLEAR_STEP; m < d; m += CLEAR_STEP) {
    const k = m / d;
    if (depthAt(world, { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k }) < draught + CLEAR_UNDER) return false;
  }
  return true;
}

/** Room kept on either side of a boat's way (m; ESTIMATE: a few of her lengths). */
const WAY_ROOM = 20;

/**
 * The way clear with room to spare: WAY_ROOM to either side of it as well as on it (the agent's UAT, 2026-12-19: a
 * cutter that had pulled round her own ship's stern made for a point whose way in grazed the east point, and was
 * beached on it; the line itself was clear by ten metres).
 */
export function clearWide(world: Coastal, from: Pt, to: Pt, draught: number): boolean {
  const d = Maths.hypot(to.x - from.x, to.y - from.y) || 1, nx = -(to.y - from.y) / d, ny = (to.x - from.x) / d;
  return [0, WAY_ROOM / 2, -WAY_ROOM / 2, WAY_ROOM, -WAY_ROOM].every((o) => clearTo(world, { x: from.x + nx * o, y: from.y + ny * o }, { x: to.x + nx * o, y: to.y + ny * o }, draught));
}
