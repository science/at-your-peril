/**
 * What holds two ships together (docs/design/boarding-while-fighting.md, B4), behind `world.boarding`: grapnels, lashings, and gear that
 * has fouled. Each is a short spring that parts, on the pattern of the tow (`tow.ts`), and several may hold at once.
 *
 * - **A bowsprit in the shrouds** (`contact/shrouds.ts`) presses them aside like a finger on a string. Something gives: the
 *   shrouds part and it goes through, or it breaks by bending, or the way comes off the ships and they lie so. It only presses,
 *   unless its gear has hooked; then it holds them too as they draw apart.
 * - **An anchor** may hook in the shrouds as a bow comes against a side, and **yards** may lock as ships come side to side.
 * - **Grapnels** are thrown by our people or hers at whatever they can reach, and hauled taut. **A lashing** is passed where the ships
 *   touch, or round a bowsprit that lies over the rail. Either side may **cut**, hold by hold.
 *
 * The ships go on being sailed. Every hold's pull is set on both before they are stepped (`addPull`), so wind, sea, helm and
 * backed sails work against it. The half second is gone through in slices for the pull, for a lashing is stiff; what is set is the mean.
 *
 * **Read by later steps:** `holdsOf(world, a, b)`, `madeFast(world, a, b)`, and `world.holds.work`, the men throwing, lashing or cutting and where.
 *
 * The figures and their reasons are in the plan ("B4's figures"), written before the first measure. The dice are `solids.ts`'s own.
 */
import * as Maths from "../core/maths.ts";
import { KNOT } from "../core/units.ts";
import { pointToSegment } from "../core/shapes.ts";
import { bendingBears, bendingPart, NEW_ROPE_STRETCH, PART_TOGETHER, pressed, ROPE_DAMPING, ropeStrength, shroudsOf } from "../contact/shrouds.ts";
import { hullShape, liesOver, meetings, placeOn, sparsOf, SHROUDS, type PlaceOn } from "../contact/bowsprit.ts";
import { change, touch, type Moving } from "../contact/hulls.ts";
import { bodyToWorld, hullPolygon, worldToBody, type Pose } from "../ship/outline.ts";
import { shapeOf } from "../ship/shape.ts";
import type { MastId } from "../ship/types.ts";
import { GRAPPLE } from "./grapnels.ts";
import { addPull } from "./pulls.ts";
import { rulingsOf } from "./rulings.ts";
import { FOLLOWS_SEA, GROUP, GROUP_WAVES } from "./tow.ts";
import { seaYawSpectrum } from "../sea/effects.ts";
import { bowspritThick, diceOf, gapBetween, hurtOf, hurts, jibBoomThick, lashed, lose, lying, moving, near, solid, strengthOf, type HarmItem, type Met } from "./solids.ts";
import type { GameEvent } from "./types.ts";
// world.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import { DT, type Vessel, type World } from "./world.ts";

type Mast = Exclude<MastId, "bowsprit">;
export type HoldKind = "grapnel" | "lashing" | "bowsprit" | "anchor" | "yards";

export interface Hold {
  id: number;
  kind: HoldKind;
  /** Whose gear it is: who threw, who lashed, whose bowsprit or anchor. And the other. */
  a: string;
  b: string;
  /** Its two ends, each in that ship's own axes (m forward of midships, m to starboard). A bowsprit's on `b` is where the shrouds stood before it pressed them. */
  onA: [number, number];
  onB: [number, number];
  /** Slack up to this length (m); what it parts at (N); its stiffness (N/m). A bowsprit's are its hooked gear's. */
  length: number;
  strength: number;
  stiffness: number;
  since: number;
  /** The pull or push now, and the most yet (N). */
  strain: number;
  peak: number;
  /** A bowsprit's: the mast, the way in through the shrouds in `b`'s axes, whether its gear is hooked, and how far it has pressed them (m). */
  press?: { mast: Mast; into: [number, number]; hooked: boolean; aside: number };
  /** An anchor's: the mast whose shrouds it is in. */
  mast?: Mast;
}

/** Men at work with a rope or an axe, for either ship. */
export interface Work {
  by: string;
  other: string;
  what: "grapnels" | "lash" | "cut";
  /** When the next throw goes, or the piece in hand is done (s). */
  next: number;
  /** Grapnels: throws running that could not be made. */
  out?: number;
  /** Where the men are, on their own deck: they stand up to do it. */
  at: PlaceOn[];
  lash?: Pick<Hold, "onA" | "onB" | "length"> & { bowsprit?: string; mast?: Mast };
  /** Cutting: the hold in hand; and whether they leave off when it is through. */
  hold?: number;
  one?: true;
}

export interface Holds {
  list: Hold[];
  work: Work[];
  next: number;
  /**
   * Each meeting of a bowsprit with a mast's shrouds, by "<whose>:<in whose>:<mast>", till it has been clear of them: said once, however often it works
   * out and in again. `hooks`: whether its gear hooks, drawn once; torn or cut out, it does not hook again. `through`: the shrouds have parted and let it by.
   */
  met: Record<string, { hooks: boolean; through?: true }>;
  /** The phase of the sea's swing between two ships, "<id>|<id>" (rad), drawn when something first holds them. */
  phase: Record<string, number>;
}

// --- The figures (the plan, "B4's figures") -------------------------------------------------------------

export const GRAPNEL = { strength: 30_000, gives: 1, every: 20, most: 6, haul: 0.25, haulPull: 3000, shortest: 1, waits: 9 } as const;
export const LASHING = { strength: 0.7 * 6 * ropeStrength(5), length: 3, reach: 1, takes: 60 } as const;
/** The chance that each thing hooks. */
export const HOOKS = { bowsprit: 0.5, anchor: 0.2, yards: 0.3 } as const;
/** Four-inch rope: what a brig's braces, lifts and bowsprit guys are (N); other ships by the square of their beam. */
const GEAR = ropeStrength(4), BRIG_BEAM = 9.3;
/** Seconds to cut each. */
export const CUTTING: Readonly<Record<HoldKind, number>> = { grapnel: 10, lashing: 40, bowsprit: 90, anchor: 90, yards: 90 };
/** Slices of a step. */
const SLICES = 10;
/** Yards lock when ships touch this near parallel (deg); a bow's anchors hang within so far of the stem (m). */
const PARALLEL = 30, CATHEADS = 5;

const holdsIn = (world: World): Holds => (world.holds ??= { list: [], work: [], next: 1, met: {}, phase: {} });
const meetingOf = (hs: Holds, h: Hold) => (hs.met[`${h.a}:${h.b}:${h.press!.mast}`] ??= { hooks: false });
const shipOf = (world: World, id: string): Vessel | undefined => world.ships.find((v) => v.id === id);
const gearOf = (v: Vessel): number => GEAR * (v.cls.hull.beam / BRIG_BEAM) ** 2;

// --- What is read -----------------------------------------------------------------------------------------

/** Everything between two ships (or between one and any other), a bowsprit that only presses included. */
export const holdsOf = (world: World, a: string, b?: string): Hold[] =>
  (world.holds?.list ?? []).filter((h) => (h.a === a && (b === undefined || h.b === b)) || (h.b === a && (b === undefined || h.a === b)));

/** Whether it keeps them from drawing apart: all but a bowsprit that lies in the shrouds with nothing hooked. */
export const holding = (h: Hold): boolean => !h.press || h.press.hooked;

/** Whether anything holds these two together. */
export const madeFast = (world: World, a: string, b: string): boolean => holdsOf(world, a, b).some(holding);

/** Where each end of a hold is now (m, the world's frame). */
export function endsOf(world: World, h: Hold): [{ x: number; y: number }, { x: number; y: number }] | null {
  const a = shipOf(world, h.a), b = shipOf(world, h.b);
  return a && b ? [bodyToWorld(a.ship, ...h.onA), bodyToWorld(b.ship, ...h.onB)] : null;
}

// --- The pull ----------------------------------------------------------------------------------------------

export interface Told { to: string[]; event: GameEvent }

/** The speed of a place of a moving ship (m/s). */
const speedAt = (m: Moving, p: { x: number; y: number }): [number, number] => [m.east + m.r * (p.y - m.y), m.north - m.r * (p.x - m.x)];

/** Give a moving ship an impulse at a place. */
function push(m: Moving, p: { x: number; y: number }, ex: number, no: number): void {
  const d = change(m, (m.heading * Math.PI) / 180, p.x - m.x, p.y - m.y, ex, no);
  m.east += d[0]; m.north += d[1]; m.r += d[2];
}

/** Before the ships sail: the men's work, and every hold's pull upon both, those that part taken away. */
export function stepHolds(world: World): Told[] {
  const hs = world.holds;
  if (!hs || (!hs.list.length && !hs.work.length)) return [];
  const told: Told[] = stepWork(world, hs);
  for (const h of hs.list) if (!shipOf(world, h.a) || !shipOf(world, h.b)) hs.list = hs.list.filter((x) => x !== h);
  if (!hs.list.length) return told;
  const bodies = new Map<string, Moving>();
  const bodyOf = (v: Vessel): Moving => { let m = bodies.get(v.id); if (!m) bodies.set(v.id, (m = moving(world, v))); return m; };
  const gave = new Map<Hold, { fx: number; fy: number; at: { x: number; y: number } }>();
  const over = new Set<Hold>();
  const dt = DT / SLICES, swings = seaSwings(world, hs);
  for (const h of hs.list) h.strain = 0;
  for (let i = 0; i < SLICES; i++) {
    for (const h of hs.list) {
      if (over.has(h)) continue;
      const va = shipOf(world, h.a)!, vb = shipOf(world, h.b)!, A = bodyOf(va), B = bodyOf(vb);
      const p = bodyToWorld(A, ...h.onA), q = bodyToWorld(B, ...h.onB);
      const sea = swings.get(pairOf(h))!;
      const f = h.press ? pressing(world, h, va, vb, A, B, p, q, sea, told, over) : drawing(world, h, vb, A, B, p, q, sea, told, over);
      if (!f) continue;
      // On the bowsprit's owner at the spar, on the other at the same place, where the shrouds now are; a rope pulls at its own ends.
      const at = h.press ? p : q;
      push(A, p, f[0] * dt, f[1] * dt); push(B, at, -f[0] * dt, -f[1] * dt);
      const g = gave.get(h) ?? { fx: 0, fy: 0, at: { x: 0, y: 0 } };
      g.fx += f[0] / SLICES; g.fy += f[1] / SLICES; g.at = worldToBody(B, at);
      gave.set(h, g);
    }
    for (const m of bodies.values()) if (!m.fixed) { m.x += m.east * dt; m.y += m.north * dt; m.heading += (m.r * dt * 180) / Math.PI; }
  }
  for (const [h, g] of gave) {
    addPull(shipOf(world, h.a)!.ship, { from: "hold", fx: g.fx, fy: g.fy, x: h.onA[0], y: h.onA[1] });
    addPull(shipOf(world, h.b)!.ship, { from: "hold", fx: -g.fx, fy: -g.fy, x: g.at.x, y: g.at.y });
  }
  if (over.size) hs.list = hs.list.filter((h) => !over.has(h));
  return told;
}

/** How weighty the two are as they are drawn together there (kg): for the damping. */
const common = (A: Moving, B: Moving): number => (A.fixed ? B.mx : B.fixed ? A.mx : (A.mx * B.mx) / (A.mx + B.mx));

/** What the sea adds to the distance between two ships' ends (m), and how fast (m/s). */
interface Swing { by: number; rate: number }
const pairOf = (h: Pick<Hold, "a" | "b">): string => (h.a < h.b ? `${h.a}|${h.b}` : `${h.b}|${h.a}`);
/** About what a bowsprit in the shrouds resists by, for each metre (N/m), as the sea works it (from `pressed`, a metre and a half in). */
const PRESS_STIFF = 20_000;

/**
 * The sea's swing between each two ships held: the tow's (`tow.ts`), and of it the share the ships' own weight can force on what holds them. A stiff
 * lashing makes them move together; a soft one lets them swing.
 */
function seaSwings(world: World, hs: Holds): Map<string, Swing> {
  const out = new Map<string, Swing>(), H = world.sea.waveHeight, T = seaYawSpectrum(H).period, w = (2 * Math.PI) / T, stiff = new Map<string, number>();
  for (const h of hs.list) stiff.set(pairOf(h), (stiff.get(pairOf(h)) ?? 0) + (h.press ? PRESS_STIFF : h.stiffness));
  for (const [key, k] of stiff) {
    const [a, b] = key.split("|").map((id) => shipOf(world, id)!) as [Vessel, Vessel], phase = (hs.phase[key] ??= diceOf(world).next() * 2 * Math.PI);
    const inertia = common(moving(world, a), moving(world, b)) * w * w, share = inertia / (k + inertia);
    const surge = ((Math.PI * H) / T) * FOLLOWS_SEA.steering * (1 + GROUP * Maths.sin((w * world.t) / GROUP_WAVES + 2 * phase)) * share, at = w * world.t + phase;
    out.set(key, { by: (surge / w) * Maths.sin(at), rate: surge * Maths.cos(at) });
  }
  return out;
}

/** A rope, or gear that holds like one: the pull on `a` toward `b` (N east, north). */
function drawing(world: World, h: Hold, vb: Vessel, A: Moving, B: Moving, p: { x: number; y: number }, q: { x: number; y: number }, sea: Swing, told: Told[], over: Set<Hold>): [number, number] | null {
  const dx = q.x - p.x, dy = q.y - p.y, d = Maths.hypot(dx, dy) || 1e-9, stretch = d - h.length + sea.by;
  if (stretch <= 0) return null;
  const pull = h.stiffness * stretch;
  if (pull > h.strength && hurts(world)) {
    over.add(h);
    told.push(partedOf(world, h));
    if (h.kind === "anchor" && h.mast) told.push(...shroudsPart(world, h, vb, h.mast, h.onB[1] >= 0 ? "starboard" : "larboard"));
    return null;
  }
  const a = speedAt(A, p), b = speedAt(B, q), opening = ((b[0] - a[0]) * dx + (b[1] - a[1]) * dy) / d + sea.rate;
  const f = Math.max(0, pull + 2 * ROPE_DAMPING * Math.sqrt(h.stiffness * common(A, B)) * opening);
  h.strain = Math.max(h.strain, pull); h.peak = Math.max(h.peak, pull);
  return [(f * dx) / d, (f * dy) / d];
}

/** A bowsprit in the shrouds: the push on its own ship (N east, north), outward; or, hooked and drawing out, the pull back. */
function pressing(world: World, h: Hold, va: Vessel, vb: Vessel, A: Moving, B: Moving, p: { x: number; y: number }, q: { x: number; y: number }, sea: Swing, told: Told[], over: Set<Hold>): [number, number] | null {
  const pr = h.press!, spar = sparsOf(va.cls, va.ship.sectionsLost);
  if (!spar || spar.end < h.onA[0] - 0.3) { over.add(h); return null; }
  const c = Maths.cos((B.heading * Math.PI) / 180), s = Maths.sin((B.heading * Math.PI) / 180);
  // The way in, in the world's frame: b's axes are ahead (s, c) and starboard (c, -s). The sea works the spar in and out along it.
  const ix = pr.into[0] * s + pr.into[1] * c, iy = pr.into[0] * c - pr.into[1] * s;
  const dx = p.x - q.x + ix * sea.by, dy = p.y - q.y + iy * sea.by, d = Maths.hypot(dx, dy), deep = dx * ix + dy * iy;
  pr.aside = Math.max(0, deep);
  const u = speedAt(A, p), v = speedAt(B, p), rate = d > 1e-6 ? ((u[0] - v[0] + ix * sea.rate) * dx + (u[1] - v[1] + iy * sea.rate) * dy) / d : 0;
  if (deep <= 0) {
    // Let go by where the ships lie, and not by the sea working it out and in.
    if (!pr.hooked) { if (deep - sea.by < -0.2) over.add(h); return null; }
    const pull = h.stiffness * Math.max(0, d - h.length);
    if (pull > h.strength && hurts(world)) { over.add(h); meetingOf(world.holds!, h).hooks = false; told.push(partedOf(world, h)); return null; }
    h.strain = Math.max(h.strain, pull); h.peak = Math.max(h.peak, pull);
    const f = pull > 0 ? Math.max(0, pull + 2 * ROPE_DAMPING * Math.sqrt(h.stiffness * common(A, B)) * rate) : 0;
    return d > 1e-6 ? [(-f * dx) / d, (-f * dy) / d] : null;
  }
  const rig = shroudsOf(vb.cls, pr.mast), z = spar.heightAt(h.onA[0]) - shapeOf(vb.cls).hull.rail, k = pressed(rig, z, d);
  const side = h.onB[1] >= 0 ? "starboard" as const : "larboard" as const;
  if (hurts(world)) {
    // The spar, bent at the stem by all that stands out, and a jib-boom at the bowsprit's cap.
    const hd = (A.heading * Math.PI) / 180, fx = (-k.push * dx) / d, fy = (-k.push * dy) / d;
    const bends = bendingPart(fx * Maths.sin(hd) + fy * Maths.cos(hd), fx * Maths.cos(hd) - fy * Maths.sin(hd), spar.heightAt(1) - spar.heightAt(0));
    const breaks = (section: string, lever: number, thick: number) =>
      lever > 0 && bends * lever > bendingBears(thick) * strengthOf(world, va, section) * (va.ship.wounded?.[section] ?? 1);
    const gone = spar.spar === "jib-boom" && breaks("jibboom", h.onA[0] - spar.bowspritEnd, jibBoomThick(va.cls)) ? "jib-boom"
      : breaks("bowsprit", h.onA[0] - spar.from, bowspritThick(va.cls)) ? "bowsprit" : null;
    if (gone) {
      over.add(h);
      lose(world, va, gone === "jib-boom" ? "jibboom" : "bowsprit");
      told.push(harmTold(world, h, [{ ship: va.id, what: gone }]));
      return null;
    }
    if (k.parts) {
      over.add(h);
      meetingOf(world.holds!, h).through = true;
      told.push(...shroudsPart(world, h, vb, pr.mast, side));
      return null;
    }
  }
  h.strain = Math.max(h.strain, k.push); h.peak = Math.max(h.peak, k.push);
  if (d < 1e-6) return null;
  const f = Math.max(0, k.push + 2 * ROPE_DAMPING * Math.sqrt((k.push / d) * common(A, B)) * rate);
  return [(-f * dx) / d, (-f * dy) / d];
}

const between = (h: Pick<Hold, "a" | "b">): string[] => [h.a, h.b];
const partedOf = (world: World, h: Hold): Told => ({
  to: between(h), event: { t: world.t, type: "HoldParted", significance: 2, data: { kind: h.kind, by: h.a, other: h.b, fast: holdsOf(world, h.a, h.b).some((x) => x !== h && holding(x)) } },
});
const harmTold = (world: World, h: Hold, items: HarmItem[]): Told => ({ to: between(h), event: { t: world.t, type: "BlowHarm", significance: 2, data: { a: h.a, b: h.b, items } } });

/** A pair of a mast's shrouds gone: the mast is held the worse, as by a stay cut (rulings.ts), and told. */
function shroudsPart(world: World, h: Hold, v: Vessel, mast: Mast, side: "starboard" | "larboard"): Told[] {
  const hurt = hurtOf(world, v), key = `${mast}:${side}`, legs = shroudsOf(v.cls, mast).legs;
  const gone = Math.min(legs, ((hurt.shrouds ??= {})[key] ?? 0) + PART_TOGETHER);
  hurt.shrouds[key] = gone;
  const r = rulingsOf(v);
  r.stays ??= [];
  if (!r.stays.some((s) => s.mast === mast)) r.stays.push({ mast, done: 0, at: world.t });
  return [harmTold(world, h, [{ ship: v.id, what: "shrouds", mast, on: placeOn(v.cls, h.onB[0], h.onB[1]) }])];
}

// --- What catches of itself -----------------------------------------------------------------------------

/** After the ships have met (`stepSolids`): bowsprits that will be in a mast's shrouds within the next step, and what hooks where sides have touched. */
export function stepCatches(world: World, met: Met): Told[] {
  const told: Told[] = [], ships = world.ships.filter((v) => solid(world, v));
  for (let i = 0; i < ships.length; i++) for (let j = i + 1; j < ships.length; j++) {
    const a = ships[i]!, b = ships[j]!;
    if (!near(a, b, 2) || lashed(world, a, b)) continue;
    for (const m of meetings(lying(a), lying(b))) {
      if (m.what !== "rigging") continue;
      const own = m.of === "a" ? a : b, other = m.of === "a" ? b : a, key = `${own.id}:${other.id}:${m.mast}`;
      const A = moving(world, a), B = moving(world, b);
      const t = touch(a.ship, m.pair.a, b.ship, m.pair.b, 1.5);
      if (!t) { if (world.holds) delete world.holds.met[key]; continue; }
      if (world.holds?.met[key]?.through || world.holds?.list.some((h) => h.press && h.a === own.id && h.b === other.id && h.press.mast === m.mast)) continue;
      const u = speedAt(A, t.at), v = speedAt(B, t.at), closing = (u[0] - v[0]) * t.n.x + (u[1] - v[1]) * t.n.y;
      if (t.gap > Math.max(0.02, closing * DT)) continue;
      // From the spar's owner toward the other.
      const n = m.of === "a" ? t.n : { x: -t.n.x, y: -t.n.y }, half = Math.max(0, t.gap) / 2;
      const spar = sparsOf(own.cls, own.ship.sectionsLost)!, on = worldToBody(own.ship, { x: t.at.x - n.x * half, y: t.at.y - n.y * half });
      const at = worldToBody(other.ship, { x: t.at.x + n.x * half, y: t.at.y + n.y * half }), side = at.y >= 0 ? "starboard" : "larboard";
      if ((world.solids?.hurt[other.id]?.shrouds?.[`${m.mast}:${side}`] ?? 0) >= shroudsOf(other.cls, m.mast!).legs) continue;
      const hd = (other.ship.heading * Math.PI) / 180, hs = holdsIn(world), first = !hs.met[key], { hooks: hooked } = (hs.met[key] ??= { hooks: hurts(world) && diceOf(world).next() < HOOKS.bowsprit });
      hs.list.push({
        id: hs.next++, kind: "bowsprit", a: own.id, b: other.id, onA: [Math.min(spar.end, on.x), 0], onB: [at.x, at.y], length: 0.5, strength: gearOf(own), stiffness: gearOf(own),
        since: world.t, strain: 0, peak: 0, press: { mast: m.mast!, into: [n.x * Maths.sin(hd) + n.y * Maths.cos(hd), n.x * Maths.cos(hd) - n.y * Maths.sin(hd)], hooked, aside: 0 },
      });
      if (!first) continue;
      const o = liesOver(lying(own), lying(other)), lies = o ? o.enters : placeOn(other.cls, at.x, at.y);
      told.push({ to: [own.id, other.id], event: { t: world.t, type: "BowspritFoul", significance: 2, data: { of: own.id, over: other.id, mast: m.mast, spar: spar.spar, place: lies.place, side: lies.side } } });
    }
  }
  if (hurts(world)) for (const x of met.begun) {
    const a = shipOf(world, x.a), b = shipOf(world, x.b);
    if (a && b) told.push(...hooks(world, a, b, { x: x.x, y: x.y }));
  }
  return told;
}

/** Sides or a bow come together: whether an anchor hooks, or yards lock. */
function hooks(world: World, a: Vessel, b: Vessel, at: { x: number; y: number }): Told[] {
  const hs = holdsIn(world), angle = Math.abs((((a.ship.heading - b.ship.heading) % 360) + 540) % 360 - 180), dice = diceOf(world);
  const add = (own: Vessel, other: Vessel, h: Pick<Hold, "kind" | "strength" | "stiffness" | "mast">): Told[] => {
    const p = worldToBody(own.ship, at), q = worldToBody(other.ship, at);
    hs.list.push({ id: hs.next++, a: own.id, b: other.id, onA: [p.x, p.y], onB: [q.x, q.y], length: 0.5, since: world.t, strain: 0, peak: 0, ...h });
    return [{ to: [own.id, other.id], event: { t: world.t, type: "HoldFast", significance: 2, data: { kind: h.kind, by: own.id, other: other.id, ...(h.mast ? { mast: h.mast } : {}) } } }];
  };
  const have = (kind: HoldKind) => holdsOf(world, a.id, b.id).some((h) => h.kind === kind);
  if (Math.min(angle, 180 - angle) <= PARALLEL) {
    if (have("yards") || dice.next() >= HOOKS.yards) return [];
    const strength = Math.min(gearOf(a), gearOf(b));
    return add(a, b, { kind: "yards", strength, stiffness: strength });
  }
  for (const [own, other] of [[a, b], [b, a]] as const) {
    const p = worldToBody(own.ship, at), q = worldToBody(other.ship, at);
    if (p.x < own.cls.hull.lwl / 2 - CATHEADS) continue;
    const spread = SHROUDS.spread * other.cls.hull.lwl, mast = shapeOf(other.cls).masts.find((m) => q.x <= m.x + 1 && q.x >= m.x - spread - 1);
    if (!mast || other.ship.sectionsLost[`${mast.id}-lower`] || have("anchor") || dice.next() >= HOOKS.anchor) continue;
    const strength = PART_TOGETHER * shroudsOf(other.cls, mast.id).strength;
    return add(own, other, { kind: "anchor", strength, stiffness: strength / 2, mast: mast.id });
  }
  return [];
}

// --- The men's work ---------------------------------------------------------------------------------------

export type HoldAnswer = { ok: true; at?: PlaceOn } | { ok: false; why: "none near" | "too far" | "at it already" | "not touching" | "no bowsprit" | "mast gone" | "mast too far" | "nothing holds" };

/** The three places a grapnel is thrown from, or a side lashed (m forward of midships). */
const stations = (v: Vessel): number[] => [0.36 * v.cls.hull.lwl, 0, -0.36 * v.cls.hull.lwl];

/** Her half-breadth so far forward of midships (m), from her outline. */
export function halfBreadth(v: Vessel, x: number): number {
  const o = hullShape(v.cls).body;
  let y = 0;
  o.forEach(([ax, ay], i) => {
    const [bx, by] = o[(i + 1) % o.length]!;
    if ((ax - x) * (bx - x) <= 0 && ax !== bx) y = Math.max(y, ay + ((by - ay) * (x - ax)) / (bx - ax));
  });
  return y;
}

/** The place of a ship's side nearest to a point, and how far (m). */
export function nearestSide(v: Vessel, p: { x: number; y: number }): { at: { x: number; y: number }; far: number } {
  const o = hullPolygon(v.cls.hull.lwl, v.cls.hull.beam, v.ship);
  let at = o[0]!, far = Infinity;
  o.forEach((a, i) => {
    const b = o[(i + 1) % o.length]!, d = pointToSegment(p, a, b);
    if (d >= far) return;
    const L = (b.x - a.x) ** 2 + (b.y - a.y) ** 2, f = L ? Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / L)) : 0;
    far = d; at = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
  });
  return { at, far };
}

/** From each place on this ship's side, how far the other is. */
function reaches(v: Vessel, o: Vessel): { x: number; y: number; at: { x: number; y: number }; far: number }[] {
  return stations(v).map((x) => {
    const h = halfBreadth(v, x), sides = [h, -h].map((y) => ({ x, y, ...nearestSide(o, bodyToWorld(v.ship, x, y)) }));
    return sides[0]!.far <= sides[1]!.far ? sides[0]! : sides[1]!;
  });
}

/** The men may be sent to their grapnels while she is within this (m): they stand by and throw as she comes into reach. */
const STAND_BY = 60;

/** "Grapnels": thrown at her from wherever she can be reached, till `most` hold or the order is taken back. */
export function throwGrapnels(world: World, by: Vessel, other: Vessel): HoldAnswer {
  const hs = holdsIn(world);
  if (hs.work.some((w) => w.by === by.id && w.what === "grapnels")) return { ok: false, why: "at it already" };
  if (gapBetween(by, other) > STAND_BY) return { ok: false, why: "too far" };
  stopWork(world, by.id, "cut");
  hs.work.push({ by: by.id, other: other.id, what: "grapnels", next: world.t + GRAPNEL.every / 4, out: 0, at: stations(by).map((x) => placeOn(by.cls, x, reaches(by, other)[1]!.y)) });
  return { ok: true };
}

/** Leave off a piece of work. */
export function stopWork(world: World, by: string, what?: Work["what"]): boolean {
  const hs = world.holds;
  if (!hs) return false;
  const had = hs.work.length;
  hs.work = hs.work.filter((w) => w.by !== by || (what !== undefined && w.what !== what));
  return hs.work.length < had;
}

/**
 * "Lash her bowsprit to the mainmast", "lash her alongside": a lashing passed round whichever bowsprit lies over the other's rail and a mast of
 * the ship it lies over (the nearest, or the one named), or from side to side where they touch.
 */
export function lash(world: World, by: Vessel, other: Vessel, o: { what?: "bowsprit" | "side"; mast?: Mast } = {}): HoldAnswer {
  const hs = holdsIn(world);
  if (hs.work.some((w) => w.by === by.id && w.what === "lash")) return { ok: false, why: "at it already" };
  const where = whereToLash(world, by, other, o);
  if ("why" in where) return { ok: false, why: where.why };
  stopWork(world, by.id, "cut");
  const at = placeOn(by.cls, ...(where.bowsprit === other.id || !where.bowsprit ? where.onA : where.onB));
  hs.work.push({ by: by.id, other: other.id, what: "lash", next: world.t + LASHING.takes, at: [at], lash: where });
  return { ok: true, at };
}

function whereToLash(world: World, by: Vessel, other: Vessel, o: { what?: "bowsprit" | "side"; mast?: Mast }): NonNullable<Work["lash"]> | { why: Extract<HoldAnswer, { ok: false }>["why"] } {
  if (o.what !== "side") {
    // Hers over us first, then ours over her.
    for (const [own, under] of [[other, by], [by, other]] as const) {
      const lies = liesOver(lying(own), lying(under)), spar = sparsOf(own.cls, own.ship.sectionsLost);
      if (!lies || !spar || !lies.bridge) continue;
      const masts = shapeOf(under.cls).masts.filter((m) => !under.ship.sectionsLost[`${m.id}-lower`]);
      if (o.mast && !masts.some((m) => m.id === o.mast)) return { why: "mast gone" };
      const near = masts.filter((m) => !o.mast || m.id === o.mast).map((m) => {
        const p = worldToBody(own.ship, bodyToWorld(under.ship, m.x, 0)), x = Math.max(spar.from, Math.min(spar.bowspritEnd, p.x));
        return { m, x, far: Maths.hypot(p.x - x, p.y) };
      }).sort((p, q) => p.far - q.far)[0];
      if (!near) return { why: "mast gone" };
      if (near.far > MOST_TO_MAST) return { why: "mast too far" };
      const mine: [number, number] = [near.m.x, 0], its: [number, number] = [near.x, 0];
      return { onA: own === by ? its : mine, onB: own === by ? mine : its, length: Math.max(TAUT, near.far), bowsprit: own.id, mast: near.m.id };
    }
    if (o.what === "bowsprit") return { why: "no bowsprit" };
  }
  const has = holdsOf(world, by.id, other.id).filter((h) => h.kind === "lashing");
  const place = reaches(by, other).filter((r) => r.far <= LASHING.reach).sort((p, q) => p.far - q.far)
    .find((r) => !has.some((h) => Math.abs((h.a === by.id ? h.onA : h.onB)[0] - r.x) < 3))
    ?? touchingPlace(world, by, other);
  if (!place) return { why: "not touching" };
  const q = worldToBody(other.ship, place.at);
  return { onA: [place.x, place.y], onB: [q.x, q.y], length: Math.max(TAUT, place.far) };
}
/** A lashing is hove taut: no slack but this (m), its turns round what it holds. */
const TAUT = 0.3;
/** A lashing reaches this far from a mast to a bowsprit (m): two turns of its own length. */
const MOST_TO_MAST = 2 * LASHING.length;

/** So many lashings already passed, where the sides are nearest: for a level that begins with the ships fast (boarding-ropes.ts). */
export function lashNow(world: World, by: Vessel, other: Vessel, n: number): void {
  const hs = holdsIn(world);
  for (const r of reaches(by, other).sort((p, q) => p.far - q.far).slice(0, n)) {
    const q = worldToBody(other.ship, r.at), length = Math.max(TAUT, r.far);
    hs.list.push({ id: hs.next++, kind: "lashing", a: by.id, b: other.id, onA: [r.x, r.y], onB: [q.x, q.y], length, strength: LASHING.strength, stiffness: LASHING.strength / (NEW_ROPE_STRETCH * Math.max(LASHING.length, length)), since: world.t, strain: 0, peak: 0 });
  }
}

/** One hold, and no other, cut by this ship's people. */
export function cutOne(world: World, by: Vessel, h: Hold): void {
  const hs = holdsIn(world);
  if (hs.work.some((w) => w.by === by.id && w.what === "cut")) return;
  hs.work.push({ by: by.id, other: h.a === by.id ? h.b : h.a, what: "cut", next: world.t + CUTTING[h.kind], hold: h.id, at: [whereOf(by, h)], one: true });
}

/** Where their sides touch, if not at one of the three places. */
function touchingPlace(world: World, by: Vessel, other: Vessel): { x: number; y: number; at: { x: number; y: number }; far: number } | null {
  const t = Object.values(world.solids?.touching ?? {}).find((x) => (x.a === by.id && x.b === other.id) || (x.b === by.id && x.a === other.id));
  if (!t) return null;
  const on = t.a === by.id ? t.onA : t.onB, near = nearestSide(other, bodyToWorld(by.ship, on.x, on.y));
  return { x: on.x, y: on.y, ...near };
}

/** "Cut her clear": every hold between them cut, one after another, by this ship's people. */
export function cutClear(world: World, by: Vessel, other?: Vessel): HoldAnswer {
  const holds = holdsOf(world, by.id, other?.id).filter(holding);
  const threw = stopWork(world, by.id, "grapnels"), lashing = stopWork(world, by.id, "lash");
  if (!holds.length) return threw || lashing ? { ok: true } : { ok: false, why: "nothing holds" };
  const hs = holdsIn(world);
  if (hs.work.some((w) => w.by === by.id && w.what === "cut")) return { ok: false, why: "at it already" };
  const first = nextToCut(holds);
  hs.work.push({ by: by.id, other: first.a === by.id ? first.b : first.a, what: "cut", next: world.t + CUTTING[first.kind], hold: first.id, at: [whereOf(by, first)] });
  return { ok: true };
}
/** The quickest first. */
const nextToCut = (holds: Hold[]): Hold => [...holds].sort((p, q) => CUTTING[p.kind] - CUTTING[q.kind] || p.id - q.id)[0]!;
const whereOf = (v: Vessel, h: Hold): PlaceOn => placeOn(v.cls, ...(h.a === v.id ? h.onA : h.onB));

/** The men throwing, lashing and cutting. */
function stepWork(world: World, hs: Holds): Told[] {
  if (world.forecast || world.sailedOnly) return [];
  const told: Told[] = [], t = world.t;
  const say = (w: Work, type: string, significance: 0 | 1 | 2 | 3, data: Record<string, unknown>) => told.push({ to: [w.by, w.other], event: { t, type, significance, data: { by: w.by, other: w.other, ...data } } });
  for (const w of [...hs.work]) {
    const by = shipOf(world, w.by), other = shipOf(world, w.other), done = () => { hs.work = hs.work.filter((x) => x !== w); };
    if (!by || !other) { done(); continue; }
    if (t < w.next - 1e-9) continue;
    if (w.what === "grapnels") {
      const mine = hs.list.filter((h) => h.kind === "grapnel" && h.a === by.id && h.b === other.id);
      if (mine.length >= GRAPNEL.most) { w.next = t + GRAPNEL.every; continue; }
      const A = moving(world, by), B = moving(world, other);
      const can = reaches(by, other).filter((r) => r.far <= GRAPPLE.reach && !mine.some((h) => Math.abs(h.onA[0] - r.x) < 0.5 && mine.length < 3)).sort((p, q) => p.far - q.far);
      w.next = t + GRAPNEL.every;
      if (!can.length) {
        // They stand by; if she is drawn off for some minutes they leave it.
        w.out = (w.out ?? 0) + 1;
        if (w.out >= GRAPNEL.waits && !mine.length) { done(); say(w, "HoldsGivenUp", 2, { what: "grapnels" }); }
        continue;
      }
      w.out = 0;
      for (const r of can.slice(0, Math.min(2, GRAPNEL.most - mine.length))) {
        const p = bodyToWorld(by.ship, r.x, r.y), u = speedAt(A, p), v = speedAt(B, r.at), kn = Maths.hypot(u[0] - v[0], u[1] - v[1]) / KNOT;
        const close = Math.min(1, Math.max(0, (GRAPPLE.reach - r.far) / (GRAPPLE.reach / 2))), still = Math.min(1, Math.max(0, (GRAPPLE.maxRelKn - kn) / (GRAPPLE.maxRelKn / 2)));
        if (diceOf(world).next() >= GRAPPLE.hold * close * still) continue;
        const q = worldToBody(other.ship, r.at), first = !mine.length && !hs.list.some((h) => h.kind === "grapnel" && h.a === by.id && h.b === other.id);
        hs.list.push({ id: hs.next++, kind: "grapnel", a: by.id, b: other.id, onA: [r.x, r.y], onB: [q.x, q.y], length: Math.max(GRAPNEL.shortest, r.far), strength: GRAPNEL.strength, stiffness: GRAPNEL.strength / GRAPNEL.gives, since: t, strain: 0, peak: 0 });
        say(w, "HoldFast", first ? 2 : 1, { kind: "grapnel", place: placeOn(by.cls, r.x, r.y).place });
      }
    } else if (w.what === "lash") {
      done();
      const l = w.lash!, where = whereToLash(world, by, other, l.bowsprit ? { what: "bowsprit", ...(l.mast ? { mast: l.mast } : {}) } : { what: "side" });
      if ("why" in where) { say(w, "HoldsGivenUp", 2, { what: "lash", why: where.why }); continue; }
      const strength = LASHING.strength;
      hs.list.push({ id: hs.next++, kind: "lashing", a: by.id, b: other.id, onA: where.onA, onB: where.onB, length: where.length, strength, stiffness: strength / (NEW_ROPE_STRETCH * Math.max(LASHING.length, where.length)), since: t, strain: 0, peak: 0, ...(where.mast ? { mast: where.mast } : {}) });
      say(w, "HoldFast", 2, { kind: "lashing", ...(where.bowsprit ? { bowsprit: where.bowsprit, mast: where.mast } : {}) });
    } else {
      const h = hs.list.find((x) => x.id === w.hold);
      if (h) { if (h.press) { h.press.hooked = false; meetingOf(hs, h).hooks = false; } else hs.list = hs.list.filter((x) => x !== h); }
      const left = holdsOf(world, by.id, other.id).filter(holding);
      if (!left.length) { done(); say(w, "HoldsCut", 2, {}); continue; }
      if (w.one) { done(); continue; }
      const next = nextToCut(left);
      w.hold = next.id; w.next = t + CUTTING[next.kind]; w.at = [whereOf(by, next)];
    }
  }
  // Grapnels that hold are hauled in, while the strain is what the men can haul against.
  for (const h of hs.list) if (h.kind === "grapnel" && h.length > GRAPNEL.shortest && h.strain < GRAPNEL.haulPull) h.length = Math.max(GRAPNEL.shortest, h.length - GRAPNEL.haul * DT);
  return told;
}

/** A pose's own type, for the readers of `endsOf`. */
export type { Pose };
