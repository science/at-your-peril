/**
 * The lantern signal (docs/design/night-and-boats.md, model 5): a lantern ashore shows a group of flashes (three,
 * a few seconds apart), repeated every ten minutes from the hour set until it is answered. Our watch counts the
 * flashes it sees in each group and reports the light with its bearing; "answer the signal" shows a lantern over
 * the side, aimed at the last light seen, and the party ashore sees it if it is within range and the arc of the aim.
 * The signal of the period: Biville, 1803 (docs/references/particular-service.md, section 3).
 */
import * as Maths from "../core/maths.ts";
import { norm180 } from "../core/angles.ts";
import { placeByBearing } from "./dead-reckoning.ts";
import { LANTERN_RANGE, lightClarity, lightNow, POSTS, eyeOf } from "./clarity.ts";
import { lostWords } from "./light-lost.ts";
import { mayComeAgain, oneNight } from "./surf-counsel.ts";
import { lightsShow } from "../weather/light.ts";
import { hiddenHeight } from "../core/horizon.ts";
import { ours, type GameEvent, type World } from "./world.ts";

/** A lantern ashore and its signal, with what our watch has made of it. */
export interface Lantern {
  id: string;
  name: string;
  /** Where it is (m) and how high it is shown above the water (m). */
  x: number;
  y: number;
  height: number;
  /** The game time its first group of flashes begins (s), and how many flashes each group has. */
  from: number;
  /** When we are first there to look for it (s), if it was showing before that: it is called late from then. */
  looked?: number;
  flashes: number;
  /** Unanswered, its people go home at this hour (s; the user, 2026-12-26: "if the land party doesn't get a signal back by 9pm they leave for the night"). */
  until?: number;
  /** Answered or met early, and all the same the water went from the beach with the passengers aboard yet: there is no landing them now (ferry.ts, `waterGone`). */
  dry?: true;
  /** Our one light was shown them before the level began: they wait for the boat, and show theirs to bring her in. */
  expecting?: true;
  /** When it saw our answer (game time), and the lights it counted in it; until then it goes on flashing. */
  answered?: number;
  /**
   * Our last answer that its party did not see (J6's UAT, finding 9): when, and why, so the midshipman and the first
   * lieutenant can say so. `far`: beyond its carry or the horizon; `aim`: shown on a bearing she has moved off; `air`:
   * thick weather between; `light`: not dark enough for a lantern to show.
   */
  unseen?: { t: number; why: Unseen };
  answer?: number;
  /** Whose friends show it (a ShoreParty's id), and when that party came ashore to them: then it is shown no more (T87). */
  party?: string;
  met?: number;
  /** Covered by them till then (s), with an enemy's lights in sight (patrol-boat.ts). */
  hushed?: number;
  /**
   * Our watch: the group being counted, the flashes seen in it, whether the light showed last step, the last count
   * reported, the true bearing it was seen on then (deg) and when (game time); and lost to sight since, and told so (light-lost.ts).
   */
  watch?: { group: number; seen: number; lit: boolean; reported?: number; bearing?: number; at?: number; toldAt?: number; told: boolean; lost?: true };
}

/** Seconds from one flash's start to the next's, how long each shows, and from one group's start to the next's. */
export const FLASH_GAP = 5;
export const FLASH_LIT = 1.5;
export const GROUP_EVERY = 600;
/** Why an answer shown was not seen ashore. */
export type Unseen = "far" | "aim" | "air" | "light";

/** How far either side of its aim a lantern shown over the side is seen (deg). */
export const AIM_ARC = 45;
/** The party ashore: a man on the beach, his eye this high (m). */
const SHORE_EYE = 2;

/** The group the lantern is in at game time `t` and the seconds into it, or null before it begins. */
function groupAt(l: Lantern, t: number): { group: number; into: number } | null {
  if (t < l.from) return null;
  const group = Math.floor((t - l.from) / GROUP_EVERY);
  return { group, into: t - l.from - group * GROUP_EVERY };
}

/** Whether its people had no answer from us by their hour, and have gone home for the night. */
export const goneHome = (l: Lantern, t: number): boolean => !!l.dry || (l.until !== undefined && t >= l.until && l.answered === undefined && l.met === undefined);

/** Whether the friends of the landing in hand have gone home so. */
export const friendsGone = (world: World): boolean => (world.lanterns ?? []).some((l) => goneHome(l, world.t));

/** Whether the lantern shows a light at game time `t`. Once answered, it begins no group after the answer. */
export function lanternLit(l: Lantern, t: number): boolean {
  const g = groupAt(l, t);
  if (!g || (l.hushed !== undefined && t < l.hushed)) return false;
  const done = Math.min(l.answered ?? Infinity, l.met ?? Infinity);
  if (l.from + g.group * GROUP_EVERY > done || (goneHome(l, t) && l.from + g.group * GROUP_EVERY >= l.until!)) return false;
  const k = Math.floor(g.into / FLASH_GAP);
  return k < l.flashes && g.into - k * FLASH_GAP < FLASH_LIT;
}

/** How long a group lasts, from its first flash to the end of its last (s). */
const groupLength = (l: Lantern) => (l.flashes - 1) * FLASH_GAP + FLASH_LIT;

/** How clearly our ship sees the lantern's light now, from her deck or her masthead (0 if it is not lit). */
function seenFromUs(world: World, l: Lantern): number {
  if (!lanternLit(l, world.t)) return 0;
  const me = ours(world);
  return Math.max(...POSTS.map((p) => lightClarity(world, { x: me.ship.x, y: me.ship.y, eye: eyeOf(me, p) }, { x: l.x, y: l.y, range: LANTERN_RANGE, height: l.height })));
}

/** Where a point bears from our ship (deg true). */
function bearingFromUs(world: World, p: { x: number; y: number }): number {
  const me = ours(world).ship;
  return (Maths.atan2(p.x - me.x, p.y - me.y) * 180) / Math.PI;
}

/** The same light seen again is told of this often (s). */
const LIGHT_AGAIN = 1800;

/** The watch on the shore's lanterns after a step: flashes counted, and each group seen reported when it ends. */
export function watchLanterns(world: World): GameEvent[] {
  const events: GameEvent[] = [];
  if (world.service?.ended) return events; // the night's work over, the watch has done with it (T218)
  for (const l of world.lanterns ?? []) {
    const g = groupAt(l, world.t);
    if (!g) continue;
    const w = (l.watch ??= { group: g.group, seen: 0, lit: false, told: false });
    if (w.group !== g.group) Object.assign(w, { group: g.group, seen: 0, lit: false, told: false });
    const lit = seenFromUs(world, l) > 0;
    if (lit && !w.lit) w.seen++;
    w.lit = lit;
    if (w.told || w.seen === 0 || g.into < groupLength(l) + FLASH_GAP) continue;
    w.told = true;
    const again = w.reported !== undefined, changed = w.reported !== w.seen;
    w.reported = w.seen;
    w.bearing = bearingFromUs(world, l);
    w.at = world.t;
    const rel = norm180(w.bearing - ours(world).ship.heading);
    // Seen again, it is told each half hour and no oftener (a playtest heard it fifteen times), unless he counts it otherwise.
    if (!again || changed || w.lost || world.t - (w.toldAt ?? -Infinity) >= LIGHT_AGAIN - 1) { w.toldAt = world.t; events.push({ t: world.t, type: "ShoreLight", significance: again && !w.lost ? 1 : 2, data: { id: l.id, flashes: w.seen, rel, again } }); }
    // Their signal read whole, it is the cove and no other place: the master puts her on its bearing (T226).
    const placed = l.party && w.seen === l.flashes ? placeByBearing(world, l, "light", LANTERN_RANGE) : null;
    if (placed) events.push(placed);
  }
  return events;
}

/** The code: this many lights toward the shore. */
export const NOT_TONIGHT = 2;
export const toldTomorrow = (world: World): boolean => (world.lanterns ?? []).some((l) => l.answer === NOT_TONIGHT);

/** The lantern our watch last saw, or null if none has been seen. */
export function lastSeenLantern(world: World): Lantern | null {
  return (world.lanterns ?? []).find((l) => l.watch?.reported !== undefined) ?? null;
}

/** Whether a light seen ashore waits for our answer: seen by our watch, and not yet answered. */
export function shoreAwaitsAnswer(world: World): boolean {
  // The four to be fetched, and in the boat or aboard, or the night over: there is nobody on the beach to answer.
  const sv = world.service;
  if (sv?.ended || (sv?.how === "take-off" && world.shoreParties?.some((p) => p.id === sv.party && p.where !== "ashore"))) return false;
  return (world.lanterns ?? []).some((l) => l.watch?.reported !== undefined && l.answered === undefined && l.met === undefined && !goneHome(l, world.t));
}

/**
 * Shows `count` lights over the side toward the bearing the last lantern was seen on (the signal midshipman's lantern). Each lantern
 * whose party sees it, within range and the arc of the aim, in the dark, takes it as its answer. Returns whether a
 * light had been seen to answer.
 */
export function showLight(world: World, count: number): { shown: false } | { shown: true; unseen?: Unseen } {
  const last = lastSeenLantern(world), aim = last?.watch?.bearing;
  if (!last || aim === undefined || goneHome(last, world.t)) return { shown: false };
  const me = ours(world).ship, eye = eyeOf(ours(world), "deck");
  let answered = false;
  for (const l of world.lanterns ?? []) {
    // Two lights after one: they are watching for the boat, and see them (T225).
    const more = l.answered !== undefined && l.met === undefined && count > (l.answer ?? 0);
    if (l.answered !== undefined && !more) continue;
    if (Math.abs(norm180(bearingFromUs(world, l) - aim)) > AIM_ARC) continue;
    // By close sight (night-sight.ts) the land would shut in a man lower than his own lantern: he stands by it.
    const seen = lightClarity(world, { x: l.x, y: l.y, eye: world.closeSight ? Math.max(SHORE_EYE, l.height) : SHORE_EYE }, { x: me.x, y: me.y, range: LANTERN_RANGE, height: eye });
    if (seen <= 0) continue;
    l.answered = world.t;
    l.answer = count;
    answered = true;
  }
  if (answered || (last.answered !== undefined && (last.answer ?? 0) >= count)) return { shown: true };
  const why = unseenWhy(world, last, aim, eye);
  last.unseen = { t: world.t, why };
  return { shown: true, unseen: why };
}

/** Why the lantern last seen did not see our answer, the first cause that holds (the truth: the words are his guess). */
function unseenWhy(world: World, l: Lantern, aim: number, eye: number): Unseen {
  if (Math.abs(norm180(bearingFromUs(world, l) - aim)) > AIM_ARC) return "aim";
  if (!lightsShow(lightNow(world))) return "light";
  const me = ours(world).ship, d = Maths.hypot(l.x - me.x, l.y - me.y);
  if (d >= LANTERN_RANGE || hiddenHeight(d, SHORE_EYE) >= eye) return "far";
  return "air";
}

/** The signal midshipman's word on an answer he fears was not seen: what he can judge from the deck. */
export function unseenWords(why: Unseen): string {
  switch (why) {
    case "far": return "I doubt it will carry so far: theirs is a bigger light than a lantern over the side, and we may need to close them before they see ours. (take us closer to the land)";
    case "aim": return "We've moved since it showed: I've aimed it where their light last bore, and they may not see it till it shows again.";
    case "air": return "It's thick toward the shore, sir: I doubt they'll make it out.";
    case "light": return "It's not full dark yet, sir: I doubt they'll make out a lantern against the sky.";
  }
}

/**
 * The first lieutenant's reminder while their light waits for our answer: answered and not seen, he says so
 * (J6's UAT, finding 9).
 */
export function answerReminder(world: World): string {
  const l = lastSeenLantern(world);
  if (l && goneHome(l, world.t)) return oneNight(world) ? "There's no water left for a boat to come to that beach, sir, and they've gone up from it." : "It's past nine, sir, and their friends have gone home for the night.";
  if (l?.watch?.lost) return lostWords(world, l);
  // On the last night they come there is no tomorrow to send them home till (docs/review/mission-2-whole.md).
  const two = world.service && world.epoch !== undefined && !mayComeAgain(world) ? "two, and they'll go home, and not come down again" : "two, and they'll look for us tomorrow night";
  // Of the one night in the pilot's channel there is nothing to say but one light (the user, 2026-12-28).
  const only = oneNight(world), or = only ? "" : `; ${two}`, by = only ? "answer with one light" : "answer with one light; or show two lights";
  if (l?.unseen?.why === "far") return "Their light's still showing, sir: they've not seen our answer. We must close them, and show it again. (take us closer to the land; then answer with one light)";
  if (l?.expecting && !l.unseen) return `There's their light from the shore, sir. They had ours at eight, and are waiting on us: one light now, and they'll look for the boat${or}. (${by})`;
  return l?.unseen
    ? "Their light's still showing, sir: they've not seen our answer. We might close them and show it again. (answer with one light)"
    : `There's their light from the shore, sir, and we've not answered it. One light, and they'll look for the boat${or}. (${by})`;
}
