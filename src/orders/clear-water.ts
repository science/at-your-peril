/**
 * Whether the water between two points is clear of the ground for a boat's draught, as the tide stands now: the
 * landing's way in and out (night-and-boats.md, T87) and a boat's way home on a coast (NB14) look at it the same way.
 */
import type { Pt } from "../core/shapes.ts";
import { depthAt, type Coastal } from "../coast/coast.ts";

/** The water she wants under her keel to call a line clear (m). ESTIMATE. */
export const CLEAR_UNDER = 0.3;
/** The step along the line (m). */
const CLEAR_STEP = 10;

/** Whether the water from one point to another is clear of the ground for `draught`, as the tide stands now. */
export function clearTo(world: Coastal, from: Pt, to: Pt, draught: number): boolean {
  const d = Math.hypot(to.x - from.x, to.y - from.y);
  for (let m = CLEAR_STEP; m < d; m += CLEAR_STEP) {
    const k = m / d;
    if (depthAt(world, { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k }) < draught + CLEAR_UNDER) return false;
  }
  return true;
}
