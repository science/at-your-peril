/** The strip of hours over the plan (docs/design/the-weeks-plan-as-built.md; T290, WP3): all the time that is left before she must be back at the cove, with its days and nights, the moon and the high waters, and each leg upon it. For the chart's page. */
import { place } from "../coast/places.ts";
import { dayOf, endOf, highsIn, moonsIn, nightOn, type Leg } from "./week-hours.ts";
import { isWrong, reckon, type Plan } from "./week-legs.ts";
import { hourWords, stationName, weekday } from "./week-plan-words.ts";
import type { Week } from "./week.ts";

/** What a block is drawn as: under sail, standing off, by day in sight of the land, or the boats away. */
export type Work = "sail" | "wait" | "seen" | "boats" | "home";
export interface Block { n: number; from: number; to: number; work: Work; words: string; hours: string; wrong?: true; guessed?: true }
export interface Strip {
  from: number; to: number;
  /** Each midnight, with the day that begins at it; and the one that it is now, at the beginning. */
  days: { at: number; name: string; short: string }[];
  /** From when the light begins to go, through the dark, until it is day. */
  nights: { sunset: number; dark: number; first: number; sunrise: number }[];
  moons: { from: number; to: number }[];
  highs: number[];
  blocks: Block[];
  /** The way home from the end of all that is laid off, when it is not a leg already. */
  home?: { from: number; to: number; late?: true };
}

const WORK: Readonly<Record<Leg["kind"], Work>> = { sail: "sail", home: "home", wait: "wait", look: "seen", harbour: "seen", show: "seen", land: "boats", boats: "boats", speak: "boats" };
/** A word or two upon the block, for what will not go into it is under the pointer. */
function short(leg: Leg): string {
  switch (leg.kind) {
    case "sail": return stationName(leg.to); case "home": return "home"; case "wait": return "wait"; case "look": return "look"; case "harbour": return place(leg.harbour).name; case "show": return "shown"; case "land": return "land"; case "boats": return "boats"; case "speak": return "a man ashore";
  }
}

export function stripOf(week: Week, plan: Plan = reckon(week)): Strip {
  const from = week.hours!.at, end = endOf(week), to = Math.max(end, plan.ends.at, plan.home.arrives), days: Strip["days"] = [{ at: from, name: weekday(week, from), short: weekday(week, from).slice(0, 3) }], nights: Strip["nights"] = [];
  for (let t = 24 * (Math.floor(from / 24) + 1); t < to; t += 24) days.push({ at: t, name: weekday(week, t), short: weekday(week, t).slice(0, 3) });
  for (let d = Math.max(1, dayOf(from) - 1); d <= dayOf(to); d++) { const { sunset, dark, first, sunrise } = nightOn(week, d); if (sunrise > from && sunset < to) nights.push({ sunset, dark, first, sunrise }); }
  const last = plan.legs.at(-1)?.leg.kind === "home";
  return {
    from, to, days, nights, moons: moonsIn(week, from, to), highs: highsIn(week, from, to),
    blocks: plan.legs.map((r, i) => ({ n: i + 1, from: r.from, to: r.to, work: WORK[r.leg.kind], words: short(r.leg), hours: `${hourWords(week, r.from)} to ${hourWords(week, r.to, r.from)}`, ...(r.why.some(isWrong) ? { wrong: true as const } : {}), ...(r.guessed ? { guessed: true as const } : {}) })),
    ...(last || !plan.home.hours || !plan.legs.length ? {} : { home: { from: plan.home.from, to: plan.home.arrives, ...(plan.home.spare < 0 ? { late: true as const } : {}) } }),
  };
}
