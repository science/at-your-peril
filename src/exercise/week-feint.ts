/**
 * The feint (docs/design/the-week-in-three.md, "The feint"; T278; the user, 2026-12-29: "conduct a surprise raid, then show the ship in on another location but don't raid it, then conduct a second raid in a different location. This scatters
 * the defenses and confuses the defenders. Without that middle showing of the ship, the second raid should be harder"). After a raid that was heard every battery on the coast sits up for her, until she has been shown somewhere else and the
 * soldiers have marched there. It is read from the log and kept nowhere. What it costs a raid is in storming.ts; at Erquy, left to chance, in week-day.ts, and played, in raid-warned.ts.
 */
import { leftOf } from "./week-attention.ts";
import type { DistrictId } from "./week-bay.ts";
import type { Choice, DayLog, Week } from "./week.ts";

type RaidLog = DayLog & { choice: Extract<Choice, { kind: "raid" }> };
/** The last raid that was heard, and the days after it; a party that nobody saw, or that was never sent, has woken nobody. */
function lastRaid(week: Week): { raid: RaidLog; since: DayLog[] } | undefined {
  const i = week.log.map((l) => l.choice.kind === "raid" && (["destroyed", "spiked", "beaten-off"].includes(l.outcome) || !!l.woke)).lastIndexOf(true);
  return i < 0 ? undefined : { raid: week.log[i] as RaidLog, since: week.log.slice(i + 1) };
}
/** The place where the people on shore had a sight of her by day, and nobody landed: she was shown off it, or looked into a harbour there, for they see her either way (the user, 2026-12-30); or looked at the landing from close in, or from well out and was noticed (T290). Every look is by day; one by night, if there is ever such a thing, is none. */
export const seenOff = (l: DayLog): DistrictId | undefined => ((l.choice.kind === "show" && l.outcome === "seen") || (l.choice.kind === "look" && l.outcome === "looked" && !l.dark) || (l.choice.kind === "beach" && l.outcome === "looked" && (l.choice.from === "near" || !!l.noticed)) ? l.choice.district : undefined);
/** Where they have gone to look for her since that raid: the last place, neither the one that was raided nor `d`, where she was seen so. */
const shownAt = (raid: RaidLog, since: readonly DayLog[], d: DistrictId): DistrictId | undefined => since.flatMap((l) => { const at = seenOff(l); return at && at !== raid.choice.district && at !== d ? [at] : []; }).at(-1);

/** The day of the raid that the coast last heard of. */
export const heardOn = (week: Week): number | undefined => lastRaid(week)?.raid.day;

/** The raid for which they are sitting up at a place, if they are. On a coast that was warned they do so all the week, and it is no worse for this; and an older week has nothing of it. */
export function sitUpFor(week: Week, d: DistrictId): RaidLog | undefined {
  const last = week.three && !week.alarmed ? lastRaid(week) : undefined;
  return last && !shownAt(last.raid, last.since, d) ? last.raid : undefined;
}
/** After a raid, where the soldiers have been drawn off to, so that this place is the easier. */
export function drawnTo(week: Week, d: DistrictId): DistrictId | undefined {
  const last = week.three && !week.alarmed ? lastRaid(week) : undefined;
  return last && shownAt(last.raid, last.since, d);
}

/** Whether to be seen off a place now would draw them off from another that might be raided next: they are sitting up there, and this is neither that place nor the one where she was last. */
export const wouldDraw = (week: Week, d: DistrictId, next: DistrictId): boolean => { const raid = sitUpFor(week, next); return !!raid && d !== next && d !== raid.choice.district; };

/** How much of a place's attention is only the noise of the raid that they are sitting up for: it is not to make the next one harder twice. At the same place it is another thing, for there they know her. */
export function noiseCounted(week: Week, d: DistrictId): number {
  const raid = sitUpFor(week, d); if (!raid || raid.choice.district === d) return 0;
  return leftOf(raid.choice.district, raid.outcome === "destroyed" ? "destroyed" : "raid", d, week.day - raid.day);
}
