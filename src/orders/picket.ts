/**
 * The corvette that has run ahead of her fleet (docs/design/level-3-the-fight.md): what her captain does when he finds a King's brig between him and his
 * friends at daybreak, and what the frigate does that stands between him and them to pass his signals on.
 *
 * - **Running past** (`runsPast`): his business is to get back to his friends, with the brig after him if she likes. A ship that found an enemy was to make her
 *   signals and to draw him toward the fleet if he was the weaker, "should she expose herself to be taken" (Audibert Ramatuelle, *Cours élémentaire de
 *   tactique navale*, 1802, art. 121). He stands for them as near as the wind and the brig allow, gives up some of his course to pass her at a distance, and
 *   fires as his guns bear. He does not stop to fight.
 * - **Brought to action:** the brig close to him for some minutes, or his own rig cut up, and he fights her by the rules of any coded captain (captain.ts).
 *   Clear of her again, he goes on.
 * - **The signal:** the numbers hoisted, and guns with no ball, as that book has it for a ship too far off for her flags to be read (art. 120).
 * - **The frigate** stands toward where the corvette should be at daybreak. Guns heard, or the corvette seen, she makes all sail for them and repeats the signal
 *   (art. 119), and near enough she is a coded captain like another. She has her own place in the chain to go back to: after so long she gives it up.
 *
 * Nothing here is tuned to an outcome; each figure is an ESTIMATE where no source is named.
 */
import * as Maths from "../core/maths.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { bearingTo, rangeTo, type Pt } from "../core/relative.ts";
import { CABLE, KNOT, NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { createCaptain, type Captain, type Look } from "./captain.ts";
import { tableSpeed } from "./objectives.ts";
import { lightNow } from "./clarity.ts";
import { issueOrder } from "./orders.ts";
import { chaseSail, sailable, sailOrders, workGuns } from "./routines.ts";
import { sightOf } from "./sight.ts";
import { hasStruck } from "./strike.ts";
import { haulDown, hoistsFlying, makeHoist, type FlagId } from "./signals.ts";
import { watchPicket, type PicketWatch } from "./picket-watch.ts";
import type { PicketFleet } from "./picket-fleet.ts";
import { crippled } from "./windward-fight.ts";
import type { GameEvent } from "./types.ts";
import { ours, type Vessel, type World } from "./world.ts";

export interface Picket {
  /** The corvette, and the frigate that passes her signals on. */
  her: string;
  frigate: string;
  /** Where her friends lie from her (deg true). */
  to: number;
  mood: "running" | "fighting";
  since: number;
  /** Since when the brig has been close to her (s). */
  close?: number;
  next: number;
  course?: number;
  sail?: string;
  /** When she made her signal, and her guns with no ball: when the next goes, and how many are left. */
  signal?: number;
  guns: { next: number; left: number };
  /** When the last of them was fired. */
  blank?: number;
  /** The frigate: standing to the northward, making for them, in action, or gone back to her place; since when; and her temper, when she fights. */
  friend: { mood: "standing" | "comes" | "fights" | "back"; since: number; next: number; from?: number; temperament: Captain["temperament"]; course?: number; /** When she came up with us and fought. */ fought?: number; /** Her place in the chain, and whether she is on her way back to it. */ place?: Pt; back?: boolean };
  /** When he was first brought to action. */
  action?: number;
  /** The fleet that she was the lookout of: where it is, and what has been made out of it (picket-fleet.ts). */
  fleet?: PicketFleet;
  /** What our officers have said, and how it ends (picket-watch.ts). */
  watch?: PicketWatch;
}

/** He looks about him and thinks of his course again this often (s). */
const LOOK_S = 10;
/** Passing the brig he would like this much water between them: a little more than her carronades carry to any purpose (m). */
const WIDE = 6 * CABLE;
/** What it is worth to him, as a share of his speed toward his friends: to pass wide of her he gives up half of it, and no more. */
const WORTH = 0.5;
/** He thinks so far ahead (s), and changes his course for so much better (a share) and no less. */
const AHEAD = 2400, BETTER = 0.06;
/** The brig within this of him (m) for so long (s), he is brought to action; and he is clear of her again at this (m), if she's astern. */
const CLOSE = 3 * CABLE, CLOSE_S = 180, CLEAR = 7 * CABLE;
/** Her signal: three flags, as painted (docs/design/level-3-the-fight.md). None of ours knows the French book, and nothing is made of their meaning. */
export const SIGNAL: FlagId[] = ["n8", "n5", "n0"];
/** The frigate hears a single gun at this (m), ten miles on a fair day (Tyndall, 1873), she being to leeward or nearly; and two ships' broadsides further. The second an ESTIMATE. */
export const HEARS = { gun: 10 * NAUTICAL_MILE, broadsides: 14 * NAUTICAL_MILE };
/** His blank guns: every so often (s), and so many; the first so long after his hoist. */
const GUN_EVERY = 60, GUNS = 6;
/** The frigate fights by a captain's rules from here (m), and gives it up so long after she made for them (s), unless she is in action. */
const ENGAGES = 3 * NAUTICAL_MILE, GIVES_UP = 3 * 3600;
/** Waiting, the frigate stands off and on: so far from her place, and back to within so much of it (m). ESTIMATES. */
const OFF = NAUTICAL_MILE, ON = 0.4 * NAUTICAL_MILE;
/** Light enough to read flags by (lux): a ship can then be seen four miles off. Before it she has nothing to say that they could read. ESTIMATE. */
const READS_LUX = 1;
/** Her flags are left flying so long (s), though she be brought to action meanwhile. */
const FLIES_S = 180;
/** And the frigate's till she is so near us (m), where she clears her halyards to fight. ESTIMATE. */
const FLIES_TO = NAUTICAL_MILE;

const shipOf = (w: World, id: string): Vessel | undefined => w.ships.find((v) => v.id === id);
const rad = (deg: number): number => (deg * Math.PI) / 180;
/** What she can make on this heading under all plain sail (m/s), by her table. */
const speedOn = (v: Vessel, heading: number, from: number, kn: number): number => (tableSpeed(v.cls, "all plain sail", kn, Math.abs(norm180(heading - from))) ?? 0) * KNOT;

/** How near the brig could be to her (m), if each sailed straight and the brig sailed as well as she can: on this heading, at the nearest. */
function couldPass(l: Look, heading: number, speed: number): number {
  const { from, kn } = l.f.wind, h = rad(heading);
  let least = l.f.range;
  for (let t = 120; t <= AHEAD; t += 120) {
    const p: Pt = { x: l.me.x + speed * t * Maths.sin(h), y: l.me.y + speed * t * Maths.cos(h) }, d = rangeTo(l.her, p);
    least = Math.min(least, Math.max(0, d - t * speedOn(l.enemy, bearingTo(l.her, p), from, kn)));
  }
  return least;
}

/** The course he steers for his friends with the brig where she is: the one that brings him on fastest, less what it costs him to pass near her. */
export function courseFor(l: Look, to: number, now?: number): number {
  const { from, kn } = l.f.wind, best = Math.max(0.1, speedOn(l.v, sailable(l, to), from, kn));
  const worth = (h: number): number => {
    const speed = speedOn(l.v, h, from, kn);
    return (speed * Maths.cos(rad(norm180(h - to)))) / best - WORTH * (1 - Math.min(1, couldPass(l, h, speed) / WIDE));
  };
  let course = now !== undefined ? sailable(l, now) : sailable(l, to), most = worth(course) + (now !== undefined ? BETTER : 0);
  for (let off = -85; off <= 85; off += 5) {
    const h = norm360(to + off);
    if (Math.abs(norm180(sailable(l, h) - h)) > 0.5) continue;
    const w = worth(h);
    if (w > most) { most = w; course = h; }
  }
  return course;
}

/** So far he is past her toward his friends (m); less than nothing, he has her to pass yet. */
export const pastHer = (me: Pt, her: Pt, to: number): number => (me.x - her.x) * Maths.sin(rad(to)) + (me.y - her.y) * Maths.cos(rad(to));

/** One look of his while he is for getting past: the ship and her guns his. False when he fights her by the rules. */
export function runsPast(l: Look): boolean {
  const { world, v, c } = l, p = world.picket!;
  const lost = l.her.lost !== undefined, close = !lost && l.f.range <= CLOSE;
  if (close) p.close ??= world.t; else delete p.close;
  if (p.mood === "fighting") {
    if (lost || crippled(v) || l.f.range < CLEAR || pastHer(l.me, l.her, p.to) < 0) return false;
    p.mood = "running"; p.since = world.t; delete p.course; delete p.sail;
  } else if (crippled(v) || (p.close !== undefined && world.t - p.close >= CLOSE_S)) {
    p.mood = "fighting"; p.since = world.t; p.action ??= world.t; c.plan = null; c.pending = null; c.nextReview = world.t;
    return false;
  }
  if (world.t + 1e-9 >= p.next) {
    p.next = world.t + LOOK_S;
    const course = lost ? sailable(l, p.to) : courseFor(l, p.to, p.course);
    if (p.course === undefined || Math.abs(norm180(course - p.course)) >= 4) { p.course = course; if (!v.crew.manoeuvre) issueOrder(world, { kind: "steer", heading: course }, v); }
    const sail = chaseSail(l);
    if (p.sail !== sail) { p.sail = sail; for (const o of sailOrders(l, null, sail, true)) issueOrder(world, o, v); }
  }
  c.plan = null; c.pending = null;
  if (!lost) workGuns(l);
  return true;
}

/** She stands toward a place: straight for it if she can lie the course, and beating up to it if not. */
function makesFor(world: World, v: Vessel, at: Pt, oneTack = false): void {
  const to = Math.round(bearingTo(v.ship, at)), off = Math.abs(norm180(to - world.wind.meanDir)), x = shipOf(world, world.picket!.frigate)!, f = world.picket!.friend;
  if (v.crew.manoeuvre || (f.course !== undefined && Math.abs(norm180(to - f.course)) < 6 && v.order?.status === "active")) return;
  f.course = to;
  const close = x.crew.weatherliness.closeHauledTwa + 4, side = norm180(to - world.wind.meanDir) < 0 ? -1 : 1;
  if (oneTack && off < close) issueOrder(world, { kind: "steer", heading: Math.round(norm360(world.wind.meanDir + side * close)) }, v);
  else if (off >= x.crew.weatherliness.closeHauledTwa + 3) issueOrder(world, { kind: "steer", heading: to }, v);
  else issueOrder(world, { kind: "beat-to", bearing: to, distanceNm: Math.max(1, rangeTo(v.ship, at) / NAUTICAL_MILE) }, v);
}

/** What a picket's event says. */
const ev = (world: World, what: string, significance: GameEvent["significance"], data: Record<string, unknown> = {}): GameEvent => ({ t: world.t, type: "Picket", significance, data: { what, ...data } });

/** One step of the corvette's signal and of the frigate. Her sailing is `runsPast`'s. */
export function stepPicket(world: World): GameEvent[] {
  const p = world.picket!, out: GameEvent[] = [], me = ours(world), her = shipOf(world, p.her), friend = shipOf(world, p.frigate);
  if (!her || p.watch?.over) return out;
  const free = !hasStruck(world, her) && !her.rulings?.beaten, seen = sightOf(world, her, me);
  // The brig seen, and light enough to read by: the numbers go up, and the guns after them.
  if (free && p.signal === undefined && seen && seen.lost === undefined && lightNow(world) >= READS_LUX) {
    p.signal = world.t; p.guns.next = world.t + GUN_EVERY;
    makeHoist(world, her, { kind: "signal", flags: SIGNAL });
    out.push(ev(world, "signal", 0));
  }
  if (free && p.signal !== undefined && p.guns.left > 0 && world.t >= p.guns.next) {
    p.guns.left--; p.guns.next = world.t + GUN_EVERY;
    out.push(ev(world, "gun", 0, { x: her.ship.x, y: her.ship.y, left: p.guns.left }));
    world.lastGun = { t: world.t, x: her.ship.x, y: her.ship.y }; p.blank = world.t;
  }
  // Her flags come down when she is fighting, or has struck; and the frigate's when she is near enough to fight.
  if (!free || (p.mood === "fighting" && world.t - (p.signal ?? world.t) >= FLIES_S)) for (const h of hoistsFlying(her, world.t)) haulDown(world, h);
  if (friend && p.friend.mood === "fights" && rangeTo(friend.ship, me.ship) < FLIES_TO) for (const h of hoistsFlying(friend, world.t)) haulDown(world, h);
  if (friend) friendLooks(world, p, me, her, friend, free, out);
  return [...out, ...watchPicket(world, p)];
}

function friendLooks(world: World, p: Picket, me: Vessel, her: Vessel, v: Vessel, free: boolean, out: GameEvent[]): void {
  const f = p.friend;
  if (world.t + 1e-9 < f.next || v.rulings?.beaten) return;
  f.next = world.t + LOOK_S;
  const g = world.lastGun, heard = !!g && world.t - g.t < 60 && rangeTo(v.ship, g) <= (p.blank === g.t ? HEARS.gun : HEARS.broadsides), sees = (x: Vessel): boolean => { const s = sightOf(world, v, x); return !!s && s.lost === undefined && !!v.known; };
  if (f.mood === "standing" && (heard || sees(her))) {
    f.mood = "comes"; f.since = f.from = world.t; delete f.course;
    issueOrder(world, { kind: "make-sail", preset: v.cls.sailLadder[toKnots(world.wind.meanSpeed) > 16 ? 2 : 0]! }, v);
    makeHoist(world, v, { kind: "signal", flags: SIGNAL, repeat: true });
    out.push(ev(world, "friend-comes", 0, { by: heard ? "guns" : "sight" }));
  }
  if (f.mood === "standing") {
    f.place ??= { x: v.ship.x, y: v.ship.y };
    const off = rangeTo(v.ship, f.place);
    if (!f.back && off > OFF) { f.back = true; delete f.course; } else if (f.back && off < ON) { f.back = false; delete f.course; }
    makesFor(world, v, f.back ? f.place : { x: f.place.x - 2e4 * Maths.sin(rad(p.to)), y: f.place.y - 2e4 * Maths.cos(rad(p.to)) }, !f.back);
    return;
  }
  if (f.mood === "back") { makesFor(world, v, { x: v.ship.x + 2e4 * Maths.sin(rad(p.to)), y: v.ship.y + 2e4 * Maths.cos(rad(p.to)) }); return; }
  // Whom she makes for: the corvette while she fights, her prize crew if they are the nearer, or the brig.
  const aim = free || rangeTo(v.ship, her.ship) < rangeTo(v.ship, me.ship) ? her : me, near = Math.min(rangeTo(v.ship, me.ship), free ? Infinity : rangeTo(v.ship, her.ship));
  if (f.mood === "comes") {
    if (world.t - f.from! >= GIVES_UP && near > ENGAGES) { f.mood = "back"; f.since = world.t; delete f.course; out.push(ev(world, "friend-back", 0)); return; }
    if (near <= ENGAGES && sees(me)) { f.mood = "fights"; f.since = world.t; f.fought ??= world.t; v.officer = createCaptain(me.id, { temperament: f.temperament }); out.push(ev(world, "friend-fights", 0)); return; }
    makesFor(world, v, sees(aim) ? aim.ship : g ?? aim.ship);
  } else if (world.t - f.from! >= GIVES_UP && near > ENGAGES) { f.mood = "back"; f.since = world.t; delete f.course; v.officer = null; out.push(ev(world, "friend-back", 0)); }
}
