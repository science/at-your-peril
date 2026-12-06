/**
 * Bearing marks for the god view, a testing aid: click the water for the bearing and range from
 * the ship (kept live as she moves); press q and click again for the bearing from the last point
 * to the new one (chainable); press x to take back the last such leg, with q armed again at its
 * start so the next click replaces it; press c to clear them all; click a point's circle to delete
 * it. Pure state, drawn by render.ts.
 */
import { compassName, norm180 } from "../../../src/core/angles.ts";
import { formatDistance, rangeBearing, type Pt } from "./geometry.ts";

export interface BearingMarks {
  /** Points measured from the ship. */
  pins: Pt[];
  /** Point-to-point bearings. */
  legs: { a: Pt; b: Pt }[];
  /** The last point clicked: where a q leg starts. */
  last: Pt | null;
  /** q was pressed: the next click ends a leg from `last`. */
  armed: boolean;
  /** The point under the pointer, which a click would delete (drawn red). */
  hover: Pt | null;
}

export const createMarks = (): BearingMarks => ({ pins: [], legs: [], last: null, armed: false, hover: null });

export function clickMark(m: BearingMarks, p: Pt): void {
  if (m.armed && m.last) m.legs.push({ a: m.last, b: p });
  else m.pins.push(p);
  m.last = p;
  m.armed = false;
}

/** q: the next click is the far end of a bearing from the last point (no point yet: nothing). */
export function armLeg(m: BearingMarks): void {
  m.armed = m.last !== null;
}

/** x: delete the last leg and arm q from its start, so the next click lays it again (no legs: nothing). */
export function undoLeg(m: BearingMarks): void {
  const leg = m.legs.pop();
  if (!leg) return;
  m.last = leg.a;
  m.armed = true;
}

const same = (a: Pt, b: Pt) => a.x === b.x && a.y === b.y;

/** Every marked point once: the pins and both ends of each leg. */
export function markPoints(m: BearingMarks): Pt[] {
  const out: Pt[] = [];
  for (const p of [...m.pins, ...m.legs.flatMap((l) => [l.a, l.b])]) if (!out.some((q) => same(q, p))) out.push(p);
  return out;
}

/** The marked point whose circle is under the screen point `at` (the nearest within `radius` px), or null. */
export function markAt(m: BearingMarks, at: Pt, toScreen: (p: Pt) => Pt, radius: number): Pt | null {
  let best: Pt | null = null, bestD = radius;
  for (const p of markPoints(m)) {
    const s = toScreen(p), d = Math.hypot(s.x - at.x, s.y - at.y);
    if (d <= bestD) { bestD = d; best = p; }
  }
  return best;
}

/**
 * Delete a marked point and the lines that end at it. A point in the middle of a chain (one leg in,
 * one leg out) is joined across, as a chart plotter drops a waypoint from a route. If it was where
 * a q leg would start, q starts from the point before it instead, and an armed q is cancelled.
 */
export function deleteMark(m: BearingMarks, p: Pt): void {
  const into = m.legs.filter((l) => same(l.b, p)), from = m.legs.filter((l) => same(l.a, p));
  const join = into.length === 1 && from.length === 1 ? { a: into[0]!.a, b: from[0]!.b } : null;
  const at = join ? m.legs.indexOf(into[0]!) : -1;
  m.legs = m.legs.flatMap((l, i) => (i === at ? [join!] : same(l.a, p) || same(l.b, p) ? [] : [l]));
  m.pins = m.pins.filter((q) => !same(q, p));
  if (m.hover && same(m.hover, p)) m.hover = null;
  if (m.last && same(m.last, p)) {
    m.last = into[0]?.a ?? null;
    m.armed = false;
  }
}

export function clearMarks(m: BearingMarks): void {
  Object.assign(m, createMarks());
}

const deg3 = (d: number) => `${String(Math.round(d) % 360).padStart(3, "0")}°`;

/** "034° NE by N, 8.3 cables". */
export function bearingLabel(a: Pt, b: Pt): string {
  const rb = rangeBearing(a, b);
  return `${deg3(rb.bearing)} ${compassName(rb.bearing)}, ${formatDistance(rb.metres)}`;
}

/** From the ship, with the angle off her head: "090° E, 5.4 cables, 45° to starboard". */
export function shipLabel(ship: Pt & { heading: number }, p: Pt): string {
  const rel = norm180(rangeBearing(ship, p).bearing - ship.heading);
  const off = Math.abs(rel) < 0.5 ? "dead ahead" : Math.abs(rel) > 179.5 ? "dead astern" : `${Math.round(Math.abs(rel))}° to ${rel > 0 ? "starboard" : "larboard"}`;
  return `${bearingLabel(ship, p)}, ${off}`;
}
