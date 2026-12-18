/**
 * The week at the terminal (docs/design/the-week.md, model 9; WK9): a state machine like the career flow, fed the
 * lines typed and handing back lines to print. Each morning at eight the master's and the first lieutenant's
 * report and the day's choices, numbered; the day's choice is the game's control, not an order through the parser
 * (Decided here, 7). On a day blowing onto the land the master questions standing in. Every day is left to the
 * officers and reported that evening until the episodes are built (WK7). The seventh morning, the week's report.
 */
import { wrap } from "../exercise/intro.ts";
import { districtOf } from "../exercise/week-bay.ts";
import { place } from "../coast/places.ts";
import { createWeek, isLeeShore, WEEK_DAYS, type Week } from "../exercise/week.ts";
import { BATTERY_NAMES, dayName, morningChoices, morningReport, reportDay, weekReport, type Choice } from "../exercise/week-day.ts";
import type { FlowResult } from "./career-flow.ts";

/** The level's name: `npm start the-week`. Not in the level menu yet, so that no level's number moves. */
export const WEEK_LEVEL = "the-week";

export interface WeekFlow {
  week: Week;
  /** A choice the master has questioned, waiting on the captain's word. */
  questioned?: Choice;
}

/** A choice as it is offered in the morning. */
export function choiceLabel(week: Week, c: Choice): string {
  if (c.kind === "offing") return "Lie in the offing, out of sight of the land.";
  if (c.kind === "show") return `Show her off ${districtOf(c.district).name}.`;
  if (c.kind === "look") return `Look into ${place(c.harbour).name}.`;
  if (c.kind === "raid") return `Raid ${BATTERY_NAMES[c.battery] ?? c.battery}.`;
  const t = week.temptations.find((x) => x.id === c.temptation)!, harbour = place(t.harbour).name;
  if (t.kind === "convoy") return `Go after the convoy in ${harbour} (a corvette guards it, and the orders forbid her).`;
  return `Cut out the ${t.kind === "privateer" ? "privateer lugger" : "gun-boat"} in ${harbour}.`;
}

const FOOTER = (n: number) => `(Choose 1 to ${n}; quit to leave the week.)`;
const MENU: FlowResult["then"] = { menu: true };

/** Paragraphs wrapped for the terminal, a blank line between them. */
const paras = (ps: string[]) => ps.flatMap((p, i) => [...(i ? [""] : []), ...wrap(p)]);

function morningLines(week: Week): string[] {
  const cs = morningChoices(week);
  return [
    "", `THE MORNING OF ${dayName(week.day, true).toUpperCase()}  (day ${week.day} of ${WEEK_DAYS})`, "",
    ...paras(morningReport(week)), "", "What are your orders for the day, sir?",
    ...cs.flatMap((c, i) => wrap(`${i + 1}. ${choiceLabel(week, c)}`, "     ", "  ")), "", FOOTER(cs.length),
  ];
}

/** A new week from its seed, on its first morning. */
export function openWeek(seed: number): { flow: WeekFlow; lines: string[] } {
  const flow: WeekFlow = { week: createWeek(seed) };
  return { flow, lines: weekLines(flow.week) };
}

/** The week's pages at its morning: on the first, the opening; on a later one, taken up again, the morning alone. */
export function weekLines(week: Week): string[] {
  const opening = "The Pelican lies in the offing at first light, out of sight of the land. The passengers were landed at the cove last night; in six days she goes back for them.";
  return week.day === 1 && !week.log.length ? ["", ...wrap(opening), ...morningLines(week)] : morningLines(week);
}

/** The day done as chosen: the evening's report, then the next morning or the week's end. */
function doDay(flow: WeekFlow, c: Choice): FlowResult {
  delete flow.questioned;
  const r = reportDay(flow.week, c);
  const evening = ["", "THE EVENING", "", ...wrap(r.words)];
  if (flow.week.day <= WEEK_DAYS) return { lines: [...evening, ...morningLines(flow.week)] };
  return { lines: [...evening, "", "THE WEEK'S END", "", ...paras(weekReport(flow.week)), ""], then: MENU };
}

/** One line typed during the week. */
export function weekLine(flow: WeekFlow, said: string): FlowResult {
  const line = said.trim().toLowerCase();
  if (line === "quit") return { lines: ["", "(The week is left where it stands.)"], then: MENU };
  if (flow.questioned) {
    if (line === "1") return doDay(flow, flow.questioned);
    if (line === "2") return doDay(flow, { kind: "offing" });
    return { lines: ["(1 to stand in all the same, 2 to keep the sea.)"] };
  }
  const cs = morningChoices(flow.week), k = Number(line);
  if (!Number.isInteger(k) || k < 1 || k > cs.length) return { lines: [FOOTER(cs.length)] };
  const c = cs[k - 1]!;
  if (c.kind !== "offing" && isLeeShore(flow.week.weather[flow.week.day - 1]!.from)) {
    flow.questioned = c;
    return { lines: ["", ...wrap("Master: With the wind where it is, sir, I'd keep her off the land today."), "  1. Stand in all the same.", "  2. Keep the sea.", ""] };
  }
  return doDay(flow, c);
}
