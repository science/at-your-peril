/**
 * Rounding marks and crossing lines: the geometry shared by the sea-trials course (judging) and
 * the sailing master (navigating).
 *
 * Rounding uses a ray from the mark through the middle of the arc she must sweep round it: from
 * the bearing of the previous waypoint, going the required way round, to the bearing of the
 * next. Leaving a mark to larboard is going round it anticlockwise; to starboard, clockwise.
 * Crossing the ray the right way round counts +1 and the wrong way −1. The mark is rounded when
 * the count reaches +1, so a mark passed on the wrong side has to be unwound: gone back round.
 * This is the "string rule" of yacht racing (a string following her track, drawn tight, must
 * pass each mark on the required side) in a form that can be checked step by step.
 */
import { norm360 } from "./angles.ts";
import { segmentCrossing, sideOf, type Pt } from "./shapes.ts";

export type Hand = "larboard" | "starboard";

const RAD = Math.PI / 180;
const bearing = (from: Pt, to: Pt) => norm360(Math.atan2(to.x - from.x, to.y - from.y) / RAD);
const RAY_LENGTH = 100_000; // m: far beyond any course

/** The bearing (deg true) of the rounding ray from `mark`. */
export function roundingRay(mark: Pt, prev: Pt, next: Pt, side: Hand): number {
  const a = bearing(mark, prev), e = bearing(mark, next);
  let sweep = side === "larboard" ? norm360(a - e) : norm360(e - a);
  if (sweep < 1e-6) sweep = 360; // a hairpin: out and back the same way, all the way round
  return norm360(side === "larboard" ? a - sweep / 2 : a + sweep / 2);
}

/** Which side of a→b, counting a point exactly on the line as the right-hand side. */
const sideStrict = (a: Pt, b: Pt, p: Pt) => sideOf(a, b, p) || -1;

/** +1 if p0→p1 crosses the rounding ray the right way round, −1 the wrong way, 0 if it does not cross it. */
export function rayCrossing(mark: Pt, rayBearing: number, side: Hand, p0: Pt, p1: Pt): -1 | 0 | 1 {
  const end = { x: mark.x + RAY_LENGTH * Math.sin(rayBearing * RAD), y: mark.y + RAY_LENGTH * Math.cos(rayBearing * RAD) };
  const s0 = sideStrict(mark, end, p0), s1 = sideStrict(mark, end, p1);
  if (s0 === s1 || !segmentCrossing(p0, p1, mark, end)) return 0;
  // Anticlockwise round the mark is from the ray's right to its left.
  const anticlockwise = s1 === 1;
  return (side === "larboard") === anticlockwise ? 1 : -1;
}

/** If p0→p1 crosses the line between a and b, the side she ends on (+1 left of a→b, −1 right); else 0. */
export function lineCrossing(a: Pt, b: Pt, p0: Pt, p1: Pt): -1 | 0 | 1 {
  const s0 = sideStrict(a, b, p0), s1 = sideStrict(a, b, p1);
  if (s0 === s1 || !segmentCrossing(p0, p1, a, b)) return 0;
  return s1;
}
