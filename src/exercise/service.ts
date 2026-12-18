/**
 * Mission 2 joined into the career (mission-2-joined.md; the user's direction, 2026-12-17): its parts in order, the
 * landing night and then the week, and what each part's end writes into the career. Pure: the career in, the
 * career out.
 */
import type { Career } from "./career.ts";
import { recordAttempt, recordOutcome } from "./standing.ts";
import { createWeek, type Choice, type Week } from "./week.ts";
import { anchoragePlayed, raidPlayed, type AnchoragePlayed, type RaidPlayed } from "./week-day.ts";

export const SERVICE = "a-particular-service" as const;

/** The part of mission 2 the career stands at. */
export function servicePart(c: Career): "landing" | "week" | "pickup" {
  return c.service?.part ?? "landing";
}

/**
 * The landing night ended (the landing level's `world.service.ended`): landed, the week begins, its seed drawn from
 * the night's; not landed by daylight, the night counts as an honest attempt and the career stays at it.
 */
export function landingEnded(c: Career, ended: "landed" | "boat-out" | "not-landed" | "taken-off" | "left-ashore", seed: number): Career {
  if (ended === "not-landed" || ended === "taken-off" || ended === "left-ashore") return recordAttempt(c, SERVICE);
  return { ...structuredClone(c), service: { ...c.service, part: "week", landed: ended, week: createWeek(seed) } };
}

/** A morning's choice played as a level from the career: the raid on Erquy (J3), or the blow ridden out at anchor (J4). */
export type InHand = Extract<Choice, { kind: "raid" }> | Extract<Choice, { kind: "anchorage" }>;

/** Whether a morning's choice is played as a level from the career, not left to the officers. */
export function playedInHand(c: Choice): c is InHand {
  return (c.kind === "raid" && c.battery === "erquy") || c.kind === "anchorage";
}

/** A day taken in hand: the level to play it, waiting on its end. */
export function dayInHand(c: Career, choice: InHand, night: boolean): Career {
  return { ...structuredClone(c), service: { ...c.service, pending: { choice, night } } };
}

/** The level of a day in hand: the raid by day or by night, or the anchorage. */
export function inHandLevel(p: NonNullable<NonNullable<Career["service"]>["pending"]>): string {
  if (p.choice.kind === "anchorage") return "anchorage";
  return p.night ? "raid-night" : "raid";
}

/** The anchorage level's options for the day in hand: the day's wind for the blow, and no stranger (J4). */
export function anchorageOptionsFor(c: Career): { blow: { from: number }; stranger: false } | null {
  const week = c.service?.week;
  if (c.service?.pending?.choice.kind !== "anchorage" || !week) return null;
  return { blow: { from: week.weather[week.day - 1]!.from }, stranger: false };
}

/**
 * The anchorage played (J4): its end put into the week and the day ended, the evening's report kept. Wrecked, the
 * day is not over for the week: the career offers it again, with the evening's words of what happened.
 */
export function anchorageEnded(c: Career, r: AnchoragePlayed): Career {
  const sv = c.service;
  if (!sv?.week || sv.pending?.choice.kind !== "anchorage") return c;
  const { pending: _done, ...rest } = sv;
  if (r.outcome === "wrecked") {
    return { ...structuredClone(c), service: { ...rest, evening: "Master: She drove ashore in the cove in the worst of the blow, sir, and bilged. (The day is to be played again.)" } };
  }
  const week = structuredClone(sv.week);
  const { words } = anchoragePlayed(week, r);
  return { ...structuredClone(c), service: { ...rest, week, evening: words } };
}

/** The raid played (J3): its result put into the week, the day ended, and the evening's report kept to be shown. */
export function raidEnded(c: Career, r: RaidPlayed | null): Career {
  const sv = c.service;
  if (!sv?.week || sv.pending?.choice.kind !== "raid") return c;
  const week = structuredClone(sv.week);
  const { words } = raidPlayed(week, sv.pending.choice, r);
  const { pending: _done, ...rest } = sv;
  return { ...structuredClone(c), service: { ...rest, week, evening: words } };
}

/** The week as it stands after a day, kept in the career. */
export function weekKept(c: Career, week: Week): Career {
  return { ...structuredClone(c), service: { ...c.service, week: structuredClone(week) } };
}

/** The six days done: the pickup night is next (J5). */
export function weekDone(c: Career): Career {
  return { ...structuredClone(c), service: { ...c.service, part: "pickup" } };
}

/**
 * The pickup night ended (J5): the passengers taken off end the mission, its outcome by what the week did
 * (a-particular-service.md, "Outcomes"): one battery destroyed is par ("approved": nothing of this service goes in
 * the Gazette, J7), a second or a prize as well is better, none is empty. Its close is the scene "service-close". Left ashore at daybreak, the night counts as an honest attempt and stays ahead.
 */
export function pickupEnded(c: Career, ended: "landed" | "boat-out" | "not-landed" | "taken-off" | "left-ashore"): Career {
  if (ended !== "taken-off") return recordAttempt(c, SERVICE);
  const week = c.service?.week;
  const destroyed = week ? Object.values(week.targets).filter((s) => s === "destroyed").length : 0;
  const prizes = week?.prizes.length ?? 0;
  return recordOutcome(c, SERVICE, destroyed >= 2 || (destroyed >= 1 && prizes > 0) ? "distinguished" : destroyed >= 1 ? "approved" : "empty", {});
}
