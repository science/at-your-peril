/**
 * Two things that a captain may do against all advice, and that come out as he was told (docs/design/the-wounded-first.md; the user, 2026-12-30). Men sent in again before they have slept: "that's required or the consequences are dire of
 * pushing the men (solidiers, marines, sailors) too hard". And the same battery again, after it has beaten them off: "warned as reckless and yields severe casualities and failure". Neither is forbidden. Each is warned of when it is laid
 * off, and once more before the boats go (week-plan-words.ts); what it does to the chances is in storming.ts and cutting-out.ts, at Erquy, left to chance, in week-day.ts, and played, in raid-warned.ts. Only in a week that goes by hours.
 */
import type { DayLog, Week } from "./week.ts";

/** How long it is before men who have been ashore all night, or at the oars, are fit to go again: they eat, and sleep, and it is the next night. */
export const RESTED = 12;
/** With no more than so many hours of it they are as weary as they can be; and at the least, short of the twelve, they are half so (ESTIMATES). */
const NO_REST = 6, AT_LEAST = 0.5;
/** When a party or the boats that have really been away were last back, by the log; long ago, if they never were. Those who were called back before they landed have sat in a boat for an hour, and are fit to go again. */
export const lastBack = (week: Week): number => Math.max(-Infinity, ...week.log.filter((l) => l.until !== undefined && (l.choice.kind === "raid" || l.choice.kind === "take") && l.outcome !== "avoided" && l.raid?.went !== "turned" && (l.raid || l.night || l.led || l.how === "in-hand")).map((l) => l.until!));

/** How weary those are who would leave the ship at an hour: nothing, when they have had their twelve hours; one, when they have had next to none. */
export function wearyAt(week: Week, at = week.hours?.at ?? 0): number {
  const had = at - lastBack(week); if (!week.hours || had >= RESTED - 0.01) return 0;
  return 1 - (AT_LEAST * Math.max(0, had - NO_REST)) / (RESTED - NO_REST);
}
/** When they were last beaten off from a battery, if they ever were; it is so for the rest of the week. */
export const beatenAt = (week: Week, battery: string): DayLog | undefined => (week.hours ? week.log.filter((l) => l.choice.kind === "raid" && l.choice.battery === battery && l.outcome === "beaten-off").at(-1) : undefined);
