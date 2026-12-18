/**
 * A level's written orders (tickets.md T93; the user's UAT of the landing, 2026-12-18: "goals unclear ... no
 * objectives with clarity at all"). The orders are plain data on the world, set by each level's builder: from whom
 * they come, their text, and the places the god view frames on at the start. What they ask at each moment comes
 * from a pure function for each level, looked up by its id: the aim the status line shows, and what the first
 * lieutenant reminds the captain of when that aim has stood a while with no order from him.
 */
import type { Pt } from "../core/relative.ts";
import { landingStep } from "./landing-aims.ts";
import { raidStep } from "./raid-aims.ts";
import type { GameEvent, World } from "./world.ts";

export { bearingWords } from "./bearing-words.ts";

export interface LevelOrders {
  /** The level's name: "landing", "anchorage", "raid", "raid-night". */
  id: string;
  /** Whom they come from: "Captain Philippe d'Auvergne, Prince de Bouillon, at Jersey". */
  from: string;
  /** The orders' paragraphs, in the period's words; the printer wraps them. */
  lines: string[];
  /** The places they name, in the world's plane: framed with the ship in the god view at the start, and labelled. */
  places?: (Pt & { id: string; name: string })[];
  /** Kept by `stepLevelOrders`: the aim of the moment, since when it has stood unchanged with no order, the last reminder. */
  aim?: string;
  quietSince?: number;
  remindedAt?: number;
}

/** What a level's orders ask now: the aim, and the next step the first lieutenant reminds the captain of, if any. */
export interface LevelStep {
  aim: string;
  remind?: string;
}

/** Each level's step function, by its id: one line each. */
const LEVEL_STEPS: Readonly<Record<string, (world: World) => LevelStep | null>> = {
  landing: landingStep,
  raid: raidStep, "raid-night": raidStep,
};

/** The first lieutenant reminds the captain after this long (s) with the same aim and no order, and again after as long. */
export const REMIND_AFTER = 20 * 60;

/** The aim of the moment, for the status line; null in a level without written orders. */
export function levelAim(world: World): string | null {
  return world.levelOrders?.aim ?? null;
}

/** The captain has given an order: the reminder waits again. */
export function noteCaptain(world: World): void {
  if (world.levelOrders) world.levelOrders.quietSince = world.t;
}

/** Each step: the aim of the moment kept, and the reminder given when it is due. */
export function stepLevelOrders(world: World): GameEvent[] {
  const lo = world.levelOrders;
  const step = lo ? LEVEL_STEPS[lo.id]?.(world) : null;
  if (!lo || !step) return [];
  if (step.aim !== lo.aim) { lo.aim = step.aim; lo.quietSince = world.t; delete lo.remindedAt; }
  if (!step.remind) return [];
  const since = Math.max(lo.quietSince ?? world.t, lo.remindedAt ?? -Infinity);
  if (world.t - since < REMIND_AFTER) return [];
  lo.remindedAt = world.t;
  return [{ t: world.t, type: "LevelReminder", significance: 2, data: { level: lo.id, words: step.remind } }];
}
