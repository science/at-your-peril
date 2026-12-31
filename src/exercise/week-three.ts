/**
 * The week as three choices (docs/design/the-week.md, "Three choices"; T260; the user, 2026-12-28: "three mornings that matter, with the other days passing in a few lines"). A choice is two days' work, given on the first,
 * the third and the fifth morning, and done on the first of its two days that allows it. This is the rule alone: when a thing would be done, and what comes next in a week. What the days between come to is week-between.ts.
 * The days, the weather and the dice are the week's own, as they were. A week that does not say that it goes by this (`Week.three`) has a choice every morning, and all of this lets it alone.
 */
import { DAY_HOURS, passageHours } from "./week-bay.ts";
import { endOf } from "./week-hours.ts";
import { isLeeShore, NO_LANDING_FORCE, weekDays, type Choice, type DayLog, type Week } from "./week.ts";

/** The days that a choice takes, and how many there are. */
const DAYS = 2, CHOICES = 3;
/** From eight in the morning to six the next, while it is still dark: as long a passage as she can make and not be seen at the end of it. */
export const STAND_HOURS = 22;

/** The first day on which there are orders to give: the second, if the first was spent on the hole that a rock had made. */
export const firstDay = (week: Week): number => (week.log[0]?.outcome === "repaired" ? 2 : 1);
/** The mornings on which he chooses. In a week of seven days the last choice has a day over; in one of five it has one day. */
export const choiceMornings = (week: Week): number[] => Array.from({ length: CHOICES }, (_, i) => firstDay(week) + i * DAYS).filter((d) => d <= weekDays(week));
/** Whether this is a morning on which he chooses: every one, in an older week. */
/** A week by hours (T290) has none of the three choices: he may lay off what he likes whenever he is at the chart; and how much there is still time for is reckoned in the same pieces of two days, for those who only ask whether it is much or little. */
const piecesLeft = (week: Week): number => Math.max(1, Math.min(CHOICES, Math.ceil((endOf(week) - week.hours!.at) / (24 * DAYS))));
export const isChoice = (week: Week): boolean => !week.three || !!week.hours || choiceMornings(week).includes(week.day);
/** Which choice it is, of how many. */
export function choiceNumber(week: Week): { n: number; of: number } { const all = choiceMornings(week); return { n: all.filter((d) => d <= week.day).length, of: all.length }; }
/** The choices that are left, with this one; in an older week, the days. */
export const choicesLeft = (week: Week): number => (week.hours ? piecesLeft(week) : week.three ? choiceMornings(week).filter((d) => d >= week.day).length : weekDays(week) - week.day + 1);
/** The last day of the choice in whose days this one is. */
export const lastOfChoice = (week: Week): number => (week.hours ? weekDays(week) : week.three ? (choiceMornings(week).find((d) => d > week.day) ?? weekDays(week) + 1) - 1 : week.day);
/** How many days this choice has, from this morning: one, in an older week. */
export const daysOfChoice = (week: Week): number => lastOfChoice(week) - week.day + 1;
/** The morning of the choice before the one that is before him now, or of this one on its second day: all since then is news to him. */
export const newsFrom = (week: Week): number => (week.three && !week.hours ? choiceMornings(week).filter((d) => d < week.day).at(-1) ?? 1 : week.day - 1);

/** The last thing that was done or tried, whatever days have passed since: of an older week, the last day. */
export const lastDeed = (week: Week): DayLog | undefined => week.log.filter((l) => !l.between).at(-1);

/** The same, if it was done since the choice before this one, and so is news this morning. */
export const newsDeed = (week: Week): DayLog | undefined => { const l = lastDeed(week); return l && l.day >= newsFrom(week) ? l : undefined; };

/** Why a thing must wait for the second day of its choice. */
export type Wait = "far" | "lee-shore" | "no-landing";
/** The day on which a thing would be done if he ordered it now, by this morning's wind: today, or tomorrow and why; or null, if neither would serve. Whether tomorrow's wind will let her nobody knows. */
export function whenDone(week: Week, c: Choice): { day: 0 } | { day: 1; why: Wait } | null {
  if (!("district" in c) || c.kind === "stand") return { day: 0 };
  // By hours, there is no day on which it must be done: only whether she could be there before she is wanted at the cove.
  if (week.hours) return week.hours.at + passageHours(week.station, c.district, week.weather[week.day - 1]!) < endOf(week) ? { day: 0 } : null;
  const w = week.weather[week.day - 1]!, hours = passageHours(week.station, c.district, w), why: Wait | undefined = isLeeShore(w.from) ? "lee-shore" : hours > DAY_HOURS ? "far" : (c.kind === "raid" || c.kind === "take") && w.force >= NO_LANDING_FORCE ? "no-landing" : undefined;
  if (!why) return { day: 0 };
  return week.day < lastOfChoice(week) && hours <= STAND_HOURS ? { day: 1, why } : null;
}

/** The vessel that she found yesterday by looking into a harbour, if the orders let him try for her. */
export function justFound(week: Week): Extract<Choice, { kind: "take" }> | undefined {
  const l = week.log.at(-1), c = l?.choice; if (!week.three || isChoice(week) || l?.outcome !== "looked" || c?.kind !== "look") return undefined;
  const t = week.temptations.find((x) => x.harbour === c.harbour && x.state === "there" && x.known !== undefined && x.kind !== "convoy");
  return t && { kind: "take", district: c.district, temptation: t.id };
}

/**
 * What comes next: he chooses; the week is over; a raid or a vessel is to be settled today (`found`: she was found by yesterday's look, and he has not ordered it); what was ordered is done today, and needs no word of his; it must wait
 * another day; it is spent, for the wind has kept her off; or the day passes.
 */
/** Whether the week is done. By hours it may be the last day's evening before she is home. */
export const weekOver = (week: Week): boolean => (week.hours ? !!week.hours.back : week.day > weekDays(week));
export type Step = { do: "choose" } | { do: "over" } | { do: "pass" } | { do: "ask" | "do" | "kept-off"; choice: Choice; found?: true } | { do: "wait"; choice: Choice; why: Wait };
export function nextStep(week: Week): Step {
  if (week.hours) return week.hours.back ? { do: "over" } : { do: "choose" };
  if (week.day > weekDays(week)) return { do: "over" };
  if (isChoice(week)) return { do: "choose" };
  const hand = week.three!.hand;
  if (hand) {
    const when = whenDone(week, hand), settles = hand.kind === "raid" || (hand.kind === "take" && week.temptations.find((t) => t.id === hand.temptation)?.kind !== "convoy");
    if (when?.day === 1) return { do: "wait", choice: hand, why: when.why };
    if (when) return { do: settles ? "ask" : "do", choice: hand };
    // Off it, with the wind off the land, but too much sea for a boat: she goes in to look at the beach, and comes away.
    return { do: isLeeShore(week.weather[week.day - 1]!.from) ? "kept-off" : "do", choice: hand };
  }
  const found = justFound(week);
  return found && whenDone(week, found)?.day === 0 ? { do: "ask", choice: found, found: true } : { do: "pass" };
}
