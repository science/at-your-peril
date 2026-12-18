/**
 * A level's written orders (tickets.md T93; the user's UAT of the landing, 2026-12-18: "goals unclear ... no
 * objectives with clarity at all"). The orders are plain data on the world, set by each level's builder: from whom
 * they come, their text, and the places the god view frames on at the start. What they ask at each moment comes
 * from a pure function for each level, looked up by its id: the aim the status line shows, and what the first
 * lieutenant reminds the captain of when that aim has stood a while with no order from him.
 */
import type { Pt } from "../core/relative.ts";
import { norm180 } from "../core/angles.ts";
import { anchorageStep } from "./anchorage-aims.ts";
import { landingStep } from "./landing-aims.ts";
import { pickupStep } from "./pickup-aims.ts";
import { raidStep } from "./raid-aims.ts";
import { ours, type GameEvent, type World } from "./world.ts";
import { reckonedOf } from "./dead-reckoning.ts";

export { bearingWords } from "./bearing-words.ts";

export interface LevelOrders {
  /** The level's name: "landing", "anchorage", "raid", "raid-night". */
  id: string;
  /** Whom they come from: "Captain Philippe d'Auvergne, Prince de Bouillon, at Jersey". */
  from: string;
  /** The orders' paragraphs, in the period's words; the printer wraps them. */
  lines: string[];
  /**
   * The places they name, in the world's plane: framed with the ship in the god view at the start, and labelled. `anchor`:
   * she is to come to an anchor there, so the master, made for it, heaves to on it with less room to leeward (leeRoomPoint).
   */
  places?: (Pt & { id: string; name: string; anchor?: boolean })[];
  /** The orders look for a gale (the anchorage's "a westerly gale is looked for"): the master plans her swing for the long service. */
  galeLooked?: true;
  /** Kept by `stepLevelOrders`: the aim of the moment, since when it has stood unchanged with no order, the last reminder. */
  aim?: string;
  quietSince?: number;
  /** The course the captain last ordered (a steer order), kept after the order is done and the helm holds it. */
  steered?: number;
  remindedAt?: number;
}

/** What a level's orders ask now: the aim, and the next step the first lieutenant reminds the captain of, if any. */
export interface LevelStep {
  aim: string;
  remind?: string;
}

/** Each level's step function, by its id: one line each. */
const LEVEL_STEPS: Readonly<Record<string, (world: World) => LevelStep | null>> = {
  pickup: pickupStep,
  landing: landingStep,
  anchorage: anchorageStep,
  raid: raidStep, "raid-night": raidStep,
};

/** The first lieutenant reminds the captain after this long (s) with the same aim and no order, and again after as long. */
export const REMIND_AFTER = 20 * 60;

/** A place named in the level's written orders, by its id; null if the orders name none so. */
export function orderedPlace(world: World, id: string): NonNullable<LevelOrders["places"]>[number] | null {
  return world.levelOrders?.places?.find((p) => p.id === id) ?? null;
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

/** The aim of the moment, for the status line; null in a level without written orders. */
export function levelAim(world: World): string | null {
  return world.levelOrders?.aim ?? null;
}

/** The captain has given an order: the reminder waits again. */
export function noteCaptain(world: World): void {
  if (world.levelOrders) world.levelOrders.quietSince = world.t;
}

/** Within this (deg) of a place's bearing by his reckoning, a course is steering for it: two points. */
const STEERING_FOR = 22.5;

function steersFor(world: World, heading: number): boolean {
  const r = reckonedOf(world);
  return (world.levelOrders?.places ?? []).some((p) => Math.abs(norm180((Math.atan2(p.x - r.x, p.y - r.y) * 180) / Math.PI - heading)) <= STEERING_FOR);
}

/** Each step: the aim of the moment kept, and the reminder given when it is due. */
export function stepLevelOrders(world: World): GameEvent[] {
  const lo = world.levelOrders;
  const step = lo ? LEVEL_STEPS[lo.id]?.(world) : null;
  if (!lo || !step) return [];
  if (step.aim !== lo.aim) { lo.aim = step.aim; lo.quietSince = world.t; delete lo.remindedAt; }
  // Making for a place by the captain's order is not standing idle: the reminder waits until she is there.
  const making = ours(world).order;
  if (making?.spec.kind === "make-for" && making.status === "active") lo.quietSince = world.t;
  // Nor is steering for one himself: a course within two points of a place in the orders, by the master's reckoning.
  // Only a course the captain ordered: the steer order is done once she is steady on it, and the helm keeps the
  // course; the course she starts the level on is not his (the anchorage begins heading for the anchorage).
  const helm = ours(world).crew.helm.order;
  if (making?.spec.kind === "steer") lo.steered = making.spec.heading;
  else if (making) delete lo.steered;
  if (lo.steered !== undefined && helm.kind === "course" && helm.heading === lo.steered && steersFor(world, helm.heading)) lo.quietSince = world.t;
  if (!step.remind) return [];
  const since = Math.max(lo.quietSince ?? world.t, lo.remindedAt ?? -Infinity);
  if (world.t - since < REMIND_AFTER) return [];
  lo.remindedAt = world.t;
  return [{ t: world.t, type: "LevelReminder", significance: 2, data: { level: lo.id, words: step.remind } }];
}
