/**
 * Plane geometry shared by collisions, lines and gates, and rounding marks. World frame: metres,
 * x east, y north. Pure functions, no state.
 */

import * as Maths from "./maths.ts";

export interface Pt { x: number; y: number }

const cross = (ax: number, ay: number, bx: number, by: number) => ax * by - ay * bx;

/** Where segment a1→a2 crosses b1→b2, as fractions t (along a) and u (along b); null if not. */
export function segmentCrossing(a1: Pt, a2: Pt, b1: Pt, b2: Pt): { t: number; u: number } | null {
  const rx = a2.x - a1.x, ry = a2.y - a1.y, sx = b2.x - b1.x, sy = b2.y - b1.y;
  const d = cross(rx, ry, sx, sy);
  if (Math.abs(d) < 1e-12) return null;
  const qx = b1.x - a1.x, qy = b1.y - a1.y;
  const t = cross(qx, qy, sx, sy) / d, u = cross(qx, qy, rx, ry) / d;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? { t, u } : null;
}

/** +1 if p lies to the left of the directed line a→b, −1 to the right, 0 on it. */
export function sideOf(a: Pt, b: Pt, p: Pt): -1 | 0 | 1 {
  const c = cross(b.x - a.x, b.y - a.y, p.x - a.x, p.y - a.y);
  return c > 1e-9 ? 1 : c < -1e-9 ? -1 : 0;
}

/** The nearest point to p on segment a–b. */
export function nearestOnSegment(p: Pt, a: Pt, b: Pt): Pt {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return { x: a.x + t * dx, y: a.y + t * dy };
}

export function pointToSegment(p: Pt, a: Pt, b: Pt): number {
  const q = nearestOnSegment(p, a, b);
  return Maths.hypot(p.x - q.x, p.y - q.y);
}

/** Even-odd rule. */
export function pointInPolygon(p: Pt, poly: readonly Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!, b = poly[j]!;
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

const edges = (poly: readonly Pt[]) => poly.map((a, i) => [a, poly[(i + 1) % poly.length]!] as const);

/** Distance from p to the polygon: 0 inside it. */
export function pointToPolygon(p: Pt, poly: readonly Pt[]): number {
  if (pointInPolygon(p, poly)) return 0;
  return Math.min(...edges(poly).map(([a, b]) => pointToSegment(p, a, b)));
}

/** The point on the polygon's edge nearest p. */
export function nearestOnPolygon(p: Pt, poly: readonly Pt[]): Pt {
  let best = poly[0]!, bestD = Infinity;
  for (const [a, b] of edges(poly)) {
    const q = nearestOnSegment(p, a, b);
    const d = Maths.hypot(p.x - q.x, p.y - q.y);
    if (d < bestD) { bestD = d; best = q; }
  }
  return best;
}

/** Distance from segment a–b to the polygon: 0 if they touch or overlap. A capsule of radius r touches when this ≤ r. */
export function capsuleToPolygon(a: Pt, b: Pt, poly: readonly Pt[]): number {
  if (pointInPolygon(a, poly) || pointInPolygon(b, poly)) return 0;
  let d = Infinity;
  for (const [p, q] of edges(poly)) {
    if (segmentCrossing(a, b, p, q)) return 0;
    d = Math.min(d, pointToSegment(p, a, b), pointToSegment(a, p, q), pointToSegment(b, p, q));
  }
  return d;
}

/** Whether two polygons touch or overlap. */
export function polygonsOverlap(p: readonly Pt[], q: readonly Pt[]): boolean {
  if (pointInPolygon(p[0]!, q) || pointInPolygon(q[0]!, p)) return true;
  for (const [a, b] of edges(p)) for (const [c, d] of edges(q)) if (segmentCrossing(a, b, c, d)) return true;
  return false;
}

/** The half-breadth of a plan outline (x, y pairs, y across) at `x`: its widest crossing there, 0 outside it. */
export function halfBreadthAt(outline: readonly (readonly [number, number])[], x: number): number {
  let best = 0;
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length]!;
    if ((a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0]) best = Math.max(best, Math.abs(a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1])));
  });
  return best;
}
