/**
 * The coast as the captain knows it, drawn faintly on the sea at night (the user's UAT, 2026-12-17: "knowledge, not
 * sight"). Not the true land: the chart's shore and the edge of the drying ground (`ChartCoast`, the period chart with
 * its errors where the level has one), laid off from where the master reckons she is. So when his reckoning is out,
 * the charted shore is out with it, as it would be in his head. Pure: tested in test/deck/charted.test.ts.
 */
import { fromLatLon, type LatLon } from "../../../src/core/geo.ts";
import { withinWords } from "../../../src/core/words.ts";
import { offsetToScene } from "./geometry.ts";

/** The charted shore is drawn within this of her (m): beyond, it is under the horizon and the night anyway. */
export const CHARTED_REACH = 6 * 1852;
/** Drawn this far above the sea (m), so the waves do not hide it. */
export const CHARTED_LIFT = 1.5;

/**
 * The scene's points (x, y, z, two to a segment) for segments given as four numbers each (lat, lon, lat, lon), laid
 * off from `reckoned`; a segment with an end beyond `reach` is left out. Also the nearest point drawn, for its label.
 */
export function chartedSegments(segs: readonly number[], reckoned: LatLon, reach = CHARTED_REACH): { points: number[]; nearest: { dx: number; dy: number } | null } {
  const points: number[] = [];
  let nearest: { dx: number; dy: number } | null = null, best = Infinity;
  for (let i = 0; i + 3 < segs.length; i += 4) {
    const a = fromLatLon(reckoned, { lat: segs[i]!, lon: segs[i + 1]! }), b = fromLatLon(reckoned, { lat: segs[i + 2]!, lon: segs[i + 3]! });
    const da = Math.hypot(a.x, a.y), db = Math.hypot(b.x, b.y);
    if (da > reach || db > reach) continue;
    for (const p of [a, b]) {
      const s = offsetToScene(p.x, p.y);
      points.push(s[0], s[1] + CHARTED_LIFT, s[2]);
    }
    if (da < best) { best = da; nearest = { dx: a.x, dy: a.y }; }
    if (db < best) { best = db; nearest = { dx: b.x, dy: b.y }; }
  }
  return { points, nearest };
}

/**
 * How plainly the charted shore is drawn by the darkness (0 by day, up to `max` in the dark). It comes in quickly to most of
 * its strength: at dusk, on a bright sky, fainter strokes cannot be seen under a label that says they are there (T221).
 */
export function chartedOpacity(dark: number, max = 0.45): number {
  return dark <= 0.3 ? 0 : max * Math.min(1, ((dark - 0.3) / 0.05) * 0.85, 0.85 + ((dark - 0.35) / 0.45) * 0.15);
}

/**
 * How high the hatching stands (m) for each metre of the master's doubt. Laid flat on the sea, two miles of doubt four
 * miles off is a few pixels from a deck under three metres up; standing on the line it is a degree high, and a cable's
 * doubt a sixteenth of a degree, a sharp line. (Decided here, 2026-12-18: a width on the sea cannot be seen from the
 * deck, so the height over the line shows his doubt. Up from the line only since T221: below it is the sea.)
 */
export const BAND_RISE = 0.04;

/** The most the hatching stands above the line, as seen from her (deg): near the charted shore it is no wall. */
export const BAND_ANGLE = 1.5;

/**
 * The master's doubt drawn (finding 14, 2026-12-17): the charted shore hatched, as with a pencil, up from the line where
 * his reckoning lays it, `doubt * BAND_RISE` high (charted3d.ts draws the strokes). Each segment (two scene points,
 * x y z) becomes one quad; each vertex has `up`, 0 on the line and 1 at the top.
 */
export function bandQuads(points: readonly number[], doubt: number): { positions: number[]; ups: number[] } {
  const positions: number[] = [], ups: number[] = [];
  if (!(doubt > 0)) return { positions, ups };
  const full = doubt * BAND_RISE, slope = Math.tan((BAND_ANGLE * Math.PI) / 180);
  // At each end, no higher than BAND_ANGLE as seen from her (the scene's origin).
  const riseAt = (x: number, z: number) => Math.min(full, Math.hypot(x, z) * slope);
  for (let i = 0; i + 5 < points.length; i += 6) {
    const ax = points[i]!, ay = points[i + 1]!, az = points[i + 2]!, bx = points[i + 3]!, by = points[i + 4]!, bz = points[i + 5]!;
    if (ax === bx && az === bz) continue;
    const a2 = [ax, ay + riseAt(ax, az), az], b2 = [bx, by + riseAt(bx, bz), bz];
    // Two triangles: line a, line b, top b; line a, top b, top a.
    positions.push(ax, ay, az, bx, by, bz, ...b2, ax, ay, az, ...b2, ...a2);
    ups.push(0, 0, 1, 0, 1, 1);
  }
  return { positions, ups };
}

/**
 * How far off (m) the charted shore is held to be in the picture's depth, though drawn exactly where it is seen (T221; the
 * user's UAT, 2026-12-25: drawn over her rigging, it was taken for fog). It is knowledge and not sight, so neither the
 * swell nor the dark land hides it (finding 15); but our own ship does, and any vessel in sight, being nearer than this.
 */
export function chartedReach(vessels: readonly number[]): number {
  return Math.max(600, ...vessels.map((d) => d * 1.1 + 50));
}

/** How plain the thin line is beside the hatching (0 to 1): sharp for a fix within a cable or two, faint at two miles' doubt. */
export function lineSharpness(doubt: number | undefined): number {
  if (doubt === undefined || doubt <= 300) return 1;
  return Math.max(0.3, 1 - (0.7 * (doubt - 300)) / (2 * 1852 - 300));
}

/** How plain the hatching is (0 to 1): the wider his doubt, the lighter the pencil. */
export function bandStrength(doubt: number | undefined): number {
  if (doubt === undefined || doubt <= 0) return 0;
  return Math.max(0.6, Math.min(0.95, 0.95 * Math.sqrt(926 / Math.max(926, doubt))));
}

/**
 * His doubt as the master says it (metres, his "within so much"): his own words (`withinWords`, src/core/words.ts),
 * "a cable or two", "half a mile", "a mile and a half", "two miles", so the label says what he says.
 */
export const doubtWords = withinWords;

/** The label's small words: "by the reckoning", with his doubt when the frame has it ("by the reckoning (± two miles)"). */
export function chartedWords(doubt: number | undefined): string {
  return doubt === undefined ? "by the reckoning" : `by the reckoning (± ${doubtWords(doubt)})`;
}
