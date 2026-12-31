/**
 * How far a thing seen a while ago may now be from where it was reckoned (the-captains-view.md, the
 * ghosts' regions; the-chart-table.md, model 7): one formula for the deck's ghosts and the chart's
 * regions, so the two pages cannot disagree.
 */
import * as Maths from "./maths.ts";
import { KNOT } from "./units.ts";

/** The watch's precision (estimate.ts): a range to 1%, a speed to a quarter knot, a course to a degree. */
const RANGE_PRECISION = 0.01, SPEED_PRECISION = 0.25 * KNOT, COURSE_PRECISION = Math.PI / 180;
/** A vessel with no figure may be going any way at up to this (m/s). */
const UNKNOWN_SPEED = 4;

/**
 * The region's half-lengths (m), along her course and across it: from the range she was seen at
 * (`range`, m), how long ago (`ago`, s), and her speed if the watch had a figure for her (null: no
 * figure, so a circle). A mark (`fixed`) only by the range it was judged at.
 */
export function spread(range: number, ago: number, speedKn: number | null, fixed = false): { along: number; across: number } {
  const s0 = Math.max(10, RANGE_PRECISION * range);
  if (fixed) return { along: s0, across: s0 };
  if (speedKn === null) { const r = Maths.hypot(s0, UNKNOWN_SPEED * ago); return { along: r, across: r }; }
  return { along: Maths.hypot(s0, SPEED_PRECISION * ago), across: Maths.hypot(s0, speedKn * KNOT * COURSE_PRECISION * ago) };
}
