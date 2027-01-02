/**
 * A level's written orders (tickets.md T93; the user's UAT of the landing, 2026-12-18: "goals unclear ... no
 * objectives with clarity at all"). The orders are plain data on the world, set by each level's builder: from whom
 * they come, their text, and the places the god view frames on at the start. What they ask at each moment comes
 * from a pure function for each level, looked up by its id: the aim the status line shows, and what the first
 * lieutenant reminds the captain of when that aim has stood a while with no order from him.
 */
import * as Maths from "../core/maths.ts";
import type { Pt } from "../core/relative.ts";
import { norm180 } from "../core/angles.ts";
import { anchorageStep } from "./anchorage-aims.ts";
import { landingStep } from "./landing-aims.ts";
import { patrolStep } from "./patrol-aims.ts";
import { channelStep } from "./channel-aims.ts";
import { cliffStep } from "./cliff-aims.ts";
import { convoyStep } from "./convoy-aims.ts";
import { pickupStep } from "./pickup-aims.ts";
import { keepPassage } from "./stand-in-offer.ts";
import { raidStep } from "./raid-aims.ts";
import { falseLightsStep } from "./night-fleet-watch.ts";
import { boardingStep } from "./boarding-aims.ts";
import { sortieStep } from "./sortie-aims.ts";
import { picketStep } from "./picket-aims.ts";
import { lookStep } from "./harbour-look.ts";
import { ours, type GameEvent, type World } from "./world.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { aimAbout, ANCHORS } from "./kept.ts";
import { leeRoomPoint } from "./pilotage.ts";
import { waypointName, type Passing } from "./waypoints.ts";

export { bearingWords } from "./bearing-words.ts";

export interface LevelOrders {
  /** The level's name: "landing", "anchorage", "raid", "raid-night". */
  id: string;
  /** Whom they come from: "Captain Philippe d'Auvergne, Prince de Bouillon, at Jersey". */
  from: string;
  /** The orders' paragraphs, in the period's words; the printer wraps them. */
  lines: string[];
  /** A heading for each paragraph, for the page, where they are folded away one by one (written-orders.ts). */
  heads: string[];
  /**
   * How he stands when it begins, and what his officers and the pilot have given him to do it by: not in the order, and read after it, each under its
   * heading (the user, 2026-12-28: "what you are ordered to do, and where you are right now and what you are trying to accomplish").
   */
  notes?: { head: string; text: string; /** Long, and wanted a piece at a time: shut on the page till he opens it. */ shut?: true }[];
  /**
   * The places they name, in the world's plane: framed with the ship in the god view at the start, and labelled. `anchor`:
   * she is to come to an anchor there, so the master, made for it, heaves to on it with less room to leeward (leeRoomPoint).
   * `through`: she is to pass through it and not to lie there. He takes her right to it, whatever is under its lee, and
   * puts her on this track (deg true), the set allowed for, for the captain to go on by.
   */
  places?: (Pt & { id: string; name: string; anchor?: boolean; through?: number; /** On the chart by the captain's pencil, and not by the engraver (channel-entry.ts). */ pencilled?: true; passing?: Passing })[];
  /** The orders look for a gale (the anchorage's "a westerly gale is looked for"): the master plans her swing for the long service. */
  galeLooked?: true;
  /**
   * Hove to short of a place in the orders by the master's rule (the lee room): the place, and where she was hove to by
   * his reckoning (shifted with it when a line of soundings puts it right). While she lies within a few cables of it she
   * is lying off the place, as the orders ask (landing-aims.ts, `lyingOff`).
   */
  heldShort?: { place: string; x: number; y: number };
  /** Kept by `stepLevelOrders`: the aim of the moment, since when it has stood unchanged with no order, the last reminder. */
  aim?: string;
  same?: string;
  quietSince?: number;
  /** The course the captain last ordered (a steer order), kept after the order is done and the helm holds it. */
  steered?: number;
  remindedAt?: number;
  /** How many times he has reminded him of this step. */
  reminded?: number;
  /** The captain has steered for a place in the orders, or she has lain off it, since the aim last changed: reminded hourly. */
  toward?: true;
  /** The captain has given an order for the helm since the level began: she is his, and the master does not offer to take her in (stand-in-offer.ts). */
  sent?: true;
  /** He has asked to be called when their light shows, or said "wait for the light": he is not offered it again (call-offer.ts). What the offer says, and when it was worked out. */
  called?: true;
  call?: { t: number; facts: Record<string, string> };
  /** The step last told in answer to "next" (stepForNext). */
  nexted?: string;
  /** What he has said no to since the aim last changed, each by its key (keyOf): not put to him again. */
  refused?: string[];
  /** What he last proposed, reminding the captain, and when: a yes does it (proposedOrders). Any order given drops it. */
  proposed?: { words: string; yes?: string; t: number; /** What a no to it refuses. */ key?: string };
  /** When the level began, and what the master made then of the way to the place. */
  began?: number;
  passage?: { seconds: number; far: number; foul: boolean };
  /** The way to the place of the night's work as he makes it now, and when he worked it out (`passageNow`, stand-in-offer.ts). */
  made?: { t: number; seconds: number };
}

/** What a level's orders ask now: the aim, and the next step the first lieutenant reminds the captain of, if any. */
export interface LevelStep {
  aim: string;
  /** The aim without what the clock alone changes in it (the tide left on the bar): while this stands it is the same aim, and his quiet is counted on. */
  same?: string;
  remind?: string;
  /** What a yes to the reminder orders, where it is not the first of the orders in its parenthesis. */
  yes?: string;
  /** Their light is overdue and the ship under no order to close the place: never put off to the hour, for the stream carries her while he waits (T224). */
  late?: true;
  /** What she is about by his order can no longer be done: told as soon as it is so, though she is making for the place. */
  atOnce?: true;
  /** The night's one task, or part of it: at "next" he asks for it each time, till he has a yes or a no (the rehearsal of mission 2, 2026-12-29). */
  task?: true;
  /** A warning: given of himself once, and not again though it goes unanswered. */
  once?: true;
  /** What it tells him of the water at the beach (beach-water.ts): that she would be there on the last of it; or all that there is to tell, and it is not said over again. */
  water?: "little" | "told";
}

/** Each level's step function, by its id: one line each. */
const LEVEL_STEPS: Readonly<Record<string, (world: World) => LevelStep | null>> = {
  "first-command": convoyStep,
  pickup: pickupStep, "pickup-bay": pickupStep,
  landing: landingStep,
  "landing-patrol": patrolStep,
  "cliff-path": cliffStep,
  "pickup-watched": cliffStep,
  "false-lights": falseLightsStep,
  "called-on-deck": sortieStep, picket: picketStep, "look-in": lookStep,
  boarders: boardingStep, "boarders-repel": boardingStep, "hand-to-hand": boardingStep,
  "pilots-channel": channelStep,
  anchorage: anchorageStep,
  raid: raidStep, "raid-night": raidStep,
};

/** The first lieutenant reminds the captain after this long (s) with the same aim and no order, and again after as long. */
export const REMIND_AFTER = 20 * 60;
/**
 * Once the captain has steered for a place in the orders, or she has lain off it, the reminder comes at most this often (s)
 * till the aim changes (21's play of the pickup night, the coordinator's word, 2026-12-18: at 16:20, 16:40 and 17:00, each
 * stopping the game, the last with her darkened and two miles off).
 */
export const REMIND_AFTER_STEERED = 60 * 60;
/** The longest he leaves between reminders of the same step (s). */
const REMIND_MOST = 2 * 3600;

/** A place named in the level's written orders, or marked by the captain on his chart (waypoints.ts), by its id; null if there is none so. */
export function orderedPlace(world: World, id: string): NonNullable<LevelOrders["places"]>[number] | null {
  const p = world.levelOrders?.places?.find((q) => q.id === id), w = p ? undefined : world.waypoints?.find((q) => q.id === id);
  return p ?? (w ? { id: w.id, name: waypointName(w), x: w.x, y: w.y, pencilled: true } : null);
}

/**
 * Where the master steers to make for a place in the orders (75's find; the user's E2): where it lies from where
 * he reckons she is, so his reckoning's error carries her as far wrong. Null if the orders name no such place.
 */
export function placeTarget(world: World, id: string): Pt | null {
  const p = orderedPlace(world, id);
  if (!p) return null;
  const me = ours(world).ship, r = reckonedOf(world);
  return { x: p.x + (me.x - r.x), y: p.y + (me.y - r.y) };
}

/** What the level's orders ask now, and the step the first lieutenant would remind the captain of; null in a level without written orders. */
export function levelStep(world: World): LevelStep | null {
  const lo = world.levelOrders;
  return lo ? LEVEL_STEPS[lo.id]?.(world) ?? null : null;
}

/** Where the party of a raid lands: the place in the plan that the captain has settled, or the cove before he has settled one. Undefined where there is no raid to be made. */
export function landingPlace(world: World): NonNullable<World["shorePlaces"]>[number] | undefined {
  if (!world.raidGround) return undefined;
  const plan = world.raid?.plan ?? world.raidDue?.plan, places = world.shorePlaces ?? [];
  return places.find((p) => p.id === (plan?.place ?? "cove")) ?? places[0];
}

/**
 * The place a night's work is done at: the beach the service names; in a raid, where the party lands, and not the battery that its orders name first
 * (the user, 2026-12-28); else the first place the orders name (T218).
 */
export function servicePlace(world: World): (Pt & { id: string; name: string }) | null {
  const beach = world.service ? world.shorePlaces?.find((p) => p.id === world.service!.place) : landingPlace(world);
  return (beach && orderedPlace(world, beach.id)) ?? world.levelOrders?.places?.[0] ?? null;
}

/**
 * Where the master would lie, asked to stand in to so far (m) from a place, on the side of it she is now: the point, or
 * the nearest to it with room to leeward (leeRoomPoint). By his reckoning, as the place is.
 */
export function standInPoint(world: World, place: Pt, d: number): Pt {
  const me = ours(world).ship, at = reckonedOf(world), far = Maths.hypot(at.x - place.x, at.y - place.y) || 1;
  const p = { x: place.x + ((at.x - place.x) / far) * d, y: place.y + ((at.y - place.y) / far) * d };
  const off = { x: me.x - at.x, y: me.y - at.y };
  const q = world.coast ? leeRoomPoint(world, ours(world), { x: p.x + off.x, y: p.y + off.y }) : p;
  return world.coast ? { x: q.x - off.x, y: q.y - off.y } : p;
}

/** The aim of the moment, for the status line and the pages, by how things stand now and not at the last step: the clock stops on the step that changes it. Null in a level without written orders. */
export function levelAim(world: World): string | null {
  if (world.raidLevel?.ended) return null; // the party back and the letter written: what was asked last is not asked still
  return levelStep(world)?.aim ?? world.levelOrders?.aim ?? null;
}

/** The captain has given an order: the reminder waits again. */
export function noteCaptain(world: World): void {
  if (world.levelOrders) world.levelOrders.quietSince = world.t;
}

/** Within this (deg) of a place's bearing by his reckoning, a course is steering for it: two points. */
const STEERING_FOR = 22.5;

function steersFor(world: World, heading: number, within = STEERING_FOR): boolean {
  const r = reckonedOf(world);
  return (world.levelOrders?.places ?? []).some((p) => Math.abs(norm180((Maths.atan2(p.x - r.x, p.y - r.y) * 180) / Math.PI - heading)) <= within);
}

/**
 * The aims before the friends' light is due, closing the cove or lying off it (landing-aims.ts, pickup-aims.ts): the hourly
 * reminder holds across them, and ends when the light is due or the work moves on.
 */
const BEFORE_THE_LIGHT = /^(?:Close |Lie off .* until )/;

/** Within this (deg) of a place's bearing, with way on her, a course is closing it: four points. */
const CLOSING = 45;
/** The way on her (m/s through the water) for a course to close a place: a knot. */
const CLOSING_WAY = 0.514;

/**
 * The captain says "next" with the friends' light seen and a step of the night's work his to order: the step, told at once
 * and not after twenty minutes, and once (where-the-night-goes.md: a newcomer's "next" ran past the light, and the light was
 * lost). Null when there is none, or the boat is being worked: then "next" runs time on.
 */
export function stepForNext(world: World): string | null {
  // In the pilot's channel there is the men's fetching yet, and the way out, when the four are landed.
  if ((world.service?.ended && !(world.channel && world.service.ended === "landed")) || ours(world).boats.work || !world.lanterns?.some((l) => l.watch?.reported !== undefined)) return null;
  const said = tellStep(world);
  if (said) return said;
  // The night's one task is asked for till he has an answer: the second "next" ran two hours past the light they had answered, with the four aboard.
  // With another officer's question asked since, there is one before him already; one left open from before it stands behind the night's work (2026-12-30:
  // the master's, whether to turn her head, stood from four o'clock, and "next" ran by the friends' light until there was no water left to land anybody).
  const step = levelStep(world), words = step?.remind ?? "", open = world.officers.inquiry;
  if (!step?.task || !words.endsWith(")") || (open && open.at > (world.levelOrders!.remindedAt ?? -Infinity)) || refused(world, step)) return null;
  noteCaptain(world);
  propose(world, step);
  return mustAnswer(words);
}
/** What he has asked already, asked again of a captain who would run on past it. */
export const mustAnswer = (words: string): string => `I must have ${words.includes("?") ? "a yes or a no" : "an answer"} to this, sir. ${words.replace(/, sir(?=[,:.])/, "")}`;

/** What a no refuses: the step, by its aim, without what the clock alone changes in it. */
const keyOf = (step: LevelStep): string => `${step.same ?? step.aim}${step.late ? "|late" : ""}`;
const refused = (world: World, step: LevelStep): boolean => !!world.levelOrders?.refused?.includes(keyOf(step));

/** The captain has said no to what was proposed: it is not put to him again till the aim is another (the user: to be stopped again and again after a "no" is "quite annoying"). */
export function refuseProposed(world: World): void {
  const lo = world.levelOrders, p = lo?.proposed;
  if (!lo || !p) return;
  if (p.key) lo.refused = [...(lo.refused ?? []), p.key];
  delete lo.proposed;
}

/** The next step told at the captain's asking; null if there is none, or it is the one last told so, or he has said no to it. */
export function tellStep(world: World): string | null {
  const lo = world.levelOrders, step = levelStep(world), remind = step?.remind;
  if (!lo || !remind || lo.nexted === remind || refused(world, step)) return null;
  lo.nexted = remind;
  lo.quietSince = lo.remindedAt = world.t;
  lo.reminded = (lo.reminded ?? 0) + 1;
  propose(world, step);
  return remind;
}

const propose = (world: World, step: LevelStep): void => { if (step.water && world.channel) world.channel.waterTold = step.water; world.levelOrders!.proposed = { words: step.remind!, ...(step.yes ? { yes: step.yes } : {}), t: world.t, key: keyOf(step) }; };

/** The step told in answer to "what now?": a yes to it gives the order, as a yes to the reminder does, and an officer's question that was open before it is put again after. `words`: what he was told. */
export function toldStep(world: World, words: string): void {
  const step = levelStep(world);
  if (!world.levelOrders || !step) return;
  if (step.remind?.endsWith(")") && words.includes(step.remind)) return propose(world, step);
  // The order that he puts after the aim itself ("she'd have to have sail on her. (set the topsails)"), there being nothing to remind of.
  if (!step.remind && /\((?!orders: )[^()]+\)$/.test(words)) propose(world, { ...step, remind: words });
}

/** Orders put after an answer of the master's or of any officer ("The way out from here is by the channel, sir. (weigh anchor; steer north by west)"): a yes to it gives them. */
export function saidOrders(world: World, words: string): string {
  if (world.levelOrders && /\((?!orders: )[^()]+\)$/.test(words)) world.levelOrders.proposed = { words, t: world.t };
  return words;
}

/** A reminder is answered yes or no within this long (s). */
const ANSWERED_IN = 300;
/**
 * What the first lieutenant has just proposed, as the orders he put after it: "(weigh anchor; steer north by west)" is one and then the other, "(stand out to sea; or
 * come back tomorrow)" one or the other, and a yes is the first. Null if he has proposed nothing lately, or nothing the captain could say.
 */
export function proposedOrders(world: World): { order: string; then: string[] } | null {
  const p = world.levelOrders?.proposed;
  return p && world.t - p.t <= ANSWERED_IN ? stillProposed(world) : null;
}
/** The same however long ago: it lies before the captain until it is done, and may be told no for as long (session.ts, `alertsOf`). */
export function stillProposed(world: World): { order: string; then: string[] } | null {
  const p = world.levelOrders?.proposed;
  if (!p) return null;
  const all = (/\(([^()]*)\)$/.exec(p.words)?.[1] ?? "").split("; ").filter(Boolean).map((x) => x.replace(/^then /, ""));
  if (p.yes) return { order: p.yes, then: [] };
  const [order, ...rest] = all;
  return order && order !== "next" ? { order, then: rest.some((x) => x.startsWith("or ")) ? [] : rest } : null;
}

/**
 * She is making for a place by the captain's order, or weighing her anchor to do it (2026-12-28: he asked for the order he had just been given): and not by the
 * master's own, working her back to where he keeps her (keep-off.ts).
 */
export function makingFor(world: World): boolean {
  const me = ours(world), o = me.order;
  if ([...(me.afterWeigh ?? []), ...(aimAbout(world, ANCHORS)?.then ?? [])].some((x) => x.kind === "make-for")) return true;
  return o?.spec.kind === "make-for" && o.status === "active" && !world.keepOff;
}

/** Each step: the aim of the moment kept, and the reminder given when it is due. */
export function stepLevelOrders(world: World): GameEvent[] {
  const lo = world.levelOrders;
  if (lo) keepPassage(world);
  const step = lo ? LEVEL_STEPS[lo.id]?.(world) : null;
  if (!lo || !step) return [];
  lo.aim = step.aim;
  if ((step.same ?? step.aim) !== lo.same) { lo.same = step.same ?? step.aim; lo.quietSince = step.atOnce ? world.t - REMIND_AFTER : world.t; delete lo.remindedAt; delete lo.reminded; delete lo.refused; if (!BEFORE_THE_LIGHT.test(lo.aim)) delete lo.toward; }
  // Making for a place by the captain's order is not standing idle: the reminder waits until she is there.
  // On the ground she closes nothing: the friends' light showed for three hours, and he held his tongue because she was still "steering for the cove" (a newcomer's play, 2026-12-28).
  // Nor at anchor: "south", steered up the channel before she let go, kept him silent from five till the bar had shut (played on the page, 2026-12-29).
  const making = ours(world).order, fast = !!ours(world).ship.aground, moored = !!ours(world).crew.moored;
  if (!fast && makingFor(world) && !step.atOnce) lo.quietSince = world.t;
  // Nor is steering for one himself: a course within two points of a place in the orders, by the master's reckoning.
  // Only a course the captain ordered: the steer order is done once she is steady on it, and the helm keeps the
  // course; the course she starts the level on is not his (the anchorage begins heading for the anchorage).
  const helm = ours(world).crew.helm.order;
  if (making?.spec.kind === "steer") lo.steered = making.spec.heading;
  else if (making) delete lo.steered;
  // A course of his that closes a place, with way on her, does what the reminder would ask: it waits, and once he has
  // steered so the reminder comes at most once an hour.
  if (!fast && !moored && lo.steered !== undefined && helm.kind === "course" && helm.heading === lo.steered) {
    if (steersFor(world, helm.heading)) { lo.quietSince = world.t; lo.toward = true; }
    else if (steersFor(world, helm.heading, CLOSING) && ours(world).ship.u >= CLOSING_WAY) lo.quietSince = world.t;
  }
  if (!fast && makingFor(world)) lo.toward = true;
  if (!step.remind) {
    // Lying off with nothing to remind him of: once there, the reminder comes at most once an hour.
    if (/^Lie off/.test(step.aim)) lo.toward = true;
    return [];
  }
  if (refused(world, step) || (step.once && lo.reminded)) return [];
  const since = Math.max(lo.quietSince ?? world.t, lo.remindedAt ?? -Infinity);
  // The same step again: twice as long each time, to two hours (T218: twenty-two times in one night).
  if (world.t - since < Math.min(REMIND_MOST, (lo.toward && !step.late && !step.atOnce ? REMIND_AFTER_STEERED : REMIND_AFTER) * Maths.pow(2, lo.reminded ?? 0))) return [];
  lo.remindedAt = world.t;
  lo.reminded = (lo.reminded ?? 0) + 1;
  // With an officer's question open, a yes is the answer to that.
  if (!world.officers.inquiry) propose(world, step);
  return [{ t: world.t, type: "LevelReminder", significance: 2, data: { level: lo.id, words: step.remind, ...(step.late ? { late: true } : {}) } }];
}
