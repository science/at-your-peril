/**
 * What a shot strikes (docs/design/gunnery.md, model 4; D5).
 *
 * A ship is a set of boxes in her own frame (u forward, w to starboard, z up from her waterline), heeled
 * with her:
 * - **her hull**, from her keel to her rail: her length, beam and draught, and a freeboard of about 9% of
 *   her length (ESTIMATE: about 3.9 m for the Apollo, 0.65 m for the cutter);
 * - **each sail she has set**, where it hangs: a square sail across its mast, turned with its yard's
 *   bracing, a fore-and-aft sail along her centre line, each as wide and high as its area allows
 *   (square sails 1.6 times as wide as high, ESTIMATE) and as deep as its belly (1.5 m and 0.75 m,
 *   ESTIMATES), so that a shot from abeam can pass through a square sail braced square;
 * - **her masts**, from the rail to the head of the highest sail on each, 0.7 m thick (ESTIMATE).
 *
 * A shot through a sail flies on; one into her hull or a mast is stopped there. Above the water only:
 * a shot that meets the sea first grazes there (`flight.ts`), but a ship heeled away from the guns shows
 * her bottom, and a strike there is below her waterline. A shot in at her bow or stern, along her
 * length (within 25 degrees, ESTIMATE), rakes her.
 *
 * Grape and canister fly as a cone: the balls that strike are those of the cone's circle that fall on
 * the face struck, counted as the share of the circle's square that overlaps it.
 */
import * as Maths from "../core/maths.ts";
import { effectiveSailArea, mastStation } from "../ship/ship.ts";
import { hullOutline } from "../ship/outline.ts";
import type { GunSide } from "../ship/guns.ts";
import type { MastId, ShipClass, ShipState } from "../ship/types.ts";
import type { P3 } from "./flight.ts";

const RAD = Math.PI / 180;
const FREEBOARD = 0.09;
const SQUARE_ASPECT = 1.6;
const BELLY = { square: 1.5, "fore-aft": 0.75 };
/**
 * A frigate's lower mast, and each higher section as a share of it, and the mizzen's as a share of
 * the main's (m; raking-fire.md, R4; ESTIMATES by Steel's rule of about an inch of diameter for each
 * yard of length): 0.7 m, a topmast 0.45, a topgallant mast 0.25.
 */
const LOWER_MAST = 0.7, SECTION_SHARE = [1, 0.64, 0.36], MIZZEN_SHARE = 0.8;
/**
 * Each mast's rigging, its shrouds, stays and backstays (raking-fire.md, R4; ESTIMATES): a box as
 * broad as her channels (half her beam and this much more each side), this long fore and aft, from her
 * rail to the head of the mast.
 */
const CHANNEL = 0.6, RIGGING_HALF_LENGTH = 3;
const RAKING = 25;
/** Edges of her plan whose middle lies forward of this share of her length are her bow. */
const BOW_FROM = 0.25;

/** A box in her frame: centred at (u, w), turned by `angle` (deg from her centre line), `ha` along and `hn` across, from z0 to z1. */
interface Box { u: number; w: number; angle: number; ha: number; hn: number; z0: number; z1: number }

export interface Body {
  x: number;
  y: number;
  heading: number;
  heel: number;
  /** How far her waterline stands above the sea (m): the tide has left her on the ground (`standsUp`). Absent afloat. */
  up?: number;
  hull: Box;
  /** Her waterline plan (outline.ts), in her frame, counter-clockwise: the hull's true shape for where a shot strikes. */
  plan: [number, number][];
  sails: (Box & { id: string; mast: MastId })[];
  masts: (Box & { id: MastId; section: string })[];
  /** Each standing mast's rigging. */
  rigging: (Box & { id: MastId })[];
}

/** Each mast's rigging that still stands: up to the head of its highest section not lost. */
function riggingOf(cls: ShipClass, ship: ShipState): Body["rigging"] {
  const byMast = new Map<MastId, number>();
  for (const s of mastSections(cls)) if (!ship.sectionsLost[s.id]) byMast.set(s.mast, Math.max(byMast.get(s.mast) ?? 0, s.z1));
  const freeboard = FREEBOARD * cls.hull.lwl;
  return [...byMast].map(([id, top]) => ({ id, u: mastStation(cls, id), w: 0, angle: 0, ha: RIGGING_HALF_LENGTH, hn: cls.hull.beam / 2 + CHANNEL, z0: freeboard, z1: top }));
}

/** One section of a mast: its heights (m above the water) and its diameter (m). */
export interface MastSpan { id: string; mast: MastId; level: number; z0: number; z1: number; diameter: number }

/**
 * Each section of each mast (not the bowsprit), from her rail to the head of its highest sail: a
 * higher section begins at four fifths of the height of its sails' centre, as the umpires reckon it.
 */
export function mastSections(cls: ShipClass): MastSpan[] {
  const freeboard = FREEBOARD * cls.hull.lwl, out: MastSpan[] = [];
  const tops = new Map<MastId, number>();
  for (const spec of cls.sails) {
    const width = spec.kind === "square" ? Math.sqrt(SQUARE_ASPECT * spec.area) : Math.sqrt(spec.area);
    tops.set(spec.mast, Math.max(tops.get(spec.mast) ?? 0, spec.ceZ + spec.area / width / 2));
  }
  for (const [mast, top] of tops) {
    if (mast === "bowsprit") continue;
    const secs = cls.sections.filter((s) => s.mast === mast).sort((a, b) => a.level - b.level);
    const centre = (level: number) => Math.max(0, ...cls.sails.filter((s) => s.mast === mast && cls.sections.find((x) => x.id === s.section)?.level === level).map((s) => s.ceZ));
    const starts = secs.map((s, i) => (i === 0 ? freeboard : Math.max(freeboard, centre(s.level) * 0.8)));
    secs.forEach((s, i) => {
      const share = SECTION_SHARE[Math.min(s.level, SECTION_SHARE.length - 1)]! * (mast === "mizzen" ? MIZZEN_SHARE : 1);
      out.push({ id: s.id, mast, level: s.level, z0: starts[i]!, z1: i + 1 < secs.length ? starts[i + 1]! : top, diameter: LOWER_MAST * (cls.hull.beam / 11.68) * share });
    });
  }
  return out;
}

export type Strike =
  /**
   * `inc`: the angle (deg) between the ball's line and square on to the face it struck; 0 for her deck,
   * ruled flat. `w`: across her (m to starboard) where it struck; `dir`: its line in her frame, a unit
   * vector (forward, to starboard, up), heel included.
   */
  | { part: "hull"; face: "side" | "bow" | "stern" | "deck"; side: GunSide; u: number; w: number; z: number; dir: P3; below: boolean; raking: boolean; inc: number; pellets: number }
  | { part: "sail"; sail: string; mast: MastId; u: number; z: number; pellets: number }
  | { part: "mast"; mast: MastId; section: string; u: number; z: number; pellets: number }
  | { part: "rigging"; mast: MastId; u: number; z: number; pellets: number }
  /** Over her rail, through her people on deck (T105 item 6): `w` across her where it crossed into the band. */
  | { part: "deck"; u: number; w: number; z: number; pellets: number };

/**
 * Her people on deck stand above her rail by this much (m; T105 item 6, the user's decision 2026-12-18; ESTIMATE):
 * heads and shoulders over the hammocks, and the men at the pins and the braces. A ball crossing it, over her hull's
 * plan, passes through them; her side below stops only the balls that strike it.
 */
export const OVER_RAIL = 0.8;

/**
 * How far her waterline stands above the sea (m): 0 afloat, and on the ground what the tide has fallen from under her. Touching at one end only she is trimmed by it, and half of
 * that is her middle's.
 */
export const standsUp = (ship: Pick<ShipState, "aground">): number => (ship.aground ? ship.aground.lacking * (ship.aground.at === "midships" ? 1 : 0.5) : 0);

/** Her boxes as she lies now. */
export function bodyOf(cls: ShipClass, ship: ShipState): Body {
  const { lwl, beam, draught } = cls.hull, freeboard = FREEBOARD * lwl;
  const sails: Body["sails"] = [];
  for (const spec of cls.sails) {
    const width = spec.kind === "square" ? Math.sqrt(SQUARE_ASPECT * spec.area) : Math.sqrt(spec.area);
    const area = effectiveSailArea(spec, ship.sails[spec.id]!);
    if (area <= 0 || spec.studding) continue;
    const half = area / width / 2;
    const brace = ship.trim[spec.trim]?.brace ?? (spec.kind === "square" ? 90 : 0);
    sails.push({ id: spec.id, mast: spec.mast, u: spec.kind === "square" ? mastStation(cls, spec.mast) : spec.ceX, w: 0, angle: brace, ha: width / 2, hn: BELLY[spec.kind], z0: spec.ceZ - half, z1: spec.ceZ + half });
  }
  const masts: Body["masts"] = mastSections(cls).filter((s) => !ship.sectionsLost[s.id] && s.z1 > s.z0)
    .map((s) => ({ id: s.mast, section: s.id, u: mastStation(cls, s.mast), w: 0, angle: 0, ha: s.diameter / 2, hn: s.diameter / 2, z0: s.z0, z1: s.z1 }));
  return {
    x: ship.x, y: ship.y, heading: ship.heading, heel: ship.heel, ...(ship.aground ? { up: standsUp(ship) } : {}),
    hull: { u: 0, w: 0, angle: 0, ha: lwl / 2, hn: beam / 2, z0: -draught, z1: freeboard },
    plan: hullOutline(lwl, beam),
    sails, masts, rigging: riggingOf(cls, ship),
  };
}

/**
 * Broke's mark (docs/design/gunnery.md, D6): a beef cask moored, 0.7 m across and 0.45 m out of the
 * water, and above it on a staff a four-foot square of canvas, its foot 0.6 m above the water and its
 * face toward the way the mark is headed (ESTIMATES).
 */
export const CASK = { half: 0.35, top: 0.45, bottom: -0.3 };
export const CANVAS = { half: 0.61, foot: 0.6, top: 1.82, thick: 0.05 };

export type MarkStrike = { part: "canvas" | "cask"; z: number; pellets: number };

/** What the piece of a shot's flight from→to strikes at the mark: the canvas, which it passes through, then the cask, where it stops. */
export function markStrikes(mark: { x: number; y: number; heading: number }, from: P3, to: P3, cone: { radius: number; pellets: number }): MarkStrike[] {
  const frame = { x: mark.x, y: mark.y, heading: mark.heading, heel: 0 } as Body;
  const a = toLocal(frame, from), b = toLocal(frame, to), r = cone.radius;
  const above = (s: number) => from.z + (to.z - from.z) * s >= 0;
  const balls = (frac: number) => (r > 0 ? Math.round(cone.pellets * frac) : cone.pellets);
  const found: { s: number; strike: MarkStrike; stops: boolean }[] = [];
  const canvas: Box = { u: 0, w: 0, angle: 0, ha: CANVAS.thick, hn: CANVAS.half, z0: CANVAS.foot, z1: CANVAS.top };
  const cask: Box = { u: 0, w: 0, angle: 0, ha: CASK.half, hn: CASK.half, z0: CASK.bottom, z1: CASK.top };
  const c = entry(canvas, a, b, r);
  if (c && above(c.s)) {
    const p = lerp(a, b, c.s), n = balls(share(p.y, p.z, r, -CANVAS.half, CANVAS.half, CANVAS.foot, CANVAS.top));
    if (n > 0) found.push({ s: c.s, stops: false, strike: { part: "canvas", z: p.z, pellets: n } });
  }
  const k = entry(cask, a, b, r);
  if (k && above(k.s)) {
    const p = lerp(a, b, k.s), n = balls(share(p.y, p.z, r, -CASK.half, CASK.half, 0, CASK.top));
    if (n > 0) found.push({ s: k.s, stops: true, strike: { part: "cask", z: p.z, pellets: n } });
  }
  found.sort((x, y) => x.s - y.s);
  const out: MarkStrike[] = [];
  for (const f of found) {
    out.push(f.strike);
    if (f.stops) break;
  }
  return out;
}

/**
 * A frigate's hull set on the mark (the-mark-scored.md, K1; ESTIMATES, the *Circe*'s size): half her
 * length (m) and her hull's height above the water (m). A ball through it is "close enough to be
 * called effective" (Broke's exercise, docs/references/gunnery.md, pp. 149-50). It is not drawn for
 * the player.
 */
export const EFFECTIVE = { half: 19.5, top: 5.5 };

/**
 * Whether a ball fired from `origin` passes through the frigate's outline on the mark, broadside on to
 * its line: judged where the piece of its flight from→to crosses the line through the mark square to
 * the line from `origin`. Null if this piece does not cross it.
 */
export function effectiveCrossing(mark: { x: number; y: number }, origin: { x: number; y: number }, from: P3, to: P3): boolean | null {
  const d = Maths.hypot(mark.x - origin.x, mark.y - origin.y);
  if (d < 1e-6) return null;
  const ux = (mark.x - origin.x) / d, uy = (mark.y - origin.y) / d;
  const along = (p: P3) => (p.x - origin.x) * ux + (p.y - origin.y) * uy;
  const a0 = along(from), a1 = along(to);
  if (!(a0 < d && a1 >= d)) return null;
  const s = (d - a0) / (a1 - a0);
  const x = from.x + (to.x - from.x) * s, y = from.y + (to.y - from.y) * s, z = from.z + (to.z - from.z) * s;
  const across = (x - mark.x) * uy - (y - mark.y) * ux;
  return Math.abs(across) <= EFFECTIVE.half && z >= 0 && z <= EFFECTIVE.top;
}

/** A point in her frame: forward, to starboard, and up from her waterline, heeled. */
function toLocal(b: Body, p: P3): P3 {
  const h = b.heading * RAD, dx = p.x - b.x, dy = p.y - b.y;
  const u = dx * Maths.sin(h) + dy * Maths.cos(h), w0 = dx * Maths.cos(h) - dy * Maths.sin(h);
  const phi = b.heel * RAD, z = p.z - (b.up ?? 0);
  return { x: u, y: w0 * Maths.cos(phi) - z * Maths.sin(phi), z: w0 * Maths.sin(phi) + z * Maths.cos(phi) };
}

/** A point of her frame (x along her, y across) in a box's frame: along its length, across it. */
function inBox(box: Box, p: P3): P3 {
  const a = box.angle * RAD, du = p.x - box.u, dw = p.y - box.w;
  return { x: du * Maths.cos(a) + dw * Maths.sin(a), y: -du * Maths.sin(a) + dw * Maths.cos(a), z: p.z };
}

/** Where along the piece a→b (0 to 1) it enters the box grown by `grow`, and through which face; null if it does not. */
function entry(box: Box, a: P3, b: P3, grow: number): { s: number; face: "x" | "y" | "z" } | null {
  const p = inBox(box, a), q = inBox(box, b);
  let lo = 0, hi = 1, face: "x" | "y" | "z" = "x";
  const lims: [keyof P3, number, number][] = [["x", -box.ha - grow, box.ha + grow], ["y", -box.hn - grow, box.hn + grow], ["z", box.z0 - grow, box.z1 + grow]];
  for (const [k, min, max] of lims) {
    const d = q[k] - p[k];
    if (Math.abs(d) < 1e-12) { if (p[k] < min || p[k] > max) return null; continue; }
    let s0 = (min - p[k]) / d, s1 = (max - p[k]) / d;
    if (s0 > s1) [s0, s1] = [s1, s0];
    if (s0 > lo) { lo = s0; face = k as "x" | "y" | "z"; }
    hi = Math.min(hi, s1);
    if (lo > hi) return null;
  }
  return lo > 0 ? { s: lo, face } : null; // entering only: a piece that starts inside was counted as it entered
}

/**
 * Where along a→b (0 to 1) the piece enters her hull: her plan, grown by `grow`, carried from her keel
 * to her rail. `edge` is the index of the plan's edge it came in by (from point `edge` to the next), or
 * -1 for her deck or keel; `normal` that edge's outward normal. Null if it does not enter.
 */
function planEntry(body: Body, a: P3, b: P3, grow: number): { s: number; edge: number; normal: [number, number] } | null {
  const c = clipPlan(body.plan, a, { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }, body.hull.z0, body.hull.z1, grow, 1);
  return c && c.lo > 0 ? { s: c.lo, edge: c.edge, normal: c.normal } : null;
}

/**
 * A ball's sweep inside her (raking-fire.md, R2): from where it entered (`at`, in her frame) along its
 * line `dir`, the stretch that lies within her plan and within the band of heights [zLo, zHi], where
 * the men of a deck stand. Its length (m) and its ends; length 0 if none.
 */
export function sweepLine(plan: [number, number][], at: P3, dir: P3, zLo: number, zHi: number): { length: number; from: P3; to: P3 } {
  const far = 4 * Math.max(...plan.map(([x, y]) => Maths.hypot(x, y)));
  const a = { x: at.x + dir.x * 1e-6, y: at.y + dir.y * 1e-6, z: at.z + dir.z * 1e-6 };
  const c = clipPlan(plan, a, { x: dir.x * far, y: dir.y * far, z: dir.z * far }, zLo, zHi, 0, 1);
  if (!c || c.hi <= c.lo) return { length: 0, from: at, to: at };
  const pt = (s: number): P3 => ({ x: a.x + dir.x * far * s, y: a.y + dir.y * far * s, z: a.z + dir.z * far * s });
  return { length: (c.hi - c.lo) * far * Maths.hypot(dir.x, dir.y, dir.z), from: pt(c.lo), to: pt(c.hi) };
}

/** The stretch [lo, hi] (of 0 to sMax along a + s·d) inside her plan grown by `grow`, between heights zLo and zHi; the edge it entered by (-1 for top or bottom, or none). */
function clipPlan(pts: [number, number][], a: P3, d: P3, zLo: number, zHi: number, grow: number, sMax: number): { lo: number; hi: number; edge: number; normal: [number, number] } | null {
  let lo = 0, hi = sMax, edge = -1, normal: [number, number] = [0, 0];
  const clip = (num: number, den: number, which: number, n: [number, number]): boolean => {
    // Inside where num + s·den <= 0.
    if (Math.abs(den) < 1e-12) return num <= 0;
    const s = -num / den;
    if (den < 0) { if (s > lo) { lo = s; edge = which; normal = n; } } else hi = Math.min(hi, s);
    return lo <= hi;
  };
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i]!, [x1, y1] = pts[(i + 1) % pts.length]!;
    const ex = x1 - x0, ey = y1 - y0, len = Maths.hypot(ex, ey);
    if (len < 1e-9) continue;
    const n: [number, number] = [ey / len, -ex / len];
    if (!clip(n[0] * (a.x - x0) + n[1] * (a.y - y0) - grow, n[0] * d.x + n[1] * d.y, i, n)) return null;
  }
  if (!clip(a.z - zHi - grow, d.z, -1, [0, 0])) return null;
  if (!clip(zLo - grow - a.z, -d.z, -1, [0, 0])) return null;
  return { lo, hi, edge, normal };
}

/** Which face an edge of her plan is: the transom, her bow (forward of BOW_FROM of her length) or her side. */
function edgeFace(body: Body, i: number): "side" | "bow" | "stern" {
  const pts = body.plan, [x0] = pts[i]!, [x1] = pts[(i + 1) % pts.length]!, half = body.hull.ha;
  if (Math.abs(x0 + half) < 1e-6 && Math.abs(x1 + half) < 1e-6) return "stern";
  return (x0 + x1) / 2 > BOW_FROM * 2 * half ? "bow" : "side";
}

/** The share of a circle of `r` about (c1, c2), taken as its square, that falls within the face [a0,a1]×[b0,b1]. */
function share(c1: number, c2: number, r: number, a0: number, a1: number, b0: number, b1: number): number {
  if (r <= 0) return 1;
  const ov = (c: number, lo: number, hi: number) => Math.max(0, Math.min(c + r, hi) - Math.max(c - r, lo)) / (2 * r);
  return ov(c1, a0, a1) * ov(c2, b0, b1);
}

const lerp = (a: P3, b: P3, s: number): P3 => ({ x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * s, z: a.z + (b.z - a.z) * s });

/**
 * What the piece of a shot's flight from→to strikes, in order: any sails it passes through, then her
 * hull or a mast if it meets one (and stops there). `cone` is its balls and their circle's radius here.
 */
export function strikes(body: Body, from: P3, to: P3, cone: { radius: number; pellets: number }): Strike[] {
  const a = toLocal(body, from), b = toLocal(body, to), r = cone.radius;
  const found: { s: number; strike: Strike; stops: boolean }[] = [];
  const balls = (frac: number) => (r > 0 ? Math.round(cone.pellets * frac) : cone.pellets);
  const above = (s: number) => from.z + (to.z - from.z) * s >= 0;

  const hull = entry(body.hull, a, b, r) && planEntry(body, a, b, r);
  if (hull && above(hull.s)) {
    const p = lerp(a, b, hull.s), du = b.x - a.x, dw = b.y - a.y, dz = b.z - a.z;
    const h = body.hull, transom = Math.max(...body.plan.filter(([x]) => x <= -h.ha + 1e-6).map(([, y]) => y));
    const face = hull.edge < 0 ? "deck" : edgeFace(body, hull.edge);
    const frac = face === "side" ? share(p.x, p.z, r, -h.ha, h.ha, 0, h.z1) : face === "deck" ? share(p.x, p.y, r, -h.ha, h.ha, -h.hn, h.hn)
      : face === "stern" ? share(p.y, p.z, r, -transom, transom, 0, h.z1) : share(p.y, p.z, r, -h.hn, h.hn, 0, h.z1);
    const n = balls(frac);
    const along = Maths.atan2(Math.abs(dw), Math.abs(du)) / RAD;
    const len = Maths.hypot(du, dw, dz), dir = { x: du / len, y: dw / len, z: dz / len };
    let inc = 0;
    if (hull.edge >= 0) {
      const [nx, ny] = hull.normal;
      inc = Maths.acos(Math.min(1, Math.max(-1, -(dir.x * nx + dir.y * ny)))) / RAD;
    }
    if (n > 0) found.push({ s: hull.s, stops: true, strike: { part: "hull", face, side: p.y >= 0 ? "starboard" : "larboard", u: p.x, w: p.y, z: p.z, dir, below: p.z < 0, raking: (face === "bow" || face === "stern") && along < RAKING, inc, pellets: n } });
  }
  // Over her rail: the band where her people stand, entered from her side, bow or stern (from above is her deck).
  const over = clipPlan(body.plan, a, { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }, body.hull.z1, body.hull.z1 + OVER_RAIL, r, 1);
  if (over && over.lo > 0 && over.edge >= 0 && above(over.lo)) {
    const h = body.hull, p = lerp(a, b, over.lo), face = edgeFace(body, over.edge);
    const frac = face === "side" ? share(p.x, p.z, r, -h.ha, h.ha, h.z1, h.z1 + OVER_RAIL) : share(p.y, p.z, r, -h.hn, h.hn, h.z1, h.z1 + OVER_RAIL);
    const n = balls(frac);
    if (n > 0) found.push({ s: over.lo, stops: false, strike: { part: "deck", u: p.x, w: p.y, z: p.z, pellets: n } });
  }
  for (const m of body.masts) {
    const e = entry(m, a, b, r);
    if (!e || !above(e.s)) continue;
    const p = lerp(a, b, e.s);
    const n = balls(share(p.y, p.z, r, -m.hn, m.hn, m.z0, m.z1));
    if (n > 0) found.push({ s: e.s, stops: true, strike: { part: "mast", mast: m.id, section: m.section, u: p.x, z: p.z, pellets: n } });
  }
  for (const rig of body.rigging) {
    const e = entry(rig, a, b, r);
    if (!e || !above(e.s)) continue;
    const p = lerp(a, b, e.s);
    const n = balls(share(p.y, p.z, r, -rig.hn, rig.hn, rig.z0, rig.z1));
    if (n > 0) found.push({ s: e.s, stops: false, strike: { part: "rigging", mast: rig.id, u: p.x, z: p.z, pellets: n } });
  }
  for (const sail of body.sails) {
    const e = entry(sail, a, b, r);
    if (!e || !above(e.s)) continue;
    const p = lerp(a, b, e.s), q = inBox(sail, p);
    const n = balls(share(q.x, q.z, r, -sail.ha, sail.ha, sail.z0, sail.z1));
    if (n > 0) found.push({ s: e.s, stops: false, strike: { part: "sail", sail: sail.id, mast: sail.mast, u: p.x, z: p.z, pellets: n } });
  }
  found.sort((x, y) => x.s - y.s);
  const out: Strike[] = [];
  let stopped: Strike["part"] | null = null;
  for (const f of found) {
    // Her side stops the balls that strike it, not those of the same cone passing over her rail.
    if (stopped) {
      const left = cone.pellets - (out.find((x) => x.part === "hull")?.pellets ?? 0);
      if (stopped === "hull" && f.strike.part === "deck" && left > 0) out.push({ ...f.strike, pellets: Math.min(f.strike.pellets, left) });
      continue;
    }
    out.push(f.strike);
    if (f.stops) stopped = f.strike.part;
  }
  return out;
}

/**
 * A battery as a target (batteries.md, model 3): boxes in its own frame, u out to sea along its facing, w to the right
 * as it faces out, z up from the water: its parapet (an earth bank, which stops a ball or a pellet), each gun with its
 * carriage (which stops it), and the gunners about them on the platform (struck, and a ball carries on).
 */
export interface WorksBody {
  x: number;
  y: number;
  facing: number;
  parapet: Box | null;
  guns: (Box & { id: string })[];
  men: Box;
}

export type WorksStrike = { part: "parapet" | "gun" | "men"; gun?: string; z: number; pellets: number };

/** Build a battery's boxes: its guns `along` the parapet, the platform `platform` m above the water. */
export function worksBody(at: { x: number; y: number; facing: number }, platform: number, guns: readonly { id: string; along: number }[], parapet: boolean): WorksBody {
  const half = Math.max(0, ...guns.map((g) => Math.abs(g.along))) + 4;
  return {
    x: at.x, y: at.y, facing: at.facing,
    // The bank: 6 m thick before the guns, 2 m above the platform, its foot sunk half a metre (ESTIMATES).
    parapet: parapet ? { u: 4.5, w: 0, angle: 0, ha: 3, hn: half, z0: platform - 0.5, z1: platform + 2 } : null,
    // A gun on its coast carriage, 4 m long and 1.2 m wide, its muzzle over the crest.
    guns: guns.map((g) => ({ id: g.id, u: -0.5, w: g.along, angle: 0, ha: 2, hn: 0.6, z0: platform, z1: platform + 2.6 })),
    // The gunners standing about the guns, 12 m deep behind the bank.
    men: { u: -5.25, w: 0, angle: 0, ha: 6.75, hn: half, z0: platform, z1: platform + 1.8 },
  };
}

/** What a piece of a shot's flight strikes of a battery, in order; it stops at the parapet or a gun. */
export function worksStrikes(body: WorksBody, from: P3, to: P3, cone: { radius: number; pellets: number }): WorksStrike[] {
  const frame = { x: body.x, y: body.y, heading: body.facing, heel: 0 } as Body;
  const a = toLocal(frame, from), b = toLocal(frame, to), r = cone.radius;
  const hits: { s: number; strike: WorksStrike; stops: boolean }[] = [];
  const balls = (box: Box) => (r > 0 ? Math.max(1, Math.round(cone.pellets * Math.min(1, (2 * box.hn * (box.z1 - box.z0)) / (4 * r * r)))) : cone.pellets);
  const at = (s: number) => from.z + (to.z - from.z) * s;
  if (body.parapet) {
    const e = entry(body.parapet, a, b, r);
    if (e) hits.push({ s: e.s, strike: { part: "parapet", z: at(e.s), pellets: balls(body.parapet) }, stops: true });
  }
  for (const g of body.guns) {
    const e = entry(g, a, b, r);
    if (e) hits.push({ s: e.s, strike: { part: "gun", gun: g.id, z: at(e.s), pellets: balls(g) }, stops: true });
  }
  const m = entry(body.men, a, b, r);
  if (m) hits.push({ s: m.s, strike: { part: "men", z: at(m.s), pellets: balls(body.men) }, stops: false });
  hits.sort((x, y) => x.s - y.s);
  const out: WorksStrike[] = [];
  for (const h of hits) {
    out.push(h.strike);
    if (h.stops) break;
  }
  return out;
}
