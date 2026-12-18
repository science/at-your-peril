/**
 * The coast as the captain knows it, drawn faintly on the sea at night (the user's UAT, 2026-12-17: "knowledge, not
 * sight"). Not the true land: the chart's shore and the edge of the drying ground (`ChartCoast`, the period chart with
 * its errors where the level has one), laid off from where the master reckons she is. So when his reckoning is out,
 * the charted shore is out with it, as it would be in his head. Pure: tested in test/deck/charted.test.ts.
 */
import { fromLatLon, type LatLon } from "../../../src/core/geo.ts";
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

/** How plainly the charted shore is drawn by the darkness (0 by day, up to `max` in the dark). */
export function chartedOpacity(dark: number, max = 0.45): number {
  return dark <= 0.3 ? 0 : Math.min(max, ((dark - 0.3) / 0.5) * max);
}

/**
 * How high the band stands (m) for each metre of the master's doubt. Laid flat on the sea, two miles of doubt four
 * miles off is a few pixels from a deck under three metres up; standing on the line it is a degree either side, and
 * a cable's doubt under a twentieth of a degree, a sharp line. (Decided here, 2026-12-18: the band's width on the sea
 * cannot be seen from the deck, so its height above and below the line shows his doubt.)
 */
export const BAND_RISE = 0.025;

/** The most the band stands above and below the line, as seen from her (deg): near the charted shore it is no wall. */
export const BAND_ANGLE = 1.5;

/**
 * The master's doubt drawn (finding 14, 2026-12-17): the charted shore as a soft band standing on the line where his
 * reckoning lays it, `doubt * BAND_RISE` above and below, opaque along the line and clear at its edges. Each segment
 * (two scene points, x y z) becomes two quads, line to the top edge and line to the bottom; each vertex has an alpha.
 */
export function bandQuads(points: readonly number[], doubt: number): { positions: number[]; alphas: number[] } {
  const positions: number[] = [], alphas: number[] = [];
  if (!(doubt > 0)) return { positions, alphas };
  const full = doubt * BAND_RISE, slope = Math.tan((BAND_ANGLE * Math.PI) / 180);
  // At each end, no higher than BAND_ANGLE as seen from her (the scene's origin).
  const riseAt = (x: number, z: number) => Math.min(full, Math.hypot(x, z) * slope);
  for (let i = 0; i + 5 < points.length; i += 6) {
    const ax = points[i]!, ay = points[i + 1]!, az = points[i + 2]!, bx = points[i + 3]!, by = points[i + 4]!, bz = points[i + 5]!;
    if (ax === bx && az === bz) continue;
    const ra = riseAt(ax, az), rb = riseAt(bx, bz);
    for (const s of [1, -1]) {
      const a2 = [ax, ay + s * ra, az], b2 = [bx, by + s * rb, bz];
      // Two triangles: line a, line b, edge b; line a, edge b, edge a.
      positions.push(ax, ay, az, bx, by, bz, ...b2, ax, ay, az, ...b2, ...a2);
      alphas.push(1, 1, 0, 1, 0, 0);
    }
  }
  return { positions, alphas };
}

/** How plain the thin line is beside the band (0 to 1): sharp for a fix within a cable or two, faint at two miles' doubt. */
export function lineSharpness(doubt: number | undefined): number {
  if (doubt === undefined || doubt <= 300) return 1;
  return Math.max(0.3, 1 - (0.7 * (doubt - 300)) / (2 * 1852 - 300));
}

/** How plain the band is at its line (0 to 1): the wider his doubt, the thinner the band's colour, spread over more sea. */
export function bandStrength(doubt: number | undefined): number {
  if (doubt === undefined || doubt <= 0) return 0;
  return Math.max(0.25, Math.min(0.6, 0.6 * Math.sqrt(926 / Math.max(926, doubt))));
}

/**
 * His doubt as the master says it (metres, his "within so much"): "a cable or two", "half a mile", "a mile", "2 miles".
 * ESTIMATE of his rounding, to be read from the master's own words when they land (ce, the reckoning's doubt).
 */
export function doubtWords(m: number): string {
  const nm = m / 1852;
  if (nm < 0.3) return "a cable or two";
  if (nm < 0.75) return "half a mile";
  if (nm < 1.5) return "a mile";
  return `${Math.round(nm)} miles`;
}

/** The label's small words: "by the reckoning", with his doubt when the frame has it ("by the reckoning (± 2 miles)"). */
export function chartedWords(doubt: number | undefined): string {
  return doubt === undefined ? "by the reckoning" : `by the reckoning (± ${doubtWords(doubt)})`;
}
