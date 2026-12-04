/**
 * Bearing marks for the god view, a testing aid: click the water for the bearing and range from
 * the ship (kept live as she moves); press q and click again for the bearing from the last point
 * to the new one (chainable); press x to take back the last such leg, with q armed again at its
 * start so the next click replaces it; press c to clear them all. Pure state, drawn by render.ts.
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
}

export const createMarks = (): BearingMarks => ({ pins: [], legs: [], last: null, armed: false });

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
