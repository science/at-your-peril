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
