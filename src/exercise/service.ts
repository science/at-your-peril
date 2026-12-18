/**
 * Mission 2 joined into the career (mission-2-joined.md; the user's direction, 2026-12-17): its parts in order, the
 * landing night and then the week, and what each part's end writes into the career. Pure: the career in, the
 * career out.
 */
import type { Career } from "./career.ts";
import { recordAttempt, recordOutcome } from "./standing.ts";
import { createWeek, type Choice, type Week } from "./week.ts";
import { raidPlayed, type RaidPlayed } from "./week-day.ts";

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

/** Whether a morning's choice is played as a level from the career, not left to the officers (J3: the raid on Erquy). */
export function playedInHand(c: Choice): c is Extract<Choice, { kind: "raid" }> {
  return c.kind === "raid" && c.battery === "erquy";
}

/** A day taken in hand: the level to play it, waiting on its end. */
export function dayInHand(c: Career, choice: Extract<Choice, { kind: "raid" }>, night: boolean): Career {
  return { ...structuredClone(c), service: { ...c.service, pending: { choice, night } } };
}

/** The level of a day in hand: the raid by day or by night. */
export function inHandLevel(p: NonNullable<NonNullable<Career["service"]>["pending"]>): string {
  return p.night ? "raid-night" : "raid";
}

/** The raid played (J3): its result put into the week, the day ended, and the evening's report kept to be shown. */
export function raidEnded(c: Career, r: RaidPlayed | null): Career {
  const sv = c.service;
  if (!sv?.week || !sv.pending) return c;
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
 * (a-particular-service.md, "Outcomes"): one battery destroyed is par, a second or a prize as well is better, none
 * is empty. Left ashore at daybreak, the night counts as an honest attempt and stays ahead.
 */
export function pickupEnded(c: Career, ended: "landed" | "boat-out" | "not-landed" | "taken-off" | "left-ashore"): Career {
  if (ended !== "taken-off") return recordAttempt(c, SERVICE);
  const week = c.service?.week;
  const destroyed = week ? Object.values(week.targets).filter((s) => s === "destroyed").length : 0;
  const prizes = week?.prizes.length ?? 0;
  return recordOutcome(c, SERVICE, destroyed >= 2 || (destroyed >= 1 && prizes > 0) ? "distinguished" : destroyed >= 1 ? "gazetted" : "empty", {});
}
