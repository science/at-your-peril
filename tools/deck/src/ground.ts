/**
 * Where men may stand on a ship's deck, and where two ships that lie together may be crossed (docs/design/boarding-while-fighting.md, B9). The fight on deck is
 * drawn by it (melee.ts): every man stands at one of these places, which are clear of her masts, guns, boats and wheel and of each other, so that no man is in
 * another or in the bulwark. Pure, body axes: x forward of midships, y to starboard (m).
 */
import type { ShipShape } from "../../../src/ship/shape.ts";
import { halfBreadthAt } from "../../../src/core/shapes.ts";

export type Place = "forecastle" | "waist" | "quarterdeck";
export interface At { x: number; y: number }
export interface Ground extends At { place: Place }
/** How she lies from us: her middle, so far ahead of ours and so far to the right of it (m), and how far her head is turned to the right of ours (deg). */
export interface Lie { ahead: number; right: number; turned: number }

/** The parts of a deck, divided as the game divides them (`placeAlong`, contact/bowsprit.ts). */
export function placeOf(shape: ShipShape, x: number): Place {
  const fore = shape.masts.find((m) => m.id === "fore")?.x ?? shape.hull.lwl / 4, main = shape.masts.find((m) => m.id === "main")?.x ?? 0;
  return x > fore - 3 ? "forecastle" : x < main + 2 ? "quarterdeck" : "waist";
}

/** How far out from the middle a man may stand at `x`, his back or his breast against the bulwark (m). */
export function railAt(shape: ShipShape, x: number): number {
  // Reckoned once for every tenth of a metre of her, for it is asked for every man at every picture; true to a centimetre or two between.
  let t = rails.get(shape);
  if (!t) { const xs = shape.hull.outline.map((p) => p[0]), from = Math.min(...xs), to = Math.max(...xs), half: number[] = []; for (let k = 0; from + k / 10 <= to + 0.1; k++) half.push(Math.max(0, halfBreadthAt(shape.hull.outline, from + k / 10) * 0.98 - 0.45)); rails.set(shape, (t = { from, to, half })); }
  const k = Math.max(0, Math.min(t.half.length - 1.001, (x - t.from) * 10)), i = Math.floor(k);
  return t.half[i]! + (t.half[i + 1]! - t.half[i]!) * (k - i);
}
const rails = new WeakMap<ShipShape, { from: number; to: number; half: number[] }>();

interface Round { x: number; y: number; r: number }
interface Block { x0: number; x1: number; y0: number; y1: number }
/** What stands on her deck and cannot be walked through: her masts in their fife rails, her wheel, binnacle and capstan; her boats, and each gun on its carriage. */
function thingsOn(shape: ShipShape): { round: Round[]; block: Block[] } {
  const L = shape.hull.lwl, main = shape.masts.find((m) => m.id === "main"), fore = shape.masts.find((m) => m.id === "fore"), mizzen = shape.masts.find((m) => m.id === "mizzen" && m.tops.length >= 3);
  const wheel = mizzen ? mizzen.x - 2.6 : -0.36 * L, round: Round[] = shape.masts.map((m) => ({ x: m.x, y: 0, r: m.radius + 0.55 })), block: Block[] = [];
  round.push({ x: wheel, y: 0, r: 0.75 }, { x: wheel + 1.2, y: 0, r: 0.6 });
  // The capstan stands in one place in the older view and in another in the new one (ship3d.ts, `capstanPlace`): both are kept clear.
  if (main) for (const x of mizzen ? [(main.x + mizzen.x) / 2] : [main.x - 0.12 * L, Math.max(main.x - 0.12 * L, Math.min(wheel + 3.3, main.x - 1.5))]) round.push({ x, y: 0, r: 0.85 });
  if (main && fore && shape.boats.length) block.push({ x0: main.x + 1.5, x1: fore.x - 1.5, y0: -1.5, y1: 1.5 });
  for (const g of shape.guns) if (Math.abs(g.y) > 0.8) { const s = Math.sign(g.y), y = [s * (Math.abs(g.y) - g.length * 0.6 - 0.15), s * 99]; block.push({ x0: g.x - 0.5, x1: g.x + 0.5, y0: Math.min(...y), y1: Math.max(...y) }); }
  return { round, block };
}
const things = new WeakMap<ShipShape, ReturnType<typeof thingsOn>>();
const on = (shape: ShipShape) => { let t = things.get(shape); if (!t) things.set(shape, (t = thingsOn(shape))); return t; };

/** Where a man is who would be at (`x`, `y`): inside her bulwarks, and at the edge of anything he would be standing in. */
export function outOfThings(shape: ShipShape, x: number, y: number): At {
  // Put out of one thing he may be in the next: again, till he is clear.
  let at = { x, y };
  for (let k = 0; k < 40; k++) { const to = clearOnce(shape, at.x, at.y), d = Math.hypot(to.x - at.x, to.y - at.y); at = to; if (d < 1e-3) break; }
  return at;
}
function clearOnce(shape: ShipShape, x: number, y: number): At {
  const t = on(shape), ends = (railAt(shape, 0), rails.get(shape)!);
  x = Math.max(ends.from + 0.9, Math.min(ends.to - 1.6, x));
  for (const b of t.block) if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) {
    // By the nearest edge, and never out through the side.
    const ways = [{ d: x - b.x0, x: b.x0, y }, { d: b.x1 - x, x: b.x1, y }, ...(b.y0 > -50 ? [{ d: y - b.y0, x, y: b.y0 }] : []), ...(b.y1 < 50 ? [{ d: b.y1 - y, x, y: b.y1 }] : [])].sort((p, q) => p.d - q.d)[0]!;
    x = ways.x; y = ways.y;
  }
  for (const r of t.round) { const dx = x - r.x, dy = y - r.y, d = Math.hypot(dx, dy); if (d < r.r - 1e-9) { const k = d < 1e-6 ? 0 : r.r / d; x = r.x + (k ? dx * k : 0); y = r.y + (k ? dy * k : r.r); } }
  const out = railAt(shape, x);
  return { x, y: Math.max(-out, Math.min(out, y)) };
}

/** The boats and the hatches in her waist, which a man goes round; null where there are none. */
export function waistBlock(shape: ShipShape): Block | null { return on(shape).block.find((b) => b.y0 > -50 && b.y1 < 50) ?? null; }

/** How far out from the middle the guns on a side come in, of those between two places along her (m); null when there is none between. */
export function gunsBetween(shape: ShipShape, side: number, from: number, to: number): number | null {
  const a = Math.min(from, to) + 0.02, b = Math.max(from, to) - 0.02, l = on(shape).block.filter((k) => (side > 0 ? k.y1 > 50 : k.y0 < -50) && k.x0 < b && k.x1 > a).map((k) => (side > 0 ? k.y0 : -k.y1));
  return l.length ? Math.min(...l) : null;
}

/** How far apart the places are (m): shoulder to shoulder in a crowd. */
const STEP = 0.62, STIR = 0.09;
const chance = (i: number, k: number): number => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const grounds = new WeakMap<ShipShape, Ground[]>();
/** Every place on her deck where a man may stand: rows set between rows and each a little out of its row, so that a crowd is not drawn up in ranks. */
export function groundOf(shape: ShipShape): readonly Ground[] {
  const had = grounds.get(shape); if (had) return had;
  const xs = shape.hull.outline.map((p) => p[0]), out: Ground[] = [], from = Math.min(...xs) + 0.9, to = Math.max(...xs) - 1.6;
  for (let i = 0, x0 = from; x0 <= to; i++, x0 += STEP * 0.87) for (let j = -16; j <= 16; j++) {
    const n = i * 40 + j, x = x0 + STIR * (2 * chance(n, 1) - 1), y = (j + (i % 2) / 2) * STEP + STIR * (2 * chance(n, 2) - 1), at = outOfThings(shape, x, y);
    if (at.x === x && at.y === y) out.push({ x, y, place: placeOf(shape, x) });
  }
  grounds.set(shape, out);
  return out;
}

const RAD = Math.PI / 180;
/** A place in her, in our axes; and one of ours in hers. */
export function inOurs(l: Lie, p: At): At { const c = Math.cos(l.turned * RAD), s = Math.sin(l.turned * RAD); return { x: l.ahead + p.x * c - p.y * s, y: l.right + p.x * s + p.y * c }; }
export function inHers(l: Lie, p: At): At { const c = Math.cos(l.turned * RAD), s = Math.sin(l.turned * RAD), dx = p.x - l.ahead, dy = p.y - l.right; return { x: dx * c + dy * s, y: -dx * s + dy * c }; }

/** One way over: the place at our rail and the place at hers, how far apart they are (m), and where along her rail (or ours) a man goes on to if it is not there he is bound. */
export interface Crossing { ours: At; hers: At; gap: number; along?: At; alongIn?: "ours" | "hers" }
/** Farther than this (m) no man steps or jumps, and he goes over where he can. */
const REACH = 2.2;

/** The places along a rail in a part of her, or in all of her. */
function railsOf(shape: ShipShape, side: number, place?: Place): At[] {
  const xs = shape.hull.outline.map((p) => p[0]), out: At[] = [];
  for (let x = Math.min(...xs) + 1; x <= Math.max(...xs) - 1.6; x += 0.4) if (!place || placeOf(shape, x) === place) out.push({ x, y: side * halfBreadthAt(shape.hull.outline, x) });
  return out;
}

/** Where men go over by a way that joins two parts, as the two ships lie. */
export function crossingAt(ours: ShipShape, hers: ShipShape, lie: Lie, way: { ours: Place; hers: Place }): Crossing {
  const mine = Math.sign(lie.right) || 1, theirs = Math.sign(inHers(lie, { x: 0, y: 0 }).y) || -1;
  const nearest = (a: At[], b: At[]): Crossing => {
    const mid = (l: At[]) => (l[0]!.x + l[l.length - 1]!.x) / 2, ma = mid(a), mb = mid(b); let best: Crossing | null = null, least = Infinity;
    for (const p of a) for (const q of b) { const w = inOurs(lie, q), gap = Math.hypot(w.x - p.x, w.y - p.y), k = gap + 0.03 * (Math.abs(p.x - ma) + Math.abs(q.x - mb)); if (k < least) { least = k; best = { ours: p, hers: q, gap }; } }
    return best!;
  };
  const a = railsOf(ours, mine, way.ours), b = railsOf(hers, theirs, way.hers), straight = nearest(a, b);
  if (straight.gap <= REACH) return straight;
  // The parts lie apart: over where our part of it, or hers, comes nearest to the other ship, and on along the rail.
  const end = (l: At[], x: number) => l.reduce((m, p) => (Math.abs(p.x - x) < Math.abs(m.x - x) ? p : m));
  const hersOn = nearest(a, railsOf(hers, theirs)), oursOn = nearest(railsOf(ours, mine), b);
  if (hersOn.gap <= oursOn.gap) { const at = end(b, hersOn.hers.x); return { ...hersOn, along: { x: at.x + 0.8 * Math.sign(at.x - hersOn.hers.x), y: at.y }, alongIn: "hers" }; }
  const at = end(a, oursOn.ours.x); return { ...oursOn, along: { x: at.x + 0.8 * Math.sign(at.x - oursOn.ours.x), y: at.y }, alongIn: "ours" };
}
