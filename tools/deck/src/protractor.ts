/**
 * The protractor laid on the chart (the user's UAT, 2026-12-26: "allows clicking on two lines to get their angles of intersection on all
 * four angles"): which line is under the pointer, where two lines cross, and the four angles there. Pure, in screen pixels, which are
 * the same scale both ways (test/deck/protractor.test.ts).
 */
export type Seg = readonly [number, number, number, number];
export interface Px { px: number; py: number }
/** A line on the sheet: whose it is and which piece of it ("leg:2:0"), and where it lies. */
export interface Line { key: string; seg: Seg }

const NEVER = 1e-6;

/** Where two lines cross, produced if need be; `on`, that both are drawn there. Null when they run the same way. */
export function crossingOf(a: Seg, b: Seg): (Px & { on: boolean }) | null {
  const ux = a[2] - a[0], uy = a[3] - a[1], vx = b[2] - b[0], vy = b[3] - b[1], det = ux * vy - uy * vx;
  if (Math.abs(det) <= NEVER * Math.hypot(ux, uy) * Math.hypot(vx, vy)) return null;
  const s = ((b[0] - a[0]) * vy - (b[1] - a[1]) * vx) / det, t = ((b[0] - a[0]) * uy - (b[1] - a[1]) * ux) / det;
  return { px: a[0] + s * ux, py: a[1] + s * uy, on: s >= 0 && s <= 1 && t >= 0 && t <= 1 };
}

/** The way a line runs on the sheet (deg, clockwise from its top). */
const way = (s: Seg): number => ((Math.atan2(s[2] - s[0], -(s[3] - s[1])) * 180) / Math.PI + 360) % 360;

/** The four angles where two lines cross, clockwise: how wide each is (deg), and which way it opens (deg, from the top of the sheet). */
export function anglesAt(a: Seg, b: Seg): { deg: number; towards: number }[] {
  const x = way(a) % 180, y = way(b) % 180, arms = [x, y, x + 180, y + 180].sort((m, n) => m - n);
  return arms.map((m, i) => { const next = i < 3 ? arms[i + 1]! : arms[0]! + 360; return { deg: next - m, towards: ((m + next) / 2) % 360 }; });
}

/** The straight line nearest the pointer, within `margin`: of something with several, the one piece. */
export function lineAt(things: readonly { kind: string; id: string; segs?: readonly Seg[] }[], p: Px, margin: number): Line | null {
  let best: Line | null = null, least = margin;
  for (const t of things) (t.segs ?? []).forEach((seg, i) => {
    const dx = seg[2] - seg[0], dy = seg[3] - seg[1], len2 = dx * dx + dy * dy, k = len2 ? Math.max(0, Math.min(1, ((p.px - seg[0]) * dx + (p.py - seg[1]) * dy) / len2)) : 0;
    const d = Math.hypot(seg[0] + k * dx - p.px, seg[1] + k * dy - p.py);
    if (d <= least) { least = d; best = { key: `${t.kind}:${t.id}:${i}`, seg }; }
  });
  return best;
}

/** Every place where two of these lines, as drawn, cross. */
export function crossings(segs: readonly Seg[]): Px[] {
  const out: Px[] = [];
  segs.forEach((a, i) => segs.slice(i + 1).forEach((b) => { const c = crossingOf(a, b); if (c?.on) out.push({ px: c.px, py: c.py }); }));
  return out;
}
