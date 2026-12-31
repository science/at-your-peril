/**
 * The fishermen's jetty at Saint-Quay (docs/design/the-weeks-plan-as-built.md, "The jetty"; T290, WP7; the user, 2026-12-30). The causeway of Le Portrieux was built of stone in 1726, and stood till about 1824; the harbour dries, so that a boat can lie at it for some hours about high water and at no other time. Somebody aboard knows of it, and
 * says so once at the council. It must be arranged for on one night, by a man put ashore with money to speak with the fisherman who keeps it, and on a later night a party may be landed there, dry and all together, close to the battery. The risk is the fisherman: what he was paid, and who else has paid him. Only in a week that goes by hours.
 * What a landing there is worth is in storming.ts, and the words of it in storming-words.ts. This is the rule of the arrangement.
 */
import type { Rng } from "../core/rng.ts";
import { waterAt } from "./cutting-out.ts";
import { SITES } from "./storming.ts";
import type { DistrictId } from "./week-bay.ts";
import { dayOf, endOf, highOn, nightOn, timeWords } from "./week-hours.ts";
import type { Week } from "./week.ts";

/** Where it is, and the battery that it is landed at for. */
export const JETTY_DISTRICT: DistrictId = "saint-quay", JETTY_BATTERY = "saint-quay";
/**
 * What the captain may send, out of his own pocket, in gold, for nobody on that coast would take the paper money: a louis was twenty-four livres, or as near as may be a pound. A fisherman or a seaman of that coast had some thirty livres in a month (an ESTIMATE from the wages of the French coasting trade), so that five louis is four months of it, and twenty-five is the
 * best part of two years, or a share in a boat.
 */
export type Louis = 5 | 25;
export const PURSES: readonly Louis[] = [5, 25];

export interface Jetty {
  /** Who spoke of it, and the day. */
  by: "royalist" | "pilot"; day: number;
  /** He has been told that a man who takes our money may take theirs. */
  warned?: true;
  /** What was paid, and the hour at which the man was put ashore with it. `sold`: he has told the soldiers; `tells`: a boat sent in first would see it. Nobody aboard knows either, and nothing that is told him says so before he has been there. */
  paid?: { at: number; louis: Louis; sold?: true; tells?: true };
  /** It is of no more use: a party has landed there, or soldiers were seen at it. */
  done?: true;
}

/** From the boat's leaving the ship to her coming back: the pull in and out, and two hours for a man to walk to the house, wake him, come to terms and walk down again (an ESTIMATE). */
export const SPEAK = 3;
/**
 * How often in a hundred he sells us (ESTIMATES; nothing in our sources counts it). A man who has had a small sum for a great risk owes nobody much, and the reward for telling of a landing would be more; one who has been given two years' wages has something to lose by it, and there is still his wife's cousin. This coast was half royalist, and smuggled,
 * and did not love the soldiers, or it would be oftener. Where it is already roused there are officers going from door to door with money and questions, and it is oftener by so much.
 */
export const SELLS: Readonly<Record<Louis, number>> = { 5: 30, 25: 10 }, ASKED_ABOUT = 25;
/** If he has, how often a boat's crew who lie off the end of it for five minutes and listen will see or hear something of thirty men who have been lying there in December for some hours (an ESTIMATE). */
export const SHOWS = 70;

/** The bargain made: thrown for when it is made, and never told. `roused`: how far the place is above its ordinary watch. */
export function bargain(at: number, louis: Louis, roused: number, rng: Rng): NonNullable<Jetty["paid"]> {
  const die = (_what: string) => 1 + Math.floor(rng.next() * 100), sells = die("the fisherman sells them"), shows = die("it is seen from a boat that he has");
  return { at, louis, ...(sells <= SELLS[louis] + ASKED_ABOUT * roused ? { sold: true as const, ...(shows <= SHOWS ? { tells: true as const } : {}) } : {}) };
}

/** Whether it could still be of use when it is first spoken of: a week by hours, the battery standing, and a night to arrange it in and a night after that. */
export const worthTelling = (week: Week): boolean => !!week.hours && !week.jetty && week.targets[JETTY_BATTERY] === "standing" && nightOn(week, dayOf(week.hours.at) + 1).dark + SPEAK < endOf(week);
/** Whether a man may be put ashore to arrange it. */
export const maySpeak = (week: Week): boolean => !!week.hours && !!week.jetty && !week.jetty.paid && week.targets[JETTY_BATTERY] === "standing";

/** Whether there is water at it at an hour of the week, for as long as it takes to land. */
const wet = (week: Week, t: number): boolean => [t, t + 0.5].every((x) => waterAt(highOn(week, dayOf(x)), x, SITES[JETTY_BATTERY]!.jetty!.afloat) !== "aground");
/** How it stands with a landing there at an hour: it would serve; there is no water; or it is the same night, and the man asked for a day to speak to the others. Undefined, where nothing has been arranged, or it is of no more use. */
export function jettyAt(week: Week, t: number): "serves" | "dry" | "too-soon" | undefined {
  const j = week.jetty; if (!week.hours || !j?.paid || j.done || week.targets[JETTY_BATTERY] !== "standing") return undefined;
  return dayOf(t) <= dayOf(j.paid.at) ? "too-soon" : wet(week, t) ? "serves" : "dry";
}
/** The same, as a night of storming.ts has it. */
export const jettyTonight = (week: Week, t: number): { water: boolean; sold?: true; tells?: true } | undefined => {
  const now = jettyAt(week, t), p = week.jetty?.paid; return now === "serves" || now === "dry" ? { water: now === "serves", ...(p!.sold ? { sold: true } : {}), ...(p!.tells ? { tells: true } : {}) } : undefined;
};

/** The hours of the dark of a day's night in which there is water at it. */
export function wetHours(week: Week, day: number): { from: number; to: number }[] {
  const { dark, first } = nightOn(week, day), out: { from: number; to: number }[] = []; let from: number | undefined;
  for (let t = dark; t <= first + 0.01; t += 0.25) { const now = wet(week, t); if (now && from === undefined) from = t; if (from !== undefined && (!now || t + 0.25 > first + 0.01)) { if (t - from >= 0.5) out.push({ from, to: t }); from = undefined; } }
  return out;
}
/** The same in words, as the master would write it on the chart: "from dark until about ten o'clock in the evening, and from about half past four in the morning until it is light". */
export function wetWords(week: Week, day: number): string {
  const { dark, first } = nightOn(week, day);
  return wetHours(week, day).map(({ from, to }) => `from ${from <= dark + 0.01 ? "dark" : timeWords(from)} until ${to >= first - 0.26 ? "it is light" : timeWords(to)}`).join(", and ");
}
