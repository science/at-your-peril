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
import { curvatureDrop, hiddenHeight } from "../core/horizon.ts";
import type { Pt } from "../core/shapes.ts";
import { depthAt, tideHeight } from "../coast/coast.ts";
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
  /** What the eye has of it, from its shape alone: "two masts in the road". */
  glance: string;
  /** What it is, once made out: "the lugger". */
  name: string;
  /** What he sees of it through the glass, a sentence or two. */
  told: string;
  /** What the glass gives of a vessel whose hull the land hides: her masts, and how she may be rigged. */
  rig?: string;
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
  /** Made out with the glass, by id, in the order that he found them. Nothing else is in his notes, and nothing else has a name on the page (the user, 2027-01-01). */
  found: string[];
  /** Vessels of which the glass gave him the masts over the land, and no hull. */
  rigs?: string[];
  /** When each hull was last open to him, so that the lookout says it once each time that one opens, and not for a rock that she goes by. */
  open?: Record<string, number>;
  bearings: Record<string, { t: number; bearing: number }>;
  /** How long he has been at the masthead (s), and when he was back on deck after it. */
  aloft: number;
  downAt?: number;
  /** He has been told how a thing is made out. */
  told?: true;
  ended?: true;
  /** She is lost on the rocks. */
  lost?: true;
}

/**
 * A vessel is made out when her hull shows from so far above her waterline (m): all but the foot of it. Over the land less of her than that is masts, and a strip of bulwark that tells nobody what ports she has; and what
 * cannot be seen is said to be unseen (2027-01-01).
 */
const HULL = 1;

/** A low island's crest is narrow: the line to a hull is looked along this closely (m). */
const CREST = 15;

/** How a thing stands to his eye: its foot and its top above the water (m), how plain it is through the air (0 to 1), and whether enough of it shows to be made out. */
export interface ThingSeen { thing: LookThing; foot: number; top: number; air: number; plain: boolean }

/** One thing as it shows from where his eye is now, or from another post of hers; null when it does not. */
export function thingSeen(world: World, t: LookThing, post = postOf(world)): ThingSeen | null {
  const me = ours(world), eye = { x: me.ship.x, y: me.ship.y, eye: eyeOf(me, post) }, foot = Math.max(0, -depthAt(world, t)), top = foot + t.tall;
  // A row of boats, or a rank of men, is no small thing as one boat is, and is not lost so soon.
  const s = seeing(world, me, post, { id: t.id, x: t.x, y: t.y, height: Math.max(SMALL, top) });
  if (s.clarity <= 0 || (top < SMALL && landShuts(world, eye, { x: t.x, y: t.y, height: top }))) return null;
  if (t.kind !== "vessel") return { thing: t, foot, top, air: s.air, plain: true };
  // `landShuts` takes the sea for flat. Three miles off she is a metre and a half below that, and land half way to her hides half as much more of her.
  const d = Maths.hypot(t.x - eye.x, t.y - eye.y), hull = { x: t.x, y: t.y, height: foot + HULL };
  return { thing: t, foot, top, air: s.air, plain: hiddenHeight(d, eye.eye) < hull.height && !landShuts(world, eye, { ...hull, height: hull.height - curvatureDrop(d) / 2 }, CREST) };
}

/** All of them that show from there now. */
export const thingsSeen = (world: World): ThingSeen[] => (world.look?.things ?? []).flatMap((t) => thingSeen(world, t) ?? []);

const plainWords = (x: string) => x.toLowerCase().replace(/^(?:the|a|an|some) /, "");
/** Her masts over the land, as they are spoken of: "two masts over the land". */
const mastsOf = (t: LookThing): string => { const x = t.rig!.split(",")[0]!; return x.charAt(0).toLowerCase() + x.slice(1); };
/** What a thing is called now: what he has made out of it, in the words that he was told, and by its shape till then. */
export const nameNow = (l: HarbourLook, t: LookThing): string => (l.found.includes(t.id) ? t.name : l.rigs?.includes(t.id) ? mastsOf(t) : t.glance);
/** Whether he has had it in his glass, or her masts at the least. */
export const hasName = (l: HarbourLook, t: LookThing): boolean => l.found.includes(t.id) || !!l.rigs?.includes(t.id);
/** Whether there is more of her to be had by the glass than he has: he had her masts, and her hull is open now. */
export const moreOf = (l: HarbourLook, s: ThingSeen): boolean => s.plain && !l.found.includes(s.thing.id) && !!l.rigs?.includes(s.thing.id);
/** The thing he names: by its id, as the page sends it; by its shape; or by what it is, once he has made it out. Of two with one name, the one not yet made out. */
export function thingNamed(world: World, said: string): LookThing | null {
  const l = world.look, name = plainWords(said); if (!l) return null;
  const of = l.things.filter((t) => t.id === name || ((l.found.includes(t.id) || l.rigs?.includes(t.id)) && plainWords(nameNow(l, t)) === name) || plainWords(t.glance) === name || plainWords(t.glance).split(" ").includes(name));
  return of.find((t) => t.id === name) ?? of.find((t) => !l.found.includes(t.id)) ?? of[0] ?? null;
}

/** The glass held on it. `shut`: it does not show at all from here; `masts`: only her masts do. */
export function makeOut(world: World, t: LookThing, post = postOf(world)): "made-out" | "masts" | "shut" {
  const s = thingSeen(world, t, post), l = world.look!; if (!s) return "shut";
  if (!s.plain) { if (!(l.rigs ??= []).includes(t.id)) l.rigs.push(t.id); return "masts"; }
  if (!l.found.includes(t.id)) l.found.push(t.id);
  return "made-out";
}

/** So far on (s) the water is looked at, to know which way the tide goes. */
const TIDE_GOES = 900;
/** What is written down of a vessel whose masts were all that anybody had of her, with when there will be more: her masthead and ours go up with the tide together, and the stream of the flood sets a ship to where she opens. Null for one made out, or not looked at. */
export function mastsOnly(world: World, t: LookThing): string | null {
  const l = world.look!; if (t.kind !== "vessel" || l.found.includes(t.id) || !l.rigs?.includes(t.id)) return null;
  const many = (t.many ?? 1) > 1, me = ours(world).ship, makes = tideHeight(world, world.t + TIDE_GOES, me) > tideHeight(world, world.t, me);
  return `${t.rig} ${many ? "Their hulls were" : "Her hull was"} not seen. There'll be more of ${many ? "them" : "her"} to be seen ${makes ? "when the flood has made" : "on the flood"}.`;
}

/** Its bearing by the compass, to a degree; nothing is ruled, for none of them is on the chart. */
export function lookBearing(world: World, t: LookThing): number {
  const bearing = Math.round(bearingTo(ours(world).ship, t)) % 360;
  world.look!.bearings[t.id] = { t: world.t, bearing };
  return bearing;
}

/** Which way the place lies from her head (deg, starboard positive). */
export const placeLies = (world: World): number => { const me = ours(world).ship, ts = world.look!.things, mid = { x: ts.reduce((s, t) => s + t.x, 0) / ts.length, y: ts.reduce((s, t) => s + t.y, 0) / ts.length }; return norm180(bearingTo(me, mid) - me.heading); };

/** What shows is looked over this often (s); and a hull shut in for longer than this is worth a word when it opens again. */
const LOOKS = 10, SHUT = 180;
/** Each step: the post ashore sees her, and his time at the masthead is counted. */
export function stepLook(world: World, dt: number): GameEvent[] {
  const l = world.look; if (!l || l.ended || world.forecast) return [];
  // Her bottom stove in, there is no more looking.
  if (ours(world).bilged !== undefined || ours(world).ship.aground?.bilged !== undefined) { l.lost = true; return [endLook(world)!]; }
  const out: GameEvent[] = [];
  if (l.alarmAt !== undefined && world.t >= l.alarmAt) { delete l.alarmAt; const given = giveAlarm(world, l.post); if (given) out.push(given); }
  if (postOf(world) === "masthead") {
    delete l.downAt; l.aloft += dt;
    if (Math.floor(l.aloft / LOOKS) !== Math.floor((l.aloft - dt) / LOOKS)) {
      const open = thingsSeen(world).filter((s) => s.plain && s.thing.kind === "vessel").map((s) => s.thing.id);
      // Her masts were all that he had of her in the glass, and she is opening from behind the land.
      const now = open.filter((id) => l.rigs?.includes(id) && !l.found.includes(id) && world.t - (l.open?.[id] ?? -Infinity) > SHUT);
      if (now.length) out.push({ t: world.t, type: "HullOpens", significance: 2, data: { many: now.length + (l.things.find((t) => t.id === now[0])!.many ?? 1) - 1 } });
      for (const id of open) (l.open ??= {})[id] = world.t;
    }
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
  const has = [...l.found, ...(l.rigs ?? []).filter((id) => !l.found.includes(id))].map((id) => nameNow(l, l.things.find((t) => t.id === id)!)), made = has.length ? ` You have made out ${has.length > 1 ? `${has.slice(0, -1).join(", ")} and ` : ""}${has.at(-1)}.` : "";
  const aim = `See what there is at ${l.name}, and come down when you have seen enough.${made}`;
  if (l.aloft >= LONG_UP && !onDeck(world)) return { aim, remind: "You've been an hour at the masthead, sir. Will you come down? (come down)", yes: "come down" };
  if (l.aloft > 0) return { aim };
  return { aim: `Look into ${l.name}.${made}`, remind: "There's more to be seen over that land from the masthead than from here, sir. Will you go up? (go aloft)", yes: "go aloft" };
}
