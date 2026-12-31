/**
 * The ropes between two ships that lie together, for the picture (docs/design/boarding-while-fighting.md, B9): grapnels as they fly, catch and hold, lashings
 * passed turn by turn, gear that is foul, and each of them as it is cut or parts. The frame says what he sees of each (`PovFrame.ropes`, src/present/ropes-seen.ts);
 * where a rope runs, how it hangs and how it falls are worked out here. That one has gone is known by its being no longer in the frame, and how by whether an axe was at
 * it: he has no other means of telling either. Both views draw the same strands (tackle3d.ts). Pure, by the game's clock (test/deck/tackle.test.ts).
 *
 * Everything is in our own ship's axes: x forward, y to starboard, z up (m).
 */
import { halfBreadthAt } from "../../../src/core/shapes.ts";
import type { RopeEnd, RopeSeen, RopesSeen } from "../../../src/present/ropes-seen.ts";
import type { ShipShape } from "../../../src/ship/shape.ts";
import type { P3 } from "./geometry.ts";
import { nettingAt, railTopAt } from "./rail.ts";
import { sideAt } from "./rigging.ts";

/** One rope as it runs, or one piece of a grapnel's iron; `r` its half-thickness (m). */
export interface Strand { points: P3[]; r: number; iron?: true }
/** The other ship as she is drawn: her shape (none: she is not in the picture), and a place of hers in our axes. */
export interface Lying { shape(ship: string): ShipShape | undefined; inOurs(p: P3, ship: string): P3 }

/** A grapnel's flight, and one that falls short from the throw till it is back (s); a rope that has gone hangs, is got in, and is no more seen after so long (s). */
export const FLIGHT_S = 1.2, SHORT_S = 3.9, GONE_S = 14;
const FALLS_S = 0.9, GOT_IN_S = 4, JUMP_S = 5;
/** Half-thicknesses (m): the grapnel's line, the hawser's turns, small gear, iron. Drawn a little stout, to be seen from the wheel. */
const LINE = 0.018, HAWSER = 0.026, GEAR = 0.014, IRON = 0.016;
const TURNS = 4, TURN = 0.1;

interface Kept { r: RopeSeen; born: number; gone?: { t: number; by?: "ours" | "hers" } }
const mix = (a: P3, b: P3, k: number): P3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const plus = (a: P3, x: number, y: number, z: number): P3 => [a[0] + x, a[1] + y, a[2] + z];
const apart = (a: P3, b: P3): number => Math.hypot(b[0] - a[0], b[1] - a[1]);
const smooth = (k: number): number => { const u = Math.max(0, Math.min(1, k)); return u * u * (3 - 2 * u); };
const chance = (i: number, k: number): number => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

/** From one place to another, hanging in a bight if it is longer than the way between them. */
function hung(a: P3, b: P3, long: number | undefined, n = 8): P3[] {
  const d = apart(a, b), sag = Math.min(1.6, long !== undefined && long > d ? Math.sqrt((3 / 8) * d * (long - d)) : 0.015 * d);
  return Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return plus(mix(a, b, k), 0, 0, -sag * 4 * k * (1 - k)); });
}

/** Where a rope leaves a ship, and before that how it comes there from what it is belayed to, in that ship's own axes. */
function madeFast(s: ShipShape, e: RopeEnd): { out: P3; from: P3[] } {
  const h = s.hull, side = Math.sign(e.y) || 1, y = side * halfBreadthAt(h.outline, e.x), rail = h.raised?.rail ?? h.rail;
  switch (e.on) {
    // Over the hammocks where they are stowed, which lie broad on the rail.
    case "rail": { const top = railTopAt(h, e.x) + (nettingAt(h.lwl, e.x) ? 0.14 : 0.03); return { out: [e.x, y + side * 0.06, top], from: [[e.x, y - side * 0.75, h.deck + 0.5], [e.x, y - side * 0.26, top - 0.05]] }; }
    case "mast": return { out: [e.x, 0, h.deck + 1.6], from: [] };
    case "bowsprit": { const b = s.bowsprit, k = b ? (e.x - b.from[0]) / (b.to[0] - b.from[0]) : 0; return { out: [e.x, 0, b ? b.from[1] + (b.to[1] - b.from[1]) * k : rail], from: [] }; }
    case "shrouds": return { out: [e.x, side * (sideAt(s, e.x) - 0.25), rail + 1.5], from: [] };
    case "anchor": return { out: [e.x, y + side * 0.4, rail - 0.4], from: [] };
    case "yard": { const m = s.masts.reduce((a, b) => (Math.abs(b.x - e.x) < Math.abs(a.x - e.x) ? b : a)), low = s.sails.filter((x) => x.mast === m.id && x.yard).map((x) => x.yard!.z); return { out: [e.x, y, low.length ? Math.min(...low) : m.tops[0]!], from: [] }; }
  }
}

/** A grapnel's iron at `p`, its shank lying back toward `from`: four flukes. */
function iron(p: P3, from: P3): Strand[] {
  const d = Math.max(1e-6, Math.hypot(from[0] - p[0], from[1] - p[1], from[2] - p[2])), u: P3 = [(from[0] - p[0]) / d, (from[1] - p[1]) / d, (from[2] - p[2]) / d], eye = plus(p, u[0] * 0.32, u[1] * 0.32, u[2] * 0.32);
  // Two ways square to the shank.
  const flat = Math.hypot(u[0], u[1]) || 1, a: P3 = [-u[1] / flat, u[0] / flat, 0], b: P3 = [a[1] * u[2], -a[0] * u[2], a[0] * u[1] - a[1] * u[0]];
  return [{ points: [p, eye], r: IRON, iron: true }, ...[0, 1, 2, 3].map((k): Strand => { const c = Math.cos((k * Math.PI) / 2 + 0.6), s = Math.sin((k * Math.PI) / 2 + 0.6), w: P3 = [a[0] * c + b[0] * s, a[1] * c + b[1] * s, a[2] * c + b[2] * s]; return { points: [p, plus(p, w[0] * 0.1, w[1] * 0.1, w[2] * 0.1), plus(p, w[0] * 0.16 + u[0] * 0.13, w[1] * 0.16 + u[1] * 0.13, w[2] * 0.16 + u[2] * 0.13)], r: IRON, iron: true }; })];
}

export class Tackle {
  private readonly kept = new Map<number, Kept>(); private readonly throws = new Map<string, number>(); private t = -Infinity;
  constructor(private readonly own: ShipShape) {}

  /** What is to be drawn at the moment `t` of the game. */
  step(seen: RopesSeen | undefined, lying: Lying, t: number): Strand[] {
    const jump = !(t - this.t <= JUMP_S && t >= this.t - 0.5); if (t < this.t - 0.5) this.kept.clear(); this.t = t;
    const held = new Set<number>();
    for (const r of seen?.held ?? []) {
      held.add(r.id); const k = this.kept.get(r.id);
      if (!k) { this.kept.set(r.id, { r, born: jump ? -Infinity : t }); continue; }
      // What he cannot make out now is where he last saw it.
      k.r = r.hers || !k.r.hers ? r : { ...r, hers: k.r.hers, ...(k.r.long !== undefined ? { long: k.r.long } : {}) }; delete k.gone;
    }
    const out: Strand[] = [];
    for (const [id, k] of this.kept) {
      if (!held.has(id)) { k.gone ??= { t, ...(k.r.cutting ? { by: k.r.cutting } : {}) }; if (jump || t - k.gone.t > GONE_S) { this.kept.delete(id); continue; } }
      out.push(...this.rope(k, lying, t));
    }
    for (const p of seen?.passing ?? []) out.push(...this.passing(p, lying));
    const thrown = new Set<string>();
    for (const x of seen?.thrown ?? []) {
      const key = `${x.ship}:${x.by}`; thrown.add(key); let at = this.throws.get(key); if (at === undefined || t - x.ago - at > SHORT_S) this.throws.set(key, (at = t - x.ago));
      out.push(...this.short(x, lying, t - at));
    }
    for (const key of this.throws.keys()) if (!thrown.has(key)) this.throws.delete(key);
    return out;
  }

  private ends(r: Pick<RopeSeen, "ship" | "ours" | "hers">, lying: Lying): { ours: ReturnType<typeof madeFast>; hers: ReturnType<typeof madeFast> | null } | null {
    const s = lying.shape(r.ship); if (!s) return null;
    const theirs = r.hers && madeFast(s, r.hers), over = (p: P3) => lying.inOurs(p, r.ship);
    return { ours: madeFast(this.own, r.ours), hers: theirs ? { out: over(theirs.out), from: theirs.from.map(over) } : null };
  }

  private rope(k: Kept, lying: Lying, t: number): Strand[] {
    const { r } = k, e = this.ends(r, lying); if (!e) return [];
    // Where it goes he has not seen: it goes over his own rail, and out of his sight.
    if (!e.hers) { if (k.gone) return []; const side = Math.sign(r.ours.y) || 1; return [{ points: [...e.ours.from, e.ours.out, plus(e.ours.out, 0, side * 1.2, -0.1)], r: r.kind === "lashing" ? HAWSER : LINE }]; }
    const a = e.ours.out, b = e.hers.out;
    if (k.gone) return this.gone(k, e.ours, e.hers, t - k.gone.t);
    if (r.kind === "grapnel") {
      const mine = r.by === "ours", from = mine ? e.ours : e.hers, to = mine ? e.hers : e.ours, u = (t - k.born) / FLIGHT_S, hook = to.from[1] ?? to.out;
      if (u < 1) { const tip = plus(mix(from.out, hook, u), 0, 0, 1 + 4 * 1.8 * u * (1 - u) - u), l = hung(from.out, tip, apart(from.out, tip) * 1.12); return [{ points: [...from.from, ...l], r: LINE }, ...iron(tip, l[l.length - 2]!)]; }
      return [{ points: [...from.from, ...hung(from.out, to.out, r.long), hook], r: LINE }, ...iron(plus(hook, 0, 0, -0.12), to.out)];
    }
    if (r.kind === "lashing") {
      const l = this.turns(e.ours, e.hers, r.ours.on === "rail" && r.hers!.on === "rail", TURNS, r.long), m = mix(a, b, 0.5);
      // The turns are frapped together in the middle.
      return [...l, { points: [plus(m, -TURN * 1.9, 0, 0.03), plus(m, 0, 0, 0.06), plus(m, TURN * 1.9, 0, 0.03), plus(m, 0, 0, -0.05), plus(m, -TURN * 1.9, 0, 0.03)], r: HAWSER * 0.8 }];
    }
    // Foul gear: ropes of both ships round one another, no two alike.
    return this.tangle(r.id, a, b).map((points) => ({ points, r: GEAR }));
  }
  private tangle(id: number, a: P3, b: P3): P3[][] {
    const n = 7, w = (i: number, k: number) => 2 * chance(id * 13 + i, k) - 1;
    return Array.from({ length: n }, (_, i) => { const p = plus(a, 0.45 * w(i, 1), 0.2 * w(i, 2), 0.3 * w(i, 3)), q = plus(b, 0.45 * w(i, 4), 0.2 * w(i, 5), 0.5 * w(i, 6)); return Array.from({ length: 7 }, (_, j) => { const k = j / 6, bulge = 4 * k * (1 - k); return plus(mix(p, q, k), 0.4 * bulge * w(i, 7 + j), 0.25 * bulge * w(i, 17 + j), -0.35 * bulge * chance(i, 5)); }); });
  }
  private turns(a: ReturnType<typeof madeFast>, b: ReturnType<typeof madeFast>, rails: boolean, n: number, long: number | undefined): Strand[] {
    return Array.from({ length: n }, (_, i) => { const d = (i - (TURNS - 1) / 2) * TURN, on = (p: P3) => plus(p, rails ? d : 0, 0, rails ? 0 : d); return { points: [...a.from.map(on), ...hung(on(a.out), on(b.out), long, 5), ...[...b.from].reverse().map(on)], r: HAWSER }; });
  }

  private passing(p: RopesSeen["passing"][number], lying: Lying): Strand[] {
    const e = this.ends(p, lying); if (!e?.hers) return [];
    const rails = p.ours.on === "rail" && p.hers?.on === "rail", l = this.turns(e.ours, e.hers, rails, Math.min(TURNS, p.turns), undefined), d = (l.length - (TURNS - 1) / 2) * TURN;
    // The turn in hand, not yet hove taut.
    return [...l, { points: [...e.ours.from, ...hung(e.ours.out, e.hers.out, apart(e.ours.out, e.hers.out) + 0.5, 6), ...[...e.hers.from].reverse()].map((q) => plus(q, rails ? d : 0, 0, rails ? 0 : d)), r: HAWSER }];
  }

  /** It has gone: cut at one rail, or parted between them. What is left falls down the sides, hangs there, and is got in. */
  private gone(k: Kept, ours: ReturnType<typeof madeFast>, hers: ReturnType<typeof madeFast>, u: number): Strand[] {
    const { r, gone } = k, way = apart(ours.out, hers.out), long = Math.max(way, r.long ?? 0), many = r.kind === "lashing" ? TURNS : r.kind === "grapnel" ? 1 : 3, thick = r.kind === "lashing" ? HAWSER : r.kind === "grapnel" ? LINE : GEAR, in_ = 1 - smooth((u - (GONE_S - GOT_IN_S)) / GOT_IN_S), out: Strand[] = [];
    for (const side of ["ours", "hers"] as const) {
      const me = side === "ours" ? ours : hers, it = side === "ours" ? hers : ours, share = gone!.by ? (gone!.by === side ? 0 : 1) : 0.5, clear = side === "ours" ? Math.sign(r.ours.y) || 1 : -(Math.sign(hers.out[1] - ours.out[1]) || 1);
      for (let i = 0; i < many; i++) {
        const d = (i - (many - 1) / 2) * TURN * (many > 1 ? 1.6 : 0), root = plus(me.out, d, 0, 0), from = me.from.map((p) => plus(p, d, 0, 0));
        // Cut at her own rail, there is only the end that is belayed.
        if (share === 0) { if (from.length) out.push({ points: [...from, root], r: thick }); continue; }
        // A hawser's turns are one rope: some of its ends hang long, and some short. None goes into the water.
        const drop = Math.min(root[2] - 0.05, (0.5 + long * share + (many > 1 ? 1.4 : 0)) * (many > 1 ? 0.55 + 0.45 * chance(r.id + i, 3) : 1)) * in_, tip0 = plus(mix(root, it.out, share), d, 0, 0), tip1 = plus(root, 0, clear * 0.12, -drop), f = smooth(u / FALLS_S);
        const back = gone!.by ? 0 : Math.sin(Math.PI * Math.min(1, u / FALLS_S)), tip = plus(mix(tip0, tip1, f), 0, -clear * 0.4 * back, 0.7 * back);
        out.push({ points: [...from, ...hung(root, tip, undefined, 5).map((p, j) => plus(p, 0, clear * 0.12 * Math.sin((Math.PI * j) / 5) * f, -0.4 * Math.sin((Math.PI * j) / 5) * Math.sin(Math.PI * f)))].map((p): P3 => [p[0], p[1], Math.max(0, p[2])]), r: thick });
      }
      if (r.kind === "grapnel" && side !== r.by) out.push(...iron(plus(me.from[1] ?? me.out, 0, 0, -0.12), me.out));
    }
    return out;
  }

  /** Thrown, and fallen short: into the water, and in again hand over hand. */
  private short(x: RopesSeen["thrown"][number], lying: Lying, u: number): Strand[] {
    const s = x.by === "ours" ? this.own : lying.shape(x.ship); if (!s || u < 0 || u > SHORT_S) return [];
    const put = (p: P3): P3 => (x.by === "ours" ? p : lying.inOurs(p, x.ship)), side = Math.sign(x.from.y) || 1, rail = madeFast(s, { ...x.from, on: "rail" }), drop = plus(rail.out, 0, side * Math.max(0.5, x.far * 0.75), 0), k = Math.min(1, u / 1.3), back = smooth((u - 1.7) / (SHORT_S - 1.7));
    const flown: P3 = [drop[0], rail.out[1] + (drop[1] - rail.out[1]) * k, Math.max(0.1, rail.out[2] + 1 + 4 * 1.6 * k * (1 - k) - (rail.out[2] + 0.9) * k * k)], tip = back > 0 ? mix([drop[0], drop[1], 0.1], plus(rail.out, 0, side * 0.1, -0.4), back) : flown, line = hung(rail.out, tip, apart(rail.out, tip) * 1.08);
    return [{ points: [...rail.from, ...line].map((p) => put([p[0], p[1], Math.max(0.02, p[2])])), r: LINE }, ...iron(put(tip), put(line[line.length - 2]!)).map((i) => ({ ...i, points: i.points.map((p): P3 => [p[0], p[1], Math.max(0, p[2])]) }))];
  }
}
