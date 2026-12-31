/**
 * The master's estimate of another vessel's course and speed (docs/design/keeping-station.md,
 * section 3; research `docs/references/station-keeping.md`, section 2).
 *
 * He takes her bearing by compass and her range by the angle her masthead makes (Glascock: "a
 * quadrant on the forecastle will always indicate the drawing-up or dropping of one vessel on
 * another"), every few seconds, and fits a straight track through the last minute and a half of
 * sightings. It lags when she alters course or speed, and catches up as the old sightings drop out.
 *
 * **The first figure takes longer the further off she is** (docs/design/the-watch-on-vessels.md,
 * V2). A bearing to half a degree puts her 11 m either way at seven cables and 50 m at three
 * miles, so a track through the same sightings is poorer the further off she is. He gives a
 * figure when it is good to a quarter of a knot (`FIX_SPANS`): after 45 seconds of sightings
 * within seven cables, a minute at a mile, nearly two and a half minutes at three miles. Far off
 * he also keeps more than a minute and a half of sightings: as many as the first figure needed.
 *
 * Close aboard the same rule would allow a figure after 25 seconds, and it was tried: acting on a
 * figure that rough, the master touched the cutter in his own par run. A quarter of a knot matters
 * most where the vessel is nearest, so within seven cables he takes the 45 seconds he always took.
 * Within two and a half cables his figure is by then never more than a quarter of a knot out.
 *
 * The error is rounding (bearing to half a degree, range to a hundredth of itself) and lag: no
 * chance is drawn, so nothing here touches the world's random stream. How good a master is at
 * this becomes a skill later (`ships-company.md`): the constants below are its hooks.
 */
import * as Maths from "../core/maths.ts";
import { norm360, toDeg, toRad } from "../core/angles.ts";
import { bearingTo, rangeTo, type Pt } from "../core/relative.ts";

/** Seconds between sightings. */
export const SIGHT_EVERY = 5;
/** Seconds of sightings he fits a track through. */
export const SIGHT_WINDOW = 90;
/**
 * Seconds of sightings before he will give a figure, by her range (m). Measured from the
 * coarseness below, over 1,620 pairs of courses, speeds and bearings at each range: the least span
 * at which 19 figures in 20 are within a quarter of a knot of her true velocity. Within the first
 * range, the first span. Between the
 * ranges, in proportion; beyond the last (the edge of sight), on at the same rate.
 */
const FIX_SPANS: readonly (readonly [number, number])[] = [[1300, 45], [1852, 60], [3704, 105], [5556, 145], [7408, 205]];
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
  /** Her range at the last sighting (m). */
  range?: number;
}

export function createEstimate(): VesselEstimate {
  return { sightings: [], ready: false };
}

const round = (v: number, to: number) => Math.round(v / to) * to;

/** Seconds of sightings a first figure needs with her at `range` (m): a whole number of sightings. */
export function fixSpan(range: number): number {
  const s = FIX_SPANS;
  let span = s[0]![1];
  for (let i = 1; i < s.length && range > s[i - 1]![0]; i++) {
    const [r0, t0] = s[i - 1]!, [r1, t1] = s[i]!;
    span = t0 + ((Math.min(range, i === s.length - 1 ? Infinity : r1) - r0) / (r1 - r0)) * (t1 - t0);
  }
  return Math.ceil(span / SIGHT_EVERY - 1e-9) * SIGHT_EVERY;
}

/** How much longer until he has a figure for her (s), with her at `range` (m): nothing once he has one. */
export function fixIn(est: VesselEstimate, range: number): number {
  if (est.ready) return 0;
  const s = est.sightings;
  // Not yet sighted: the first sighting may be a whole interval off.
  if (!s.length) return fixSpan(range) + SIGHT_EVERY;
  return Math.max(0, fixSpan(range) - (s[s.length - 1]!.t - s[0]!.t));
}

/** One moment: if a sighting is due, take one of her from `us`, and fit the track again. */
export function observe(est: VesselEstimate, t: number, us: Pt, her: Pt): void {
  const last = est.sightings[est.sightings.length - 1];
  if (last && t - last.t < SIGHT_EVERY - 1e-9) return;
  const b = toRad(round(bearingTo(us, her), BEARING_TO));
  const r0 = rangeTo(us, her);
  const r = round(r0, Math.max(RANGE_LEAST, RANGE_SHARE * r0));
  est.sightings.push({ t, x: us.x + r * Maths.sin(b), y: us.y + r * Maths.cos(b) });
  est.range = r0;
  const keep = Math.max(SIGHT_WINDOW, fixSpan(r0));
  while (est.sightings.length && est.sightings[0]!.t < t - keep - 1e-9) est.sightings.shift();
  fit(est);
}

/** A straight track, least squares, through the sightings kept. */
function fit(est: VesselEstimate): void {
  const s = est.sightings, n = s.length;
  if (n < 2 || (!est.ready && s[n - 1]!.t - s[0]!.t < fixSpan(est.range!) - 1e-9)) return;
  const mt = s.reduce((a, p) => a + p.t, 0) / n, mx = s.reduce((a, p) => a + p.x, 0) / n, my = s.reduce((a, p) => a + p.y, 0) / n;
  let stt = 0, stx = 0, sty = 0;
  for (const p of s) { stt += (p.t - mt) ** 2; stx += (p.t - mt) * (p.x - mx); sty += (p.t - mt) * (p.y - my); }
  est.east = stx / stt;
  est.north = sty / stt;
  est.speed = Maths.hypot(est.east, est.north);
  est.course = norm360(toDeg(Maths.atan2(est.east, est.north)));
  const now = s[n - 1]!.t;
  est.x = mx + est.east * (now - mt);
  est.y = my + est.north * (now - mt);
  est.ready = true;
}
