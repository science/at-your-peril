/**
 * The station pointer on the chart (docs/design/the-pilots-channel.md, B3; the user, 2026-12-27: "drawing a 64 degree intersection and then attach the two
 * ends of the triangle over the two destination spots"): two arms laid on two marks, and where the angle between them is so many degrees. The places that
 * have one angle between two marks lie on a circle through both. Pure, in screen pixels, which are the same scale both ways (test/deck/station.test.ts).
 */
import type { Px, Seg } from "./protractor.ts";

const DEG = 180 / Math.PI;

/** The angle at `p` between two marks (deg, 0 to 180). */
export function angleAt(p: Px, a: Px, b: Px): number {
  const ux = a.px - p.px, uy = a.py - p.py, vx = b.px - p.px, vy = b.py - p.py;
  return Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)) * DEG;
}

/** Which side of the line from one mark to the other: +1 or -1. */
const side = (p: Px, a: Px, b: Px): number => ((b.px - a.px) * (p.py - a.py) - (b.py - a.py) * (p.px - a.px) >= 0 ? 1 : -1);

/** The circle of the places on one side of the two marks that have that angle between them; null for no angle at all. */
export function circleOf(a: Px, b: Px, deg: number, s: number): Px & { r: number } | null {
  const dx = b.px - a.px, dy = b.py - a.py, d = Math.hypot(dx, dy);
  if (d < 1e-6 || deg <= 0 || deg >= 180) return null;
  const up = d / 2 / Math.tan(deg / DEG); // from the middle of the two, toward the places (beyond them, past a right angle)
  return { px: (a.px + b.px) / 2 - (dy / d) * up * s, py: (a.py + b.py) / 2 + (dx / d) * up * s, r: d / 2 / Math.sin(deg / DEG) };
}

/** The place nearest the pointer that has that angle between the two marks, on the pointer's side of them. */
export function holdAngle(p: Px, a: Px, b: Px, deg: number): Px | null {
  const s = side(p, a, b), c = circleOf(a, b, deg, s);
  if (!c) return null;
  const dx = p.px - c.px, dy = p.py - c.py, d = Math.hypot(dx, dy) || 1, q = { px: c.px + (dx / d) * c.r, py: c.py + (dy / d) * c.r };
  return side(q, a, b) === s && Math.abs(angleAt(q, a, b) - deg) < 0.01 ? q : null;
}

/** Where a ruled line, as it is drawn, has that angle between the two marks. */
export function onLineAt(seg: Seg, a: Px, b: Px, deg: number): Px[] {
  const out: Px[] = [], ux = seg[2] - seg[0], uy = seg[3] - seg[1], A = ux * ux + uy * uy;
  for (const s of [1, -1]) {
    const c = circleOf(a, b, deg, s);
    if (!c || !A) continue;
    const fx = seg[0] - c.px, fy = seg[1] - c.py, B = 2 * (fx * ux + fy * uy), D = B * B - 4 * A * (fx * fx + fy * fy - c.r * c.r);
    if (D < 0) continue;
    for (const t of [(-B - Math.sqrt(D)) / (2 * A), (-B + Math.sqrt(D)) / (2 * A)]) {
      const q = { px: seg[0] + t * ux, py: seg[1] + t * uy };
      // The other arc of the circle has the rest of the half turn, and is no place of his; nor are the marks themselves.
      if (t >= 0 && t <= 1 && Math.abs(angleAt(q, a, b) - deg) < 0.01) out.push(q);
    }
  }
  return out;
}

/** The point of a line as it is drawn nearest the pointer, and how far off it is (px). */
export function nearestOn(seg: Seg, p: Px): Px & { off: number } {
  const dx = seg[2] - seg[0], dy = seg[3] - seg[1], len2 = dx * dx + dy * dy, k = len2 ? Math.max(0, Math.min(1, ((p.px - seg[0]) * dx + (p.py - seg[1]) * dy) / len2)) : 0;
  const px = seg[0] + k * dx, py = seg[1] + k * dy;
  return { px, py, off: Math.hypot(px - p.px, py - p.py) };
}

/** Within this of a ruled line (px) the point goes on to it. */
const TO_LINE = 14, TO_MEETING = 45;

/** Where the instrument's point stands: with an angle set, where that angle meets a ruled line near the pointer, or else the nearest place that has it; with none, on a line near the pointer, or at the pointer. */
export function pointAt(p: Px, a: Px, b: Px, deg: number | null, lines: readonly Seg[]): (Px & { on: boolean }) | null {
  const near = (list: readonly Px[], within: number) => list.map((q) => ({ q, d: Math.hypot(q.px - p.px, q.py - p.py) })).filter((x) => x.d <= within).sort((m, n) => m.d - n.d)[0]?.q;
  if (deg === null) {
    const q = near(lines.map((s) => nearestOn(s, p)), TO_LINE);
    return q ? { px: q.px, py: q.py, on: true } : { ...p, on: false };
  }
  const meets = near(lines.flatMap((s) => onLineAt(s, a, b, deg)), TO_MEETING);
  if (meets) return { ...meets, on: true };
  const held = holdAngle(p, a, b, deg);
  return held && { ...held, on: false };
}

/** The rule laid from a mark over another that it passes close by: its end on the line through both, and the mark it lies over; null when it passes none. */
export function layOver(a: Px, p: Px, marks: readonly (Px & { name: string })[], within = 14): (Px & { name: string }) | null {
  let best: (Px & { name: string }) | null = null, least = within;
  for (const m of marks) {
    const dx = m.px - a.px, dy = m.py - a.py, d = Math.hypot(dx, dy);
    if (d < 20) continue;
    const along = ((p.px - a.px) * dx + (p.py - a.py) * dy) / d, off = Math.abs((p.px - a.px) * dy - (p.py - a.py) * dx) / d;
    if (along > d + 4 && off < least) { least = off; best = { px: a.px + (dx / d) * along, py: a.py + (dy / d) * along, name: m.name }; }
  }
  return best;
}
