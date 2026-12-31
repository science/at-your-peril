/**
 * The con (docs/design/the-con.md): who has the helm and who has the sails.
 *
 * - **The captain has one** when his last order about it stands as he gave it, and the master
 *   carries it out and adds nothing: "set course 270", "set the fore course".
 * - **The master has one** when the captain has given him an aim and left the means to him: a
 *   vessel's course or a course round marks for the helm; a speed, a vessel's speed or "all sail
 *   she'll bear" for the sails; a station on a vessel or laying her aboard for both (the ship). A sail plan the captain
 *   names leaves the master the sails, with that plan as his ceiling (T160); a single sail ordered stays the captain's.
 *
 * This only reads who holds what, from the work in hand. The rules that pass it from one to the
 * other are those of `issueOrder`, which `people-aboard.md` M4 will turn into a table; this is the
 * first half of that table.
 */
import type { GameEvent } from "./types.ts";
import { ours, type Vessel, type World } from "./world.ts";

export type Holder = "captain" | "master";
/** A piece of the master's work that holds the helm, the sails or both. */
export type ConWork = "route" | "beat" | "alongside" | "station" | "her-course" | "her-speed" | "own-speed" | "carry-sail" | "plan" | "under-way" | "refit" | "anchoring" | "keep-off";
export interface Con {
  helm: Holder;
  sails: Holder;
  /** The master's work that holds each (null when the captain has it). */
  helmWork: ConWork | null;
  sailWork: ConWork | null;
}

/** Who has the helm and the sails of a ship (ours unless another is named). */
export function conOf(world: World, v: Vessel = ours(world)): Con {
  const { crew } = v;
  const alongside = crew.task?.kind === "alongside";
  // Hauling off to refit, the ship is his until she is refitted (T26).
  const refit = v.order?.spec.kind === "refit" && v.order.status === "active";
  // Hove to off a place, and worked back to it as the stream sets her off (keep-off.ts): the ship is his until another order.
  const keeping = v === ours(world) && !!world.keepOff?.holds;
  const helmWork: ConWork | null = refit ? "refit"
    : crew.underWay ? "under-way"
    // Bringing her to an anchor (anchoring.md, A5): the ship is his until she is brought up.
    : v.comingTo || v.layingBack || v.anchorThere?.arrived ? "anchoring"
    : alongside ? "alongside"
    : crew.station?.conned ? "station"
    : crew.route ? "route"
    : crew.task?.kind === "beat" ? "beat"
    : crew.herCourse ? "her-course"
    : keeping ? "keep-off"
    : null;
  const sailWork: ConWork | null = refit ? "refit"
    : crew.underWay ? "under-way"
    : v.comingTo || v.layingBack || v.anchorThere?.arrived ? "anchoring"
    : keeping ? "keep-off"
    : alongside ? "alongside"
    : crew.station ? (crew.station.conned ? "station" : "her-speed")
    : crew.speed ? "own-speed"
    // Hove to, he shifts no sail under "all she'll bear" (officers.ts): the order waits until she fills.
    : v.sailOrder?.spec.kind === "carry-sail" && v.sailOrder.status === "active" && crew.manoeuvre?.kind !== "heave-to" ? "carry-sail"
    // (Bare poles ordered are no ceiling to keep sails under: he has none to work, and says nothing of having them.)
    // A plan the captain named is the master's ceiling (T160): he keeps the sails under it, but not hove to, at anchor or aground, nor in the seconds before she is known to float (she lifts and touches by turns).
    : v === ours(world) && world.officers.carrying?.ceiling && crew.manoeuvre?.kind !== "heave-to" && !crew.moored && !v.ship.aground && v.clearSince === undefined && world.officers.carrying.ceiling.name !== "bare poles" ? "plan"
    : null;
  return { helm: helmWork ? "master" : "captain", sails: sailWork ? "master" : "captain", helmWork, sailWork };
}

/** Whether the same people hold the helm and the sails in both. */
export const sameHands = (a: Con, b: Con): boolean => a.helm === b.helm && a.sails === b.sails;

/**
 * The helm or the sails changed hands during a step of the world, with no order of the captain's
 * given in it. `step`: the next order of a sequence he gave was taken up, which is told and never
 * stops the game. Otherwise the master has given something back because his task is done (or he
 * could not go on with it), and the game stops for the captain's orders under normal auto-pause
 * as under aggressive (the user, 2026-12-07); taking something up never stops it.
 */
export function handsChanged(t: number, was: Con, now: Con, events: GameEvent[]): GameEvent | null {
  if (sameHands(was, now)) return null;
  // A yaw and its return are told in the master's own words, who has the helm and when it comes back (the agent's UAT,
  // 2026-12-19: "The helm is yours, sir" in the middle of a yaw, stopping the game).
  if (events.some((e) => e.type === "YawToFire" || e.type === "YawDone" || e.type === "WorksBack")) return null;
  const step = events.some((e) => e.type === "OrderStepDone");
  // Come to the place she was making for, he heaves her to there: "she steers south by east" was of the course she stood in on, in the same breath (a newcomer's play, 2026-12-30).
  const lies = events.some((e) => e.type === "OrderCompleted" && e.data?.kind === "make-for" && e.data.place && !["early", "through", "anchors"].some((k) => e.data![k] !== undefined));
  const gaveBack = (was.helm === "master" && now.helm === "captain") || (was.sails === "master" && now.sails === "captain");
  return { t, type: "HandsChanged", significance: !step && gaveBack ? 2 : 0, data: { was, now, ...(step ? { step: true } : {}), ...(lies ? { lies: true } : {}) } };
}
