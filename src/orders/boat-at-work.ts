/**
 * The jolly boat and the launch at their work, as vessels (docs/design/our-boats.md; the user, 2026-12-30: "we need to develop the system for seeing the jolly boat as an object in the world").
 *
 * What she is about is kept by the work: `Shuttle` (ferry.ts) for the soldiers, `Guide` (channel-lead.ts) for the light at the bar. They decide where she is to go, and call here to have
 * her go there. She is pulled there by her officer (`commandAtWork`, called in the world's step like any boat's officer), and the wind and the stream move her as they do the cutter.
 * Where she has come to is read from the vessel (`placeAtWork`).
 *
 * At the ship's side she is held where she lies (`side`), as a boat on the boat rope is: there is one place on the rope, and it is the cutter's, so she lies on the other side. At
 * the sand she is held by her people with her bow to it (`sand`).
 *
 * The launch goes for the soldiers in the same way (T289), with a place of her own at the side, forward of the jolly boat's.
 */
import * as Maths from "../core/maths.ts";
import { norm180 } from "../core/angles.ts";
import { bearingTo } from "../core/relative.ts";
import type { Pt } from "../core/shapes.ts";
import { KNOT, toKnots } from "../core/units.ts";
import { streamAt } from "../coast/streams.ts";
import { groundVelocity } from "../sailing/apparent.ts";
import { bodyToWorld, worldToBody } from "../ship/outline.ts";
import { ABOUT, boatOfficerOf, HEAVE, HEAVE_SPEED, hooksOnAt, pull, pullOff, ridingToAnchor, SIDE_CLEAR, waterBetween, type BoatOfficer } from "./boat-officer.ts";
import { castOff, firstFree, FORWARD, hauledFrom, leeOf, manyBerths, ropeOf, ropesOf } from "./berths.ts";
import { ALONGSIDE_GAP, boatVessel, HAUL_IN, putInWater } from "./boats.ts";
import { roundVessels } from "./clear-way.ts";
import { row } from "./oars.ts";
import { DT, ours, removeVessel, type Vessel, type World } from "./world.ts";

export const JOLLY = "jolly-boat", LAUNCH = "launch";
/** The boats that go to their work from a place of their own at the side, and not from the boat rope. */
export const AT_WORK: readonly string[] = [JOLLY, LAUNCH];

/** How she is at her work (`BoatOfficer.work`). */
export interface AtWork {
  /** At the ship's side, in the ship's axes (m, x forward and y to starboard); being hauled to `to`, by way of `via` from under the stern. */
  side?: { x: number; y: number; to?: Pt; via?: Pt; then?: Pt[] };
  /** Held at the sand: where, and which way her head is to lie. */
  sand?: { x: number; y: number; heading: number };
  /** Pulling for this point, with so far to go (m). */
  aim?: Pt;
  off?: number;
  /** Keeping her place there against the stream, and not going past it; or only taking the way off her as she comes to it, for the sand. */
  how?: "keeps" | "eases";
  /** She has come to the place she keeps. */
  on?: true;
  /** Shoved off the sand here, she is backed till she has room to be turned. */
  backs?: Pt;
  /** Coming home to the ship's side; and up with her, the side she has chosen (1 starboard), which she keeps to while the ship yaws at her anchor. */
  home?: true;
  hand?: 1 | -1;
  /** The men in her beside her crew. */
  load?: number;
  /** Lying on her oars just now: nothing to pull for. */
  easy?: true;
}

/** Her stern davits, from which she comes to the side by way of the quarter (m astern of the ship's stern). */
const UNDER_STERN = 4;
/** Under way in a ship's company she comes up on her quarter so far out from the side (m), and takes her speed from how far she has to go. ESTIMATES. */
const COMES_UP_OUT = 9, AHEAD_OF_HER = 30, CLOSES = 0.05;
/** To a ship going faster than this (m/s) she comes up so; slower, she pulls to her as to one that lies still: kept to her pace at half a knot she was ten minutes and more about it. */
const FOLLOWS = 0.7;
/** Passing round the stern of a ship at anchor, so far off it (m). */
const ROUND_STERN = 40;
/** A ship that will not take her line yet: she lies so far out on her quarter (m). */
const STANDS_BY = 50;
/** She has come to a place within this (m), and is off it again at twice as much. */
export const THERE = 6;
/** Set at less than this (m/s) she lies on her oars, and pulls back to her place now and then. A boat not pulled is blown at so much of the wind's speed. ESTIMATES. */
const SLACK = 0.1, BLOWN = 0.04;
/** Backed off the sand so far (m) before she is turned, a boat's length and a half; and so fast (m/s). ESTIMATES. */
const BACKS_OFF = 11, BACKS_AT = 0.8;
/** Her head is brought round to the sand by hand so fast (deg/s). */
const SLEWS = 6;

const workOf = (v: Vessel | null | undefined): AtWork | null => { const o = boatOfficerOf(v); return o?.duty === "at-work" ? o.work! : null; };

/** The boat, if she is in the water at her work. */
export function afloatAtWork(world: World, id: string): Vessel | null {
  const v = boatVessel(world, id);
  return workOf(v) ? v : null;
}
export const jollyAfloat = (world: World): Vessel | null => afloatAtWork(world, JOLLY);
/** Those of our boats at their work, but for one. */
const others = (world: World, but?: string): Vessel[] => AT_WORK.flatMap((id) => (id === but ? [] : afloatAtWork(world, id) ?? []));
/** She lies held at the ship's side, manned or being emptied: no other vessel in sight, and nothing for the ship to run into. */
export const heldAtSide = (v: Vessel | null | undefined): boolean => !!workOf(v)?.side;
/** A boat lies at the ship's side: on the boat rope, or held there at her work. */
export const besideHer = (ship: Vessel, v: Vessel): boolean => !!ropeOf(ship, v.id) || heldAtSide(v);
/** Whether she is pulled just now, or lies still. */
export const pulledAtWork = (o: BoatOfficer): boolean => !!o.work && !o.work.side && !o.work.sand && !o.work.easy;

const newOfficer = (world: World, clear: boolean, work: AtWork, muffled: boolean): BoatOfficer => ({
  kind: "boat", duty: "at-work", since: world.t, course: [], leg: 0, plan: "bare poles", clear, sheer: 0, standingOff: false, runIn: false, say: [], oars: true, work, ...(muffled ? { muffled: true } : {}),
});

/**
 * Her place at the side: on the side away from the boat rope, or with the other boat at her work, for the rope's side to be free for the cutter; with nobody there, the lee side of a ship at sea, and
 * the weather side of one at anchor, whose lee is the cutter's.
 */
function berthOf(world: World, boat: Vessel, chosen?: 1 | -1): Pt {
  const me = ours(world), lee = leeOf(world), own = boat.id === LAUNCH ? FORWARD : 0;
  if (manyBerths(world)) {
    const hand = chosen ?? (-lee as 1 | -1), other = -hand as 1 | -1, next = FORWARD - own;
    const at = firstFree(world, boat.id, boat.cls.hull.beam * (boat.drawn ?? 1), [[hand, own], [hand, next], [other, own], [other, next]]);
    if (at) return at;
  }
  const rope = ropesOf(me).find((r) => r.vessel !== boat.id);
  const with_ = others(world, boat.id).map((v) => { const w = workOf(v)!; return w.side ? Math.sign(w.side.to?.y ?? w.side.y) : w.hand ?? 0; }).find((h) => h !== 0);
  const hand = rope ? -Math.sign(rope.y) || 1 : with_ ?? chosen ?? lee;
  return { x: own, y: hand * (me.cls.hull.beam / 2 + (boat.cls.hull.beam * (boat.drawn ?? 1)) / 2 + ALONGSIDE_GAP) };
}

/** She is at the ship's side, wherever she lay before: hauled up from her painter, or where she lay on the boat rope, or come down from her davits; and her people are getting into her. */
export function manAtSide(world: World, muffled: boolean, id = JOLLY): Vessel {
  const me = ours(world), half = me.cls.hull.lwl / 2;
  let v = boatVessel(world, id);
  if (!v) {
    const davits = me.cls.boats?.find((b) => b.id === id)?.stowage === "stern-davit";
    v = putInWater(world, id, { vessel: id, x: davits ? -(half + UNDER_STERN) : 0, y: 0 });
    me.boats.boats[id]!.stage = "afloat";
  }
  if (workOf(v)?.side) return v;
  const rope = ropeOf(me, v.id), at = rope ? { x: rope.x, y: rope.y } : worldToBody(me.ship, v.ship), onRope = !!rope;
  if (onRope) castOff(me, v.id);
  // On the boat rope already she is manned where she lies; the launch is hauled forward out of the cutter's place.
  v.officer = newOfficer(world, false, { side: onRope && !rope!.to && (id !== LAUNCH || manyBerths(world)) ? at : hauledFrom(me, at, berthOf(world, v, onRope && at.y < 0 ? -1 : onRope ? 1 : undefined)) }, muffled);
  holdAtWork(world);
  return v;
}

/** She is away from the ship on her work, wherever she lies; put there, if the level or a test has it that she is. */
export function awayAtWork(world: World, at: Pt, muffled: boolean, id = JOLLY): Vessel {
  const had = afloatAtWork(world, id);
  if (had) return had;
  if (boatVessel(world, id)) removeVessel(world, id);
  const v = putInWater(world, id, { vessel: id, x: 0, y: 0 });
  ours(world).boats.boats[id]!.stage = "afloat";
  Object.assign(v.ship, { x: at.x, y: at.y, u: 0, v: 0, r: 0 });
  v.officer = newOfficer(world, true, {}, muffled);
  return v;
}

/** Shoved off from the side, or off the sand. */
function shovesOff(world: World, v: Vessel, w: AtWork): void {
  const me = ours(world).ship, o = boatOfficerOf(v)!;
  if (w.side) { o.clear = false; o.sheer = me.heading + (Math.sign(w.side.y) || 1) * (180 - 35); }
  if (w.sand) w.backs = { x: w.sand.x, y: w.sand.y };
  delete w.side; delete w.sand; delete w.easy;
}

/** She is to pull for this point: how far she has to go yet (m). `how`, what she does as she comes to it. */
export function pullFor(world: World, v: Vessel, to: Pt, how?: AtWork["how"]): number {
  const w = workOf(v)!, off = Maths.hypot(to.x - v.ship.x, to.y - v.ship.y);
  shovesOff(world, v, w);
  delete w.home; delete w.how; delete w.hand;
  w.aim = { x: to.x, y: to.y }; w.off = off;
  if (how) w.how = how;
  return off;
}

/** She is to come home to the ship's side: whether she lies there. */
export function pullHome(world: World, v: Vessel): boolean {
  const w = workOf(v)!;
  if (w.side) return !w.side.to;
  shovesOff(world, v, w);
  delete w.aim; delete w.how;
  w.home = true;
  return false;
}

/** Her people hold her where she has touched, her bow to the sand. */
export function holdAtSand(v: Vessel, heading: number): void {
  const w = workOf(v)!;
  if (w.sand) return;
  delete w.aim; delete w.home; delete w.how; delete w.backs;
  w.sand = { x: v.ship.x, y: v.ship.y, heading };
}

/** One step of her officer's, before she is stepped. */
export function commandAtWork(world: World, v: Vessel, o: BoatOfficer): void {
  const w = o.work!, me = ours(world);
  delete w.easy;
  if (w.side || w.sand) { Object.assign(v.ship, { u: 0, v: 0, r: 0 }); return; }
  if (!o.clear) {
    if (waterBetween(me, v) < SIDE_CLEAR) { pullOff(world, v, o, me); return; }
    o.clear = true;
  }
  if (w.backs) {
    if (Maths.hypot(v.ship.x - w.backs.x, v.ship.y - w.backs.y) < BACKS_OFF) { backWater(world, v); return; }
    delete w.backs;
  }
  if (w.home) { comeHome(world, v, o, w); return; }
  if (!w.aim) { layOnOars(v, w); return; }
  if (w.how === "keeps" && w.off! <= 2 * THERE) { keepPlace(world, v, o, w); return; }
  pull(world, v, o, roundVessels(world, v, w.aim, [], o) ?? w.aim, w.how ? w.off! : Infinity, true);
}

/** Shoved off, and all her oars backed: she goes astern with her head as it is. */
function backWater(world: World, v: Vessel): void {
  row(world, v, v.ship.heading, -BACKS_AT, boatOfficerOf(v)?.work?.load);
}

/** On her oars: the way she has dies off her. */
function layOnOars(v: Vessel, w: AtWork): void {
  w.easy = true;
  v.ship.u *= Maths.exp(-DT / 3); v.ship.v *= Maths.exp(-DT / 3); v.ship.r = 0;
}

/** At her place: her head up what sets her off it, stream and wind, and a stroke ahead or astern as it is wanted. She pulls back to it when she is twice as far off as she lets herself lie. */
function keepPlace(world: World, v: Vessel, o: BoatOfficer, w: AtWork): void {
  const c = streamAt(world, v.ship), at = w.aim!, off = w.off!;
  if (off <= THERE / 2) w.on = true; else if (off > THERE * 1.5) delete w.on;
  if (!w.on) { pull(world, v, o, at, off, true); return; }
  const a = ((world.wind.meanDir + 180) * Math.PI) / 180, blows = world.wind.meanSpeed * BLOWN, set = { x: c.east + blows * Maths.sin(a), y: c.north + blows * Maths.cos(a) }, runs = Maths.hypot(set.x, set.y);
  if (runs < SLACK) { layOnOars(v, w); return; }
  const up = { x: -set.x / runs, y: -set.y / runs }, behind = (at.x - v.ship.x) * up.x + (at.y - v.ship.y) * up.y;
  row(world, v, bearingTo(v.ship, { x: at.x + up.x * AHEAD_OF_HER, y: at.y + up.y * AHEAD_OF_HER }), Math.max(-BACKS_AT, -(c.east * up.x + c.north * up.y) + 2 * CLOSES * behind), w.load);
}

/** Pulls toward a point at so many metres a second through the water, or as near it as her people can. `pull` takes the speed from how far there is to go. */
const pullAt = (world: World, v: Vessel, o: BoatOfficer, to: Pt, speed: number): void => pull(world, v, o, to, Math.max(0, speed - 0.3) / CLOSES, false);

/** Whether the ship has little enough way on her for the boat to take a line. */
export const takesHerLine = (world: World): boolean => ridingToAnchor(ours(world)) || toKnots(Math.abs(ours(world).ship.u)) <= hooksOnAt(world) + ABOUT;

/** Home to the ship: round her stern to her own side if she must, up along it, and a line is thrown her. */
function comeHome(world: World, v: Vessel, o: BoatOfficer, w: AtWork): void {
  const me = ours(world), T = me.ship, half = me.cls.hull.lwl / 2, beam = me.cls.hull.beam / 2;
  const b = worldToBody(T, v.ship), up = Maths.hypot(b.x, b.y) < half + 2 * ROUND_STERN;
  // Up with her she takes the side she is on already, if the cutter has not that one.
  if (up && w.hand === undefined && Math.abs(b.y) > beam) w.hand = b.y > 0 ? 1 : -1;
  const place = berthOf(world, v, w.hand), hand = Math.sign(place.y), out = b.y * hand, off = Maths.hypot(b.x - place.x, b.y - place.y);
  const mine = groundVelocity(v.ship, streamAt(world, v.ship)), hers = groundVelocity(T, streamAt(world, T)), over = Maths.hypot(mine.east - hers.east, mine.north - hers.north);
  const takes = takesHerLine(world);
  if (takes && off < HEAVE && out > beam && over < HEAVE_SPEED) {
    delete w.home; delete w.hand;
    w.side = hauledFrom(me, b, place);
    return;
  }
  const to = (x: number, y: number) => bodyToWorld(T, x, y);
  // Her place on the ship's other side, she is not steered for it with the hull between (a newcomer's play, 2026-12-30: pinned against the weather quarter for
  // twenty-six minutes, the ship hove to and making half a knot): round the stern first, or the bow, as to a ship that lies still, and only then up along the side.
  const beside = out > beam;
  if (!ridingToAnchor(me) && T.u > FOLLOWS && Maths.hypot(b.x, b.y) < half + 80 && (beside || b.x < -half)) {
    // Under way: she takes the ship's course on her quarter or her bow, and lets herself be come up with, or pulls up.
    const along = !beside ? -(half + 10) : takes ? place.x : -half, wide = hand * (beam + (takes ? COMES_UP_OUT : STANDS_BY));
    pullAt(world, v, o, to(b.x + AHEAD_OF_HER, Math.abs(b.y - wide) > AHEAD_OF_HER / 2 ? b.y + (Math.sign(wide - b.y) * AHEAD_OF_HER) / 2 : wide), T.u + CLOSES * (along - b.x));
    return;
  }
  const far = !up;
  const aim = far ? place : !takes ? { x: -half, y: hand * STANDS_BY }
    : out > beam ? place
    : b.x < -half ? { x: -(half + 10), y: hand * (beam + 10) }
    : b.x > half ? { x: half + 10, y: hand * (beam + 10) }
    : { x: -(half + ROUND_STERN), y: b.y };
  const at = to(aim.x, aim.y);
  pull(world, v, o, far ? roundVessels(world, v, at, [me.id], o) ?? at : at, aim === place || !takes ? off : Infinity, ridingToAnchor(me));
}

/** After the ships have moved: she is where the ship's side or the sand holds her. */
export function holdAtWork(world: World): void {
  for (const v of others(world)) hold(world, v, workOf(v)!);
}
function hold(world: World, v: Vessel, w: AtWork): void {
  const me = ours(world), s = v.ship;
  if (w.side) {
    const side = w.side, goal = side.via ?? side.to;
    if (goal) {
      const dx = goal.x - side.x, dy = goal.y - side.y, d = Maths.hypot(dx, dy), step = HAUL_IN * DT;
      if (d > step) { side.x += (dx / d) * step; side.y += (dy / d) * step; }
      else { side.x = goal.x; side.y = goal.y; if (side.then?.length) { side.via = side.then.shift()!; if (!side.then.length) delete side.then; } else if (side.via) delete side.via; else delete side.to; }
    }
    const at = bodyToWorld(me.ship, side.x, side.y), yaw = norm180(me.ship.heading - s.heading);
    Object.assign(s, { x: at.x, y: at.y, heading: (s.heading + Math.sign(yaw) * Math.min(Math.abs(yaw), side.to ? 8 * DT : Infinity) + 360) % 360, u: me.ship.u, v: me.ship.v, r: me.ship.r, rudder: 0, rudderCmd: 0 });
  } else if (w.sand) {
    const yaw = norm180(w.sand.heading - s.heading);
    Object.assign(s, { x: w.sand.x, y: w.sand.y, heading: (s.heading + Math.sign(yaw) * Math.min(Math.abs(yaw), SLEWS * DT) + 360) % 360, u: 0, v: 0, r: 0, rudder: 0, rudderCmd: 0 });
  }
}

/** Her work done with nothing more wanted of her, the hands have her up to her davits. */
export function homeFromWork(world: World): void {
  if (!jollyAfloat(world)) return;
  removeVessel(world, JOLLY);
  ours(world).boats.boats[JOLLY]!.stage = "stowed";
}
