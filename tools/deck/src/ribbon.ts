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

