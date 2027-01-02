/**
 * The frigate coming for the corvette, as our own people judge her (docs/design/level-3-the-fight.md, "Played by another"): how long till she is up with us, by how
 * the range has come down and not by one moment's headings, since a ship in a fight turns every way; and told as it shortens, each once. What is told is the time and
 * what it means. Nobody says what to do about it: that is the captain's.
 */
import { bearingTo, rangeTo } from "../core/relative.ts";
import * as Maths from "../core/maths.ts";
import { CABLE, NAUTICAL_MILE } from "../core/units.ts";
import { knownOf } from "./known.ts";
import { GLASS, hoistsFlying, legible } from "./signals.ts";
import { ours, type Vessel, type World } from "./world.ts";

/**
 * What our people can say of her, as she comes nearer, each told once (the user, 2027-01-01): at first a sail that may be a three-master, and nobody will swear to it; then, her rig made
 * out by the rule for every strange sail (stages.ts) or so near that nobody could mistake her though she comes end-on with her masts in one, a ship, and a frigate by her sails; then her flags, when they can be read, or when
 * she is so near that they ought to be and they blow straight along the line of sight. Null when there is nothing new. Who speaks sees her from where he is.
 */
export type Stage = "sail" | "made" | "flags" | "flags-end-on";
/** So long after she is hailed the glass has been on her (s); nobody mistakes her within this (m); and her flags ought to be read at this (m). ESTIMATES. */
const GLASS_ON_S = 120, PLAIN = 4 * NAUTICAL_MILE, OUGHT = 2.5 * NAUTICAL_MILE;
export function nextStage(world: World, v: Vessel, told: { friend?: number; made?: number; flags?: number }): Stage | null {
  const me = ours(world), k = knownOf(me, v.id)!, off = rangeTo(me.ship, v.ship);
  if (told.made === undefined) {
    if (k.made?.rig !== undefined || k.made?.force !== undefined || off < PLAIN) return "made";
    return told.friend === undefined && k.made?.reading?.rig === undefined && world.t - k.first.t >= GLASS_ON_S ? "sail" : null;
  }
  if (told.flags !== undefined || !hoistsFlying(v, world.t).some((h) => h.kind === "signal")) return null;
  const l = legible(world, v, me, GLASS);
  return l.ok ? "flags" : l.why === "edge-on" && off < OUGHT ? "flags-end-on" : null;
}
/** What she is called by our people, by what the captain has been told of her: a sail, from the lookout's first hail; the frigate, once the master has made her out; null before anybody has seen her. */
export function friendName(world: World): "that sail" | "the frigate" | null {
  const p = world.picket;
  return !p ? null : p.watch?.told.made !== undefined ? "the frigate" : knownOf(ours(world), p.frigate) ? "that sail" : null;
}

/** An hour, half an hour, a quarter, and within gunshot (min). */
export type Mark = 60 | 30 | 15 | 0;
const MARKS: Mark[] = [0, 15, 30, 60];
export interface Coming {
  /** The range as it was, a minute apart, for WINDOW_S back. */
  seen: { t: number; off: number }[];
  /** The marks told, or passed before she was first told of. */
  told: Mark[];
  /** A time has been told him; and then that she comes no nearer, when. */
  said?: true;
  level?: number;
}
/** She is up with us here (m); judged over so long (s), and by her headings till there is so much of it (s); a gain of less than this is none (m/s). ESTIMATES. */
const GUNSHOT = 6 * CABLE, WINDOW_S = 600, ENOUGH_S = 180, GAIN = 0.3;
/** Within this, or fired on us within so long (s), we are under her guns. */
const UPON = 1.2 * GUNSHOT, FIRED_S = 180;

/** How long until she is within gunshot of us, as she and we go now (min); null when she gains nothing. */
export function minutesOff(world: World, v: Vessel): number | null {
  const me = ours(world).ship, d = rangeTo(me, v.ship), b = (bearingTo(me, v.ship) * Math.PI) / 180;
  const along = (s: Vessel["ship"]): number => s.u * Maths.cos((s.heading * Math.PI) / 180 - b); // the way each makes along the line from us to her
  return minutes(d, along(me) - along(v.ship));
}
const minutes = (off: number, closing: number): number | null => (closing < GAIN ? null : Math.max(0, off - GUNSHOT) / closing / 60);

/** The same by how the range has come down these ten minutes. */
export function comingIn(world: World, v: Vessel): number | null {
  const s = world.picket?.watch?.coming?.seen, off = rangeTo(ours(world).ship, v.ship), first = s?.[0];
  return first && world.t - first.t >= ENOUGH_S ? minutes(off, (first.off - off) / (world.t - first.t)) : minutesOff(world, v);
}

/** Each look at her: the range kept, and what there is to tell of it: a mark passed, or that she comes no nearer after all. */
export function watchComing(world: World, v: Vessel, c: Coming): Mark | "level" | null {
  const off = rangeTo(ours(world).ship, v.ship), last = c.seen.at(-1);
  if (!last || world.t - last.t >= 60) c.seen.push({ t: world.t, off });
  while (c.seen.length > 1 && world.t - c.seen[1]!.t >= WINDOW_S) c.seen.shift();
  const mins = off <= UPON ? 0 : comingIn(world, v);
  if (mins === null) {
    if (!c.said || c.level !== undefined || world.t - c.seen[0]!.t < WINDOW_S) return null;
    c.level = world.t;
    return "level";
  }
  const mark = MARKS.find((m) => (m === 0 ? off <= UPON : mins <= m + 2));
  return mark === undefined || c.told.includes(mark) ? null : mark;
}
/** The range has been watched long enough to judge by it. */
export const judged = (world: World, c: Coming): boolean => world.t - c.seen[0]!.t >= ENOUGH_S;
/** He has been told how long it is: the marks as long or longer are behind him. */
export function toldOfComing(c: Coming, mins: number | null): void {
  if (mins === null) return;
  c.said = true;
  // "Half an hour" is said of anything under thirty-eight minutes, and is not said again at thirty.
  for (const m of MARKS) if (m >= 0.8 * mins && !c.told.includes(m)) c.told.push(m);
}

/** The frigate with us under her guns, seen from our deck; null when she is not. */
export function frigateUpon(world: World): Vessel | null {
  const p = world.picket, v = p && world.ships.find((x) => x.id === p.frigate), k = v && knownOf(ours(world), v.id);
  if (!p || !v || !k || k.lostAt !== undefined || p.friend.mood === "standing" || p.friend.mood === "back" || v.rulings?.beaten) return null;
  const fired = world.convoy?.vessels.find((x) => x.id === v.id)?.firedAt;
  return rangeTo(ours(world).ship, v.ship) <= UPON || (fired !== undefined && world.t - fired <= FIRED_S) ? v : null;
}
