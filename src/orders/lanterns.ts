/**
 * The lantern signal (docs/design/night-and-boats.md, model 5): a lantern ashore shows a group of flashes (three,
 * a few seconds apart), repeated every ten minutes from the hour set until it is answered. Our watch counts the
 * flashes it sees in each group and reports the light with its bearing; "answer the signal" shows a lantern over
 * the side, aimed at the last light seen, and the party ashore sees it if it is within range and the arc of the aim.
 * The signal of the period: Biville, 1803 (docs/references/particular-service.md, section 3).
 */
import { norm180 } from "../core/angles.ts";
import { LANTERN_RANGE, lightClarity, POSTS, eyeOf } from "./clarity.ts";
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
  flashes: number;
  /** When it saw our answer (game time), and the lights it counted in it; until then it goes on flashing. */
  answered?: number;
  answer?: number;
  /** Whose friends show it (a ShoreParty's id), and when that party came ashore to them: then it is shown no more (T87). */
  party?: string;
  met?: number;
  /**
   * Our watch: the group being counted, the flashes seen in it, whether the light showed last step, the last count
   * reported and the true bearing it was seen on then (deg).
   */
  watch?: { group: number; seen: number; lit: boolean; reported?: number; bearing?: number; told: boolean };
}

/** Seconds from one flash's start to the next's, how long each shows, and from one group's start to the next's. */
export const FLASH_GAP = 5;
export const FLASH_LIT = 1.5;
export const GROUP_EVERY = 600;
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

/** Whether the lantern shows a light at game time `t`. Once answered, it begins no group after the answer. */
export function lanternLit(l: Lantern, t: number): boolean {
  const g = groupAt(l, t);
  if (!g) return false;
  const done = Math.min(l.answered ?? Infinity, l.met ?? Infinity);
  if (l.from + g.group * GROUP_EVERY > done) return false;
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
  return (Math.atan2(p.x - me.x, p.y - me.y) * 180) / Math.PI;
}

/** The watch on the shore's lanterns after a step: flashes counted, and each group seen reported when it ends. */
export function watchLanterns(world: World): GameEvent[] {
  const events: GameEvent[] = [];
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
    const again = w.reported !== undefined;
    w.reported = w.seen;
    w.bearing = bearingFromUs(world, l);
    const rel = norm180(w.bearing - ours(world).ship.heading);
    events.push({ t: world.t, type: "ShoreLight", significance: again ? 1 : 2, data: { id: l.id, flashes: w.seen, rel, again } });
  }
  return events;
}

/** The lantern our watch last saw, or null if none has been seen. */
export function lastSeenLantern(world: World): Lantern | null {
  return (world.lanterns ?? []).find((l) => l.watch?.reported !== undefined) ?? null;
}

/** Whether a light seen ashore waits for our answer: seen by our watch, and not yet answered. */
export function shoreAwaitsAnswer(world: World): boolean {
  return (world.lanterns ?? []).some((l) => l.watch?.reported !== undefined && l.answered === undefined && l.met === undefined);
}

/**
 * Shows `count` lights over the side toward the bearing the last lantern was seen on (the signal midshipman's lantern). Each lantern
 * whose party sees it, within range and the arc of the aim, in the dark, takes it as its answer. Returns whether a
 * light had been seen to answer.
 */
export function showLight(world: World, count: number): boolean {
  const aim = lastSeenLantern(world)?.watch?.bearing;
  if (aim === undefined) return false;
  const me = ours(world).ship;
  for (const l of world.lanterns ?? []) {
    if (l.answered !== undefined) continue;
    if (Math.abs(norm180(bearingFromUs(world, l) - aim)) > AIM_ARC) continue;
    const seen = lightClarity(world, { x: l.x, y: l.y, eye: SHORE_EYE }, { x: me.x, y: me.y, range: LANTERN_RANGE, height: eyeOf(ours(world), "deck") });
    if (seen <= 0) continue;
    l.answered = world.t;
    l.answer = count;
  }
  return true;
}
