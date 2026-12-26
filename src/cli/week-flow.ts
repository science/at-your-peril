/**
 * The week at the terminal (docs/design/the-week.md, model 9; WK9): a state machine like the career flow, fed the
 * lines typed and handing back lines to print. Each morning at eight the master's and the first lieutenant's
 * report and the chart of the bay (week-chart.ts; the-council.md, C1): a place is chosen, and then what is done there, or
 * the day's choice is typed outright (week-said.ts). It is the game's control, not an order through the parser
 * (Decided here, 7). The sheet's page is told the same by `weekOpen`, and sends back what would be typed. On a day
 * blowing onto the land the master questions standing in. The day is left to the officers and reported that evening, or
 * in the career played as a level (`inHand`). The seventh morning, the week's report.
 */
import { numberWords } from "../core/words.ts";
import { wrap } from "../exercise/intro.ts";
import type { DistrictId } from "../exercise/week-bay.ts";
import { choiceLabel, weekChart, type ChartPlace, type Fact, type WeekChart } from "../exercise/week-chart.ts";
import { readWeek } from "./week-said.ts";
import { createWeek, isLeeShore, weekDays, type Week } from "../exercise/week.ts";
import { BATTERY_NAMES, dayName, morningReport, reportDay, weekReport, type Choice } from "../exercise/week-day.ts";
import type { FlowResult } from "./career-flow.ts";
import type { InHand } from "../exercise/service.ts";

/** The level's name: `npm start the-week`. Not in the level menu yet, so that no level's number moves. */
export const WEEK_LEVEL = "the-week";

export interface WeekFlow {
  week: Week;
  /** The place on the chart that is being looked at, if one is (T227): a number typed is one of what may be done there. */
  at?: DistrictId;
  /** A choice the master has questioned, waiting on the captain's word. */
  questioned?: Choice;
  /**
   * In the career (mission-2-joined.md, J3): which choices are played as a level, not left to the officers. Such a
   * choice asks by day or by night (`asking`), and the answer is kept in `play` for the career to begin the level.
   */
  inHand?: (c: Choice) => c is InHand;
  asking?: Extract<Choice, { kind: "raid" }>;
  play?: { choice: InHand; night: boolean };
}

const MENU: FlowResult["then"] = { menu: true };

/** Paragraphs wrapped for the terminal, a blank line between them. */
const paras = (ps: string[]) => ps.flatMap((p, i) => [...(i ? [""] : []), ...wrap(p)]);

/** What the choices mean, said on the first morning (T218: the test players could not tell showing her off from looking in). */
const firstMorning = (days: number) => `First lieutenant: We have ${numberWords(days)} days before the pickup, sir, and what we do with them tells on it. `
  + "Lying in the offing, nobody sees us. Showing her off a place, we stand in by day to be seen, and the coast there is roused: well away from the cove it draws their eyes off it, and near the cove it brings them. "
  + "Looking into a harbour, we go close enough to see what lies there. A raid lands a party at dawn to blow up a battery, and may cost us men.";

/** The bay on the morning's chart, place by place: how it lies, the hours to it, what is printed there and the last thing learned. */
function placeLines(p: ChartPlace): string[] {
  const last = p.known.at(-1)!;
  return [
    ...wrap(`${p.n}. ${p.name}, ${p.fromCove.words}: ${p.reach ? `${p.hoursWords}.` : `out of reach today. ${p.why}`}`, "     ", "  "),
    ...[p.known[0]!.words, ...(last.date ? [`${last.date}: ${last.words}`] : [])].flatMap((w) => wrap(w, "       ", "     ")),
  ];
}

const footer = (c: WeekChart) => {
  const at = (kind: string) => c.places.length + 1 + c.apart.findIndex((t) => t.choice.kind === kind);
  const anchor = c.apart.some((t) => t.choice.kind === "anchorage") ? `, ${at("anchorage")} to ride out the blow` : "";
  return wrap(`(A place, by its number or its name, or ${at("offing")} to lie in the offing${anchor}; quit to leave the week.)`);
};

/** The chart of the bay in words, and what is offered on it. What is apart from the places is numbered after them. */
function chartLines(c: WeekChart): string[] {
  return [
    ...paras([`The chart of the bay is on the table. She lies ${c.ship.words}; the cove is under the Cap d'Erquy, and she goes back to it on ${c.cove.pickup}. From west to east, the miles from the cove, and the master's hours from where she lies:`]),
    "", ...c.places.flatMap(placeLines), "", ...(c.told.length ? [...c.told.flatMap((f) => wrap(`${f.date}: ${f.words}`)), ""] : []), ...c.apart.flatMap((t, i) => wrap(`${c.places.length + i + 1}. ${t.label}`, "     ", "  ")), "", ...footer(c),
  ];
}

function morningLines(week: Week): string[] {
  return [
    "", `THE MORNING OF ${dayName(week.day, true, week.first).toUpperCase()}  (day ${week.day} of ${weekDays(week)})`, "",
    ...paras(morningReport(week)), ...(week.day === 1 ? ["", ...paras([firstMorning(weekDays(week))])] : []), "", "What are your orders for the day, sir?", "",
    ...chartLines(weekChart(week)),
  ];
}

/** Where a fact comes from, before it. */
const source = (f: Fact) => (f.from === "chart" ? "By the chart" : f.date!);

/** One place looked at on the chart: all that is known of it, and what may be done there today. */
function thereLines(p: ChartPlace, why?: string): string[] {
  const doing = p.things.map((t) => t.label);
  return [
    "", ...wrap(`${p.name.toUpperCase()}, ${p.fromCove.words}: ${p.reach ? `${p.hoursWords}.` : "out of reach today."}`), "",
    ...p.known.flatMap((f) => wrap(`- ${source(f)}: ${f.words}`, "    ", "  ")), ...(p.unseen ? wrap(`- ${p.unseen}`, "    ", "  ") : []), "",
    ...(why ? [...wrap(why), ""] : []),
    ...(p.reach
      ? ["What is to be done there, sir?", ...[...doing, "Back to the chart of the bay."].flatMap((l, i) => wrap(`${i + 1}. ${l}`, "     ", "  ")), ""]
      : [...wrap(p.why!), "", "(Another place, by its number or its name; back for the chart.)"]),
  ];
}

/** The question that waits on the captain's word before the day is begun, and its answers: the master's on a lee shore, or by day or by night. */
function questionOf(flow: WeekFlow): { words: string[]; answers: string[] } | null {
  if (flow.asking) return {
    words: [`First lieutenant: ${capital(BATTERY_NAMES[flow.asking.battery] ?? flow.asking.battery)}, sir: by day or by night?`],
    answers: ["By day: the party lands in daylight under the guns, and sees what it is about.", "By night: the party lands in the dark, unseen if all goes well, and finds its way as it can."],
  };
  if (flow.questioned) return { words: ["Master: With the wind where it is, sir, I'd keep her off the land today."], answers: ["Stand in all the same.", "Keep the sea."] };
  return null;
}
const questionLines = (q: NonNullable<ReturnType<typeof questionOf>>) => ["", ...q.words.flatMap((w) => wrap(w)), ...q.answers.flatMap((a, i) => wrap(`${i + 1}. ${a}`, "     ", "  ")), ""];

/** Where the week stands, for the sheet's own page (scene-server.ts): what lies on the table, and the lines that may be sent back, each as if it were typed. */
export interface WeekAt {
  /** The morning, and the question if one is asked: a page that is behind it is told so. */
  key: string;
  chart: WeekChart;
  /** Said on the first morning: what each kind of day is for. */
  first?: string;
  /** `of`: the choice it is asked of. */
  question?: { of: string; words: string[]; answers: string[] };
  /** The day before, as it was reported in the evening. */
  evening?: { date: string; words: string };
  says: string[];
}

/** The chart as it lies open; null when the week is over. */
export function weekOpen(flow: WeekFlow): WeekAt | null {
  const { week } = flow;
  if (week.day > weekDays(week) || flow.play) return null;
  const chart = weekChart(week), question = questionOf(flow), last = week.log.at(-1);
  return {
    key: `${week.day}${flow.asking ? " asking" : flow.questioned ? " questioned" : ""}`, chart, ...(week.day === 1 ? { first: firstMorning(weekDays(week)) } : {}), ...(question ? { question: { of: choiceLabel(week, (flow.asking ?? flow.questioned)!), ...question } } : {}),
    ...(last ? { evening: { date: dayName(last.day, false, week.first), words: last.words } } : {}),
    says: question ? question.answers.map((_, i) => String(i + 1)) : [...chart.places.flatMap((p) => p.things), ...chart.apart].map((t) => t.label),
  };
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
  if (flow.week.day <= weekDays(flow.week)) return { lines: [...evening, ...morningLines(flow.week)] };
  return { lines: [...evening, "", "THE WEEK'S END", "", ...paras(weekReport(flow.week)), ""], then: MENU };
}

/** One line typed during the week. */
export function weekLine(flow: WeekFlow, said: string): FlowResult {
  const line = said.trim().toLowerCase();
  if (line === "quit") return { lines: ["", "(The week is left where it stands.)"], then: MENU };
  if (flow.asking) {
    const c = flow.asking, night = /^(2|(by |at )?night|tonight)$/.test(line);
    if (line === "back") { delete flow.asking; return back(flow, weekChart(flow.week)); }
    if (!night && !/^(1|(by )?day)$/.test(line)) return { lines: ["(1 to go in by day, 2 to go in tonight; back for the chart.)"] };
    delete flow.asking;
    flow.play = { choice: c, night };
    return { lines: [], then: { level: night ? "raid-night" : "raid", service: true } };
  }
  if (flow.questioned) {
    if (line === "1") return choose(flow, flow.questioned);
    if (line === "2") return doDay(flow, { kind: "offing" });
    if (line === "back") { delete flow.questioned; return back(flow, weekChart(flow.week)); }
    return { lines: ["(1 to stand in all the same, 2 to keep the sea; back for the chart.)"] };
  }
  const chart = weekChart(flow.week), n = chart.places.length, k = /^\d+$/.test(line) ? Number(line) : 0;
  const there = flow.at && chart.places.find((p) => p.id === flow.at);
  if (there) {
    if (k >= 1 && k <= there.things.length) return ordered(flow, there.things[k - 1]!.choice);
    if (k === there.things.length + 1) return back(flow, chart);
    if (k || /^\d/.test(line)) return { lines: [`(Choose 1 to ${there.things.length + 1}, or another place by its name.)`] };
  }
  if (line === "back" || line === "chart") return back(flow, chart);
  if (k >= 1 && k <= n) return lookAt(flow, chart.places[k - 1]!);
  if (k > n && k <= n + chart.apart.length) return ordered(flow, chart.apart[k - n - 1]!.choice);
  const read = readWeek(chart, line);
  if (!read) return { lines: there ? [`(Choose 1 to ${there.things.length + 1}, or another place by its name.)`] : footer(chart) };
  return "place" in read ? lookAt(flow, read.place, read.why) : ordered(flow, read.thing.choice);
}

/** The whole chart again. */
function back(flow: WeekFlow, chart: WeekChart): FlowResult {
  delete flow.at;
  return { lines: ["", ...chartLines(chart)] };
}

/** A place looked at. One she cannot reach is told of and not gone into: a number typed next is still a place's. */
function lookAt(flow: WeekFlow, p: ChartPlace, why?: string): FlowResult {
  if (p.reach) flow.at = p.id; else delete flow.at;
  return { lines: thereLines(p, why) };
}

/** The day's choice given: on a day blowing onto the land the master questions it first. */
function ordered(flow: WeekFlow, c: Choice): FlowResult {
  delete flow.at;
  if (c.kind !== "offing" && isLeeShore(flow.week.weather[flow.week.day - 1]!.from)) {
    flow.questioned = c;
    return { lines: questionLines(questionOf(flow)!) };
  }
  return choose(flow, c);
}

/** A choice made: taken in hand and played as a level (asked by day or by night first), or left to the officers. */
function choose(flow: WeekFlow, c: Choice): FlowResult {
  if (!flow.inHand?.(c)) return doDay(flow, c);
  delete flow.questioned;
  // The blow ridden out at anchor (J4): no question, the level at once.
  if (c.kind === "anchorage") {
    flow.play = { choice: c, night: false };
    return { lines: [], then: { level: "anchorage", service: true } };
  }
  flow.asking = c;
  return { lines: questionLines(questionOf(flow)!) };
}

const capital = (s: string) => `${s[0]!.toUpperCase()}${s.slice(1)}`;
