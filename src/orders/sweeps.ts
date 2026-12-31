/**
 * Sweeps (docs/design/sweeps.md; the research, docs/references/sweeps.md): the long oars of a brig-sloop, a gun-brig or
 * a lugger, worked through ports low in her side, to move her and turn her in a calm.
 *
 * - Her class's `sweeps` gives how many, the men to each, the time to get them out and lay them in, and her speed in a
 *   flat calm with every sweep manned. The push at rest is the hull's resistance at that speed, so a flat calm brings
 *   her to it; with half the sweeps manned, half the push, and the speed by the square root: about 0.7.
 * - The push is a pull (pulls.ts) along her keel. Above her calm speed it falls away, to nothing at SWEEP_STROKE_KN: a
 *   blade pushes only while it moves aft faster than she moves ahead, so the sweeps help in a light air and not once
 *   the sails draw (the Wizard's chase). It falls in a sea, from full at SEA_FULL to nothing at SEA_NONE.
 * - With the helm wanting her on another heading (a course, or the wind at an angle), the sweeps turn her: the men on one side pull and the other back,
 *   a couple about her centre (the Entreprenante "getting round" by her starboard sweeps).
 * - The men are a work party, "sweeps" (parties.ts): the watch, or at quarters the hands to spare and then the gun
 *   crews, aftmost first. Laid in, they go back when the sweeps are in.
 * - After FATIGUE_AFTER at the sweeps the push falls by SWEEP_FATIGUE (the user, 2026-12-18; the Brevdrageren's crew
 *   "nearly exhausted by their labour at the guns and at the sweeps"). Fresh men (relieving), or REST_SECONDS with the
 *   sweeps laid in, end it. A gun crew with men back from the sweeps loads TIRED_LOADING slower for TIRED_FOR.
 *
 * - A ball striking her side above the water while they are out may break one (SWEEP_BREAK, sweeps.md S5; the Seagull,
 *   the Milbrook): it pulls no more, and its men go back. With every sweep gone she neither moves nor turns in a calm.
 *
 * - Under her sweeps alone (`underSweeps`) our own ship is rowed and not sailed (T271): a course is a turn by the sweeps
 *   where she lies, one side pulling and the other backing, never a tack or a wear; a distance is made and she stops
 *   there (`runToStop`); hove to, or told to stop, the men back water till the way is off her and lie on their oars
 *   (`lying`). Backing they push BACK_SHARE of what they pull ahead, and the blades held in the water are a drag of
 *   their own (HELD_DRAG).
 * - They may be made ready beforehand ("ready the sweeps", `readySweeps`; `v.sweepsReady`): READY_SHARE of the work of
 *   getting them out.
 *
 * `v.sweeps` is absent until her sweeps are first ordered out, so a game with none is unchanged.
 */
import * as Maths from "../core/maths.ts";
import { norm180 } from "../core/angles.ts";
import { desiredHeading } from "../crew/helmsman.ts";
import { KNOT, NAUTICAL_MILE } from "../core/units.ts";
import { countWords, knotsWords, numberWords } from "../core/words.ts";
import { isSet } from "../ship/ship.ts";
import { drawParty, drawSurplus, gunsLeftWords, partyMen, partyOf, type Filled, type Party } from "./parties.ts";
import { addPull } from "./pulls.ts";
import { BECALMED } from "../weather/beaufort.ts";
import { atQuarters } from "./quarters.ts";
import { waterTurning } from "./pilotage.ts";
import type { GameEvent, OrderSpec, SweepsWork } from "./types.ts";
import { DT, envOf, isOurs, ours, type Vessel, type World } from "./world.ts";

/** At this speed through the water (kn) a sweep's blade no longer pushes her. ESTIMATE (sweeps.md). */
export const SWEEP_STROKE_KN = 4;
/** The share of the push lost when the men tire (the user, 2026-12-18: one figure for the party; ESTIMATE). */
export const SWEEP_FATIGUE = 0.25;
/** The men tire after this long at the sweeps (s). */
export const FATIGUE_AFTER = 3600;
/** A spell this long with the sweeps laid in rests them (s). */
export const REST_SECONDS = 900;
/** A gun crew with men back from the sweeps takes this much longer to load (ESTIMATE)... */
export const TIRED_LOADING = 1.1;
/** ...for this long after they leave the sweeps (s). */
export const TIRED_FOR = 1800;
/** The sea (m) in which the push is full, and in which it is gone. ESTIMATES. */
const SEA_FULL = 0.5;
export const SEA_NONE = 1.5;
/** The heading's error (deg) at which every sweep is given to turning her. */
const TURN_FULL = 20;
/**
 * The couple turning her, for a given push, as a share of the push times her length: calibrated so that the Albatross
 * turns 90 degrees in about three minutes in a flat calm (sweeps.md, S2).
 */
const TURN_ARM = 0.3;
/**
 * The chance that a ball striking her side above the water, with every sweep out, breaks one (ESTIMATE, sweeps.md S5): a
 * loom of a few inches every four feet or so along the waist, about half her length, so a ball passing outboard of the
 * row-ports meets one about one time in four there, one in eight over her whole side. Fewer out, fewer to break.
 */
export const SWEEP_BREAK = 0.12;

/**
 * The share of the time to get them out that is preparation: the lashings cast off, the ports opened, the sweeps laid
 * fore and aft by their ports, the men told off to each. What is left is to run them out and take the stroke. ESTIMATE
 * (T271: no source times the parts; most of it, for sixteen long sweeps are got up and laid along her before any is run out).
 */
export const READY_SHARE = 0.75;
/** Backing water, the men push this share of what they pull ahead: they shove at the loom and cannot throw their weight back on it. ESTIMATE. */
export const BACK_SHARE = 0.6;
/** A sweep's blade held square in the water as she goes past it: N for each (m/s)² of her way. ESTIMATE: a third of a square metre of blade, drag 1.2. */
export const HELD_DRAG = 200;
/** Under this way (m/s) she is stopped, as near as the men can tell: a fifth of a knot. */
export const STOPPED = 0.1;
/** Turned with more way on her than this (m/s), the way is taken off as she turns: one side backs, and the other holds water and does not pull. ESTIMATE. */
const WAY_IN_A_TURN = 0.2;
/** The couple then, as a share of what it is with one side pulling and the other backing: the backing side's alone. ESTIMATE. */
const ONE_SIDE = BACK_SHARE / (1 + BACK_SHARE);

/** With her sweeps out and this much way (kn) in a breeze, the sails are doing the work: they are laid in. */
export const SAILS_DRAWING_KN = 3;

/** Her sweeps, once ordered out. */
export interface SweepsAt {
  manned: "all" | "half";
  /** When they are out and pulling (s), or were. */
  ready: number;
  /** Laid in, or being laid in: when they are in (s). */
  laidIn?: number;
  /** When the men at them came fresh (s). */
  fresh: number;
  /** The speed (kn) the captain wants of them, when it is less than all they can give: they pull no harder than that wants. */
  pace?: number;
  /** They hold her where she is, backing water till the way is off her and then lying on their oars, her head kept to the helm's course: till a course, a distance or a speed is ordered of them. */
  lying?: true;
  /** Got out to turn her to this heading that her guns may bear, and to be laid in when she is round (field-broadside.ts). */
  forGuns?: number;
  /** Turned this way round (1 to starboard) whichever is shorter, for the room there is on that side (`turnSide`); till her head is within a right angle of it. */
  side?: 1 | -1;
  /** A distance ordered of them (`runToStop`): she is near enough its end that they back water, and should stop with so far run (m). */
  backing?: number;
  /** "Sweeps out and manned" told. */
  told?: true;
  /** Gun crews with men back from the sweeps, and until when they load slower. */
  tired?: Record<string, number>;
  /** What the last order to the sweeps was answered with: said again when it was an officer's offer taken (the agent's UAT, 2026-12-19). */
  said?: { master: string; lieutenant?: string };
  /** Sweeps shot away (S5), and how many of them the first lieutenant has told. */
  broken?: number;
  toldBroken?: number;
}

/** Her sweeps being made ready, or ready, and not yet ordered out (T271): when they were begun and when they are ready (s). */
export interface SweepsReady { from: number; at: number; told?: true }

export const PARTY = "sweeps";

const manShare = (manned: SweepsAt["manned"]) => (manned === "half" ? 0.5 : 1);

/** How many sweeps she pulls, all or half manned, with those shot away gone. */
export function sweepsWorking(v: Vessel, manned: SweepsAt["manned"] = v.sweeps?.manned ?? "all"): number {
  const s = v.cls.sweeps;
  return s ? Math.max(0, Math.min(Math.round(s.count * manShare(manned)), s.count - (v.sweeps?.broken ?? 0))) : 0;
}

/** The men her sweeps need, all or half manned. */
export function sweepsMen(v: Vessel, manned: SweepsAt["manned"] = "all"): number {
  const s = v.cls.sweeps;
  return s ? sweepsWorking(v, manned) * s.menEach : 0;
}

/** Her sweeps are out, or going out, and not being laid in. */
export const sweepsOut = (v: Vessel): boolean => !!v.sweeps && v.sweeps.laidIn === undefined;

/**
 * At an anchor under bare poles with her sweeps manned, a course ordered turns her head and holds it there, and does not sail
 * her (the-pilots-channel.md; the user, 2026-12-26: "using the sweeps to turn the ship facing out").
 */
export const turnsAtAnchor = (v: Vessel, spec: OrderSpec | undefined): boolean =>
  !!v.crew.moored && sweepsOut(v) && spec?.kind === "steer" && spec.distanceNm === undefined && !spec.seaward && !(v.anchors ?? []).some((a) => a.work?.kind === "slip");

/** She is rowed and not sailed: her sweeps out or going out, and no sail set but what is being taken in. A speed ordered is then the men's stroke. */
export const underSweeps = (v: Vessel): boolean =>
  sweepsOut(v) && !v.crew.moored && ((v.sailOrder?.spec.kind === "make-sail" && v.sailOrder.spec.preset === "bare poles") || !Object.values(v.ship.sails).some(isSet));

/** The sweeps hold her still, or will when they are out: hove to, or told to stop, or the distance ordered of them made. */
export const lyingOnOars = (v: Vessel): boolean => v.crew.manoeuvre?.kind === "heave-to" || !!v.sweeps?.lying;

/** The course and distance in hand that they are to make and stop at, in metres; null if there is none. */
export function runToStop(v: Vessel): number | null {
  const o = v.order?.spec;
  return o?.kind === "steer" && o.sweeps === "run" && o.distanceNm !== undefined && underSweeps(v) ? o.distanceNm * NAUTICAL_MILE : null;
}

/** What stops her with the men backing water: their push astern (N), and the blades' drag for each (m/s)² of her way. */
function backing(world: World, v: Vessel): { push: number; drag: number } {
  return { push: BACK_SHARE * sweepsPush(v, 0, world.sea.waveHeight, world.t), drag: HELD_DRAG * sweepsWorking(v) };
}

/** How far she runs on (m) from the way she has (m/s) once the men back water: her own resistance, the blades and the push together. */
export function carries(world: World, v: Vessel, u: number = v.ship.u): number {
  const b = backing(world, v), k = v.cls.hull.resistanceCoeff + b.drag, m = v.cls.hull.displacement * (1 + v.cls.hull.addedMassSurge);
  return u <= 0 || b.push <= 0 ? 0 : (m / (2 * k)) * Maths.log(1 + (k * u * u) / b.push);
}

/** With this long (s) before the sweeps are out, how far she runs on by the way she has (m), and carries after they back water. */
export function runsOn(world: World, v: Vessel): number {
  const wait = Math.max(0, v.sweeps!.ready - world.t), k = v.cls.hull.resistanceCoeff / (v.cls.hull.displacement * (1 + v.cls.hull.addedMassSurge)), u = Math.max(0, v.ship.u);
  const by = Maths.log(1 + k * u * wait) / k;
  return by + carries(world, v, u / (1 + k * u * wait));
}

/** Told to stop (or `lying` for what she is to do once her head is round): the men hold her where she lies. */
export function lieOnOars(v: Vessel): void {
  if (v.sweeps) { v.sweeps.lying = true; delete v.sweeps.backing; }
}

/** A course, a distance or a speed ordered of them: they give way. */
export function giveWayTogether(v: Vessel): void {
  if (v.sweeps) { delete v.sweeps.lying; delete v.sweeps.backing; delete v.sweeps.side; }
}

/** A turn of more than this (deg) is as long one way as the other: he takes her round through the wind's eye, where the wind takes her way off. */
const EITHER_WAY = 150;
/** Which way round for a turn of more than a right angle: the shorter, or through the wind; near ground, the other if that has not water enough and the other has more (`waterTurning`). */
export function turnSide(world: World, v: Vessel, heading: number): void {
  const err = norm180(heading - v.ship.heading), s = v.sweeps, by = Math.abs(err) > EITHER_WAY && world.wind.meanSpeed >= BECALMED ? norm180(envOf(world, v.ship).wind.dir - v.ship.heading) : err;
  if (!s || Math.abs(err) <= 90) return;
  const side = by < 0 ? -1 : 1;
  if (!world.coast) { s.side = side; return; }
  const room = waterTurning(world, v, side), other = waterTurning(world, v, -side as 1 | -1);
  s.side = room < 0 && other > room ? (-side as 1 | -1) : side;
}

/** What her sweeps will make her go (kn) in a flat calm, as they are manned, with the sea and the men as they are; the wind is not in it. */
export function sweepsKn(world: World, v: Vessel): number {
  const spec = v.cls.sweeps;
  if (!spec) return 0;
  const calm = spec.calmKn * KNOT;
  return spec.calmKn * Math.sqrt(sweepsPush(v, 0, world.sea.waveHeight, world.t) / (v.cls.hull.resistanceCoeff * calm * calm));
}

/** A speed ordered of the men at the sweeps: they pull for that and no more; all they have, if it is as much as they can give. */
export function setPace(world: World, v: Vessel, kn: number): void {
  const s = v.sweeps!;
  if (kn < sweepsKn(world, v) - 0.05) s.pace = kn; else delete s.pace;
}

const knotsSaid = (kn: number): string => knotsWords(Math.round(kn * 4) / 4);

/** The master's answer to a speed ordered under the sweeps: that it shall be so, or how much they can give. */
export function paceWords(world: World, v: Vessel, kn: number): string {
  const can = sweepsKn(world, v), now = v.ship.u / KNOT, when = world.t < v.sweeps!.ready ? " when they're out" : "";
  const down = now > Math.min(kn, can) + 0.5 ? ` She has ${knotsSaid(now)} on her yet, and will come down to it.` : "";
  if (Math.round(kn * 4) > Math.round(can * 4)) return `She'll make ${knotsSaid(can)} under the sweeps, sir, and no more${v.sweeps!.manned === "half" ? " with half of them manned" : ""}: they'll give her all of that${when}.${down}`;
  return `${knotsSaid(kn).replace(/^./, (c) => c.toUpperCase())} under the sweeps, aye aye, sir${when}.${down}`;
}

/** Her sweeps are pulling now. */
export const sweepsPulling = (world: World, v: Vessel): boolean => sweepsOut(v) && world.t >= v.sweeps!.ready;

/**
 * The push of her sweeps along her keel (N) at speed `u` (m/s) in a sea of `sea` m: with every sweep manned and the
 * men fresh, or as her sweeps stand at time `t` (how many manned, and whether the men are tired).
 */
export function sweepsPush(v: Vessel, u: number, sea: number, t?: number): number {
  const spec = v.cls.sweeps;
  if (!spec) return 0;
  const calm = spec.calmKn * KNOT, stroke = SWEEP_STROKE_KN * KNOT;
  const atRest = v.cls.hull.resistanceCoeff * calm * calm;
  const pace = u <= calm ? 1 : Math.max(0, (stroke - u) / (stroke - calm));
  const seaway = sea <= SEA_FULL ? 1 : Math.max(0, (SEA_NONE - sea) / (SEA_NONE - SEA_FULL));
  const s = t === undefined ? undefined : v.sweeps;
  const men = s ? sweepsWorking(v) / spec.count : 1;
  const tired = s && t! - s.fresh >= FATIGUE_AFTER ? 1 - SWEEP_FATIGUE : 1;
  return atRest * pace * seaway * men * tired;
}

/** Of the time to get her sweeps out (s), what is left to do now: all of it, or less for what has been made ready. */
export function outLeft(world: World, v: Vessel): number {
  const all = v.cls.sweeps?.outSeconds ?? 0, r = v.sweepsReady;
  return Math.round(all * (1 - (r ? READY_SHARE * Math.min(1, (world.t - r.from) / (r.at - r.from)) : 0)));
}

/**
 * "Ready the sweeps" (T271; the user, 2026-12-28), as a boat is cleared away: READY_SHARE of the work of getting them
 * out is done beforehand, and "out sweeps" then takes only what is left, wherever in it they are. The men told off to
 * them stay at their stations meanwhile and answer the word, so nothing is thinned by it, at quarters or not; and she
 * may have them ready while she sails, however fast. "Secure the sweeps" undoes it.
 */
export function readySweeps(world: World, v: Vessel): SweepsOrder | { ok: true; readying: number } {
  if (!v.cls.sweeps) return { ok: false, why: "none" };
  if (sweepsWorking(v, "all") === 0) return { ok: false, why: "broken" };
  if (sweepsOut(v)) return { ok: false, why: "out" };
  if (!v.sweepsReady) v.sweepsReady = { from: world.t, at: world.t + READY_SHARE * v.cls.sweeps.outSeconds };
  return { ok: true, readying: Math.max(0, v.sweepsReady.at - world.t) };
}

export type SweepsOrder =
  | { ok: true; men: number; from: "watch" | "guns" | "surplus"; silenced: number; filled?: Filled; guns?: number }
  | { ok: false; why: "none" | "out" | "in" | "fast" | "sea" | "no men" | "broken" | "sail" | "moored" };

/** Why her sweeps cannot be got out now, if they cannot. */
export function cannotSweep(world: World, v: Vessel): SweepsOrder | null {
  if (!v.cls.sweeps) return { ok: false, why: "none" };
  if (sweepsWorking(v, "all") === 0) return { ok: false, why: "broken" };
  if (v.ship.u > SWEEP_STROKE_KN * KNOT) return { ok: false, why: "fast" };
  if (world.sea.waveHeight >= SEA_NONE) return { ok: false, why: "sea" };
  return null;
}

/** Draw `men` to the party at the sweeps: the watch, or at quarters the hands to spare and then the after guns. */
function draw(world: World, v: Vessel, men: number): SweepsOrder {
  if (!atQuarters(world, v)) {
    drawParty(world, v, PARTY, men, "watch");
    return { ok: true, men, from: "watch", silenced: 0 };
  }
  const spare = drawSurplus(world, v, PARTY, men);
  if (spare >= men) return { ok: true, men, from: "surplus", silenced: 0 };
  // Whole crews, aftmost first (T131): the after guns' crews row, and each crew tires as one (sweeps.tired).
  const r = drawParty(world, v, PARTY, men - spare, "guns", undefined, { whole: true });
  if (!r.ok) return spare ? { ok: true, men: spare, from: "surplus", silenced: 0 } : { ok: false, why: "no men" };
  return { ok: true, men: spare + r.men, from: "guns", silenced: r.silenced, guns: r.men, ...(r.filled ? { filled: r.filled } : {}) };
}

/** Send `men` of the party at the sweeps back: the gun crews' first, then the hands to spare, then the watch. */
function shed(v: Vessel, men: number): void {
  const p = partyOf(v, PARTY);
  if (!p) return;
  const order = [...Object.keys(p.from).filter((k) => k !== "surplus" && k !== "watch"), "surplus", "watch"];
  for (const k of order) {
    const take = Math.min(men, p.from[k] ?? 0);
    if (take <= 0) continue;
    p.from[k]! -= take;
    if (!p.from[k]) delete p.from[k];
    men -= take;
    if (!men) break;
  }
}

/** The gun crews a party took men from: they load slower for a while once the men are back (S3b). */
function markTired(world: World, v: Vessel, p: Party | undefined): void {
  const s = v.sweeps;
  if (!s || !p) return;
  for (const k of Object.keys(p.from)) if (k !== "surplus" && k !== "watch") (s.tired ??= {})[k] = world.t + TIRED_FOR;
}

/** Let the party at the sweeps go: the men back to their stations. */
function release(world: World, v: Vessel): void {
  const p = partyOf(v, PARTY);
  markTired(world, v, p);
  if (p) p.from = {};
}

/**
 * "Out sweeps" (all, or "man half the sweeps"): the men drawn now, the sweeps pulling after her class's time to get them
 * out. Sweeps already out and manned otherwise: the men made up to all, or sent back to half.
 */
export function outSweeps(world: World, v: Vessel, manned: SweepsAt["manned"] = "all"): SweepsOrder {
  const no = cannotSweep(world, v);
  if (no) return no;
  const spec = v.cls.sweeps!, s = v.sweeps, t = world.t;
  if (s && sweepsOut(v)) {
    if (s.manned === manned) return { ok: false, why: "out" };
    const have = partyMen(partyOf(v, PARTY)), want = sweepsMen(v, manned);
    if (want < have) {
      shed(v, have - want);
      s.manned = manned;
      return { ok: true, men: want, from: atQuarters(world, v) ? "guns" : "watch", silenced: 0 };
    }
    const r = draw(world, v, want - have);
    if (!r.ok) return r;
    s.manned = manned;
    s.ready = Math.max(s.ready, t + spec.outSeconds / 2);
    return r;
  }
  // The men tire by their time at the sweeps: a spell laid in long enough rests them, a shorter one does not.
  const worked = s?.laidIn !== undefined && t - s.laidIn < REST_SECONDS ? s.laidIn - s.fresh : 0;
  if (s?.laidIn !== undefined && t < s.laidIn) release(world, v); // laying in still: the same men take them out again
  const r = draw(world, v, sweepsMen(v, manned));
  if (!r.ok) return r;
  v.sweeps = {
    manned, ready: t + outLeft(world, v), fresh: t - Math.max(0, worked), ...(s?.tired ? { tired: s.tired } : {}),
    ...(s?.broken ? { broken: s.broken, toldBroken: s.toldBroken ?? 0 } : {}),
  };
  delete v.sweepsReady;
  return r;
}

/** "In sweeps": laid in after her class's time; the men go back when they are in. */
export function inSweeps(world: World, v: Vessel): SweepsOrder | { ok: true; laying: true } | { ok: true; secured: true } {
  const s = v.sweeps;
  if (!sweepsOut(v) && v.sweepsReady) { delete v.sweepsReady; return { ok: true, secured: true }; }
  if (!s || !sweepsOut(v)) return { ok: false, why: "in" };
  s.laidIn = world.t + (world.t < s.ready ? (world.t - (s.ready - v.cls.sweeps!.outSeconds)) / 2 : v.cls.sweeps!.inSeconds);
  return { ok: true, laying: true };
}

/**
 * "Relieve the men at the sweeps": fresh men in their place, drawn while the tired are still there (so not the same
 * crews), then the tired sent back. Not at quarters the watch below comes up.
 */
export function relieveSweeps(world: World, v: Vessel): SweepsOrder {
  const s = v.sweeps;
  if (!s || !sweepsOut(v)) return { ok: false, why: "in" };
  const old = partyOf(v, PARTY)!;
  old.id = `${PARTY}:relieved`;
  const r = draw(world, v, sweepsMen(v, s.manned));
  markTired(world, v, old);
  v.parties!.splice(v.parties!.indexOf(old), 1);
  if (!r.ok) { old.id = PARTY; v.parties!.push(old); return r; }
  s.fresh = world.t;
  return r;
}

/** How much longer a gun crew takes to load (1: no longer): TIRED_LOADING while it has men back from the sweeps. */
export function tiredLoading(world: World, v: Vessel, crew: string): number {
  const until = v.sweeps?.tired?.[crew];
  return until !== undefined && world.t < until ? TIRED_LOADING : 1;
}

/**
 * A ball striking her side (rulings.ts): above the water, round or chain, with her sweeps out, it may break one. The
 * umpire's dice are drawn only while her sweeps are out, so a game with none is unchanged.
 */
export function sweepStruck(v: Vessel, rng: { chance(p: number, label?: string): boolean }, s: { face: string; z: number; multi: boolean }): boolean {
  if (!sweepsOut(v) || s.face !== "side" || s.z < 0 || s.multi) return false;
  const spec = v.cls.sweeps!, out = sweepsWorking(v);
  if (!out || !rng.chance((SWEEP_BREAK * out) / spec.count, "umpire.sweep")) return false;
  v.sweeps!.broken = (v.sweeps!.broken ?? 0) + 1;
  return true;
}

/**
 * Each step, after the pulls are cleared: the sweeps' push and turn on every ship with them pulling; sweeps laid in
 * done, the men back. Events for ours: out and manned, laid in.
 */
export function stepSweeps(world: World): GameEvent[] {
  const out: GameEvent[] = [];
  const me = ours(world);
  if (me.cls.sweeps && !!me.crew.rowed !== (underSweeps(me) && sweepsPulling(world, me))) { if (me.crew.rowed) delete me.crew.rowed; else me.crew.rowed = true; }
  for (const v of world.ships) {
    const made = v.sweepsReady;
    if (made && !made.told && world.t >= made.at) {
      made.told = true;
      if (v === me) out.push({ t: world.t, type: "SweepsReady", significance: 1, data: { role: "master", seconds: outLeft(world, v) } });
    }
    const s = v.sweeps;
    if (!s) continue;
    if (s.laidIn !== undefined) {
      if (world.t >= s.laidIn && partyMen(partyOf(v, PARTY)) > 0) {
        release(world, v);
        if (v === me) out.push({ t: world.t, type: "SweepsIn", significance: 1, data: { role: "master" } });
      }
      continue;
    }
    // Manned from the watch and the drum beaten since: at quarters the watch's men are at their guns, so the sweeps' men
    // are drawn again as at quarters, the hands to spare and then the after guns, and the first lieutenant says what it
    // costs (75's agent UAT: the guns kept every man).
    const p = partyOf(v, PARTY);
    if (p?.from.watch && atQuarters(world, v)) {
      const n = p.from.watch;
      delete p.from.watch;
      const r = draw(world, v, n);
      if (v === me) out.push({ t: world.t, type: "SweepsToQuarters", significance: 2, data: { ...r } });
    }
    // Sweeps shot away: their men go back, and the first lieutenant tells how many.
    const want = sweepsMen(v, s.manned), have = partyMen(partyOf(v, PARTY));
    if (have > want) shed(v, have - want);
    if ((s.broken ?? 0) > (s.toldBroken ?? 0)) {
      const n = s.broken! - (s.toldBroken ?? 0);
      s.toldBroken = s.broken;
      if (v === me) out.push({ t: world.t, type: "SweepsShotAway", significance: 2, data: { n, left: v.cls.sweeps!.count - s.broken! } });
    }
    if (world.t < s.ready) continue;
    if (!s.told) {
      s.told = true;
      if (v === me) out.push({ t: world.t, type: "SweepsOut", significance: 1, data: { role: "master", manned: s.manned, ...(underSweeps(v) && lyingOnOars(v) ? { lying: true } : {}) } });
    }
    // Lying on their oars the men rest, or tire no further.
    if (v === me && lyingOnOars(v) && Math.abs(v.ship.u) <= STOPPED) s.fresh += DT;
    pull(world, v);
  }
  return out;
}

/** The sweeps' push on her this step: ahead, or turning her toward the helm's heading; or, our own ship under them alone, astern to stop her. */
function pull(world: World, v: Vessel): void {
  const rowed = isOurs(world, v) && underSweeps(v), run = rowed ? runToStop(v) : null;
  // Hove to under sail, she is meant to lie still: the men lie on their oars.
  if (v.crew.manoeuvre?.kind === "heave-to" && !rowed) return;
  const ship = v.ship, push = sweepsPush(v, ship.u, world.sea.waveHeight, world.t);
  if (push <= 0 && !rowed) return;
  // The heading the helm's order calls for: a course, or the wind kept at an angle (a coded captain's routine steers by it).
  const err = norm180(desiredHeading(v.crew.helm.order, envOf(world, ship), ship.heading) - ship.heading), s = v.sweeps!;
  if (s.side && Math.abs(err) < 90) delete s.side;
  // Hove to, her head is let fall where it will: they only take the way off her.
  const turn = v.crew.manoeuvre?.kind === "heave-to" ? 0 : s.side ?? Math.max(-1, Math.min(1, err / TURN_FULL));
  const h = (ship.heading * Math.PI) / 180, ahead = { x: Maths.sin(h), y: Maths.cos(h) }, starboard = { x: Maths.cos(h), y: -Maths.sin(h) };
  // A speed ordered: they pull what holds her at it, harder while she is below it and not at all above.
  if (run !== null && !s.lying && s.backing === undefined && run - v.run <= carries(world, v)) s.backing = v.run + carries(world, v);
  const still = rowed && (lyingOnOars(v) || s.backing !== undefined);
  const slowing = rowed && Math.abs(turn) === 1 && ship.u > WAY_IN_A_TURN;
  if (rowed && ship.u > 0 && (still || slowing)) {
    // Backing water: all of them to take the way off her; in a turn, the one side. Eased as she comes to a stand.
    const b = backing(world, v), share = slowing ? 0.5 : 1 - Math.abs(turn), back = b.push * share * Math.min(1, ship.u / STOPPED) + b.drag * (slowing ? 1 : share) * ship.u * ship.u;
    addPull(ship, { from: "sweeps", fx: -back * ahead.x, fy: -back * ahead.y, x: 0, y: 0 });
  }
  const want = s.pace === undefined ? Infinity : s.pace * KNOT;
  const enough = want === Infinity ? push : Math.max(0, v.cls.hull.resistanceCoeff * want * want * (1 + 5 * (1 - ship.u / want)));
  // Holding her where she is against sternway, they pull just enough to stop it.
  const fwd = still ? (ship.u < 0 ? push * Math.min(1, -ship.u / STOPPED) * (1 - Math.abs(turn)) : 0) : Math.min(push, enough) * (1 - Math.abs(turn));
  if (fwd > 0) addPull(ship, { from: "sweeps", fx: fwd * ahead.x, fy: fwd * ahead.y, x: 0, y: 0 });
  if (turn) {
    // A couple: equal and opposite forces across her at bow and stern, no push either way, a moment of turn * push * TURN_ARM * L.
    const L = v.cls.hull.lwl, f = (turn * push * TURN_ARM * (slowing ? ONE_SIDE : 1) * L) / L;
    addPull(ship, { from: "sweeps", fx: f * starboard.x, fy: f * starboard.y, x: L / 2, y: 0 });
    addPull(ship, { from: "sweeps", fx: -f * starboard.x, fy: -f * starboard.y, x: -L / 2, y: 0 });
  }
}

const NUMBERS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const number = (n: number) => NUMBERS[n] ?? String(n);

/**
 * The answers to an order to the sweeps: the master's, and at quarters the first lieutenant's on what it costs the guns
 * (as for the pumps: the aftmost guns a side without crews).
 */
/** The first lieutenant on the sweeps' men drawn again at quarters (`SweepsToQuarters`). */
export function toQuartersWords(r: SweepsOrder): string {
  if (!r.ok) return "There's nobody left to man the sweeps at quarters, sir.";
  return sweepsWords("out", r).lieutenant ?? "The sweeps are manned, sir.";
}

export type SweepsState = "getting ready" | "ready" | "going out" | "pulling" | "laying in" | "in";
/** How her sweeps stand: null until first ordered out, or ready. One rule for the god view's frame and the captain's status. */
export function sweepsState(world: World, v: Vessel): SweepsState | null {
  const s = v.sweeps;
  if (v.sweepsReady && !sweepsOut(v)) return world.t >= v.sweepsReady.at ? "ready" : "getting ready";
  if (!s) return null;
  return s.laidIn !== undefined ? (world.t >= s.laidIn ? "in" : "laying in") : world.t >= s.ready ? "pulling" : "going out";
}

type SweepsDone = SweepsOrder | { ok: true; laying: true } | { ok: true; secured: true } | { ok: true; readying: number } | { ok: true; stopping: true };
export function sweepsWords(work: SweepsWork, r: SweepsDone, was: SweepsAt["manned"] | null = null): { master: string; lieutenant?: string } {
  if (!r.ok) {
    const why = {
      none: "She has no sweeps, sir.",
      out: work === "half" ? "Half the sweeps are manned already, sir." : "The sweeps are out and manned, sir, and the men doing all they can.",
      in: "The sweeps are in, sir.",
      fast: "She's going faster than we could pull her, sir.",
      sea: "We'll not pull her in this sea, sir.",
      "no men": "There's nobody left to man them, sir.",
      broken: "We've no sweeps left, sir.",
      sail: "She has sail on her, sir, and the sweeps won't hold her against it. (take in all sail; heave to)",
      moored: "She's at her anchor, sir, and going nowhere.",
    }[r.why];
    return { master: why };
  }
  if ("laying" in r) return { master: "In sweeps, aye aye, sir." };
  if ("secured" in r) return { master: "Secure the sweeps, aye aye, sir: they'll be lashed again." };
  if ("readying" in r) return { master: r.readying > 0 ? `Ready the sweeps, aye aye, sir. They'll be cast loose and laid along by their ports in ${minutesSaid(r.readying)}, and the men stay at their stations till they're wanted.` : "The sweeps are ready, sir. (out sweeps)" };
  if ("stopping" in r) return { master: "Hold water, aye aye, sir." };
  const fewer = work === "half" && was === "all";
  const master = work === "relieve" ? "Fresh hands to the sweeps, aye aye, sir."
    : work === "half" ? (fewer ? "Half the sweeps, aye aye, sir: the rest of the men back to their stations." : "Half the sweeps, aye aye, sir.")
    : was === "half" ? "All the sweeps, aye aye, sir." : "Out sweeps, aye aye, sir.";
  if (r.from === "watch" || fewer) return { master };
  if (r.from === "surplus") return { master, lieutenant: "The hands to spare are at the sweeps, sir: the guns are fully manned." };
  const left = gunsLeftWords({ men: r.guns ?? r.men, silenced: r.silenced, filled: r.filled }, true);
  return { master, lieutenant: `${work === "relieve" ? "Fresh men from the after guns' crews" : "The after guns' crews"} are at the sweeps, sir.${left}` };
}

/**
 * A coded captain's sweeps (S7), each look while he fights, after his routine has set the helm: becalmed, he gets them
 * out, and they sweep her wherever his routine steers (holding his range, onto our quarter, toward his convoy); the sails
 * drawing again, he lays them in; the men tiring, he relieves them. The same price as ours: the men come from the guns.
 */
export function captainSweeps(world: World, v: Vessel): void {
  if (!v.cls.sweeps) return;
  const calm = envOf(world, v.ship).wind.speed < BECALMED;
  if (!sweepsOut(v)) {
    if (calm && v.ship.u < SAILS_DRAWING_KN * KNOT) outSweeps(world, v);
    return;
  }
  if (!calm && v.ship.u > SAILS_DRAWING_KN * KNOT) { inSweeps(world, v); return; }
  if (world.t >= v.sweeps!.ready && world.t - v.sweeps!.fresh >= FATIGUE_AFTER) relieveSweeps(world, v);
}

/** The first lieutenant's words when sweeps are shot away: how many this time, or that none are left. */
export function shotAwayWords(n: number, left: number): string {
  return left <= 0 ? "We've no sweeps left, sir." : `They've shot away ${number(n)} of the sweeps, sir.`;
}

/** Carry out an order to the sweeps for her, and the answers. */
export function orderSweeps(world: World, v: Vessel, work: SweepsWork): { master: string; lieutenant?: string } {
  const was = sweepsOut(v) ? v.sweeps!.manned : null;
  const r: SweepsDone = work === "in" ? inSweeps(world, v) : work === "relieve" ? relieveSweeps(world, v) : work === "ready" ? readySweeps(world, v)
    : work === "stop" ? stopSweeps(v) : outSweeps(world, v, work === "half" ? "half" : "all");
  let said = !r.ok && r.why === "out" && world.t < v.sweeps!.ready ? { master: `The sweeps are going out, sir: ${minutesSaid(v.sweeps!.ready - world.t)} yet.` } : sweepsWords(work, r, was);
  if (r.ok && (work === "out" || work === "half") && !was) said = { ...said, master: `${said.master}${soonWords(world, v)}` };
  if (r.ok && work === "stop") said = { master: `${said.master}${stoppingWords(world, v)}` };
  if (v.sweeps) v.sweeps.said = said;
  return said;
}

/** "Hold water", "back water", "take the way off her": the men stop her and lie on their oars. */
function stopSweeps(v: Vessel): SweepsDone {
  if (!sweepsOut(v)) return { ok: false, why: v.cls.sweeps ? "in" : "none" };
  if (!underSweeps(v)) return { ok: false, why: v.crew.moored ? "moored" : "sail" };
  lieOnOars(v);
  return { ok: true, stopping: true };
}

/** What they will do when they are out, where it is not what he might think (T271): hove to, they lie on their oars. */
function soonWords(world: World, v: Vessel): string {
  if (!isOurs(world, v) || v.crew.moored) return "";
  const soon = ` They'll be out in ${minutesSaid(v.sweeps!.ready - world.t)}`;
  if (v.crew.manoeuvre?.kind !== "heave-to") return `${soon}.`;
  return `${soon}. We're hove to, so they'll stop her and lie on their oars till you give me a course or a distance.${underSweeps(v) ? "" : " (sweeps only takes the sail off her)"}`;
}

/** The way she has to lose, and how far it will carry her. */
function stoppingWords(world: World, v: Vessel): string {
  if (world.t < v.sweeps!.ready) return ` They'll take the way off her as soon as they're out, in ${minutesSaid(v.sweeps!.ready - world.t)}, and lie on their oars.`;
  if (v.ship.u <= 2 * STOPPED) return " She's stopped, and they'll lie on their oars.";
  return ` She'll carry her way ${yardsWords(carries(world, v))} yet, and then they'll lie on their oars.`;
}

/** A time to the half minute: "a minute and a half", "three minutes". */
export function minutesSaid(s: number): string {
  const h = Math.max(1, Math.round(s / 30)), m = Math.floor(h / 2), half = h % 2 === 1;
  if (h === 1) return "half a minute";
  if (m === 1) return half ? "a minute and a half" : "a minute";
  return half ? `${numberWords(m)} and a half minutes` : `${numberWords(m)} minutes`;
}

/** Yards by the ten, for a distance in metres: "forty yards". */
export const yardsWords = (m: number): string => `${countWords(Math.max(1, Math.round(m / 9.144)) * 10)} yards`;
