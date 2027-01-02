/**
 * A harbour looked into from the sea (docs/design/the-captain-aloft.md, 5): what lies there, which of it shows from where the captain's eye is, and what he has made out of it with the glass. The guns, the houses and the
 * vessels are things that stand where they are for the hour of the look; nothing of them is sailed or stepped.
 *
 * What shows is the game's one rule of sight (clarity.ts) with the land between counted (`World.closeSight`). A vessel in a road behind an island shows her masts over the land from the deck, and is not made out until her
 * hull is seen: that is what he goes aloft for.
 */
import * as Maths from "../core/maths.ts";
import { bearingTo } from "../core/relative.ts";
import { norm180 } from "../core/angles.ts";
import { hiddenHeight } from "../core/horizon.ts";
import type { Pt } from "../core/shapes.ts";
import { depthAt } from "../coast/coast.ts";
import { giveAlarm } from "./alarm.ts";
import { onDeck, postOf } from "./cabin.ts";
import { eyeOf, seeing, SMALL } from "./clarity.ts";
import { landShuts } from "./night-sight.ts";
import type { LevelStep } from "./level-orders.ts";
import type { GameEvent } from "./types.ts";
import { ours, type World } from "./world.ts";

/** What a thing is, for the page to draw: a battery's earthwork, soldiers drawn up, houses, boats on the beach, a signal mast, a vessel. */
export type LookKind = "works" | "men" | "houses" | "boats" | "signal" | "vessel";

export interface LookThing extends Pt {
  id: string;
  kind: LookKind;
  /** What the lookout calls it, from its shape alone: "masts in the road". */
  glance: string;
  /** What it is, once made out: "the lugger". */
  name: string;
  /** What he sees of it through the glass, a sentence or two. */
  told: string;
  /** Its height above its foot (m); a vessel's, above her waterline. */
  tall: number;
  /** A vessel's class, and how she lies (deg true); which way guns or soldiers face. */
  shape?: string;
  heading?: number;
  /** So many of them: guns, men, houses, boats. */
  many?: number;
}

export interface HarbourLook {
  /** The place's id, and its name as it is spoken. */
  place: string;
  name: string;
  things: LookThing[];
  /** The signal post that sees her, and when it gives the alarm (s). */
  post: string;
  alarmAt?: number;
  /** Made out with the glass, by id, in the order that he found them; and those that have shown to him at the masthead. */
  found: string[];
  glimpsed: string[];
  bearings: Record<string, { t: number; bearing: number }>;
  /** How long he has been at the masthead (s), and when he was back on deck after it. */
  aloft: number;
  downAt?: number;
  ended?: true;
  /** She is lost on the rocks. */
  lost?: true;
}

/** So much of a vessel must show for her to be made out (m above her waterline). */
const HULL = 3;

/** How a thing stands to his eye: its foot and its top above the water (m), how plain it is through the air (0 to 1), and whether enough of it shows to be made out. */
export interface ThingSeen { thing: LookThing; foot: number; top: number; air: number; plain: boolean }

/** One thing as it shows from where his eye is now; null when it does not. */
export function thingSeen(world: World, t: LookThing): ThingSeen | null {
  const me = ours(world), post = postOf(world), eye = { x: me.ship.x, y: me.ship.y, eye: eyeOf(me, post) }, foot = Math.max(0, -depthAt(world, t)), top = foot + t.tall;
  // A row of boats, or a rank of men, is no small thing as one boat is, and is not lost so soon.
  const s = seeing(world, me, post, { id: t.id, x: t.x, y: t.y, height: Math.max(SMALL, top) });
  if (s.clarity <= 0 || (top < SMALL && landShuts(world, eye, { x: t.x, y: t.y, height: top }))) return null;
  if (t.kind !== "vessel") return { thing: t, foot, top, air: s.air, plain: true };
  const hull = { x: t.x, y: t.y, height: foot + HULL };
  return { thing: t, foot, top, air: s.air, plain: hiddenHeight(Maths.hypot(t.x - eye.x, t.y - eye.y), eye.eye) < hull.height && !landShuts(world, eye, hull) };
}

/** All of them that show from there now. */
export const thingsSeen = (world: World): ThingSeen[] => (world.look?.things ?? []).flatMap((t) => thingSeen(world, t) ?? []);

const plainWords = (x: string) => x.toLowerCase().replace(/^(?:the|a|an|some) /, "");
/** The thing he names: by its id, as the page sends it; by what the lookout calls it; or by what it is, once he has made it out. Of two with one name, the one not yet made out. */
export function thingNamed(world: World, said: string): LookThing | null {
  const l = world.look, name = plainWords(said); if (!l) return null;
  const of = l.things.filter((t) => t.id === name || (l.found.includes(t.id) && plainWords(t.name) === name) || plainWords(t.glance) === name || plainWords(t.glance).split(" ").includes(name));
  return of.find((t) => t.id === name) ?? of.find((t) => !l.found.includes(t.id)) ?? of[0] ?? null;
}

/** The glass held on it. `shut`: it does not show at all from here; `masts`: only her masts do. */
export function makeOut(world: World, t: LookThing): "made-out" | "masts" | "shut" {
  const s = thingSeen(world, t); if (!s) return "shut"; if (!s.plain) return "masts";
  const l = world.look!; if (!l.found.includes(t.id)) l.found.push(t.id);
  return "made-out";
}

/** Its bearing by the compass, to a degree; nothing is ruled, for none of them is on the chart. */
export function lookBearing(world: World, t: LookThing): number {
  const bearing = Math.round(bearingTo(ours(world).ship, t)) % 360;
  world.look!.bearings[t.id] = { t: world.t, bearing };
  return bearing;
}

/** Which way the place lies from her head (deg, starboard positive). */
export const placeLies = (world: World): number => { const me = ours(world).ship, ts = world.look!.things, mid = { x: ts.reduce((s, t) => s + t.x, 0) / ts.length, y: ts.reduce((s, t) => s + t.y, 0) / ts.length }; return norm180(bearingTo(me, mid) - me.heading); };

/** What shows is looked over this often (s). */
const LOOKS = 10;
/** Each step: the post ashore sees her, and his time at the masthead is counted. */
export function stepLook(world: World, dt: number): GameEvent[] {
  const l = world.look; if (!l || l.ended || world.forecast) return [];
  // Her bottom stove in, there is no more looking.
  if (ours(world).bilged !== undefined || ours(world).ship.aground?.bilged !== undefined) { l.lost = true; return [endLook(world)!]; }
  const out: GameEvent[] = [];
  if (l.alarmAt !== undefined && world.t >= l.alarmAt) { delete l.alarmAt; const given = giveAlarm(world, l.post); if (given) out.push(given); }
  if (postOf(world) === "masthead") {
    delete l.downAt; l.aloft += dt;
    if (Math.floor(l.aloft / LOOKS) !== Math.floor((l.aloft - dt) / LOOKS)) for (const s of thingsSeen(world)) if (!l.glimpsed.includes(s.thing.id)) l.glimpsed.push(s.thing.id);
  } else if (l.aloft > 0 && onDeck(world)) l.downAt ??= world.t;
  return out;
}

/** The first lieutenant asks again after this long (s). */
const ASKS_AGAIN = 900;
/** Whether he may ask if the captain has seen what he wanted, and for the which time; null till he has been up and is on deck again. */
export function lookDone(world: World): number | null {
  const l = world.look; if (!l || l.ended || l.downAt === undefined || !onDeck(world)) return null;
  return Math.floor((world.t - l.downAt) / ASKS_AGAIN);
}
/** The look is over, by the captain's word. */
export function endLook(world: World): GameEvent | null {
  const l = world.look; if (!l || l.ended) return null;
  l.ended = true;
  return { t: world.t, type: "LookEnded", significance: 3, data: { place: l.place } };
}

/** He is asked if he will come down once he has been up so long (s). */
const LONG_UP = 3600;
/** What the orders ask now. */
export function lookStep(world: World): LevelStep | null {
  const l = world.look; if (!l) return null;
  if (l.ended) return { aim: "The look is over." };
  const aim = `See what there is at ${l.name}, and come down when you have seen enough.`;
  if (l.aloft >= LONG_UP && !onDeck(world)) return { aim, remind: "You've been an hour at the masthead, sir. Will you come down? (come down)", yes: "come down" };
  if (l.aloft > 0) return { aim };
  return { aim: `Look into ${l.name}.`, remind: "There's more to be seen over that land from the masthead than from here, sir. Will you go up? (go aloft)", yes: "go aloft" };
}
