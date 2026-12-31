/**
 * Firing the great guns (docs/design/gunnery.md, model 3; D4).
 *
 * - **A gun fires** when it is loaded, run out and pointed (`GunState.readyAt`), the target lies
 *   within its arc (trained up to `GunKind.train` either side of square), and the roll is in its window.
 * - **The window.** For her hull the gun's captain fires as she comes upright, "when the vessel is
 *   nearest on an even keel": as his side of the deck passes level in the roll, either way. For her
 *   rigging he fires as his side rises (the French rule in Douglas), once a roll. In a smooth sea there
 *   is no roll and no wait. He fires early or late by his crew's training, and the roll at the moment
 *   he fires is added to the gun's elevation (`Shot.rollError`).
 * - **His estimate lasts** (fall-of-shot.md, F2): he judges her range once, when he first lays on her,
 *   and keeps his error as a share of the range while she closes or opens. He judges afresh for a new
 *   target, or after five minutes without firing at her.
 * - **Corrected from the fall** (fall-of-shot.md, F3): firing as they bear, each gun captain sees his
 *   own shot's first fall and takes part of the miss out of his estimate: the more, the more he may
 *   have misjudged the range against how far one shot's own errors throw it (`correctionShare`, D6). A broadside's twenty splashes
 *   cannot be told apart: the officer of each deck's quarters takes the middle of that deck's misses
 *   and corrects every gun of the deck by one amount. A shot laid at the carriage's limit teaches
 *   nothing: its captain knows it could not be laid as he wanted. Blank powder is corrected the same:
 *   the umpires call where its notional shot fell (the user's decision, 2026-12-06).
 * - **Laid by his table** (`src/crew/laying.ts`, the table from the flight: fall-of-shot.md, F1): the range he judges, the carriage's limits after the
 *   heel, so that the low side may fall short and the high side fly over.
 * - **"Fire as they bear"** is a standing order: each gun fires in its own first window. **"Fire a
 *   broadside"** fires every gun of the side that is ready at the next window, at one moment, with one
 *   moment's error for them all; a gun still loading misses it. **"Cease firing"** ends both.
 * - **The gun recoils** in, empty, and its crew load and run it out again while it is wanted out.
 *
 * - **The shot's errors** (D5): the ball fits its bore loosely and the powder varies, so each shot
 *   leaves a little off its line (0.5 degrees for an average crew), its elevation (0.3) and its
 *   velocity (2%), all ESTIMATES. Part of the line and elevation is the gun captain's pointing, which
 *   drill narrows (`shotSpread`, D6). Then it is loosed to fly (`shot.ts`). Each shot is recorded with where the gunner's
 *   table says it grazes (`Shot.reach`).
 *
 * - **Every ship fires by this code** (people-aboard.md, M2): each order takes the ship last, and with
 *   none it means ours. A ship's guns draw on her own chance (`rngOf`: the world's for ours), and what
 *   happens aboard another ship is told to her, not to our captain.
 */
import * as Maths from "../core/maths.ts";
import { norm180 } from "../core/angles.ts";
import { CABLE } from "../core/units.ts";
import { nationOf } from "./colours.ts";
import { bearingTo, rangeTo, relativeBearing, type Pt } from "../core/relative.ts";
import { aimHeight, correctionShare, fallScatter, firingLag, judgedMiss, judgedRange, judgingSpread, lay, shotSpread, type Aim } from "../crew/laying.ts";
import { rollAt } from "../sailing/roll.ts";
import { pitchAt } from "../sailing/pitch.ts";
import { chaseBears, chaseHindered, chasePortAt, pitchRaised, type ChasePort } from "./chasers.ts";
import { gunnersGraze } from "../ballistics/table.ts";
import { CANVAS, standsUp } from "../ballistics/strike.ts";
import { GUN_KINDS, portSillAt, type GunSide, type GunSpec, type ShotKind } from "../ship/guns.ts";
import { ensureGuns, gunPace, gunSkill, gunsOf, raised, runOut, unmanned, type Estimate, type GunState, type GunsState, type Salvo, type SalvoFall } from "./guns.ts";
import { overGround } from "./reckoning.ts";
import { loose, type Fall } from "./shot.ts";
import { atQuarters, clearedForAction, clearingLeft, enemiesInSight } from "./quarters.ts";
import { armedEnemy } from "./enemies.ts";
import { shotRange } from "./gun-range.ts";
import { gunReach } from "./tactics.ts";
import type { GameEvent } from "./types.ts";
import type { GunnerySeen } from "../exercise/exercise.ts";
// world.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import { DT, envOf, ours, rngOf, type Vessel, type World } from "./world.ts";
import { BECALMED } from "../weather/beaufort.ts";
import { streamAt } from "../coast/streams.ts";
import { tideHeight } from "../coast/coast.ts";

/** The gun's axis above its port's sill (m): about a foot (docs/references/gunnery.md, addendum 2.4). */
const AXIS_ABOVE_SILL = 0.3;
/** The spread of a shot's velocity (fraction): ESTIMATE. Its spread in line and elevation is the gun's and its captain's (`shotSpread`). */
const VELOCITY_ERROR = 0.02;
/** How far the muzzle stands out from the side when run out (m). */
const MUZZLE_OUT = 1.6;
/** Close to, a shot is flown from so far within our own side (m). */
const INBOARD = 0.3;
/** A roll smaller than this either way (deg) is no roll: the guns do not wait for it. */
const SMOOTH = 0.5;
/** How long the god view keeps a shot (s). */
const SHOT_MEMORY = 20;
/** A gun that has not fired at her for this long (s) is laid on a fresh judgement of her range: ESTIMATE. */
const REJUDGE_S = 300;
/** How long the officer of the quarters waits for a broadside's last shot to fall before he judges it (s). */
const SALVO_WAIT_S = 30;

/** One shot fired: everything D5 needs to fly it, and the god view to draw it. */
export interface Shot {
  gun: string;
  side: GunSide;
  kind: string;
  shot: ShotKind;
  blank: boolean;
  aim: Aim;
  target: string;
  /** When the gun fired, the moment in the roll he chose, and when it was ready (s). */
  t: number;
  window: number;
  readyAt: number;
  /** The muzzle: where (m, x east, y north) and how high above the water (m). */
  x: number;
  y: number;
  height: number;
  /** The line of fire (deg true) and the elevation to the horizon (deg) as it left the gun, its own errors in. */
  azimuth: number;
  elevation: number;
  /** The gun's own errors: off the line laid and the elevation laid (deg), and in velocity (fraction). */
  lineError: number;
  elevationError: number;
  velocity: number;
  /** The gun's elevation on its carriage, and what he wanted to the horizon (deg). */
  carriage: number;
  wanted: number;
  laid: "short" | "over" | null;
  /** The roll's part in the elevation: how far his side moved between the moment chosen and the moment fired (deg). */
  rollError: number;
  /** The true range to the target and the range he judged (m). */
  range: number;
  judged: number;
  /** Where his table says a shot so laid, and fired on the roll, first grazes (m): before the gun's own errors. */
  reach: number;
  /** Its flight's number among the shot this ship has fired (shot.ts). */
  flight?: number;
  /** Where it first fell, and its miss against the point aimed at (fall-of-shot.md, F3), once it has. */
  fell?: { x: number; y: number; along: number; across: number };
}

export type FireAnswer =
  /** `broadsideIn`: fire as they bear with only the chase guns out, the side whose broadside is not (T19): the first lieutenant offers to run it out. */
  | { ok: true; ready: number; side?: GunSide; broadsideIn?: GunSide; chasePort?: "bow" | "stern" }
  | { ok: false; why: "not at quarters" | "no target" }
  | { ok: false; why: "none run out" | "none bear"; side: GunSide }
  /** No gun of hers is run out or running out (for a broadside, none of that side): the first lieutenant offers to run out `side`. */
  | { ok: false; why: "none out"; side: GunSide }
  | { ok: false; why: "clearing"; seconds: number }
  /** "Fire the chasers" with no chase gun shifted to that port (or any). */
  | { ok: false; why: "none shifted"; port?: "bow" | "stern" };

/** A target, and with --boarding how she lies: her head (deg true) and half her length (m), for guns laid on what of her is before their ports. */
export type Aimed = Pt & { lies?: { heading: number; half: number } };
const lengthOf = (world: World, v: Vessel): Aimed => ({ x: v.ship.x, y: v.ship.y, ...(world.boarding && !v.cls.boat ? { lies: { heading: v.ship.heading, half: 0.45 * v.cls.hull.lwl } } : {}) });
/** Within so far (m) a gun that cannot be trained on her middle is laid on the part of her nearest to square before its port (boarding-while-fighting.md, B5). */
export const CLOSE = 60;

/** Where a gun is laid on her: her middle; or close to, where it cannot be trained so far, what of her lies nearest to square before its port. */
function laidOn(v: Vessel, g: GunSpec, target: Aimed): { at: Pt; close: boolean } {
  const l = target.lies;
  if (!l || v.guns?.state[g.id]?.chase) return { at: target, close: false };
  const port = portAt(v, g), h = (l.heading * Math.PI) / 180, square = v.ship.heading + (g.side === "starboard" ? 90 : -90);
  if (rangeTo(port, target) > CLOSE + l.half) return { at: target, close: false };
  let at: Pt = target, off = Infinity, near = Infinity;
  for (let k = -10; k <= 10; k++) {
    const p = { x: target.x + (k / 10) * l.half * Maths.sin(h), y: target.y + (k / 10) * l.half * Maths.cos(h) }, a = Math.abs(norm180(bearingTo(port, p) - square));
    near = Math.min(near, rangeTo(port, p));
    if (a < off) { off = a; at = p; }
  }
  if (near > CLOSE) return { at: target, close: false };
  return { at: Math.abs(norm180(bearingTo(port, target) - square)) <= GUN_KINDS[g.kind]!.train ? target : at, close: true };
}

/** Something the guns can be fired at: a vessel or a sea object, by id. */
export function targetOf(world: World, id: string): (Aimed & { name: string }) | null {
  const v = world.ships.find((x) => x.id === id);
  if (v) return { ...lengthOf(world, v), name: v.ship.name };
  const o = world.objects.find((x) => x.id === id) ?? world.batteries?.find((x) => x.id === id);
  return o ? { x: o.x, y: o.y, name: o.name } : null;
}

/** Name what the guns are to be fired at (the mark, the ship engaged), or nothing. */
export function setGunTarget(world: World, id: string | null, v: Vessel = ours(world)): void {
  const st = ensureGuns(v);
  if (id) st.target = id;
  else delete st.target;
}

/** "the Circe", "the cask": how a target is named. */
export function targetName(name: string): string {
  return /^the /i.test(name) ? name : `the ${name}`;
}

/** The guns' target, if it is still there. */
export function gunTarget(world: World, v: Vessel = ours(world)): (Aimed & { id: string; name: string }) | null {
  const id = gunsOf(v).target;
  const t = id ? targetOf(world, id) : null;
  return t && id ? { ...t, id } : null;
}

/** Where a gun's port is (m, x east, y north), or its muzzle `out` m beyond it. */
function portAt(v: Vessel, g: GunSpec, out = 0): Pt {
  const chase = v.guns?.state[g.id]?.chase;
  if (chase) return chasePortAt(v, g, chase, out);
  const h = (v.ship.heading * Math.PI) / 180, across = ((g.side === "starboard" ? 1 : -1) * (v.cls.hull.beam / 2 + out));
  return { x: v.ship.x + g.x * Maths.sin(h) + across * Maths.cos(h), y: v.ship.y + g.x * Maths.cos(h) - across * Maths.sin(h) };
}

/**
 * Firing as they bear, a gun captain fires only within this many times his gun's aimed reach (its first
 * graze at two degrees, a carronade's at one): ESTIMATE. A broadside ordered fires at any range, at the
 * captain's word (P9 matches: guns fired at will wasted a broadside at twelve cables).
 */
export const AT_WILL_REACH = 1.5;

/** Whether a gun firing at will would fire at a target this far off. */
export const withinWill = (g: GunSpec, range: number) => range <= AT_WILL_REACH * gunReach(GUN_KINDS[g.kind]!);

/** Whether the target lies within the gun's arc. */
export function bears(v: Vessel, g: GunSpec, target: Aimed): boolean {
  const chase = v.guns?.state[g.id]?.chase;
  if (chase) return chaseBears(v, g, chase, target);
  const on = laidOn(v, g, target);
  if (on.close) return Math.abs(norm180(bearingTo(portAt(v, g), on.at) - v.ship.heading - (g.side === "starboard" ? 90 : -90))) <= GUN_KINDS[g.kind]!.train;
  const rel = relativeBearing(v.ship, target);
  return Math.abs(norm180(rel - (g.side === "starboard" ? 90 : -90))) <= GUN_KINDS[g.kind]!.train;
}

/** Run out, loaded and pointed. */
function ready(st: GunsState, g: GunSpec, t: number): boolean {
  const s = st.state[g.id]!;
  // Every crew at the other side's guns (T96 item 4): nobody to fire it.
  if (unmanned(st, g)) return false;
  return s.stage === "run-out" && !!s.loaded && !s.busy && !s.shifting && (s.readyAt ?? 0) <= t + 1e-9;
}

/** Every gun of a side wanted out is out and ready, none still at work, and one at least is ready. */
function allOut(st: GunsState, v: Vessel, side: GunSide, t: number): boolean {
  const guns = (v.cls.armament ?? []).filter((g) => g.side === side && !st.state[g.id]!.chase && st.state[g.id]!.want === "run-out");
  return guns.some((g) => ready(st, g, t)) && guns.every((g) => !st.state[g.id]!.busy && (st.state[g.id]!.readyAt ?? 0) <= t + 1e-9);
}

/** The orders' gate: at quarters and cleared, with a target (none wanted to fire on any enemy). */
function gate(world: World, v: Vessel, any = false): { ok: false; why: "not at quarters" | "no target" } | { ok: false; why: "clearing"; seconds: number } | null {
  if (!atQuarters(world, v)) return { ok: false, why: "not at quarters" };
  if (!clearedForAction(world, v)) return { ok: false, why: "clearing", seconds: clearingLeft(world, v) };
  if (!any && !gunTarget(world, v)) return { ok: false, why: "no target" };
  return null;
}

const readyBearing = (world: World, v: Vessel, side?: GunSide) => {
  const st = gunsOf(v);
  return (v.cls.armament ?? []).filter((g) => {
    if (side && g.side !== side) return false;
    const target = sideTarget(world, v, g.side);
    return !!target && ready(st, g, world.t) && bears(v, g, target);
  }).length;
};

/** Whether a gun firing as they bear fires at this range: within its good work if the captain said so, else at the gun captain's judgement. */
function inRangeFor(st: GunsState, g: GunSpec, range: number): boolean {
  if (st.free?.within !== "effective") return withinWill(g, range);
  const s = st.state[g.id]!, shot = s.loaded?.shot ?? s.shot ?? "round";
  return range <= shotRange(GUN_KINDS[g.kind]!, shot, g.sill).effective;
}

/**
 * What a side's guns fire at: the guns' target; firing on any enemy, the nearest armed enemy in sight that one of the
 * side's guns bears on, the target first if it does.
 */
function sideTarget(world: World, v: Vessel, side: GunSide): (Aimed & { id: string; name: string }) | null {
  const target = gunTarget(world, v), st = gunsOf(v);
  if (!st.free?.any) return target;
  const guns = (v.cls.armament ?? []).filter((g) => g.side === side && !st.state[g.id]?.chase);
  if (target && guns.some((g) => bears(v, g, target))) return target;
  const foes = enemiesInSight(world, v, { madeOut: true }).filter((o) => armedEnemy(world, v, o) && guns.some((g) => bears(v, g, lengthOf(world, o))))
    .sort((a, b) => rangeTo(v.ship, a.ship) - rangeTo(v.ship, b.ship));
  const her = foes[0];
  return her ? { ...lengthOf(world, her), id: her.id, name: her.ship.name } : target;
}

/**
 * "Fire as they bear": the standing order. `any`: on any armed enemy that bears ("fire as they bear on any enemy");
 * `within`: only within effective range. Each is kept till fire ceases; an order naming neither keeps what was said.
 */
export function fireAsTheyBear(world: World, v: Vessel = ours(world), o: { any?: true; within?: "effective" } = {}): FireAnswer {
  const no = gate(world, v, o.any || !!v.guns?.free?.any);
  if (no) return no;
  const chasePort = wantedOut(v) ? null : chasersOut(v);
  if (!wantedOut(v) && !chasePort) return { ok: false, why: "none out", side: sideToFight(world, v) };
  const st = ensureGuns(v);
  st.fire = "as-they-bear";
  st.chasePort = null;
  st.ceased = false;
  if (o.any || o.within) st.free = { ...st.free, ...o };
  // Only the chase guns out: they fire as they bear, and the broadside is still in (T19).
  if (chasePort) return { ok: true, ready: readyBearing(world, v), broadsideIn: sideToFight(world, v), chasePort };
  return { ok: true, ready: readyBearing(world, v) };
}

/**
 * "Fire the bow chasers" (ticket T14; the user, 2026-12-11): the chase guns at `port` (or at every chase port)
 * fire as they bear; the broadside holds its fire, loaded, for when she yaws.
 */
export function fireChasers(world: World, port?: "bow" | "stern", v: Vessel = ours(world)): FireAnswer {
  const no = gate(world, v);
  if (no) return no;
  const st = ensureGuns(v);
  const at = (v.cls.armament ?? []).filter((g) => { const c = st.state[g.id]?.chase; return !!c && (!port || c === port); });
  if (!at.length) return port ? { ok: false, why: "none shifted", port } : { ok: false, why: "none shifted" };
  st.fire = "chasers";
  st.chasePort = port ?? null;
  st.ceased = false;
  const target = gunTarget(world, v)!;
  return { ok: true, ready: at.filter((g) => ready(st, g, world.t) && bears(v, g, target)).length };
}

/**
 * "Fire by broadsides" (T107, the user: "holding the guns for a broadside when you have to veer is necessary tactics"):
 * the standing order. Each side holds till every working gun of it is loaded and run out, then fires together when they
 * bear, at the moment in the roll, within the gun captains' range; and again when reloaded. Kept till fire ceases or
 * "fire as they bear" is given.
 */
export function fireByBroadside(world: World, v: Vessel = ours(world)): FireAnswer {
  const no = gate(world, v);
  if (no) return no;
  if (!wantedOut(v)) return { ok: false, why: "none out", side: sideToFight(world, v) };
  const st = ensureGuns(v);
  st.fire = "by-broadside";
  st.chasePort = null;
  st.ceased = false;
  delete st.readyTold;
  return { ok: true, ready: readyBearing(world, v) };
}

/**
 * A broadside held for the captain's word (T130, 3; the user's UAT: "load for a broadside but hold on captain's
 * orders"): the guns loaded and run out and nothing fired; the first lieutenant says when the side she lies on is ready
 * and when it bears, and "fire" or "fire a broadside" fires it (`fireBroadside`), after which the guns load and hold
 * again. Kept till fire ceases or another standing order is given.
 */
export function holdForWord(world: World, v: Vessel = ours(world)): FireAnswer {
  const no = gate(world, v);
  if (no) return no;
  if (!wantedOut(v)) return { ok: false, why: "none out", side: sideToFight(world, v) };
  const st = ensureGuns(v);
  st.fire = "held";
  st.chasePort = null;
  st.ceased = false;
  delete st.readyTold;
  delete st.bearsTold;
  delete st.yawFire;
  return { ok: true, ready: readyBearing(world, v) };
}

/**
 * What the first lieutenant says of a side's broadside, after the guns have fired or not this step (T107, 2; T130, 2
 * and 3). Only of the side she lies on, never the side away from her. Firing by broadsides, a ready broadside is said
 * only while it waits on her bearing (one that bears goes at once, and needs no word). Held for the captain's word, it
 * is said once ready, and again once it bears, which stops the clock: the moment is his.
 */
function tellReady(world: World, v: Vessel, st: GunsState, t: number, events: GameEvent[]): void {
  if (st.fire !== "by-broadside" && st.fire !== "held") return;
  for (const side of ["starboard", "larboard"] as const) {
    if (st.broadside === side || !broadsideReady(st, v, side, t)) continue;
    const target = sideTarget(world, v, side);
    if (!target || relativeBearing(v.ship, target) >= 0 !== (side === "starboard")) continue;
    const bearsNow = sideBears(st, v, side, target, t);
    if (!st.readyTold?.[side] && (st.fire === "held" || !bearsNow)) {
      (st.readyTold ??= {})[side] = true;
      events.push({ t, type: "BroadsideReady", significance: 2, data: { side, ...(st.fire === "held" ? { held: true } : {}) } });
    }
    if (st.fire === "held" && bearsNow && !st.bearsTold?.[side]) {
      (st.bearsTold ??= {})[side] = true;
      events.push({ t, type: "BroadsideBears", significance: 2, data: { side } });
    }
  }
}

/** Whether enough of a side's guns bear on her, ready and within range, for its broadside to go (BROADSIDE_SHARE). */
function sideBears(st: GunsState, v: Vessel, side: GunSide, target: Pt, t: number): boolean {
  const range = rangeTo(v.ship, target);
  const able = (v.cls.armament ?? []).filter((g) => g.side === side && !st.state[g.id]!.chase && ready(st, g, t) && bears(v, g, target) && inRangeFor(st, g, range));
  return able.length > 0 && able.length >= BROADSIDE_SHARE * workingGuns(st, v, side, t).length;
}

/**
 * Whether a side's broadside would go at this target once loaded: BROADSIDE_SHARE of its working guns bearing within
 * the gun captains' range, ready or not. "Guns bear" is said by this when firing by broadsides or held (T147, 1: at
 * seed 1 it was said by the long six's reach at six cables, twice, the carronades out of reach and nothing fired).
 */
export function broadsideWithin(v: Vessel, side: GunSide, target: Pt, t: number): boolean {
  const st = gunsOf(v), range = rangeTo(v.ship, target), guns = workingGuns(st, v, side, t);
  const able = guns.filter((g) => bears(v, g, target) && inRangeFor(st, g, range));
  return able.length > 0 && able.length >= BROADSIDE_SHARE * guns.length;
}

/** A broadside fires when this share of the side's working guns bears and is within range (T107; ESTIMATE). */
export const BROADSIDE_SHARE = 0.75;

/**
 * A side's working guns: at its ports and wanted out, mounted, and manned. A gun whose crew is too few to work it (killed,
 * wounded, gone below: `gunPace` null) is not one unless it is loaded and run out already: it never would be, and the
 * side would hold for it for ever (T130, the user's game: the larboard broadside never fired).
 */
function workingGuns(st: GunsState, v: Vessel, side: GunSide, t: number): GunSpec[] {
  return (v.cls.armament ?? []).filter((g) => {
    const s = st.state[g.id]!;
    return g.side === side && !s.chase && !s.shifting && s.want === "run-out" && !s.dismounted && !s.overboard && !unmanned(st, g)
      && (ready(st, g, t) || gunPace(v, st, g) !== null);
  });
}

/** Every working gun of a side loaded, run out and ready: its broadside is ready (T107). */
export function broadsideReady(st: GunsState, v: Vessel, side: GunSide, t: number): boolean {
  const guns = workingGuns(st, v, side, t);
  return guns.length > 0 && guns.every((g) => ready(st, g, t));
}

/** "Fire a broadside": the side she lies on, unless named; every gun of it ready at the next moment in the roll. */
export function fireBroadside(world: World, side?: GunSide, v: Vessel = ours(world)): FireAnswer {
  const no = gate(world, v);
  if (no) return no;
  const st = ensureGuns(v), target = gunTarget(world, v)!;
  const s = side ?? (relativeBearing(v.ship, target) >= 0 ? "starboard" : "larboard");
  if (!wantedOut(v, s)) return { ok: false, why: "none out", side: s };
  const out = (v.cls.armament ?? []).filter((g) => g.side === s && !st.state[g.id]!.chase && ready(st, g, world.t));
  if (!out.length) return { ok: false, why: "none run out", side: s };
  const n = out.filter((g) => bears(v, g, target)).length;
  if (!n) return { ok: false, why: "none bear", side: s };
  st.broadside = s;
  st.ceased = false;
  return { ok: true, ready: n, side: s };
}

/** How many of her guns (of a side, or both) are run out or wanted out. */
export function wantedOut(v: Vessel, side?: GunSide): number {
  const st = gunsOf(v);
  return (v.cls.armament ?? []).filter((g) => (!side || g.side === side) && broadsideGun(st, g) && st.state[g.id]!.want === "run-out").length;
}

/** A gun at its broadside port: not shifted to a chase port, nor being hauled to one (T19: two chasers out are not the broadside out). */
function broadsideGun(st: GunsState, g: GunSpec): boolean {
  const s = st.state[g.id]!;
  return !s.chase && !s.shifting?.to;
}

/** The chase port whose guns are out or running out, if any (both: the bow). */
function chasersOut(v: Vessel): "bow" | "stern" | null {
  const st = gunsOf(v);
  const ports = (v.cls.armament ?? []).map((g) => st.state[g.id]!).filter((s) => s.chase && s.want === "run-out").map((s) => s.chase!);
  return ports.includes("bow") ? "bow" : ports[0] ?? null;
}

/**
 * The side to run out to fight what the guns are laid on: the side it bears on, or the lee side when
 * it lies within 30 degrees of the bow or the stern (where she will bring it when she lies to for it).
 */
export function sideToFight(world: World, v: Vessel = ours(world)): GunSide {
  const target = gunTarget(world, v);
  const rel = target ? relativeBearing(v.ship, target) : 0;
  if (Math.abs(rel) >= 30 && Math.abs(rel) <= 150) return rel > 0 ? "starboard" : "larboard";
  // Becalmed there is no lee: the side she lies toward, however little (the agent's UAT, 2026-12-19).
  if (target && envOf(world, v.ship).wind.speed < BECALMED) return rel >= 0 ? "starboard" : "larboard";
  const from = (world.wind.meanDir * Math.PI) / 180;
  const windOn = relativeBearing(v.ship, { x: v.ship.x + Maths.sin(from), y: v.ship.y + Maths.cos(from) });
  return windOn < 0 ? "starboard" : "larboard"; // the side away from the wind
}

/**
 * Run out a side's guns and, once they are out, fire as they bear or a broadside: the first
 * lieutenant's offer when the captain ordered fire with none run out, accepted.
 */
export function runOutAndFire(world: World, side: GunSide, then: "as-they-bear" | "broadside" | "by-broadside" | "held", v: Vessel = ours(world)): void {
  runOut(world, side, v);
  const st = ensureGuns(v);
  if (then === "as-they-bear" || then === "by-broadside" || then === "held") st.fire = then;
  else st.broadsideWhenOut = side;
  st.ceased = false;
}

/** The aim each shot is laid for when the captain has given none (the user's UAT, 2026-12-18). */
export const SHOT_AIM: Readonly<Record<ShotKind, Aim>> = { round: "hull", double: "hull", bar: "rigging", chain: "rigging", grape: "decks", canister: "decks" };

/** Where a gun loaded with `shot` is laid: the captain's aim if he gave one, else the shot's own. */
export function aimFor(st: Pick<GunsState, "aim">, shot: ShotKind): Aim {
  return st.aim ?? SHOT_AIM[shot];
}

/** The shot a side's (or a chase port's) guns hold: the first loaded gun's; round if none is loaded. */
function shotIn(st: GunsState, guns: readonly GunSpec[]): ShotKind {
  for (const g of guns) { const c = st.state[g.id]?.loaded; if (c) return c.shot; }
  return "round";
}

/** "Aim at her hull", "aim at her rigging" or "sweep her decks". */
export function aimAt(world: World, aim: Aim, v: Vessel = ours(world)): { ok: true } {
  ensureGuns(v).aim = aim;
  return { ok: true };
}

/** "Cease firing". */
export function ceaseFiring(world: World, v: Vessel = ours(world)): { ok: true } | { ok: false; why: "not firing" } {
  const st = v.guns;
  if (!st?.fire && !st?.broadside) return { ok: false, why: "not firing" };
  st.fire = null;
  st.broadside = null;
  st.ceased = true;
  delete st.free;
  return { ok: true };
}

/**
 * The moment in this step (t - DT, t] that suits a side's guns: as the side passes level (her hull), or
 * passes level rising (her rigging). Now, in a smooth sea. Null if the roll gives none in this step.
 */
function windowIn(world: World, v: Vessel, side: GunSide, aim: Aim): number | null {
  const env = envOf(world), t = world.t;
  const at = (u: number) => raised(side, rollAt(u, v.cls, v.ship, env, v.id).angle);
  if (rollAt(t, v.cls, v.ship, env, v.id).amplitude < SMOOTH) return t;
  let a = t - DT, b = t;
  const ra = at(a), rb = at(b);
  const rising = aim === "rigging" || !!v.guns?.rising;
  const crosses = rising ? ra < 0 && rb >= 0 : (ra < 0 && rb >= 0) || (ra > 0 && rb <= 0);
  if (!crosses) return null;
  for (let i = 0; i < 20; i++) {
    const m = (a + b) / 2;
    if (Math.sign(at(m)) === Math.sign(ra)) a = m;
    else b = m;
  }
  return (a + b) / 2;
}

/**
 * The moment in this step that suits a chase port's guns (chasers.md, model 4): as the bow (or stern)
 * passes level, for her hull, or passes level rising, for her rigging. Now, in a smooth sea.
 */
function pitchWindowIn(world: World, v: Vessel, port: ChasePort, aim: Aim): number | null {
  const env = envOf(world), t = world.t;
  const at = (u: number) => pitchRaised(port, pitchAt(u, v.cls, v.ship, env, v.id).angle);
  if (pitchAt(t, v.cls, v.ship, env, v.id).amplitude < SMOOTH) return t;
  let a = t - DT, b = t;
  const ra = at(a), rb = at(b);
  const crosses = aim === "rigging" ? ra < 0 && rb >= 0 : (ra < 0 && rb >= 0) || (ra > 0 && rb <= 0);
  if (!crosses) return null;
  for (let i = 0; i < 20; i++) {
    const m = (a + b) / 2;
    if (Math.sign(at(m)) === Math.sign(ra)) a = m;
    else b = m;
  }
  return (a + b) / 2;
}

/** The gun captain's estimate for this target: kept, or judged afresh. */
function estimateFor(world: World, v: Vessel, s: GunState, target: string, range: number, skill: number): Estimate {
  const e = s.estimate;
  if (e && e.target === target && world.t - e.t <= REJUDGE_S) return e;
  return (s.estimate = { target, error: judgedRange(range, skill, rngOf(world, v).normal()) / range - 1, line: 0, t: world.t, seen: 0 });
}

/** The guns corrected together from a broadside's fall: the upper deck, and the quarterdeck with the forecastle. */
const deckOf = (g: GunSpec) => (g.deck === "upper" ? "upper" : "quarterdeck");

/**
 * Whether a shot's fall can be seen, by its gun captain or the officer of the quarters (F3). Always, for
 * now: when smoke, fog and darkness are modelled, a ball's fall may be hidden (roadmap.md, "Gunsmoke and
 * the fall of shot"). The umpires' call on a notional shot is never hidden.
 */
export function fallSeen(_world: World, _fall: Fall): boolean {
  return true;
}

/** Take part of a judged miss out of a gun captain's estimate, from the falls of `n` shots of his gun's kind. */
function correct(v: Vessel, gun: string, shot: ShotKind, est: Estimate, miss: { along: number; across: number }, range: number, skill: number, n = 1): void {
  const g = v.cls.armament?.find((x) => x.id === gun);
  if (!g) return;
  const height = portSillAt(g, v.ship.heel, v.cls.hull.beam) + AXIS_ABOVE_SILL;
  const k = correctionShare(skill, est.seen++, judgingSpread(range, skill), fallScatter(GUN_KINDS[g.kind]!, shot, range, height, skill, n));
  est.error -= (k * miss.along) / range;
  est.line -= k * miss.across;
}

/**
 * Take in the first falls of a ship's shot: each gun firing as it bears corrects from its own; each
 * broadside's deck is judged as a whole once its shot have all fallen (or after half a minute).
 */
function watchFalls(world: World, v: Vessel, st: GunsState, skill: number): GameEvent[] {
  const g = world.gunnery, t = world.t, events: GameEvent[] = [], rng = rngOf(world, v);
  if (g?.falls.length) {
    const mine = g.falls.filter((f) => f.by === v.id);
    g.falls = g.falls.filter((f) => f.by !== v.id);
    for (const f of mine) {
      const shot = st.shots?.filter((x) => x.gun === f.gun && !x.fell).at(-1);
      if (shot) shot.fell = { x: f.x, y: f.y, along: f.along, across: f.across };
      if (f.salvo !== undefined) {
        st.salvos?.find((x) => x.id === f.salvo)?.decks[f.deck]?.falls.push(f);
        continue;
      }
      const est = st.state[f.gun]?.estimate;
      if (!est || est.target !== f.target || f.laid !== null || !fallSeen(world, f)) continue;
      correct(v, f.gun, f.shot, est, judgedMiss(f.along, f.across, skill, rng.normal(), rng.normal()), f.range, skill);
    }
  }
  for (const salvo of st.salvos ?? []) {
    const decks = Object.values(salvo.decks);
    if (t - salvo.t < SALVO_WAIT_S && decks.some((d) => d.falls.length < d.guns.length)) continue;
    const report: SalvoFall = { side: salvo.side, notional: salvo.notional, t, decks: [] };
    for (const [deck, d] of Object.entries(salvo.decks)) {
      const seen = d.falls.filter((f) => f.laid === null && fallSeen(world, f));
      if (!seen.length) continue;
      const mid = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), n = s.length; return n % 2 ? s[(n - 1) / 2]! : (s[n / 2 - 1]! + s[n / 2]!) / 2; };
      const miss = judgedMiss(mid(seen.map((f) => f.along)), mid(seen.map((f) => f.across)), skill, rng.normal(), rng.normal());
      const range = mid(seen.map((f) => f.range));
      for (const gun of d.guns) {
        const est = st.state[gun.id]?.estimate;
        if (gun.ok && est && est.target === salvo.target) correct(v, gun.id, seen[0]!.shot, est, miss, range, skill, seen.length);
      }
      report.decks.push({ deck, along: miss.along, across: miss.across, range, n: seen.length });
    }
    salvo.t = -Infinity; // judged
    if (report.decks.length) {
      st.fell = report;
      events.push({ t, type: "BroadsideFell", significance: 1, data: { ...report } });
    }
  }
  if (st.salvos) st.salvos = st.salvos.filter((x) => x.t !== -Infinity);
  return events;
}

/** The height of the point aimed at (m): the middle of a mark's canvas, or her rigging, upper works or waterline. */
function aimedAt(world: World, id: string, aim: Aim, shot: ShotKind): number {
  // A battery: the crest of its parapet, or its platform where it has none (batteries.md, model 3).
  const b = world.batteries?.find((x) => x.id === id);
  if (b) return b.platform - tideHeight(world, world.t, b) + (b.works === "earthwork" ? 2 : 1);
  if (world.objects.some((o) => o.id === id && o.kind === "cask")) return (CANVAS.foot + CANVAS.top) / 2;
  const her = world.ships.find((x) => x.id === id);
  return aimHeight(aim, shot) + (her ? standsUp(her.ship) : 0);
}

/** Fire one gun at the moment `window`, `lag` seconds early or late: lay it, record the shot, and let it recoil. */
function fire(world: World, v: Vessel, st: GunsState, g: GunSpec, target: Aimed & { id: string }, window: number, lag: number, salvo?: number): Shot {
  const s = st.state[g.id]!, kind = GUN_KINDS[g.kind]!, charge = s.loaded!, skill = gunSkill(v, g), rng = rngOf(world, v);
  const env = envOf(world), port = portAt(v, g), aim = aimFor(st, s.loaded!.shot);
  const on = laidOn(v, g, target), range = rangeTo(port, on.at);
  // A chase gun points along her: its sill is its deck's, the heel cants it sideways, and the pitch raises it (chasers.md).
  const chase = s.chase;
  const height = (chase ? g.sill : portSillAt(g, v.ship.heel, v.cls.hull.beam)) + AXIS_ABOVE_SILL + standsUp(v.ship);
  const est = estimateFor(world, v, s, target.id, range, skill);
  est.t = world.t;
  const judged = Math.max(10, range * (1 + est.error));
  const above = aimedAt(world, target.id, aim, charge.shot);
  const l = lay(kind, charge.shot, judged, chase ? 0 : raised(g.side, v.ship.heel), height, aim, above);
  const side = chase
    ? (u: number) => pitchRaised(chase, pitchAt(u, v.cls, v.ship, env, v.id).angle)
    : (u: number) => raised(g.side, rollAt(u, v.cls, v.ship, env, v.id).angle);
  const rollError = side(window + lag) - side(window);
  const spread = shotSpread(skill);
  const lineError = spread.line * rng.normal(), elevationError = spread.elevation * rng.normal();
  const velocity = 1 + VELOCITY_ERROR * rng.normal();
  const elevation = l.elevation + side(window) + rollError + elevationError;
  const azimuth = bearingTo(port, on.at) + est.line + lineError;
  const shot: Shot = {
    gun: g.id, side: g.side, kind: g.kind, shot: charge.shot, blank: charge.blank, aim, target: target.id,
    t: world.t, window, readyAt: s.readyAt ?? window, x: port.x, y: port.y, height,
    azimuth, elevation, lineError, elevationError, velocity, carriage: l.carriage, wanted: l.wanted, laid: l.laid,
    rollError, range, judged, reach: gunnersGraze(kind, charge.shot, elevation - elevationError, height),
  };
  // Close to, the muzzle may be in her side already: the ball is flown from within our own.
  const muzzle = portAt(v, g, on.close ? -INBOARD : MUZZLE_OUT);
  shot.flight = loose(world, v.id, {
    gun: g.id, side: g.side, deck: deckOf(g), target: target.id, rigging: aim === "rigging", aimHeight: above, laid: l.laid,
    ...(salvo !== undefined ? { salvo } : {}), origin: { x: muzzle.x, y: muzzle.y },
    kind: g.kind, shot: charge.shot, notional: charge.blank, at: { ...muzzle, z: height }, azimuth, elevation, carrier: overGround(v.ship, streamAt(world, v.ship)), velocity,
  }).id;
  s.stage = "cast-loose"; // recoiled in, the port empty
  s.loaded = null;
  s.fired = true;
  s.load = true;
  delete s.readyAt;
  return shot;
}

/** The shot an exercise allows: the powder issued and the charge in each gun of one broadside (four broadsides at the mark); null with no issue. */
export function shotAllowed(v: Vessel): number | null {
  const p = gunsOf(v).powder;
  if (!p) return null;
  return p.issued + Math.max(...(["starboard", "larboard"] as const).map((side) => (v.cls.armament ?? []).filter((g) => g.side === side).length));
}

/**
 * What the judges at a mark see of a ship's guns in a step (D6): the shot fired at `target`, what of it
 * her shot struck, her shot still flying, the cartridges left, and the guns holding a charge or being
 * loaded. `events` are what happened aboard her in the step (ours: what the world step returns).
 */
export function gunnerySeen(world: World, events: readonly GameEvent[], target: string, v: Vessel = ours(world)): GunnerySeen {
  const st = gunsOf(v);
  const fired: number[] = [], flights: number[] = [], struck: GunnerySeen["struck"] = [], effective: GunnerySeen["effective"] = [];
  const at = targetOf(world, target);
  for (const e of events) {
    if (e.type === "ShotsFired") for (const s of (e.data!.shots as Shot[]).filter((x) => x.target === target)) { fired.push(s.range); flights.push(s.flight ?? 0); }
    else if (e.type === "ShotStruck" && e.data!.by === v.id && e.data!.target === target && at) {
      const from = e.data!.from as Pt;
      struck.push({ flight: Number(e.data!.flight), part: String(e.data!.part), range: Maths.hypot(at.x - from.x, at.y - from.y) });
    } else if (e.type === "ShotEffective" && e.data!.by === v.id && e.data!.target === target && at) {
      const from = e.data!.from as Pt;
      effective.push({ flight: Number(e.data!.flight), range: Maths.hypot(at.x - from.x, at.y - from.y) });
    }
  }
  // Guns fired since she cleared for action, still holding a charge or loading: those not fired keep theirs.
  const holding = Object.values(st.state).filter((s) => s.fired && (s.loaded || s.busy?.load));
  // The powder gone, the captain gives up the rounds in the guns by ceasing fire, securing them or beating the retreat.
  const givenUp = st.powder?.left === 0 && (st.ceased === true || !atQuarters(world, v));
  const kept = holding.filter((s) => givenUp || (st.powder?.left === 0 && s.want === "secured")).length;
  const flying = (world.gunnery?.flights ?? []).filter((f) => f.by === v.id).map((f) => f.id);
  return {
    target, fired, struck, effective,
    inFlight: flying.length,
    powderLeft: st.powder?.left ?? null,
    loaded: holding.length - kept,
    kept,
    allowed: shotAllowed(v),
    flights, flying,
  };
}

/** A shot that misses carries on beyond its target: a friend this far beyond it is still in the line (m; the plan, section 7). */
const CARRIES_ON = 2 * CABLE;
/** The margin about a friend's hull beyond the shot's spread (m): the user's "moderate chance", the same for every captain (ESTIMATE). */
export const FRIEND_MARGIN = 15;
/** The shot's spread across the line taken for the check: this many of its standard spreads. */
const SPREADS = 2;

/**
 * Who a ship's guns must not hit (the-convoy-and-the-summons.md, 7): ours, our own boats and our prizes;
 * any other ship, every vessel of her nation, struck or taken (a prize has her own people still aboard).
 */
function friendsOf(world: World, v: Vessel, target: string): Vessel[] {
  const taken = (x: Vessel) => world.convoy?.vessels.find((c) => c.id === x.id)?.state === "taken";
  const mine = v === ours(world);
  return world.ships.filter((x) => x !== v && x.id !== target && (mine ? !!v.boats.boats[x.id] || taken(x) : nationOf(x) === nationOf(v)));
}

/**
 * The friend that lies in a gun's line of fire, or null: her hull, widened by the shot's spread at her
 * range and FRIEND_MARGIN, covers the line from the gun's port to the target, between the gun and
 * CARRIES_ON beyond the target.
 */
export function fouledBy(world: World, v: Vessel, g: GunSpec, target: Pt & { id: string }, skill: number = gunSkill(v)): Vessel | null {
  const from = portAt(v, g), dx = target.x - from.x, dy = target.y - from.y, length = Maths.hypot(dx, dy);
  if (length <= 0) return null;
  const ux = dx / length, uy = dy / length, spread = Maths.tan((shotSpread(skill).line * SPREADS * Math.PI) / 180);
  for (const f of friendsOf(world, v, target.id)) {
    const rx = f.ship.x - from.x, ry = f.ship.y - from.y, along = rx * ux + ry * uy;
    if (along <= 0 || along > length + CARRIES_ON) continue;
    const h = (f.ship.heading * Math.PI) / 180, sin = Math.abs(Maths.sin(h) * uy - Maths.cos(h) * ux);
    const half = (f.cls.hull.lwl / 2) * sin + (f.cls.hull.beam / 2) * Math.sqrt(1 - sin * sin);
    if (Math.abs(rx * uy - ry * ux) - half < along * spread + FRIEND_MARGIN) return f;
  }
  return null;
}

/** A warning shot is laid this far ahead of her bow, along her course (the-convoy-and-the-summons.md, 3). */
export const WARNING_AHEAD = CABLE;
/** Not at quarters, one long gun's crew casts it loose, runs it out and lays it in this long (s; ESTIMATE). */
export const WARNING_PREP = 120;
/** At quarters, a loaded gun not run out is run out and laid in this long (s; ESTIMATE). */
export const WARNING_AT_QUARTERS = 30;
/** The shot's speed over the range, for the lead on her way (m/s; a round shot's mean over a few cables). */
const LEAD_SPEED = 350;

export type WarningAnswer = { ok: true; gun: string; seconds: number } | { ok: false; why: "no target" | "none bear" | "long guns only" | "none loaded" };

/** The point a warning shot is laid on: a cable ahead of her, where she will be as it lands. */
function warningPoint(her: Vessel, from: Pt, before: number = WARNING_AHEAD): Pt {
  const h = (her.ship.heading * Math.PI) / 180, flight = rangeTo(from, her.ship) / LEAD_SPEED, ahead = before + her.ship.u * flight;
  return { x: her.ship.x + Maths.sin(h) * ahead, y: her.ship.y + Maths.cos(h) * ahead };
}

/** The nearest a warning shot is laid ahead of her stem (m; ESTIMATE): clear of her, and no nearer (T83, item 4). */
export const WARNING_CLEAR = 20;

/**
 * Where a gun lays a warning shot: a cable ahead of her, or as much nearer as it takes for the gun to bear, down to
 * WARNING_CLEAR ahead of her stem (T83, item 4: on our beam at half a cable no gun bore a cable ahead of her). Null
 * if it bears on none of them.
 */
function warningAim(v: Vessel, g: GunSpec, her: Vessel): Pt | null {
  const from = portAt(v, g), nearest = her.cls.hull.lwl / 2 + WARNING_CLEAR;
  for (let ahead = WARNING_AHEAD; ahead > nearest; ahead -= 10) {
    const pt = warningPoint(her, from, ahead);
    if (bears(v, g, pt)) return pt;
  }
  const pt = warningPoint(her, from, nearest);
  return bears(v, g, pt) ? pt : null;
}

/**
 * Fire one gun a cable ahead of a vessel, to bring her to (the-convoy-and-the-summons.md, 3): the
 * first lieutenant chooses a loaded gun whose training covers the point, a long gun before a carronade,
 * the foremost first. Not at quarters, only a long gun, cast loose by its crew in WARNING_PREP. The gun
 * fires at the next moment in the roll once ready (`stepFiring`).
 */
export function fireWarningShot(world: World, target: string, v: Vessel = ours(world)): WarningAnswer {
  const her = world.ships.find((x) => x.id === target);
  if (!her || her === v) return { ok: false, why: "no target" };
  const st = ensureGuns(v), quarters = atQuarters(world, v);
  st.warnedLast = her.id;
  const bearing = (v.cls.armament ?? []).filter((g) => warningAim(v, g, her));
  if (!bearing.length) return { ok: false, why: "none bear" };
  const allowed = bearing.filter((g) => quarters || !GUN_KINDS[g.kind]!.carronade);
  if (!allowed.length) return { ok: false, why: "long guns only" };
  const loaded = allowed.filter((g) => !!st.state[g.id]?.loaded);
  if (!loaded.length) return { ok: false, why: "none loaded" };
  const g = [...loaded].sort((a, b) => Number(GUN_KINDS[a.kind]!.carronade) - Number(GUN_KINDS[b.kind]!.carronade) || b.x - a.x)[0]!;
  const out = st.state[g.id]!.stage === "run-out";
  const seconds = out ? 0 : quarters ? WARNING_AT_QUARTERS : WARNING_PREP;
  st.warning = { gun: g.id, target: her.id, at: world.t + seconds };
  return { ok: true, gun: g.id, seconds };
}

/** How long a warning shot ordered waits for its gun to bear before it is given up (s). */
const WARNING_WAITS = 120;

/** The warning shot ordered, fired once its gun is ready and bears, at the moment in the roll; given up if it will not bear. */
function stepWarning(world: World, v: Vessel, st: GunsState, skill: number, record: (side: GunSide, shots: Shot[], broadside: boolean) => void, events: GameEvent[]): void {
  const w = st.warning;
  if (!w || world.t + 1e-9 < w.at) return;
  const her = world.ships.find((x) => x.id === w.target), g = (v.cls.armament ?? []).find((x) => x.id === w.gun);
  if (!her || !g || !st.state[g.id]?.loaded) { st.warning = null; return; }
  const pt = warningAim(v, g, her);
  if (!pt) {
    if (world.t - w.at > WARNING_WAITS) {
      st.warning = null;
      events.push({ t: world.t, type: "WarningNoLongerBears", significance: 1, data: { vessel: her.id, name: her.ship.name } });
    }
    return;
  }
  const window = windowIn(world, v, g.side, "hull");
  if (window === null) return;
  st.warning = null;
  st.warned = { gun: g.id, target: her.id, t: world.t };
  record(g.side, [fire(world, v, st, g, { ...pt, id: her.id }, window, firingLag(skill) * rngOf(world, v).normal())], false);
}

/** One step aboard a ship: each gun that should fire now, fires. */
export function stepFiring(world: World, v: Vessel = ours(world)): GameEvent[] {
  const st = v.guns;
  if (!st) return [];
  const t = world.t, rng = rngOf(world, v);
  if (st.shots) st.shots = st.shots.filter((x) => t - x.t < SHOT_MEMORY);
  const skill = gunSkill(v);
  const events: GameEvent[] = watchFalls(world, v, st, skill);
  if (!atQuarters(world, v)) { st.fire = null; st.broadside = null; st.broadsideWhenOut = null; delete st.free; }
  if (st.broadsideWhenOut && allOut(st, v, st.broadsideWhenOut, t)) { st.broadside = st.broadsideWhenOut; st.broadsideWhenOut = null; }
  if (!st.fire && !st.broadside && !st.warning) return events;
  const arm = v.cls.armament ?? [];
  const record = (side: GunSide, shots: Shot[], broadside: boolean) => {
    if (!shots.length) return;
    st.shots = [...(st.shots ?? []), ...shots];
    st.lastFired = t;
    // Short or over by the heel: laid at the carriage's limit although on an even keel the gun would have
    // borne (what it wanted lies within the carriage's travel); a ship beyond reach, or close under the
    // guns, is no fault of the heel.
    const byHeel = (how: "short" | "over") => shots.filter((x) => x.laid === how && (how === "short" ? x.wanted <= x.carriage : x.wanted >= x.carriage)).length;
    events.push({ t, type: "ShotsFired", significance: 1, data: { side, broadside, guns: shots.length, short: byHeel("short"), over: byHeel("over"), shots } });
  };
  stepWarning(world, v, st, skill, record, events);
  if (!st.fire && !st.broadside) return events;
  for (const side of ["starboard", "larboard"] as const) {
    // Firing by broadsides (T107): the side holds till its broadside is ready (told after, tellReady).
    const held = st.fire === "by-broadside" && st.broadside !== side;
    if (held && !broadsideReady(st, v, side, t)) continue;
    if (st.broadside !== side && st.fire !== "as-they-bear" && !held) continue;
    // A broadside is at the guns' target; as they bear, on any enemy, at the nearest that bears on this side.
    const target = st.broadside === side ? gunTarget(world, v) : sideTarget(world, v, side);
    if (!target) continue;
    const window = windowIn(world, v, side, aimFor(st, shotIn(st, arm.filter((g) => g.side === side && !st.state[g.id]!.chase))));
    if (window === null) continue;
    const range = rangeTo(v.ship, target);
    const able = arm.filter((g) => g.side === side && !st.state[g.id]!.chase && ready(st, g, t) && bears(v, g, target) && (st.broadside === side || inRangeFor(st, g, range)));
    // A held broadside fires together once most of it bears within range (T107).
    if (held && able.length < BROADSIDE_SHARE * workingGuns(st, v, side, t).length) continue;
    // A gun with a friend in its line holds its fire (the-convoy-and-the-summons.md, 7); ours, the first lieutenant says so once.
    const fouls = able.map((g) => fouledBy(world, v, g, target, skill));
    const guns = able.filter((_, i) => !fouls[i]);
    const friend = fouls.find((f) => f);
    if (friend && !guns.length && st.holding !== friend.id) {
      st.holding = friend.id;
      events.push({ t, type: "GunsHolding", significance: 2, data: { vessel: friend.id, name: friend.ship.name } });
    } else if (guns.length && st.holding) {
      st.holding = null;
      events.push({ t, type: "GunsClear", significance: 1, data: {} });
    }
    if (!guns.length) continue;
    if (st.broadside === side || held) {
      const lag = firingLag(skill) * rng.normal(); // one moment for them all
      const id = (st.salvoCount = (st.salvoCount ?? 0) + 1);
      const shots = guns.map((g) => fire(world, v, st, g, target, window, lag, id));
      const salvo: Salvo = { id, side, target: target.id, notional: shots.some((x) => x.blank), t, decks: {} };
      for (const [i, g] of guns.entries()) (salvo.decks[deckOf(g)] ??= { guns: [], falls: [] }).guns.push({ id: g.id, ok: shots[i]!.laid === null });
      st.salvos = [...(st.salvos ?? []), salvo];
      record(side, shots, true);
      delete st.readyTold?.[side];
      delete st.bearsTold?.[side];
      if (!held) st.broadside = null;
    } else {
      record(side, guns.map((g) => fire(world, v, st, g, target, window, firingLag(skill) * rng.normal())), false);
    }
  }
  tellReady(world, v, st, t, events);
  // The chase guns fire at will only, each port at its moment in the pitch (chasers.md, model 5).
  const target = gunTarget(world, v);
  if (target && (st.fire === "as-they-bear" || st.fire === "chasers")) {
    const range = rangeTo(v.ship, target);
    for (const port of ["bow", "stern"] as const) {
      if (st.fire === "chasers" && st.chasePort && st.chasePort !== port) continue;
      const able = arm.filter((g) => st.state[g.id]!.chase === port && ready(st, g, t) && bears(v, g, target) && inRangeFor(st, g, range) && !chaseHindered(world, v, g, port));
      if (!able.length) continue;
      const window = pitchWindowIn(world, v, port, aimFor(st, shotIn(st, able)));
      if (window === null) continue;
      const guns = able.filter((g) => !fouledBy(world, v, g, target, skill));
      for (const g of guns) {
        const shot = fire(world, v, st, g, target, window, firingLag(skill) * rng.normal());
        record(g.side, [shot], false);
      }
    }
  }
  return events;
}
