/**
 * Two ships meeting (docs/design/boarding-while-fighting.md, B3): bodies tested by their true outlines in the plane, and
 * the blow that each gives the other. Pure: it knows outlines, masses and velocities, and nothing of the world.
 *
 * - **When they meet.** Each body goes from where she was to where she is over the step, and poses between are tried a
 *   short way apart, so nothing is passed over. The outlines are convex, so the way out of an overlap is square to one
 *   of their faces, and the blow falls where that face and the other's nearest overlap: at a point, or at the two ends of a
 *   stretch when they lie side to side.
 * - **The blow** is an impulse, equal and opposite, at that place. Each is moved by her own masses: her weight with the
 *   water that goes with her, which is a sixteenth more ahead and four fifths more sideways, and her reluctance to be
 *   turned. So momentum is kept whatever the blow does.
 * - **How it is worked out.** First the impulse that would just bring the places that meet to rest against each other, with
 *   friction along the side: they stick if that needs no more than FRICTION times the thrust, else they slide against
 *   it. Then `1 + RESTITUTION` of it, so that they part at that share of the speed they met at. An impulse of this
 *   kind can never add energy: the first part takes all it can, and up to twice of it gives back no more than was taken.
 * - **What a spar will bear.** A pair may say how much energy it takes before it breaks (`bears`). Then the impulse is cut
 *   short where that much has been lost, and the ships go on with the rest of their way.
 */
import * as Maths from "../core/maths.ts";
import { toDeg, toRad } from "../core/angles.ts";
import type { Pt } from "../core/shapes.ts";
import { bodyToWorld, type BodyPt, type Pose } from "../ship/outline.ts";

/**
 * How much of the speed they met at they part with: ESTIMATE, docs/references/hulk-drift-and-boarding.md, section 4 (0.1 to
 * 0.25: crushing wood gives little back, and no measured value was found).
 */
export const RESTITUTION = 0.15;
/**
 * Friction along the side, as a share of the thrust. ESTIMATE: wet oak sliding on oak is about a quarter; a ship's side is
 * not smooth, and channels, port lids and fenders drag, so a little more.
 */
export const FRICTION = 0.3;

/** A ship as a body that moves: her pose, her speed over the ground (m/s) and turning (rad/s, to starboard), and her masses (kg, kg m²). */
export interface Moving extends Pose {
  east: number; north: number; r: number;
  /** Her mass ahead, and sideways, with the water that goes with her; and her moment of inertia. */
  mx: number; my: number; iz: number;
  /** She cannot be moved: hard aground. */
  fixed?: boolean;
}

/** A convex outline in a ship's own axes (m forward of midships, m to starboard), in the order of `hullOutline`: down her starboard side and up her larboard. */
export interface Shape { body: readonly BodyPt[] }

/** One body of the first ship and one of the second that may meet, and the energy (J) it bears before it breaks, if it does. */
export interface Bodies { a: Shape; b: Shape; bears?: number }

/** A blow. */
export interface Blow {
  /** Which of the pairs of bodies met. */
  pair: number;
  /** Where, and the way from the first ship to the second, square to the faces that met (east, north). */
  at: Pt;
  n: Pt;
  /** Each ship's pose as they met. */
  poseA: Pose; poseB: Pose;
  /** The speed they closed at, straight into each other, and past each other along the faces (m/s). */
  closing: number; sliding: number;
  /** What the first gave the second (N s). */
  impulse: { east: number; north: number };
  /** The energy lost (J), and whether what was to bear it broke. */
  lost: number;
  broke: boolean;
}

/** Poses are tried this far apart (m) along the way the ships close, but never more than so many in a step. */
const TRY_EVERY = 0.25, MOST_TRIES = 40;
/** Touching, within this (m): ships resting against each other go on touching. */
const TOUCH = 0.02;
/** A speed (m/s) below which places that meet are not closing. */
const AT_REST = 1e-4;
/** So many blows in a step at the most, for one pair of ships. */
const MOST_BLOWS = 6;

type Poly = Pt[];
const placed = (s: Shape, p: Pose): Poly => s.body.map(([x, y]) => bodyToWorld(p, x, y));

/** Where on the way from one pose to the other. */
function between(a: Pose, b: Pose, f: number): Pose {
  const dh = ((b.heading - a.heading + 540) % 360 + 360) % 360 - 180;
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, heading: a.heading + dh * f };
}

/** The face of P that stands furthest off Q, and by how much (negative: they overlap by that): `n` its outward normal. */
function face(P: Poly, Q: Poly): { gap: number; i: number; nx: number; ny: number } {
  let best = { gap: -Infinity, i: 0, nx: 0, ny: 0 };
  for (let i = 0; i < P.length; i++) {
    const a = P[i]!, b = P[(i + 1) % P.length]!, dx = b.x - a.x, dy = b.y - a.y, len = Maths.hypot(dx, dy);
    if (len < 1e-9) continue;
    const nx = -dy / len, ny = dx / len; // the outline goes round clockwise seen from above, so outward is to its left
    let gap = Infinity;
    for (const q of Q) { const d = (q.x - a.x) * nx + (q.y - a.y) * ny; if (d < gap) gap = d; }
    if (gap > best.gap) best = { gap, i, nx, ny };
  }
  return best;
}

interface Manifold { gap: number; n: Pt; points: Pt[] }

/** How P and Q stand: the gap between them along the best face (negative, how deep), the way from P to Q, and the places that meet. */
function manifold(P: Poly, Q: Poly, within = TOUCH): Manifold | null {
  const p = face(P, Q);
  if (p.gap > within) return null;
  const q = face(Q, P);
  if (q.gap > within) return null;
  const own = p.gap >= q.gap - 1e-6, ref = own ? P : Q, inc = own ? Q : P, f = own ? p : q;
  const a = ref[f.i]!, b = ref[(f.i + 1) % ref.length]!;
  // The other's face most nearly set against this one, cut to the length of this.
  let k = 0, least = Infinity;
  for (let i = 0; i < inc.length; i++) {
    const c = inc[i]!, d = inc[(i + 1) % inc.length]!, len = Maths.hypot(d.x - c.x, d.y - c.y) || 1;
    const dot = (-(d.y - c.y) * f.nx + (d.x - c.x) * f.ny) / len;
    if (dot < least) { least = dot; k = i; }
  }
  const len = Maths.hypot(b.x - a.x, b.y - a.y), tx = (b.x - a.x) / len, ty = (b.y - a.y) / len;
  const c = inc[k]!, d = inc[(k + 1) % inc.length]!;
  const sc = (c.x - a.x) * tx + (c.y - a.y) * ty, sd = (d.x - a.x) * tx + (d.y - a.y) * ty;
  const points: Pt[] = [];
  const gap = Math.max(p.gap, q.gap), n = own ? { x: f.nx, y: f.ny } : { x: -f.nx, y: -f.ny };
  const take = (x: number, y: number) => {
    const deep = (x - a.x) * f.nx + (y - a.y) * f.ny;
    if (deep <= within && !points.some((o) => Maths.hypot(o.x - x, o.y - y) < 0.05)) points.push({ x: x - f.nx * deep / 2, y: y - f.ny * deep / 2 });
  };
  const lo = Math.max(0, Math.min(sc, sd)), hi = Math.min(len, Math.max(sc, sd));
  if (hi >= lo && Math.abs(sd - sc) > 1e-9) for (const s of [lo, hi]) { const g = (s - sc) / (sd - sc); take(c.x + (d.x - c.x) * g, c.y + (d.y - c.y) * g); }
  if (!points.length) {
    // Corner to corner: the other's furthest corner in.
    let deepest = inc[0]!, m = Infinity;
    for (const o of inc) { const g = (o.x - a.x) * f.nx + (o.y - a.y) * f.ny; if (g < m) { m = g; deepest = o; } }
    points.push({ x: deepest.x - f.nx * m / 2, y: deepest.y - f.ny * m / 2 });
  }
  return { gap, n, points };
}

/** How a ship's speed is changed by an impulse of (px, py) at a place `rx`, `ry` from her centre, on the heading she has at it. */
export function change(m: Moving, h: number, rx: number, ry: number, px: number, py: number): [number, number, number] {
  if (m.fixed) return [0, 0, 0];
  const s = Maths.sin(h), c = Maths.cos(h);
  const ahead = (px * s + py * c) / m.mx, across = (px * c - py * s) / m.my;
  return [ahead * s + across * c, ahead * c - across * s, (ry * px - rx * py) / m.iz];
}

/** Her energy of motion (J), over the ground. */
export function kineticEnergy(m: Moving): number {
  const h = toRad(m.heading), u = m.east * Maths.sin(h) + m.north * Maths.cos(h), v = m.east * Maths.cos(h) - m.north * Maths.sin(h);
  return (m.mx * u * u + m.my * v * v + m.iz * m.r * m.r) / 2;
}

/** The momentum of the two together (N s), the water that goes with them counted. */
export function momentum(...ships: Moving[]): { east: number; north: number } {
  let east = 0, north = 0;
  for (const m of ships) {
    const h = toRad(m.heading), s = Maths.sin(h), c = Maths.cos(h);
    const u = m.mx * (m.east * s + m.north * c), v = m.my * (m.east * c - m.north * s);
    east += u * s + v * c; north += u * c - v * s;
  }
  return { east, north };
}

interface Row { rax: number; ray: number; rbx: number; rby: number; pn: number; pt: number }

/** The speed of the second's place past the first's, for each place that meets: along the normal, and along the faces. */
function relative(A: number[], B: number[], c: Row, n: Pt): [number, number] {
  const e = B[0]! + B[2]! * c.rby - (A[0]! + A[2]! * c.ray), o = B[1]! - B[2]! * c.rbx - (A[1]! - A[2]! * c.rax);
  return [e * n.x + o * n.y, e * -n.y + o * n.x];
}

/**
 * The blow at these places between two ships on these poses: her speeds are changed (`a`, `b`), and what it was is returned,
 * or null if they are not closing.
 */
function strike(a: Moving, b: Moving, poseA: Pose, poseB: Pose, m: Manifold, bears: number | undefined): Omit<Blow, "pair"> | null {
  const hA = toRad(poseA.heading), hB = toRad(poseB.heading), n = m.n;
  const rows: Row[] = m.points.map((p) => ({ rax: p.x - poseA.x, ray: p.y - poseA.y, rbx: p.x - poseB.x, rby: p.y - poseB.y, pn: 0, pt: 0 }));
  const A0 = [a.east, a.north, a.r], B0 = [b.east, b.north, b.r];
  const met = rows.map((c) => relative(A0, B0, c, n));
  if (!met.some(([vn]) => vn < -AT_REST)) return null;
  const A = [...A0], B = [...B0];
  const give = (c: Row, pn: number, pt: number) => {
    const px = pn * n.x - pt * n.y, py = pn * n.y + pt * n.x;
    const da = change(a, hA, c.rax, c.ray, -px, -py), db = change(b, hB, c.rbx, c.rby, px, py);
    for (let i = 0; i < 3; i++) { A[i]! += da[i]!; B[i]! += db[i]!; }
  };
  // How each place answers a unit of thrust and of drag.
  const answers = rows.map((c) => {
    const of = (pn: number, pt: number) => {
      const px = pn * n.x - pt * n.y, py = pn * n.y + pt * n.x;
      return relative(change(a, hA, c.rax, c.ray, -px, -py), change(b, hB, c.rbx, c.rby, px, py), c, n);
    };
    return { nn: of(1, 0)[0], tt: of(0, 1)[1] };
  });
  // To rest against each other, place by place, over and over until none of them moves the others.
  for (let round = 0; round < 200; round++) {
    let moved = 0, most = 0;
    rows.forEach((c, i) => {
      const k = answers[i]!;
      const vt = relative(A, B, c, n)[1], limit = FRICTION * c.pn;
      const pt = Math.max(-limit, Math.min(limit, c.pt - vt / k.tt));
      give(c, 0, pt - c.pt); moved += Math.abs(pt - c.pt); c.pt = pt;
      const vn = relative(A, B, c, n)[0], pn = Math.max(0, c.pn - vn / k.nn);
      give(c, pn - c.pn, 0); moved += Math.abs(pn - c.pn); c.pn = pn;
      most += c.pn;
    });
    if (moved <= 1e-9 * (most + 1)) break;
  }
  // The energy a share `s` of that impulse loses is `give0 * s - give1 * s²`.
  const total = rows.reduce((o, c) => ({ e: o.e + c.pn * n.x - c.pt * n.y, n: o.n + c.pn * n.y + c.pt * n.x }), { e: 0, n: 0 });
  const with_ = (s: number): [Moving, Moving] => [
    { ...a, heading: poseA.heading, east: A0[0]! + (A[0]! - A0[0]!) * s, north: A0[1]! + (A[1]! - A0[1]!) * s, r: A0[2]! + (A[2]! - A0[2]!) * s },
    { ...b, heading: poseB.heading, east: B0[0]! + (B[0]! - B0[0]!) * s, north: B0[1]! + (B[1]! - B0[1]!) * s, r: B0[2]! + (B[2]! - B0[2]!) * s },
  ];
  let work0 = 0;
  rows.forEach((c, i) => { work0 -= c.pn * met[i]![0] + c.pt * met[i]![1]; });
  const [a1, b1] = with_(1), rest = (a.fixed ? 0 : kineticEnergy(a1) - kineticEnergy({ ...a, heading: poseA.heading })) + (b.fixed ? 0 : kineticEnergy(b1) - kineticEnergy({ ...b, heading: poseB.heading }));
  const work1 = work0 + rest; // rest = -work0 + work1
  const lostAt = (s: number) => work0 * s - work1 * s * s;
  let s = work1 > 0 ? Math.min(1 + RESTITUTION, work0 / work1) : 1 + RESTITUTION;
  let broke = false;
  if (bears !== undefined && work0 > 0 && lostAt(Math.min(s, work1 > 0 ? work0 / (2 * work1) : s)) > bears) {
    broke = true;
    s = work1 > 1e-12 * work0 ? (work0 - Math.sqrt(Math.max(0, work0 * work0 - 4 * work1 * bears))) / (2 * work1) : bears / work0;
  }
  const [a2, b2] = with_(s);
  a.east = a2.east; a.north = a2.north; a.r = a2.r;
  b.east = b2.east; b.north = b2.north; b.r = b2.r;
  // Told by where the thrust fell.
  const thrust = rows.reduce((o, c) => o + c.pn, 0), share = (i: number) => (thrust > 0 ? rows[i]!.pn / thrust : 1 / rows.length);
  const sum = (f: (i: number) => number) => rows.reduce((o, _c, i) => o + share(i) * f(i), 0);
  return {
    at: { x: sum((i) => m.points[i]!.x), y: sum((i) => m.points[i]!.y) }, n, poseA, poseB,
    closing: Math.max(0, -sum((i) => met[i]![0])), sliding: Math.abs(sum((i) => met[i]![1])),
    impulse: { east: total.e * s, north: total.n * s }, lost: Math.max(0, lostAt(s)), broke,
  };
}

/**
 * The step in which the first ship goes from `a0` to `a1` and the second from `b0` to `b1` (dt seconds): every blow between
 * their bodies on the way, in order. `a1` and `b1` are changed: their speeds by each blow, and where they are by what is left of
 * the step.
 */
export function collide(a0: Pose, a1: Moving, b0: Pose, b1: Moving, dt: number, pairs: readonly Bodies[]): Blow[] {
  const out: Blow[] = [];
  let reach = 0;
  for (const p of pairs) for (const s of [p.a, p.b]) for (const [x, y] of s.body) reach = Math.max(reach, Maths.hypot(x, y));
  const turn = (p: Pose, q: Pose) => Math.abs(toRad(((q.heading - p.heading + 540) % 360 + 360) % 360 - 180)) * reach;
  const far = Maths.hypot(a1.x - a0.x - (b1.x - b0.x), a1.y - a0.y - (b1.y - b0.y)) + turn(a0, a1) + turn(b0, b1);
  const n = Math.min(MOST_TRIES, Math.max(1, Math.ceil(far / TRY_EVERY)));
  const gone = new Set<number>();
  // Where they began is moved with every blow, so that the way between passes through the place of the blow.
  let startA: Pose = { x: a0.x, y: a0.y, heading: a0.heading }, startB: Pose = { x: b0.x, y: b0.y, heading: b0.heading };
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    for (let k = 0; k < pairs.length && out.length < MOST_BLOWS; k++) {
      if (gone.has(k)) continue;
      const poseA = between(startA, a1, f), poseB = between(startB, b1, f);
      const m = manifold(placed(pairs[k]!.a, poseA), placed(pairs[k]!.b, poseB));
      if (!m) continue;
      const was = [a1.east, a1.north, a1.r, b1.east, b1.north, b1.r];
      const blow = strike(a1, b1, poseA, poseB, m, pairs[k]!.bears);
      if (!blow) continue;
      if (blow.broke) gone.add(k);
      out.push({ pair: k, ...blow });
      // The rest of the step is gone at the new speeds; the pose at the blow itself stays where it was.
      const left = (1 - f) * dt, d = (j: number, now: number) => (now - was[j]!) * left;
      const shift = (from: Pose, at: Pose, to: Moving, e: number, o: number, h: number): Pose => {
        to.x += e; to.y += o; to.heading = (((to.heading + toDeg(h)) % 360) + 360) % 360;
        if (f >= 1) return from;
        // The start that puts her at the pose of the blow, at the same moment on the way to her new end.
        const back = between(at, to, -f / (1 - f));
        return back;
      };
      startA = shift(startA, poseA, a1, d(0, a1.east), d(1, a1.north), d(2, a1.r));
      startB = shift(startB, poseB, b1, d(3, b1.east), d(4, b1.north), d(5, b1.r));
    }
  }
  return out;
}

/** Where two bodies touch, if they lie within so much (m) of each other: half-way between their faces, with the gap (less than nothing, how deep), and the way from the first to the second. */
export function touch(a: Pose, A: Shape, b: Pose, B: Shape, within: number): { at: Pt; n: Pt; gap: number } | null {
  const m = manifold(placed(A, a), placed(B, b), within);
  if (!m) return null;
  const k = m.points.length;
  return { n: m.n, gap: m.gap, at: { x: m.points.reduce((o, p) => o + p.x, 0) / k, y: m.points.reduce((o, p) => o + p.y, 0) / k } };
}

/** How deep (m) two bodies are one in the other: 0 clear or only touching. */
export function overlap(a: Pose, A: Shape, b: Pose, B: Shape): number {
  const P = placed(A, a), Q = placed(B, b), g = Math.max(face(P, Q).gap, face(Q, P).gap);
  return Math.max(0, -g);
}

/**
 * Two ships left one in the other at the end of a step are moved apart until they only touch, each by the other's share of their
 * mass. The poses are changed and the speeds are not. False when they were clear.
 */
export function part(a: Moving, b: Moving, pairs: readonly Bodies[]): boolean {
  const wa = a.fixed ? 0 : 1 / a.mx, wb = b.fixed ? 0 : 1 / b.mx;
  if (wa + wb === 0) return false;
  let any = false;
  for (let round = 0; round < 12; round++) {
    let moved = false;
    for (const p of pairs) {
      const P = placed(p.a, a), Q = placed(p.b, b), f = face(P, Q), g = face(Q, P), gap = Math.max(f.gap, g.gap);
      if (gap > -TOUCH / 2) continue;
      const nx = f.gap >= g.gap ? f.nx : -g.nx, ny = f.gap >= g.gap ? f.ny : -g.ny, push = -gap;
      a.x -= (nx * push * wa) / (wa + wb); a.y -= (ny * push * wa) / (wa + wb);
      b.x += (nx * push * wb) / (wa + wb); b.y += (ny * push * wb) / (wa + wb);
      moved = any = true;
    }
    if (!moved) break;
  }
  return any;
}
