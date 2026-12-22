/**
 * Which spokes a helmsman holds. Angles are about the wheel's hub, from starboard, up; `turn` is how far the wheel has gone round (radians).
 */
export const SPOKES = 10;
const STEP = (2 * Math.PI) / SPOKES;
/** Where he would have his outboard hand, and his inboard, above the level of the hub: more than a spoke apart, so that he never has both on one. */
const OUTER = 0, INNER = (44 * Math.PI) / 180;

/** The spokes under his inboard and his outboard hand: each the nearest to where he would have it. `side`: 1 for the man to starboard. */
export function held(turn: number, side: -1 | 1): [number, number] {
  const nearest = (want: number) => { const a = side > 0 ? want : Math.PI - want, first = Math.PI / 2 - turn; return first + Math.round((a - first) / STEP) * STEP; };
  return [nearest(INNER), nearest(OUTER)];
}
