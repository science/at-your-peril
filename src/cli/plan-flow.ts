/**
 * The week by hours at the chart (docs/design/the-weeks-plan-as-built.md; T290, WP3): the plan is laid off a leg at a time, at the terminal or on the chart's page, and carried out as far as the next thing that wants him. What is typed is
 * read by plan-said.ts; the rules are in week-legs.ts and week-carry.ts.
 */
import { wrap } from "../exercise/intro.ts";
import { numberWords } from "../core/words.ts";
import { replyOffline } from "../command/replies.ts";
import { weekChart } from "../exercise/week-chart.ts";
import { type DistrictId } from "../exercise/week-bay.ts";
import { BATTERY_NAMES, dayName, morningReport, reporter, weekReport, type Choice, type Settled } from "../exercise/week-day.ts";
import { carryOn, sendIn, settleUp, type Stopped } from "../exercise/week-carry.ts";
import { daylight, endOf, lightAt, timeWords, type Leg } from "../exercise/week-hours.ts";
import { advised, deedOf, lay, reckon, rub, whereNow, type Plan, type Reckoned } from "../exercise/week-legs.ts";
import { beforeTheyGo, hintWords, homeWords, legHours, legWords, offersAnywhere, offersAt, shipWords, weekday, whyWords } from "../exercise/week-plan-words.ts";
import { stripOf, type Strip } from "../exercise/week-strip.ts";
import { isStormed } from "../exercise/storming.ts";
import { weekOver } from "../exercise/week-three.ts";
import { openingWords } from "../exercise/royalists.ts";
import { weekDays, type DayLog, type Week } from "../exercise/week.ts";
import type { LatLon } from "../core/geo.ts";
import { callCouncil, CALL, canCall, councilLine } from "./council-flow.ts";
import { boatsLine, canSettle, openBoats } from "./night-flow.ts";
import { readPlan } from "./plan-said.ts";
import type { FlowResult } from "./career-flow.ts";
import { chanceNote, does, forewarned, hisName, leads, type WeekAt, type WeekFlow } from "./week-flow.ts";

const MENU: FlowResult["then"] = { menu: true };
type Going = Extract<Choice, { kind: "raid" | "take" }>;
const paras = (ps: string[]) => ps.flatMap((p, i) => [...(i ? [""] : []), ...wrap(p)]);

/** The day and the hour that it is: "Wednesday 30 November, eight o'clock in the morning". */
export const nowWords = (week: Week): string => { const t = Math.round(week.hours!.at * 4) / 4; return `${dayName(Math.floor(t / 24) + 1, false, week.first)}, ${timeWords(t)}`; };
/** How long is left, as he would count it. */
const leftWords = (week: Week): string => { const h = endOf(week) - week.hours!.at, d = Math.floor(h / 24), r = Math.round(h - 24 * d); return h <= 0 ? "She is wanted at the cove now." : `${[...(d ? [`${numberWords(d)} day${d === 1 ? "" : "s"}`] : []), ...(r ? [`${numberWords(r)} hour${r === 1 ? "" : "s"}`] : [])].join(" and ").replace(/^./, (c) => c.toUpperCase())} before she must be off the cove, at six in the evening of ${dayName(weekDays(week) + 1, false, week.first)}.`; };

/** Said on the first morning of all. */
const firstMorning = (week: Week): string => `${reporter(week)}: We're not wanted at the cove until the evening of ${dayName(weekDays(week) + 1, false, week.first)}, sir, and the time between is yours. Will you lay it off on the chart? The master will give you the hours from one place to the next, and I'll tell you what I'd want for the work on shore. If we're off a place too soon, we can keep out of sight until it's dark.`;

/** The list of the legs, with their hours, and what is said of them. */
function planLines(week: Week, plan: Plan = reckon(week)): string[] {
  if (!plan.legs.length) return ["", ...wrap(hintWords(week))];
  return ["", "THE PLAN", "", ...plan.legs.flatMap((r, i) => [...wrap(`${i + 1}. ${legWords(week, r.leg)}. ${legHours(week, r, r.passage ? lightAt(week, r.to) : undefined)}`, "     ", "  "), ...whyWords(week, r).flatMap((w) => wrap(w.words, "       ", "     "))]), "", ...wrap(homeWords(week, plan.home))];
}
const footer = (week: Week): string[] => wrap(`(A place, by its number or its name; or a leg in your own words: sail to brehat, look at the landing, wait till dark, land for 3 hours. rub out takes off the last${week.hours!.legs.length ? "; go carries it out" : ""}${callable(week) ? "; council calls the officers" : ""}; chart shows the bay; quit leaves the week.)`);
/** Whether the officers can be called: not with a day gone since she was wanted elsewhere, nor when nothing more could be done. */
const callable = (week: Week): boolean => canCall(week) && endOf(week) - week.hours!.at > 12;

function chartLines(flow: WeekFlow): string[] {
  const { week } = flow, c = weekChart(week), plan = reckon(week);
  return [
    ...paras([`The chart of the bay is on the table. It is ${nowWords(week)}, and she is ${shipWords(week)}. ${leftWords(week)} From west to east, with the master's hours from ${plan.legs.length ? "where the plan ends" : "where she is"}:`]), "",
    ...c.places.flatMap((p) => { const last = p.known.at(-1)!; return [...wrap(`${p.n}. ${p.name}, ${p.fromCove.words}: ${away(week, p.id, plan)}`, "     ", "  "), ...[p.known[0]!.words, ...(last.date ? [`${last.date}: ${last.words}`] : [])].flatMap((w) => wrap(w, "       ", "     "))]; }),
    "", ...offersAnywhere(week, plan).flatMap((o, i) => wrap(`${c.places.length + i + 1}. ${o.label}`, "     ", "  ")),
  ];
}
/** The hours to a place from the end of all that is laid off. */
function away(week: Week, d: DistrictId, plan: Plan): string {
  const r = reckon(week, [...week.hours!.legs.filter((l) => l.kind !== "home"), { kind: "sail", to: d }]).legs.at(-1)!, h = r.passage!.hours;
  return h ? legHours(week, r, lightAt(week, r.to)) : plan.legs.length ? "she would be off it already." : "she lies off it now.";
}
function thereLines(flow: WeekFlow, d: DistrictId): string[] {
  const { week } = flow, p = weekChart(week).places.find((x) => x.id === d)!, plan = reckon(week);
  return ["", ...wrap(`${p.name.toUpperCase()}, ${p.fromCove.words}: ${away(week, d, plan)}`), "", ...p.known.flatMap((f) => wrap(`- ${f.from === "chart" ? "By the chart" : f.date!}: ${f.words}`, "    ", "  ")), ...(p.unseen ? wrap(`- ${p.unseen}`, "    ", "  ") : []), "",
    "What is to be laid off there, sir?", ...[...offersAt(week, d, plan).map((o) => o.label), "Back to the plan."].flatMap((l, i) => wrap(`${i + 1}. ${l}`, "     ", "  ")), ""];
}

/** The week by hours where it stands: on the first morning the opening; taken up again, what was told last, and the plan. */
export function hoursLines(flow: WeekFlow): string[] {
  const { week } = flow, h = week.hours!; settleUp(week);
  if (weekOver(week)) return overLines(week);
  if (h.at === 8 && !week.log.length && !h.legs.length) return ["", ...wrap(`The Pelican lies in the offing at first light, out of sight of the land. The passengers were landed at the cove last night; in ${numberWords(weekDays(week))} days she goes back for them.${openingWords(week)}`), "", dateLine(week), "", ...paras([...morningReport(week), firstMorning(week)]), "", ...chartLines(flow), ...planLines(week), "", ...footer(week)];
  return standing(flow);
}
const dateLine = (week: Week): string => nowWords(week).toUpperCase();
/** Where it stands: what was told on the way, the hour, and the plan as it is now. */
const standing = (flow: WeekFlow): string[] => { const { week } = flow; return ["", ...(week.hours!.told?.length ? [...paras(week.hours!.told), ""] : []), dateLine(week), "", ...wrap(`She is ${shipWords(week)}. ${leftWords(week)}`), ...planLines(week), "", ...footer(week)]; };
const overLines = (week: Week): string[] => ["", ...(week.hours!.told?.length ? [...paras(week.hours!.told), ""] : []), "THE WEEK'S END", "", ...paras(weekReport(week)), ""];

const going = (flow: WeekFlow): Extract<Leg, { kind: "land" | "boats" }> => flow.week.hours!.legs[0] as Extract<Leg, { kind: "land" | "boats" }>;
type Way = "play" | "settle" | "chance" | "anyway" | "dark" | "back";
/** What may be answered with the boats alongside: how it is to be done, or by daylight whether it is to be done at all. */
function waysOf(flow: WeekFlow): { way: Way; label: string }[] {
  const { week } = flow, c = flow.asking!, day = daylight(week, week.hours!.at) >= 0.5, boats = c.kind === "take", back = { way: "back" as const, label: "Not yet. Back to the chart." }, played = flow.inHand?.(c);
  const play = played ? [{ way: "play" as const, label: `Play it yourself, ${day ? "by daylight" : "in the dark"}.` }] : [];
  if (day) return [{ way: "dark", label: "Stand off until it is dark." }, ...play, { way: "anyway", label: "Go in all the same." }, back];
  if (c.kind === "raid" && !isStormed(c.battery)) return [...play, { way: "chance", label: `Leave it to chance: ${leads(flow)}, the dice decide, and you hear of it when it is over.` }, back];
  return [...(canSettle(flow) ? [{ way: "settle" as const, label: "Settle with your officers how it is to be done, and be on deck for it." }] : []), { way: "chance", label: `Leave all of it to them: ${hisName(flow)} leads the ${boats ? "boats" : "party"} in his own way, and you hear of it when it is over.` }, back];
}
function questionOf(flow: WeekFlow): { of: string; words: string[]; answers: string[] } | null {
  const { week } = flow, c = flow.asking; if (!c) return null;
  const leg = going(flow), day = daylight(week, week.hours!.at) >= 0.5, rest = whyWords(week, reckon(week).legs[0]!).filter((w) => !/ broad day/.test(w.words) && !/It will take as long/.test(w.words)).map((w) => w.words);
  const what = c.kind === "raid" ? BATTERY_NAMES[c.battery] ?? c.battery : legWords(week, leg).replace(/^Send in the boats for /, ""), settle = canSettle(flow);
  return {
    of: `${legWords(week, leg)}.`, answers: waysOf(flow).map((w) => w.label),
    words: [...(day ? [beforeTheyGo(week, leg), ...rest] : [...rest, c.kind === "raid" && !isStormed(c.battery) ? `(Outside the story) How is the raid on ${what} to be done?${flow.inHand ? "" : " It can't be played from the week by itself. In your career it can."}`
      : `${reporter(week)}: We're off the place, sir, and it's time that the ${c.kind === "raid" ? "party" : "boats"} went. ${settle ? "Will you settle with us how it's to be done?" : "There's no lieutenant on his legs to settle it with, and the master's mate must have them. Is it to be done?"}`])],
  };
}
const questionLines = (q: NonNullable<ReturnType<typeof questionOf>>) => ["", ...q.words.flatMap((w) => wrap(w)), ...q.answers.flatMap((a, i) => wrap(`${i + 1}. ${a}`, "     ", "  ")), ""];

/** A deed done by those whose work it is, and who led it told before it. */
const doesIt = (flow: WeekFlow, c: Choice, settled?: Settled): void => {
  does(flow, c, settled); const l: DayLog = flow.week.log.at(-1)!, note = chanceNote(flow, l); if (note) (flow.week.hours!.told ??= []).push(note);
};
/** It has stopped somewhere: what he is told, and what he is asked. */
function stopped(flow: WeekFlow, s: Stopped, before: string[] = []): FlowResult {
  const { week } = flow; delete flow.asking; delete flow.at;
  if (s.why === "over") return { lines: [...before, ...overLines(week)], then: MENU };
  if (s.why !== "ask") return { lines: [...before, ...standing(flow)] };
  // What cannot be done at all is told, and is not asked.
  const first = reckon(week).legs[0]!, not = first.why.filter((w) => w === "sea" || w === "hands" || w === "down");
  if (not.length) { week.hours!.told = [...(week.hours!.told ?? []), ...whyWords(week, { ...first, why: not }).filter((w) => w.wrong).map((w) => w.words)]; return { lines: [...before, ...standing(flow)] }; }
  flow.asking = deedOf(s.leg) as Going; const told = week.hours!.told ?? [];
  return { lines: [...before, "", ...(told.length ? [...paras(told), ""] : []), dateLine(week), ...questionLines(questionOf(flow)!)] };
}
function carried(flow: WeekFlow): FlowResult {
  const { week } = flow; if (!week.hours!.legs.length && week.hours!.at < endOf(week)) return { lines: ["", ...wrap(hintWords(week)), "", ...footer(week)] };
  week.hours!.told = []; return stopped(flow, carryOn(week, (c) => doesIt(flow, c)));
}
/** The boats have gone, and are back. */
const sent = (flow: WeekFlow, c: Going, settled?: Settled, before: string[] = []): FlowResult => { flow.week.hours!.told = []; return stopped(flow, sendIn(flow.week, () => doesIt(flow, c, settled)), before); };

/** The plan has been altered: it is read out again as it is now. `more`: what somebody has to say of it besides. */
const altered = (flow: WeekFlow, more: string[] = []): FlowResult => { delete flow.at; return { lines: ["", ...more.flatMap((m) => [...wrap(m), ""]), ...planLines(flow.week).slice(1), "", ...wrap(`(Another leg, or a place; rub out for the last${flow.week.hours!.legs.length ? "; go to carry it out" : ""}; chart for the bay.)`)] }; };
function layOff(flow: WeekFlow, legs: Leg[], before?: number): FlowResult {
  const { week } = flow, h = week.hours!;
  if (before !== undefined) { if (!h.legs[before - 1]) return aside(flow, `(There is no leg ${before}.)`); h.legs.splice(before - 1, 0, ...legs); } else for (const l of legs) lay(week, l);
  // What he has against a raid is said when it is laid off, and once.
  const raid = legs.map(deedOf).find((c): c is Extract<Choice, { kind: "raid" }> => c?.kind === "raid"), said = raid ? forewarned(flow, raid).map((w) => `${reporter(week)}: ${w}`) : [];
  if (said.length) (h.told ??= []).push(...said);
  return altered(flow, said);
}
/** What was settled at the council, laid off after whatever stands already: each thing at an hour that suits it. */
function settledLaid(flow: WeekFlow): void {
  const { week } = flow;
  for (const c of week.plan?.aims ?? []) {
    const leg: Leg | null = c.kind === "offing" ? { kind: "sail", to: "offing" } : c.kind === "show" ? { kind: "show", district: c.district } : c.kind === "look" ? { kind: "harbour", district: c.district, harbour: c.harbour } : c.kind === "raid" ? { kind: "land", district: c.district, battery: c.battery } : c.kind === "take" ? { kind: "boats", district: c.district, temptation: c.temptation } : null;
    if (!leg) continue; if (leg.kind === "sail") { lay(week, leg); continue; }
    const d = (leg as { district: DistrictId }).district; if (reckon(week).ends.station !== d) lay(week, { kind: "sail", to: d });
    const at = reckon(week).ends.at, dark = leg.kind === "land" || leg.kind === "boats"; if (dark ? daylight(week, at + 0.5) > 0 : daylight(week, at) < 0.5) lay(week, { kind: "wait", until: dark ? "dark" : "light" });
    lay(week, leg);
  }
}

/** Nothing has come of what he said, and he is told why. */
function aside(flow: WeekFlow, words: string): FlowResult { flow.reply = words.replace(/^\((.*)\)$/s, "$1"); return { lines: ["", ...wrap(words)] }; }
/** What wants putting before a leg, at a word, for what is wrong with it. */
function mendOf(r: Reckoned, n: number): { label: string; line: string } | undefined {
  const has = (...w: Reckoned["why"]) => w.some((x) => r.why.includes(x));
  return has("daylight", "dusk") ? { label: "Wait for the dark first", line: `wait till dark before ${n}` } : has("too-dark") ? { label: "Wait for daylight first", line: `wait till daylight before ${n}` }
    : has("no-water", "boats-dry") ? { label: "Wait for the tide first", line: `wait till the tide serves before ${n}` } : has("moon") ? { label: "Wait for the moon to set first", line: `wait till the moon is down before ${n}` } : undefined;
}

/** One line typed in a week by hours. */
export function planLine(flow: WeekFlow, said: string): FlowResult {
  delete flow.reply;
  const { week } = flow, h = week.hours!, line = said.trim().toLowerCase().replace(/[.!]$/, ""), k = /^\d+$/.test(line) ? Number(line) : 0; delete flow.offered;
  if (flow.sitting) { const was = week.plan, r = councilLine(flow, said); if (!r.over && !flow.sitting && week.plan && week.plan !== was) { settledLaid(flow); return { lines: [...r.lines.slice(0, -1), ...altered(flow).lines] }; } return { lines: r.over ? [...r.lines, ...standing(flow)] : r.lines }; }
  if (flow.boats) { const r = boatsLine(flow, said); return r.done ? sent(flow, r.done.choice as Going, r.done.settled, r.lines) : { lines: r.over ? [...r.lines, ...standing(flow)] : r.lines }; }
  if (flow.asking) {
    const ways = waysOf(flow), c = flow.asking, yes = replyOffline(line), way = k ? ways[k - 1]?.way : /^play\b/.test(line) ? "play" : /^settle\b/.test(line) ? "settle" : /^(leave|chance)\b/.test(line) ? "chance" : /^(stand off|wait)\b/.test(line) ? "dark" : /^(go in|all the same)\b/.test(line) ? "anyway" : /^(back|chart|not yet)\b/.test(line) || yes === "no" ? "back" : yes === "yes" && ways[0]!.way === "settle" ? "settle" : undefined;
    if (!way || !ways.some((w) => w.way === way)) return { lines: [`(Choose 1 to ${ways.length}.)`] };
    if (way === "back") { delete flow.asking; return { lines: standing(flow) }; }
    if (way === "dark") { h.legs.unshift({ kind: "wait", until: "dark" }); return carried(flow); }
    if (way === "settle") { delete flow.asking; return { lines: openBoats(flow, c) }; }
    if (way === "play") { delete flow.asking; flow.play = { choice: c as NonNullable<WeekFlow["play"]>["choice"], night: daylight(week, h.at) < 0.5 }; return { lines: [], then: { level: flow.play.night ? "raid-night" : "raid", service: true } }; }
    return sent(flow, c);
  }
  const chart = weekChart(week), plan = reckon(week), n = chart.places.length;
  if (flow.at) { const o = offersAt(week, flow.at, plan); if (k && k <= o.length) return layOff(flow, [o[k - 1]!.leg]); if (k === o.length + 1) { delete flow.at; return altered(flow); } if (k) return { lines: [`(Choose 1 to ${o.length + 1}.)`] }; }
  if (line === "back" || line === "chart") { delete flow.at; return { lines: ["", ...chartLines(flow), ...planLines(week), "", ...footer(week)] }; }
  if (k && k <= n) { flow.at = chart.places[k - 1]!.id; return { lines: thereLines(flow, flow.at) }; }
  if (k) { const o = offersAnywhere(week, plan)[k - n - 1]; return o ? layOff(flow, [o.leg]) : { lines: footer(week) }; }
  if (/\b(council|officers)\b/.test(line)) { delete flow.at; return { lines: callable(week) ? callCouncil(flow) : wrap("(The officers have gone to their duties. They can be called again tomorrow.)") }; }
  const o = readPlan(week, chart, said, plan);
  if (!o) return aside(flow, "(That was not understood. A leg may be put in your own words: sail to Bréhat, look at the landing, wait till dark, land for 3 hours, 2 till 9 pm, rub out 3, home.)");
  switch (o.do) {
    case "go": return carried(flow);
    case "plan": return altered(flow);
    case "place": flow.at = o.id; return { lines: thereLines(flow, o.id) };
    case "told": return aside(flow, o.words);
    case "till": {
      const leg = h.legs[o.n - 1]!, there = plan.legs[o.n - 1]!; if (leg.kind === "wait") leg.until = { at: o.at };
      else if (leg.kind === "sail") { if (o.at > there.from + there.passage!.hours + 0.1) leg.by = o.at; else delete leg.by; } else return aside(flow, "(The hour of a landing is the hour at which the leg before it ends: put a wait before it, or alter that one.)");
      return altered(flow);
    }
    case "lay": return layOff(flow, o.legs, o.before);
    case "rub": {
      if (!h.legs.length) return aside(flow, "(There is nothing laid off to rub out.)");
      if (o.n === "all") h.legs = []; else { const i = o.n === "last" ? h.legs.length - 1 : o.n - 1; if (!h.legs[i]) return aside(flow, `(There is no leg ${i + 1}.)`); rub(week, i); }
      return altered(flow);
    }
    case "allow": {
      const i = o.n === undefined ? h.legs.map((l) => l.kind === "land" || l.kind === "boats").lastIndexOf(true) : o.n - 1, leg = h.legs[i];
      if (!leg || (leg.kind !== "land" && leg.kind !== "boats")) return aside(flow, "(There are no hours to allow but for a landing, or for the boats.)");
      leg.allow = Math.max(0.5, Math.min(12, o.hours)); return altered(flow);
    }
  }
}

/** The plan as the chart's page draws it. */
export interface PlanAt {
  now: string; left: string; where: string;
  /** What was told on the way, since he last gave the word. */
  told: string[];
  legs: { n: number; words: string; hours: string; why: { words: string; wrong: boolean }[]; /** The hours allowed for it, which he may alter; or the hour at which a wait ends, or a passage, which he may put later or earlier. Each as the lines that would do it. */ allow?: { words: string; less: string; more: string }; till?: { less: string; more: string };
    /** What would put right what is wrong with it. */ mend?: { label: string; line: string } }[];
  reply?: string;
  home: { words: string; late?: true };
  hint?: string;
  strip: Strip;
  /** Where she is, and the end of each passage in its order: the line on the chart. */
  line: { ship: LatLon; to: { n: number; at: LatLon; guessed?: true }[]; home?: LatLon };
  /** What may be laid off at each place, and the hours to it from the end of the plan; and what may be at none. Each is sent back as it is read. */
  places: Record<string, { away: string; hours: number; offers: string[] }>;
  anywhere: string[];
}
/** The lines by which the hours of a leg are altered, half an hour at a time. */
function altering(week: Week, r: Reckoned, n: number): Pick<PlanAt["legs"][number], "allow" | "till" | "mend"> {
  const mend = mendOf(r, n), m = mend ? { mend } : {}, clock = (t: number) => { const q = Math.round(t * 2) / 2, c = ((q % 24) + 24) % 24; return `${n} till ${Math.floor(c)}:${c % 1 ? "30" : "00"} on ${weekday(week, q)}`; };
  if (r.leg.kind === "land" || r.leg.kind === "boats") { const h = r.leg.allow ?? advised(r.leg); return { ...m, allow: { words: `${h % 1 ? `${Math.floor(h) || ""}½` : h} hour${h > 1 ? "s" : ""}`, less: `allow ${Math.max(0.5, h - 0.5)} hours for ${n}`, more: `allow ${h + 0.5} hours for ${n}` } }; }
  if (r.leg.kind === "wait" || (r.leg.kind === "sail" && r.passage!.hours)) return { ...m, till: { less: clock(Math.max(r.from, r.to - 0.5)), more: clock(r.to + 0.5) } };
  return m;
}
/** The chart as it lies open in a week by hours; null when it is put away. */
export function planOpen(flow: WeekFlow): WeekAt | null {
  const { week } = flow, h = week.hours!; if (weekOver(week) || flow.play) return null;
  const chart = weekChart(week), plan = reckon(week), sitting = !!flow.sitting || !!flow.boats, question = questionOf(flow), last = plan.legs.at(-1)?.leg.kind === "home";
  const spots: Record<string, LatLon> = Object.fromEntries(chart.places.map((p) => [p.id, p.off])), to = plan.legs.flatMap((r, i) => (r.passage ? [{ n: i + 1, at: r.station === "offing" ? chart.offing : spots[r.station]!, ...(r.guessed ? { guessed: true as const } : {}) }] : []));
  const hours: PlanAt = {
    now: nowWords(week), left: leftWords(week), where: shipWords(week), told: h.told ?? (h.at === 8 && !week.log.length ? [...chart.report, firstMorning(week)] : []), strip: stripOf(week, plan),
    legs: plan.legs.map((r, i) => ({ n: i + 1, words: `${legWords(week, r.leg)}.`, hours: legHours(week, r, r.passage ? lightAt(week, r.to) : undefined), why: whyWords(week, r), ...altering(week, r, i + 1) })), ...(flow.reply ? { reply: flow.reply } : {}),
    home: { words: homeWords(week, plan.home), ...(plan.home.spare < 0 ? { late: true as const } : {}) }, ...(plan.legs.length ? {} : { hint: hintWords(week) }),
    line: { ship: whereNow(week), to, ...(last || !plan.home.hours ? {} : { home: spots.erquy! }) },
    places: Object.fromEntries(chart.places.map((p) => { const r = reckon(week, [...h.legs.filter((l) => l.kind !== "home"), { kind: "sail", to: p.id }]).legs.at(-1)!; return [p.id, { away: away(week, p.id, plan), hours: r.passage!.hours, offers: offersAt(week, p.id, plan).map((o) => o.label) }]; })),
    anywhere: offersAnywhere(week, plan).map((o) => o.label),
  };
  return {
    key: `${h.at} ${flow.asking ? "asking" : flow.boats ? "boats" : flow.sitting ? "council" : ""} ${JSON.stringify(h.legs)}`, chart, hours, ...(sitting ? { sitting: true as const } : {}), ...(question ? { question } : sitting ? {} : { typed: true as const }), ...(callable(week) && !sitting && !question ? { council: CALL } : {}),
    says: sitting ? [] : question ? question.answers.map((_, i) => String(i + 1)) : [CALL, "go", ...hours.anywhere, ...Object.values(hours.places).flatMap((p) => p.offers)],
  };
}
