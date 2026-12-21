/**
 * The ribbon of bearings across the top of the picture (the user's UAT of the first command,
 * 2026-12-17): the points of the compass in the picture's field, and with the glass up the degrees as
 * well, so bearings are not lost in the glass; and where a bearing (her head, the course she steers)
 * stands on it, pinned to the nearer end when it is out of the span. Pure, so it is unit tested
 * (test/deck/ribbon.test.ts); `main.ts` draws it.
 */
import { compassPoint } from "./words.ts";

/** A tick: its bearing (deg, counted on from the left end, so it may run below 0 or past 360), its size, and its words if any. */
export interface Tick { bearing: number; size: "major" | "point" | "degree" | "five"; label: string | null }

const POINT = 11.25;
const near = (a: number, b: number, d: number) => Math.abs(a - b) < d;
const isCardinal = (b: number) => near(b / 45, Math.round(b / 45), 1e-9);

/**
 * The ticks for a ribbon centred on `centre` (deg) across `field` degrees. Wide, each point named; in
 * a field of 30 degrees or less (the glass), a tick each degree, its figure each five ("275°"), and
 * each point named where it falls, the figure left off within a degree and a half of a point's name.
 */
export function ribbonTicks(centre: number, field: number): Tick[] {
  const lo = centre - field / 2, hi = centre + field / 2, out: Tick[] = [];
  if (field > 30) {
    for (let b = Math.ceil(lo / POINT) * POINT; b <= hi; b += POINT) out.push({ bearing: b, size: isCardinal(b) ? "major" : "point", label: compassPoint(b) });
    return out;
  }
  const points: number[] = [];
  for (let b = Math.ceil(lo / POINT) * POINT; b <= hi; b += POINT) points.push(b);
  for (const p of points) out.push({ bearing: p, size: isCardinal(p) ? "major" : "point", label: compassPoint(p) });
  for (let b = Math.ceil(lo); b <= hi; b += 1) {
    if (points.some((p) => near(p, b, 1e-9))) continue;
    const five = b % 5 === 0;
    const label = five && !points.some((p) => near(p, b, 1.5)) ? `${String(((b % 360) + 360) % 360).padStart(3, "0")}°` : null;
    out.push({ bearing: b, size: five ? "five" : "degree", label });
  }
  return out.sort((a, b) => a.bearing - b.bearing);
}

/** Where a bearing stands on a ribbon `width` px wide, centred on `centre` across `field` degrees; out of the span, pinned `PIN` px in from the nearer end (`pinned` −1 left, 1 right). */
export function ribbonAt(bearing: number, centre: number, field: number, width: number): { x: number; pinned: -1 | 0 | 1 } {
  const off = ((((bearing - centre) % 360) + 540) % 360) - 180;
  if (off < -field / 2) return { x: PIN, pinned: -1 };
  if (off > field / 2) return { x: width - PIN, pinned: 1 };
  return { x: width / 2 + off * (width / field), pinned: 0 };
}

/** How far in from the ribbon's end a pinned mark stands (px). */
export const PIN = 12;


/**
 * The course mark glides (T165 item 6, the user: "have it glide slowly as the course is adjusted, interpolating
 * movement every maybe 2 or 3 seconds"): a new aim is taken at most every GLIDE_S of the page's own time (real time, so
 * it stays calm with the clock compressed), and the mark eases to it over as long, the short way round. A new order
 * (`key` changing: whose the course is, the master's word, or the captain's course) moves it in ORDER_S, so the order
 * is seen to take.
 */
export const GLIDE_S = 2.5;
const ORDER_S = 0.4;

export interface Glide { from: number; to: number; at: number; took: number; key: string }

const shortWay = (a: number, b: number) => ((b - a + 540) % 360) - 180;
const smooth = (u: number) => u * u * (3 - 2 * u);
const shownAt = (g: Glide, wall: number) => {
  const u = Math.min(1, Math.max(0, (wall - g.at) / g.took));
  return (((g.from + shortWay(g.from, g.to) * smooth(u)) % 360) + 360) % 360;
};

/** The mark's next state and where it is drawn now (deg), at the page's time `wall` (s), for this aim and key. */
export function courseGlide(g: Glide | null, aim: number, key: string, wall: number): { glide: Glide; shown: number } {
  if (!g) return { glide: { from: aim, to: aim, at: wall, took: GLIDE_S, key }, shown: aim };
  const now = shownAt(g, wall);
  if (key !== g.key) return { glide: { from: now, to: aim, at: wall, took: ORDER_S, key }, shown: now };
  if (wall - g.at >= GLIDE_S && Math.abs(shortWay(g.to, aim)) > 0.05) return { glide: { from: now, to: aim, at: wall, took: GLIDE_S, key }, shown: now };
  return { glide: g, shown: now };
}
