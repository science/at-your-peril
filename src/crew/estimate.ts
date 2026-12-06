/**
 * The master's estimate of another vessel's course and speed (docs/design/keeping-station.md,
 * section 3; research `docs/references/station-keeping.md`, section 2).
 *
 * He takes her bearing by compass and her range by the angle her masthead makes (Glascock: "a
 * quadrant on the forecastle will always indicate the drawing-up or dropping of one vessel on
 * another"), every few seconds, and fits a straight track through the last minute and a half of
 * sightings. His figure is good to a fifth of a knot or so once he has watched her for a minute;
 * it lags when she alters course or speed, and catches up as the old sightings drop out.
 *
 * The error is rounding (bearing to half a degree, range to a hundredth of itself) and lag: no
 * chance is drawn, so nothing here touches the world's random stream. How good a master is at
 * this becomes a skill later (`ships-company.md`): the constants below are its hooks.
 */
import { norm360, toDeg, toRad } from "../core/angles.ts";
import { bearingTo, rangeTo, type Pt } from "../core/relative.ts";

/** Seconds between sightings. */
export const SIGHT_EVERY = 5;
/** Seconds of sightings he fits a track through. */
export const SIGHT_WINDOW = 90;
/** Seconds of sightings before he will give a figure. */
export const FIRST_FIGURE = 45;
const BEARING_TO = 0.5; // deg: a compass bearing
const RANGE_SHARE = 0.01, RANGE_LEAST = 5; // the range by her masthead's angle: to a hundredth of itself, at best 5 m

export interface VesselEstimate {
  /** Where he has put her (m, world frame), and when (s). */
  sightings: { t: number; x: number; y: number }[];
  /** He has watched her long enough to give a figure. */
  ready: boolean;
  /** His figure: her velocity over the ground (m/s east and north), course (deg true) and speed (m/s). */
  east?: number;
  north?: number;
  course?: number;
  speed?: number;
  /** Where he reckons she is now, from his track (m). */
  x?: number;
  y?: number;
}

export function createEstimate(): VesselEstimate {
  return { sightings: [], ready: false };
}

const round = (v: number, to: number) => Math.round(v / to) * to;

/** One moment: if a sighting is due, take one of her from `us`, and fit the track again. */
export function observe(est: VesselEstimate, t: number, us: Pt, her: Pt): void {
  const last = est.sightings[est.sightings.length - 1];
  if (last && t - last.t < SIGHT_EVERY - 1e-9) return;
  const b = toRad(round(bearingTo(us, her), BEARING_TO));
  const r0 = rangeTo(us, her);
  const r = round(r0, Math.max(RANGE_LEAST, RANGE_SHARE * r0));
  est.sightings.push({ t, x: us.x + r * Math.sin(b), y: us.y + r * Math.cos(b) });
  while (est.sightings.length && est.sightings[0]!.t < t - SIGHT_WINDOW) est.sightings.shift();
  fit(est);
}

/** A straight track, least squares, through the sightings kept. */
function fit(est: VesselEstimate): void {
  const s = est.sightings, n = s.length;
  if (n < 2 || s[n - 1]!.t - s[0]!.t < FIRST_FIGURE - 1e-9) return;
  const mt = s.reduce((a, p) => a + p.t, 0) / n, mx = s.reduce((a, p) => a + p.x, 0) / n, my = s.reduce((a, p) => a + p.y, 0) / n;
  let stt = 0, stx = 0, sty = 0;
  for (const p of s) { stt += (p.t - mt) ** 2; stx += (p.t - mt) * (p.x - mx); sty += (p.t - mt) * (p.y - my); }
  est.east = stx / stt;
  est.north = sty / stt;
  est.speed = Math.hypot(est.east, est.north);
  est.course = norm360(toDeg(Math.atan2(est.east, est.north)));
  const now = s[n - 1]!.t;
  est.x = mx + est.east * (now - mt);
  est.y = my + est.north * (now - mt);
  est.ready = true;
}
