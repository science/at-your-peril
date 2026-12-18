/**
 * Mission 2 joined into the career (mission-2-joined.md; the user's direction, 2026-12-17): its parts in order, the
 * landing night and then the week, and what each part's end writes into the career. Pure: the career in, the
 * career out.
 */
import type { Career } from "./career.ts";
import { recordAttempt, recordOutcome } from "./standing.ts";
import { createWeek, type Week } from "./week.ts";

export const SERVICE = "a-particular-service" as const;

/** The part of mission 2 the career stands at. */
export function servicePart(c: Career): "landing" | "week" {
  return c.service?.part ?? "landing";
}

/**
 * The landing night ended (the landing level's `world.service.ended`): landed, the week begins, its seed drawn from
 * the night's; not landed by daylight, the night counts as an honest attempt and the career stays at it.
 */
export function landingEnded(c: Career, ended: "landed" | "boat-out" | "not-landed", seed: number): Career {
  if (ended === "not-landed") return recordAttempt(c, SERVICE);
  return { ...structuredClone(c), service: { ...c.service, part: "week", landed: ended, week: createWeek(seed) } };
}

/** The week as it stands after a day, kept in the career. */
export function weekKept(c: Career, week: Week): Career {
  return { ...structuredClone(c), service: { ...c.service, week: structuredClone(week) } };
}

/**
 * The six days done: until the pickup is built (mission-2-joined.md, J5), the week's end ends the mission, at par
 * ("gazetted"), and the career goes on.
 */
export function serviceDone(c: Career): Career {
  return recordOutcome(c, SERVICE, "gazetted", {});
}
