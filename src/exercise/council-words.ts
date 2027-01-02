/**
 * What is said at the captain's council (docs/design/the-council.md, C3; T227), each man in his own voice, out of the facts (council-facts.ts) and the plans (council-plans.ts). A thing that may be said on
 * several mornings has several ways of being said, taken in turn by how often it has been said already (`Week.council`), so that no morning is like the one before. A fact is always given
 * with where it came from; nobody says that one is doubtful. Speech goes by docs/references/period-language.md, and what is told by narrator-style-guide.md. Nothing is taken from Patrick O'Brian.
 */
import { place } from "../coast/places.ts";
import { compassWords } from "../core/angles.ts";
import { countWords, numberWords } from "../core/words.ts";
import { beaufortName } from "../weather/beaufort.ts";
import type { Company, CouncilFact, Seat, Sitter } from "./council-facts.ts";
import { aimsLaid, reckoned, whole } from "./council-legs.ts";
import { isFar, lookDraws, objections, type Objection, type Plan, type Stands } from "./council-plans.ts";
import type { Line, Own, Whereabouts } from "./lightbox.ts";
import type { Noting } from "./council-notes.ts";
import { BATTERY_PLACES, coveOf, districtOf, passage, type DistrictId } from "./week-bay.ts";
import { hoursWords, type ChartPlace, type WeekChart } from "./week-chart.ts";
import { agoWords, BATTERY_NAMES, DUSK, EARLIEST, homeward, LATEST, NO_LANDING_FORCE, shelters, type Choice } from "./week-day.ts";
import { deedOf, reckon } from "./week-legs.ts";
import { hourWords, lengthWords, whyWords } from "./week-plan-words.ts";
import { patrolWords } from "./week-patrols.ts";
import { worthTelling } from "./week-jetty.ts";
import { FEW, FULL, LANDED, ledBy, onList, partyOf, THEIR_DOCTOR, THEIR_OFFICER, theirPeople } from "./royalists.ts";
import { choicesLeft, daysOfChoice, newsDeed, newsFrom } from "./week-three.ts";
import { drawnTo, heardOn, sitUpFor } from "./week-feint.ts";
import { dateOf, isLeeShore, today, weekDays, type Week } from "./week.ts";

/** The moods a man is painted in at the table (tools/scene/cards.json, "breakfast-..."). */
const FACES: Readonly<Record<string, { id: string; moods: readonly string[] }>> = {
  "Mr Ashby": { id: "ashby", moods: ["plain", "counting", "troubled", "amused"] }, "Mr Penhallow": { id: "penhallow", moods: ["plain", "dividers", "doubtful", "weather"] }, "Mr Lisle": { id: "lisle", moods: ["eager", "telling", "stubborn", "crestfallen"] },
  Renouf: { id: "renouf", moods: ["plain", "remembering", "amused"] }, "Mr Rennie": { id: "rennie", moods: ["plain", "grave"] }, [THEIR_OFFICER]: { id: "kergoat", moods: ["plain"] }, [THEIR_DOCTOR]: { id: "doctor", moods: ["plain"] },
};
/** His picture in a mood; the table itself for a man who has not been painted. */
export const face = (name: string, mood: string): string => { const f = FACES[name]; return f ? `breakfast-${f.id}-${f.moods.includes(mood) ? mood : f.moods[0]!}` : "breakfast-table"; };
/** That a man speaks, and his picture in his mood as he does. */
const seen = (name: string, mood: string): Pick<Line, "shows" | "by"> => ({ shows: face(name, mood), by: name });

export interface Ctx {
  week: Week; company: Company; chart: WeekChart; facts: readonly CouncilFact[];
  /** What each of them is going to propose, so that nobody says one thing over his coffee and another over his bacon. */
  mine: readonly Plan[];
  /** One of several ways of saying a thing, by how often it has been said; and noted as said, if what is being written is heard. Undefined when there is no way left that has not been used. */
  pick(key: string, ways: readonly string[]): string | undefined;
  /** The same, beginning again when they are used up. */
  turn(key: string, ways: readonly string[]): string;
  /** What is worth his remembering of what is being written, in few words, for his notes (council-notes.ts; T309). */
  note(n: Noting): void;
  /** A line made, with where it is about, if that is not plain from what is in it, and with the notes that have been made since the last line. None, and those notes go with the line before. */
  made<L extends Line | undefined>(line: L, on?: Whereabouts): L;
}

const cap = (s: string) => `${s[0]!.toUpperCase()}${s.slice(1)}`, short = (date: string) => date.split(" ")[0]!;
const plural = (n: number, one: string, many = `${one}s`) => `${numberWords(n)} ${n === 1 ? one : many}`;
export const nameOf = (x: Ctx, s: Seat): string | undefined => x.company.sitters.find((y) => y.seat === s)?.name;
/** What he is going to propose, if it is of this kind. */
const wants = <K extends Choice["kind"]>(x: Ctx, s: Seat, kind: K): Extract<Choice, { kind: K }> | undefined => { const a = x.mine.find((p) => p.by === s)?.aims[0]; return a?.kind === kind ? (a as Extract<Choice, { kind: K }>) : undefined; };
/** Whoever of these is here. */
const oneOf = (x: Ctx, ...seats: Seat[]): Sitter => seats.map((s) => x.company.sitters.find((y) => y.seat === s)).find((y) => !!y) ?? x.company.sitters[0]!;
const line = (x: Ctx, words: string | undefined, name?: string, mood = "plain", on?: Whereabouts): Line[] => (words ? [x.made<Line>({ words, ...(name ? seen(name, mood) : { shows: "breakfast-table" }) }, on)] : (x.made(undefined), []));
/** Several things, one of which may have a comma of its own. */
const apart = (xs: readonly string[]) => (xs.some((s) => s.includes(",")) && xs.length > 1 ? `${xs.slice(0, -1).join("; ")}; and ${xs.at(-1)}` : list(xs));
const list = (xs: readonly string[]) => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
/** The place that a thing is to be done at, for a note of it. */
const placeOf = (c: Choice | undefined): DistrictId | undefined => (c && "district" in c ? c.district : undefined);
const battery = (id: string) => BATTERY_NAMES[id] ?? id;
const vesselOf = (kind: CouncilFact["kind"]) => ({ privateer: "privateer lugger", "gun-boat": "gun-boat", convoy: "convoy" })[kind ?? "privateer"];

/** Where on the chart a choice is to be done; undefined for what is done nowhere in the bay. */
export function whereOf(week: Week, c: Choice | undefined): Whereabouts | undefined {
  if (!c || c.kind === "offing") return undefined;
  if (c.kind === "anchorage") return { spot: "cove" };
  if (c.kind === "speak") return { place: "saint-quay", spot: "saint-quay" };
  const spot = c.kind === "look" ? c.harbour : c.kind === "raid" ? BATTERY_PLACES[c.battery] : c.kind === "take" ? week.temptations.find((t) => t.id === c.temptation)?.harbour : undefined;
  return { place: c.district, ...(spot ? { spot } : {}) };
}
/** For a line that is made with no notes: where it is about, if anywhere. */
const placed = (on: Whereabouts | undefined): Pick<Line, "on"> => (on ? { on } : {});
/** The same, if the words name the place at all. */
const ifNamed = (week: Week, c: Choice, words: string | undefined): Whereabouts | undefined => (words?.includes(placeName(c)) ? whereOf(week, c) : undefined);

/** A choice as somebody would speak of doing it: "go in against the battery at Bréhat". */
export function doing(week: Week, c: Choice): string {
  if (c.kind === "offing") return "lie in the offing, out of sight";
  if (c.kind === "anchorage") return `ride it out ${coveOf(week).ridesLong}`;
  if (c.kind === "stand") return `stand for ${districtOf(c.district).name} through the night`;
  if (c.kind === "show") return `show her off ${districtOf(c.district).name}`;
  if (c.kind === "look") return `look into ${place(c.harbour).name}`;
  if (c.kind === "raid") return `go in against ${battery(c.battery)}`;
  if (c.kind === "beach") return `look at the landing at ${districtOf(c.district).name}`;
  if (c.kind === "speak") return "put a man ashore to speak with the fishermen at Le Portrieux";
  const t = week.temptations.find((y) => y.id === c.temptation)!;
  return t.kind === "convoy" ? `go after the convoy in ${place(t.harbour).name}` : `cut out the ${vesselOf(t.kind)} in ${place(t.harbour).name}`;
}
/** A day that is past, as it is spoken of at breakfast: "yesterday", "on Thursday". */
const ago = (week: Week, day: number): string => agoWords(week, { day });
/** Whether there is nothing to be settled after this morning: the last choice of three, or in an older week the last day or two. */
/** A choice that is two days' work (T260); by hours, as in the older weeks, they speak of a day. */
const byThree = (week: Week): boolean => !!week.three && !week.hours, twoDays = (week: Week): boolean => !week.hours && daysOfChoice(week) > 1;
const nearEnd = (week: Week, days: number): boolean => (week.three ? choicesLeft(week) <= 1 : weekDays(week) - week.day + 1 <= days);
const placeName = (c: Choice): string => ("district" in c ? districtOf(c.district).name : "the offing");

// The table, and how the morning begins.

const FIRST = (n: number) => `The table was made for two. ${cap(numberWords(n))} of you sit round it on stools and sea-chests, so close that nobody can cut his bacon without consulting his neighbour. The steward has spread the chart of the bay under the plates, and has stood the coffee-pot on the corner of it that is nothing but sea.`;
/** The first of them held in her way from Gorey (docs/design/the-wounded-first.md). */
const FROM_GOREY = (n: number, ship: string) => `The ${ship} left Gorey before it was light, and Jersey is not ten miles astern of her. There was a room for this yesterday, at the top of the castle, with a fire in it and a table that would have held everybody, and there was no time to use it. And so ${numberWords(n)} of you sit down in the cabin, at sea, on stools and sea-chests, round a table that was made for two, so close that nobody can cut his bacon without consulting his neighbour. The steward has spread the chart of the bay under the plates, and stands holding the coffee-pot, for there is nowhere to set it down.`;
const AGAIN = [
  "They come down at eight, and each of them takes the place that he had before.",
  "The steward has found some eggs, and will not say where, and nobody looks at the chart until they are eaten.",
  "The cabin is so cold this morning that the coffee smokes, and they keep their hands round their cups while the chart is unrolled.",
  "Somebody has left a ring of coffee on the chart, a little to the north of Bréhat, and the steward is sent for a cloth.",
  "One egg is left in the ship, and the steward has given it to you.",
];

export function opening(x: Ctx): Line[] {
  const { week } = x, held = week.council?.held ?? 0, left = weekDays(week) - week.day + 1, out: Line[] = [];
  if (!held) {
    out.push(...line(x, week.gorey && week.hours?.at === 8 ? FROM_GOREY(x.company.sitters.length + 1, x.company.ship) : FIRST(x.company.sitters.length + 1)));
    const more = choicesLeft(week), two = "It takes her two of them to get to a place and do anything there and get clear of it again";
    out.push({ words: byThree(week) && left > 1 ? (more > 1 ? `You have ${plural(left, "day")} to fill before she goes back to the cove on ${x.chart.cove.pickup}. ${two}, so that you have ${numberWords(more)} things to choose, and this is the ${more === 3 ? "first" : "next"} of them.` : `You have ${plural(left, "day")} left before she goes back to the cove on ${x.chart.cove.pickup}. ${two}, and so whatever you choose this morning is the last of it.`)
      : left > 1 ? `You have ${plural(left, "day")} to fill before she goes back to the cove on ${x.chart.cove.pickup}, and whatever you settle here the whole ship will be at work upon by noon.` : `She goes back to the cove tomorrow night, and what you do today you cannot mend afterwards.`, shows: "breakfast-table" });
  } else { const ways = week.hours && week.hours.at % 24 > 8.6 ? AGAIN.slice(1) : AGAIN; out.push(...line(x, ways[(held - 1 + week.seed) % ways.length])); }
  for (const a of x.company.away) out.push(...line(x, x.pick(`away-${a.name}`, a.fate === "killed" ? [`Nobody has taken ${a.name}'s stool. The steward set it out from habit, and then had not the face to carry it away again.`]
    : a.fate === "taken" ? [`${a.name} is a prisoner on shore. His stool has been put away behind the door, and the others sit a little wider to fill the place.`]
    : [`${a.name} is in his cot by the surgeon's order, and has sent word that he can hear very well through the bulkhead, and will knock if he disagrees with anything.`, `Before anybody has spoken there is a knock on the bulkhead. ${a.name} wishes it to be known that he is awake.`])));
  out.push(...weather(x));
  // Men lost are spoken of first, and nobody is dry after it.
  const dead = deadMatter(x); out.push(...dead); if (!held) out.push(...firstMatter(x)); else if (!dead.length) out.push(...judgedMatter(x), ...yesterday(x));
  out.push(...surgeonMatter(x), ...royalistMatter(x));
  // With much to tell of already, those who have only their hopes to speak of keep them.
  const news = out.length < 6;
  return [...out, ...frenchMatter(x, news), ...pilotMatter(x, news)];
}

function weather(x: Ctx): Line[] {
  const { week, chart } = x, m = nameOf(x, "master"), w = week.weather[week.day - 1]!, at = compassWords(w.from), blows = `a ${beaufortName(w.force)}`, reach = chart.places.filter((p) => p.reach);
  if (!m) return line(x, `The wind is ${chart.wind.words}.`);
  const lines: Line[] = [], jot = (from: string, words: string, only: "hour" | "day" = "day"): void => x.note({ id: from === "sea" || from === "overnight" ? from : "weather", of: "landing", by: m, words, only, from });
  if (isLeeShore(w.from)) { jot("lee", `The wind is at ${at}, ${blows}, and blows onto the land. She should keep the sea until it goes round.`); lines.push(...line(x, x.turn("lee", [
    `"${cap(at)}, sir, ${blows}, and blowing straight onto the land," says ${m}. "I'd keep the sea until it goes round."`,
    `"It's blowing into the bay, sir, at ${at}," says ${m}, "and a ship that runs in before it has all the work of coming out again. I'd have nothing to do with the land today."`,
    `"It's at ${at}, sir, and dead onto the shore," says ${m}. "We should stay in the offing today, and well out in it."`,
  ]), m, "doubtful")); }
  else if (week.hours) { if (shelters(w)) jot("blow-hours", `The wind is at ${at}, ${blows}, and there is more to come before the afternoon is out.`); lines.push(...line(x, shelters(w) ? x.turn("blow-hours", [
    `"There's more wind to come, sir," says ${m}, who has been on deck since four and has brought some of the weather in with him. "It's ${blows} at ${at}, and that's only the beginning of it."`,
    `"It's ${at} now, sir, ${blows}, and it will blow harder before the afternoon's out," says ${m}. "The glass has been going down since midnight."`,
  ]) : hoursToAll(x, m), m, shelters(w) ? "weather" : "dividers")); }
  else if (shelters(w)) { jot("blow", `The wind is at ${at}, ${blows}, and will blow harder before the afternoon is out. She would find shelter ${coveOf(week).ridesLong}.`); lines.push(...line(x, x.turn("blow", [
    `"It's ${at} now, sir, ${blows}, and it will blow harder before the afternoon's out," says ${m}. "The glass has been going down since midnight. She'd find shelter ${coveOf(week).ridesLong}, and there are not many places on this chart that I'd say it of."`,
    `"There's more wind to come, sir," says ${m}, who has been on deck since four and has brought some of the weather in with him. "It's ${blows} at ${at}, and that's only the beginning of it. She could lie ${coveOf(week).pilots ? "close in" : "in the cove"} with the land over her until it has done."`,
  ]), m, "weather")); }
  else if (!reach.length) lines.push(...nowhere(x, m));
  else {
    const all = reach.length === chart.places.length, far = list(chart.places.filter((p) => !p.reach).map((p) => p.name)), where = all ? "all" : reach.length <= 2 ? "few" : "some", near = list(reach.map((p) => p.name));
    jot("fair-", `The wind is at ${at}, ${blows}. ${all ? "She can be off any place in the bay before dark" : where === "few" ? `She can be off ${near} before dark, and off nothing else` : `She can be off any place before dark but ${far}`}.`);
    lines.push(...line(x, x.turn(`fair-${where}`, all ? [
      `"Wind's ${at}, sir, ${blows}," says ${m}. "I can have you off any place on that chart before dark."`,
      `${m} has written it on the slate: ${at}, ${blows}. "She'll go where you please today, sir," he says.`,
      `"${cap(blows)}, at ${at}," says ${m}. "It will serve for any of them, sir. I don't often say so much."`,
      `"It's ${at}, sir, ${blows}," says ${m}, "and that's fair enough for the whole of the bay."`,
      `"I've no complaint to make of the wind, sir," says ${m}. "${cap(at)}, ${blows}. She'll fetch any of them."`,
    ] : where === "few" ? [
      `"It's ${at}, sir, ${blows}," says ${m}. "We may be off ${near} before dark, and off nothing else on that chart."`,
      `"${cap(near)}, sir, if you'd like it," says ${m}. "That's all I can offer you for today, with ${blows} at ${at}."`,
      `"There's not much to choose from this morning, sir," says ${m}. "${cap(blows)}, at ${at}: ${near}, or the open sea."`,
      `${m} has drawn his thumb round as much of the bay as she can come at by dark, and it is ${near}. "${cap(blows)}, sir, at ${at}," he says.`,
      `"It must be ${near} today, sir, or nowhere," says ${m}. "We've ${blows}, at ${at}, and she'll do no more with it."`,
    ] : [
      `"It's ${at}, sir, ${blows}," says ${m}. "I can't give you ${far} before dark. Any of the others you may have."`,
      `"We shan't fetch ${far} today, sir," says ${m}. "It's at ${at}, ${blows}. She'll do for the rest."`,
      `"${cap(at)}, and ${blows}," says ${m}, and lays his knife across the chart to show how much of the bay is left them. "${far} will have to wait."`,
      `"With ${blows} at ${at} I'd not promise you ${far}, sir," says ${m}. "The others I can promise."`,
    ]), m, "dividers"));
  }
  // The second day of the choice (T260): what the night will do for them, and what nobody can answer for.
  const tomorrow = byThree(week) && twoDays(week), to = tomorrow && reach.length ? overnight(x) : undefined;
  if (tomorrow && isLeeShore(w.from)) x.note({ id: "lee-tomorrow", of: "landing", by: m, words: "It may have gone round by tomorrow, and she could be off any place at daylight to see.", only: "day", from: "lee-tomorrow" });
  if (tomorrow && isLeeShore(w.from)) lines.push(...line(x, x.pick("lee-tomorrow", [`"If it goes round in the night we could go in at daylight," he says, "but I can't tell you that it will."`, `"It may have gone round by tomorrow," he says. "I can have her off any place you like at daylight, to see."`]), m, "weather"));
  else if (to && !to.reach) lines.push(...overnightWords(x, m, to));
  if (w.force >= NO_LANDING_FORCE && !isLeeShore(w.from)) jot("sea", `No boat can land on that shore today.`);
  if (w.force >= NO_LANDING_FORCE && !isLeeShore(w.from)) lines.push(...line(x, x.pick("sea-on-the-shore", [`"And no boat will land on that shore today," he says. "There's too much sea on it."`, `"I'd not send a boat in to that shore today, sir," he says. "She'd be swamped in the surf."`]), m, "doubtful"), ...(tomorrow ? line(x, x.pick("sea-tomorrow", [`"It takes a day to go down after the wind has dropped," he says. "It might be fit for a boat by tomorrow night."`]), m, "weather") : []));
  return lines;
}

/** When she would be off a place, if she made sail now, and how long that is (T290). */
const sailing = (week: Week, d: DistrictId) => { const r = reckon(week, [{ kind: "sail", to: d }]).legs[0]!; return { long: r.passage!.hours, beating: r.passage!.beating, at: hourWords(week, r.to) }; };
/** By hours: the nearest place and the farthest, as the wind is. */
function hoursToAll(x: Ctx, m: string): string {
  const { week } = x, w = week.weather[week.day - 1]!, at = compassWords(w.from), blows = `a ${beaufortName(w.force)}`, all = x.chart.places.map((p) => ({ name: p.name, ...sailing(week, p.id) })).filter((p) => p.long).sort((a, b) => a.long - b.long), near = all[0]!, far = all.at(-1)!;
  const said = x.turn("fair-hours", [
    `"It's ${at}, sir, ${blows}," says ${m}. "If we made sail now I'd be off ${near.name} at ${near.at}, and off ${far.name}, which is the longest of them, at ${far.at}."`,
    `"Wind's ${at}, sir, ${blows}," says ${m}. "${near.name} is ${hoursWords(near.long)} with that, and ${far.name} is ${hoursWords(far.long)}. The others come between."`,
    `${m} has written all the hours on the slate, from ${near.name}, ${hoursWords(near.long)}, to ${far.name}, ${hoursWords(far.long)}. "That's with ${blows} at ${at}, sir," he says. "If it shifts I must do them again."`,
  ]), by = said.includes(near.at);
  x.note({ id: "weather", of: "landing", by: m, words: `The wind is at ${at}, ${blows}. With that ${near.name} is the soonest reached, ${by ? `at ${near.at}` : `in ${hoursWords(near.long)}`}, and ${far.name} the last, ${by ? `at ${far.at}` : `in ${hoursWords(far.long)}`}.`, only: "hour", from: "fair-hours" });
  return said;
}

/** Whether she could be off it at daylight tomorrow, and not before: to be stood for, in an older week, and in one of three choices ordered now. */
const standsFor = (p: ChartPlace): boolean => p.things.some((t) => t.choice.kind === "stand") || (!p.reach && p.things.some((t) => t.note));
/** Where the master would be off by daylight, if she stood on all night: where he means to propose it, or else the farthest from the cove, for that is what is wanted. */
const overnight = (x: Ctx): ChartPlace | undefined => { const can = x.chart.places.filter((p) => standsFor(p)), his = x.mine.find((p) => p.by === "master")?.aims[0]; return can.find((p) => his && "district" in his && his.district === p.id) ?? can.find((p) => isFar(p.id)) ?? can[0]; };
/** No place can be reached by the evening: what wind would serve, and what might be begun tonight. */
function nowhere(x: Ctx, m: string): Line[] {
  const { week } = x, w = week.weather[week.day - 1]!, at = compassWords(w.from), blows = `a ${beaufortName(w.force)}`, to = overnight(x), wants = x.facts.find((f) => f.id === "wants" && f.about === (to?.id ?? "brehat"))?.what, name = to?.name ?? "Bréhat";
  const serve = wants === "more wind" ? `Give me more wind, from anywhere you like, and I'd have you off ${name} by the evening.` : `Give me the wind at ${wants ?? "west"} and I'd have you off ${name} before dark.`;
  x.note({ id: "weather", of: "landing", by: m, words: `The wind is at ${at}, ${blows}, and no place can be reached by the evening. ${wants === "more wind" ? "More wind, from anywhere," : `The wind at ${wants ?? "west"}`} would take her to ${name}.`, only: "day", from: "nowhere" });
  return [
    ...line(x, x.turn("nowhere", [
      `"There's no place on that chart I can have you off by the evening, sir," says ${m}. "It's ${blows} at ${at}. ${serve}"`,
      `"Nothing today, sir," says ${m}. "It's ${blows}, at ${at}, and the light goes at half past four. ${serve}"`,
      `${m} has been over the chart with the dividers since six o'clock, and puts them back in their case. "I can't get you to any of them by dark, sir, with ${blows} at ${at}," he says. "${serve}"`,
    ]), m, "doubtful"),
    ...(to ? overnightWords(x, m, to) : []),
  ];
}
const overnightWords = (x: Ctx, m: string, to: ChartPlace): Line[] => { x.note({ id: "overnight", at: to.id, of: "landing", by: m, words: "Stood for all day and all night, she could be off it at daylight tomorrow.", only: "day", from: "overnight" }); return line(x, x.turn("overnight", [
  `"But we've the night as well as the day," he says. "If I begin now, and keep her out of sight of the land, I can be off ${to.name} at daylight tomorrow, and I don't think that they'd see us from the shore."`,
  `"We could stand for ${to.name} all day and all night, sir," he says, "and be off it tomorrow at daylight."`,
]), m, "dividers"); };

/** On the first morning: what the week is for, and how the bay lies to it. */
function firstMatter(x: Ctx): Line[] {
  const { week } = x, o = nameOf(x, "order"), m = nameOf(x, "master"), left = weekDays(week) - week.day + 1, out: Line[] = [], b = x.chart.places.find((p) => p.id === "brehat")!;
  if (o) { x.note({ id: "orders", of: "there", by: o, words: left > 1 ? "The orders are to spend the week making a noise, as far from the cove as we can." : "Whatever is waked today will still be awake when the boats go in tomorrow.", from: "first" }); out.push(...line(x, left > 1 ? `${o} has brought his own stool. "We've ${plural(left, "day")}, sir," he says, "and the orders are to spend them making a noise, as far from the cove as we can."` : `${o} has brought his own stool. "We've today, sir, and that's all," he says. "Whatever we wake now will still be awake when the boats go in tomorrow."`, o, "counting", left > 1 ? { spot: "cove" } : undefined)); }
  if (m && left > 1) { x.note({ id: "farthest-brehat", at: "brehat", of: "there", by: m, words: `As far from the cove as we can go: ${numberWords(Math.round(b.fromCove.miles))} miles.`, from: "first" }); x.note({ id: "farthest-saint-cast", at: "saint-cast", of: "there", by: m, words: "The farthest from the cove on the other side.", from: "first" }); out.push(...line(x, `"Bréhat is as far from it as we can go," says ${m}, and lays the dividers on the chart. "${cap(numberWords(Math.round(b.fromCove.miles)))} miles, and Saint-Cast the farthest the other way."`, m, "dividers", { place: "brehat" })); }
  return out;
}

/** The last choice of three, and she has kept the offing with both of the others: nobody on the coast has so much as seen her (T276). */
const doneNothing = (week: Week): boolean => { const did = week.log.filter((l) => !l.between); return !!week.three && choicesLeft(week) === 1 && did.length > 1 && did.every((l) => l.choice.kind === "offing" && l.outcome === "quiet"); };

/** What the first lieutenant has to say of the day before, or of what was done with the last choice. */
function yesterday(x: Ctx): Line[] {
  const { week } = x, l = newsDeed(week), o = nameOf(x, "order"); if (!l || !o) return [];
  const c = l.choice, left = weekDays(week) - week.day + 1, name = placeName(c);
  const count = (key: string, ways: string[], mood = "plain") => { const words = x.pick(key, ways); return line(x, words, o, mood, ifNamed(week, c, words)); };
  if (l.outcome === "destroyed" && c.kind === "raid") return count("y-destroyed", [
    `"That's one battery the fewer, sir," says ${o}. "The people did it very well, and I should like to tell them that you think so."`,
    `"I walked round the lower deck this morning, sir," says ${o}. "Every man in the ship was in the boats at ${name}, by what I hear, and some of them in two boats."`,
    `"${name} makes another, sir," says ${o}. "I expect that they'll be doubling the guard at every battery that they have left."`,
  ], "amused");
  if (l.outcome === "beaten-off") return count("y-beaten", [`"I've nothing good to say of ${name}, sir," says ${o}. "${week.royalists?.came ? "They were awake, and twice as many of us would have done no better" : "They were awake, and we were not enough"}. I'd sooner not send the same men in at the same hour again."`, `"That's twice they have turned us off a beach, sir," says ${o}, "and the people feel it. I'd give them something easier next, if there's a choice."`], "troubled");
  if (l.raid?.went === "lost") return count("y-lost", [`"I've been over that ground again on the chart, sir," says ${o}, "and I still can't tell you where we went wrong."`], "troubled");
  if (l.raid?.went === "called") return count("y-rockets", [`"The people are arguing over what we'd have done at ${name}, sir, with another half an hour," says ${o}. "They're all here to argue it, and I've told them so."`]);
  if (l.raid && l.outcome === "spiked") return count("y-spiked", [`"I suppose that they've a smith at work in ${battery(c.kind === "raid" ? c.battery : "")} by now, sir, drilling out the spikes," says ${o}. "They'll want soldiers there to look after him."`], "amused");
  if (l.outcome === "taken") return count("y-taken", [`"I miss the hands who went away with the prize, sir," says ${o}. "We must do without them if the boats go in again."`, `"The people have spent it already, sir," says ${o}, of the prize. "I heard a man in the waist this morning buying a public house."`], "amused");
  if (l.night?.went === "called") return count("y-called", [`"They say on the lower deck that they'd have had her, sir," says ${o}. "They'd have said so whatever had come of it, and I told them that."`]);
  if (l.night?.went === "off") return count("y-off", [`"They did as they were told, sir," says ${o}, "and came back alive, and there is not one of them will look at me."`], "troubled");
  if (l.night?.went === "aground") return count("y-aground", [`"We should have had her, sir, but for the tide," says ${o}. "I've had the hours of the tide written up in the gunroom, for the next time."`], "troubled");
  if (l.outcome === "failed") return count("y-failed", [`"She was ready for us, sir," says ${o}. "I don't know that anybody did wrong. They had their boarding nettings up, and they'd not have had them up for nothing."`], "troubled");
  if (l.outcome === "kept-off") return count("y-kept-off", [`"There was nothing to be done at ${name} with that wind, sir," says ${o}. "I've told the people so."`, `"That's two days gone at ${name}, sir," says ${o}, "and nothing to write in the log but the wind."`], "troubled");
  if (l.outcome === "stood" && byThree(week)) return count("y-let-alone", [`"The boats were ready at ${name}, sir," says ${o}, "and they're all stowed again. The people were disappointed, I think, but nobody has said anything to me."`], "plain");
  if (l.outcome === "stood") return count("y-stood", [`"We've not been seen since yesterday morning, sir, that I know of," says ${o}, "and we have ${name} before us."`, `"There's ${name}, sir," says ${o}. "I looked at it through the glass at first light, and they had their washing out."`]);
  if (c.kind === "show" && week.hours) return count("y-show-hours", [`"They had a good look at us off ${name}, sir," says ${o}. "I had the people wash their shirts first."`]);
  if (c.kind === "show") return count("y-show", [byThree(x.week) ? `"They'll have talked of nothing but us at ${name} for two days, sir," says ${o}. "It never cost us a man."` : `"They'll have talked of nothing but us at ${name} since yesterday, sir," says ${o}. "It cost us a day, and not a man."`, `"They had a good look at us off ${name}, sir," says ${o}. "I had the people wash their shirts first."`, `"I dare say that they sat up all night at ${name}, sir," says ${o}. "Our people were in their hammocks."`]);
  if (l.outcome === "rode-it-out") return count("y-rode", [byThree(x.week) ? `"She lay very quiet ${coveOf(x.week).rides}, sir," says ${o}, "and two watches slept through dinner. I don't know when that was last done."` : `"She lay very quiet yesterday, sir," says ${o}, "and two watches slept through dinner. I don't know when that was last done."`]);
  if (doneNothing(week)) return count("nothing-done", [`"${cap(plural(week.day - 1, "day"))} gone, sir, and there's nobody on that shore the worse for us," says ${o}. "Whatever we do now is the last that we can do."`], "counting");
  if (left <= 1) return count("last", [`"She goes in for them tomorrow night, sir," says ${o}. "I'd have the boats looked over today, whatever else we do."`, `"One day, sir," says ${o}. "I had the oars out last night, and muffled them afresh."`]);
  if (byThree(week) && nearEnd(week, 2)) return wants(x, "order", "raid") ? count("last-choice-raid", [`"${cap(plural(left, "day"))}, sir, and then the cove," says ${o}. "If there's a noise still to be made, it must be made now."`]) : count("last-choice", [`"${cap(plural(left, "day"))}, sir, and then the cove," says ${o}. "If there's a noise still to be made, it should have been made already."`]);
  if (left <= 2 && wants(x, "order", "raid")) return count("last-but-one-raid", [`"Two days, sir, and then the cove," says ${o}. "If there's a noise still to be made, it must be made today."`]);
  if (left <= 2) return count("last-but-one", [`"Two days, sir, and then the cove," says ${o}. "If there's a noise still to be made, it should have been made already."`]);
  if (c.kind === "offing") return count("y-offing", byThree(week) ? [`"We've had two quiet days, sir," says ${o}, "and the coast ought to be the easier for it. There are ${plural(left, "day")} left."`, `"The people have mended everything that can be mended, sir," says ${o}, "and have begun upon each other. I shouldn't mind if we found them something to do."`] : [`"We've had a quiet day of it, sir," says ${o}, "and ${plural(left, "day")} are left, counting this one. If I were a French corporal I'd have gone back to bed by now."`, `"The people have mended everything that can be mended, sir," says ${o}, "and have begun upon each other. I shouldn't mind if we found them something to do."`, `"That's another quiet one, sir," says ${o}. "${cap(plural(left, "day"))} left. I don't call it wasted, if nobody on shore has thought of us."`], "counting");
  return count("y-days", [`"${cap(plural(left, "day"))}, sir, counting this one," says ${o}.`, `"That leaves us ${plural(left, "day")} before the cove, sir," says ${o}.`], "counting");
}

/** The men lost since they last sat here, killed or left in the hands of the French. */
function deadMatter(x: Ctx): Line[] {
  const { week } = x, n = week.killed - (week.council?.dead ?? 0), o = oneOf(x, "order", "master", "french").name, l = newsDeed(week); if (n <= 0) return [];
  // The place of the last day's work is named only if they were all lost there, and not on the days before it.
  const fell = l?.lost, there = !!l && (l.day === 1 || (week.council?.day ?? 0) >= l.day || (!!fell && fell.marines.killed + fell.marines.missing + fell.seamen.killed + fell.seamen.missing + (fell.leader === "killed" ? 1 : 0) === n));
  // The one lost is the officer who led them, and his empty stool has been spoken of.
  if ((n === 1 && fell?.leader === "killed") || week.killed === (week.officers ?? []).filter((y) => y.fate !== "wounded").length) return [];
  // Those whom a party brought off with it have been buried, and are not said to have been left.
  const since = week.log.filter((y) => y.dead && y.day >= (week.council?.day ?? 0)), left = !since.length || since.some((y) => y.dead === "left");
  const men = plural(n, "man", "men"), at = there && l && (l.choice.kind === "raid" || l.choice.kind === "take") ? placeName(l.choice) : undefined;
  if (at && l!.outcome === "beaten-off") return line(x, x.turn("dead-beaten", [
    `"We lost ${men} at ${at}, sir, and it is still there," says ${o}.`,
    `"${cap(men)}, sir, and nothing to show their friends for it," says ${o}. "They were waiting for us at ${at}."`,
  ]), o, "troubled", whereOf(week, l!.choice));
  return line(x, x.turn("dead", [
    `${o} has written out the ${n === 1 ? "name of the man" : `names of the ${numberWords(n)}`} who ${left ? "did not come back" : n === 1 ? "was killed" : "were killed"}${at ? ` from ${at}` : ""}, and puts the paper where you will find it when the plates have gone. "${cap(men)}, sir," he says.`,
    `"${cap(men)}${at ? ` at ${at}` : ""}, sir," says ${o}. "Their messmates have asked me what we got for it, and I told them."`,
    `"I've struck ${men} off the books, sir," says ${o}. "I should like to write to their people myself, if you'll allow it."`,
  ]), o, "troubled", at ? whereOf(week, l!.choice) : undefined);
}

/** Who was right, the last time that they were asked. */
function judgedMatter(x: Ctx): Line[] {
  const c = [...(x.week.counsel ?? [])].reverse().find((y) => y.came && !y.told); if (!c) return [];
  const him = x.company.sitters.find((s) => s.name === c.plan.name), against = x.company.sitters.find((s) => c.against.some((a) => a.name === s.name)), aim = c.plan.aims[0]!;
  if (c.came === "right" && him) return line(x, x.pick("right", [`Nobody says that it was ${him.name}'s plan, but he is plainly pleased, and takes a second cup of coffee.`, `"I only said what anybody would have said," says ${him.name}, though nobody has spoken to him.`]), him.name, "amused");
  if (c.came === "wrong" && aim.kind !== "look" && against) { const words = x.pick("told-you", [`${against.name} spoke against ${placeName(aim)}, and was right, and has the goodness to say nothing about it.`, `"I'd sooner have been wrong about ${placeName(aim)}, sir," says ${against.name}.`]); return line(x, words, against.name, "doubtful", ifNamed(x.week, aim, words)); }
  if (c.came === "wrong" && him) { const words = x.pick("wrong", [`"I was wrong about ${placeName(aim)}, sir," says ${him.name}, before he has sat down. "I thought that I had better say it first."`, `"That's twice, sir," says ${him.name}. "You'd do as well to toss a guinea."`]); return line(x, words, him.name, him.seat === "french" ? "crestfallen" : "troubled", ifNamed(x.week, aim, words)); }
  return [];
}

/** How the second lieutenant came by a thing: he saw it, or he was told it. */
function frenchMatter(x: Ctx, idle: boolean): Line[] {
  const { week } = x, l = nameOf(x, "french"); if (!l) return [];
  const ship = x.facts.find((f) => f.id === "lies" && f.kind !== "convoy"), said = x.facts.filter((f) => f.from === "fisherman" && f.day! >= newsFrom(week)).at(-1), out: Line[] = [];
  if (said && !said.about) x.note({ id: "no-soldiers", of: "there", by: l, words: `No soldiers seen this week, by the fisherman of ${short(said.date!)}.`, from: "fisherman-quiet" });
  if (said) out.push(...line(x, said.about ? x.pick("fisherman", [
    `"I had a word with that fisherman ${ago(week, said.day!)}, sir," says ${l}. "He says that soldiers have marched for ${districtOf(said.about).name}. He told me before I had asked him, and I don't know what that is worth."`,
    `"There was another fisherman ${ago(week, said.day!)}, sir," says ${l}. "He puts soldiers at ${districtOf(said.about).name}. He'd not seen them himself; his wife's brother had."`,
  ]) : x.pick("fisherman-quiet", [`"The fisherman has seen no soldiers this week, sir, or so he says," says ${l}.`, `"No soldiers, sir, by ${said.day === today(week) ? "this morning's" : said.day === today(week) - 1 ? "yesterday's" : `${short(said.date!)}'s`} fisherman," says ${l}. "He said it twice, and asked whether we would buy his fish."`]), l, "telling", said.about ? { place: said.about } : undefined));
  if (ship) out.push(...line(x, x.pick(`there-${ship.harbour}`, [
    `"She was lying in ${place(ship.harbour!).name}, sir," says ${l}: "a ${vesselOf(ship.kind)}. I saw her myself, ${ago(week, ship.day!)}, and I could have thrown my hat aboard her."`,
    `"I don't suppose that the ${vesselOf(ship.kind)} has gone anywhere, sir," says ${l}, to nobody in particular.`,
  ]), l, "eager", inHarbour(ship)));
  if (out.length || !idle) return out;
  const look = wants(x, "french", "look"), unseen = x.facts.some((f) => f.id === "unseen" && isFar(f.about!));
  const first = look ? x.pick("wants-a-look", [`"Nobody has looked into ${place(look.harbour).name}, sir," says ${l}. "I'd give a month's pay to know what's in it."`])
    : unseen ? undefined : x.pick("looked-everywhere", [`"We've looked everywhere, sir," says ${l}, "and I don't know what we are waiting for."`]);
  return line(x, first ?? x.pick("wants-a-fight", [
    `${l} says that he was dreaming of cutting out a frigate. "She was at anchor, sir, and they had all gone to church."`,
    `"I could take the cutter in tonight, sir, anywhere you like," says ${l}. "I've spoken to her crew."`,
  ]), l, "eager", first ? whereOf(week, look) : undefined);
}

/** The harbour that a thing is known of, on the chart. */
const inHarbour = (f: CouncilFact): Whereabouts => ({ place: f.about!, spot: f.harbour! }), THE_JETTY: Whereabouts = { place: "saint-quay", spot: "saint-quay" };

/** What the pilot had heard in Gorey. */
const heardOf = (x: Ctx, f: CouncilFact, by: string, from: string): void => x.note({ id: `told-${f.harbour!}`, at: f.about, of: "there", by, words: `A ${vesselOf(f.kind)} was in ${place(f.harbour!).name} three weeks ago, by what he heard in Gorey from a man who sells potatoes.`, from });
function pilotMatter(x: Ctx, idle: boolean): Line[] {
  const r = nameOf(x, "pilot"), told = x.facts.find((f) => f.id === "told"); if (!r) return [];
  const jetty = !nameOf(x, "royalist") && worthTelling(x.week) ? line(x, x.pick("jetty", [`"There is a jetty of stone at Le Portrieux, Captain, ten minutes by the road from the battery of Saint-Quay," says ${r}. "It has water for three hours on each side of the tide, and a fisherman to keep it. I have paid him for eight years to be deaf when I come in, and I suppose that he could be paid to be deafer."`]), r, "remembering", THE_JETTY) : [];
  if (jetty.length) idle = false;
  if (told) heardOf(x, told, r, "pilot-told");
  if (told) return [...jetty, ...line(x, x.pick("pilot-told", [`${r} has been reading the coast upside down from his side of the table. "Three weeks ago there was a ${told.kind === "gun-boat" ? "gun-boat" : "privateer lugger"} in ${place(told.harbour!).name}, Captain," he says. "I had it in Gorey, from the man who sold them their potatoes."`, `"You have not been to look for that ${told.kind === "gun-boat" ? "gun-boat" : "privateer"} in ${place(told.harbour!).name}, Captain," says ${r}.`]), r, "remembering", inHarbour(told))];
  return !idle ? jetty : line(x, x.pick("pilot-idle", [`${r} has nothing to tell you this morning, and says so. If you want to know of any place on that shore, he says, you have only to ask him.`, `${r} has nothing to add to what he has told you, and eats his breakfast.`]), r, "plain");
}

function surgeonMatter(x: Ctx): Line[] {
  const s = nameOf(x, "surgeon"), wounded = onList(x.week), theirs = x.week.royalists?.wounded ?? 0; if (!s) return [];
  const many = `${cap(numberWords(wounded))} on the surgeon's list`;
  const ways = [
    wounded === 1 ? `"One on my list, sir," says ${s}. "He is mending, but I would not have him on deck yet."` : `"${cap(numberWords(wounded))} on my list, sir," says ${s}. "If they were let alone ${byThree(x.week) ? "at sea for two days I could give you most of them" : "for a day at sea I could give you half of them"} back."`,
    `"${cap(numberWords(wounded))} this morning, sir," says ${s}. "I should be glad if they might lie quiet, wherever we go."`,
    `${s} has come in late, with his sleeves turned down in a hurry. "${cap(plural(wounded, "man", "men"))}, sir," he says, "and I would be obliged to you for not sending me any more before noon."`,
  ], said = x.pick("wounded", ways);
  if (said) x.note({ id: "wounded", of: "there", by: s, words: said !== ways[0] ? `${many}${said === ways[1] ? ", who should lie quiet wherever we go" : ""}.` : wounded === 1 ? `${many}. He is mending, and is not fit for the deck yet.` : `${many}. ${byThree(x.week) ? "Two days at sea would give most of them back" : "A day at sea would give half of them back"}.`, from: "wounded#" });
  return [...line(x, said, s, "grave"), ...(theirs ? line(x, x.pick("wounded-theirs", [ledBy(x.week.royalists) ? `"${wounded === theirs ? (theirs === 1 ? "He is" : "They are all") : `${cap(numberWords(theirs))} of them ${theirs === 1 ? "is" : "are"}`} ${THEIR_OFFICER}'s," he says, "and ${theirs === 1 ? "has" : "they have"} to show me by signs where it hurts."`
    : `"${wounded === theirs ? (theirs === 1 ? "He is a Breton" : "They are all Bretons") : `${cap(numberWords(theirs))} of them ${theirs === 1 ? "is a Breton" : "are Bretons"}`}," he says, "and their own doctor had dressed ${theirs === 1 ? "him" : "them"} before I had my coat off."`]), s, "plain") : [])];
}

/** A party has been landed this week, at one district or at any. */
const landed = (week: Week, at?: DistrictId): boolean => week.log.some((l) => l.choice.kind === "raid" && (!at || l.choice.district === at) && ["destroyed", "spiked", "beaten-off"].includes(l.outcome));

/** The royalist soldiers, in a week that has them: what the first lieutenant makes of their number, by how many are fit, and what their own officer says. */
function royalistMatter(x: Ctx): Line[] {
  const { week } = x, r = week.royalists, k = nameOf(x, "royalist"), o = oneOf(x, "order", "french", "master").name, l = newsDeed(week); if (!r || !k) return [];
  const n = r.fit, dead = l?.lost?.royalists?.killed ?? 0, out: Line[] = [];
  // Left in France, he has nobody who can take his place: the doctor sits in it, and says what the men have asked him to say.
  const led = ledBy(r), lisle = nameOf(x, "french"), them = theirPeople(r);
  if (!led) out.push(...line(x, x.pick("doctor-sits", [`The doctor has the seat that was kept for ${THEIR_OFFICER}. He has no English, and ${lisle ? `says what he has to say in French, and ${lisle} gives it to the table` : "says what he has to say in French, slowly, and looks round to see who has followed it"}.`]), k));
  if (dead && !led) out.push(...line(x, x.pick("theirs-dead", [`"I have been asked for the ${dead === 1 ? "name of the man who was killed, Captain, so that somebody may write to his mother" : "names of the dead, Captain, so that somebody may write to their mothers"}," says ${k}. "${THEIR_OFFICER} had them all in his list. I have had to go round and ask."`, `${cap(k)} has a paper before him with the names of the Bretons upon it, as many of them as he has been able to learn, and has drawn a line through ${dead === 1 ? "another" : `${countWords(dead)} more`}.`]), k));
  else if (dead) out.push(...line(x, x.pick("theirs-dead", [`"I have written to the ${dead === 1 ? "mother of one of them" : `mothers of ${countWords(dead)} of them`} this morning, Captain," says ${k}. "I do not know yet how the ${dead === 1 ? "letter is" : "letters are"} to go."`, `${k} has a paper before him with the names of his people upon it, and has drawn a line through ${dead === 1 ? "another" : `${countWords(dead)} more`}.`]), k));
  const jot = (from: string, words: string): void => x.note({ id: "party", of: "there", by: o, words, from });
  if (week.alarmed) jot("warned", "There is a double guard at every battery since the horseman. A party is likelier to be thrown off than not, with twice as many hurt either way.");
  else if (!n) jot("theirs-none", `${led ? `${k} has` : "The Bretons have"} nobody left who can land. It must be fifty of our own again.`);
  else if (n >= FULL) jot("theirs-many", `${cap(countWords(n))} of their soldiers to land, ${n > FULL ? "forty-seven at a time, " : ""}with ten of ours: that fills the launch, the cutter and the jolly boat.`);
  else if (n >= FEW) jot("theirs-some", `With ${countWords(n)} of ${them} to go on shore, only ${countWords(partyOf(n).ours)} of ours need land.`);
  else jot("theirs-few", `${cap(countWords(n))} of their soldiers to land in the place of as many of ours, and no more to be made of them than that.`);
  if (week.alarmed) out.push(...line(x, x.pick("warned", [`"There'll be a double guard at every battery since that horseman, sir," says ${o}. "We may take one yet, but we're likelier to be thrown off, and there will be twice as many for the surgeon whichever way it goes."`]), o, "troubled"));
  else if (!n) out.push(...line(x, x.pick("theirs-none", [`"${led ? `${k} has nobody left whom he can land` : "The Bretons have nobody left who can land"}, sir," says ${o}. "It must be fifty of our own again."`]), o, "troubled"));
  else if (n >= FULL) out.push(...line(x, x.pick("theirs-many", [`"We've ${countWords(n)} soldiers to land with our own people, sir," says ${o}. "${n > FULL ? "I'd take forty-seven of them with ten of ours, anywhere on this chart: that fills the launch, the cutter and the jolly boat. I shan't go back for the rest, for the first of us would be an hour under a cliff, waiting for them. They may have the next one" : "With ten of ours that fills the launch, the cutter and the jolly boat, and I'd take that party anywhere on this chart"}."`]), o, "counting"));
  else if (n >= FEW) out.push(...line(x, x.pick("theirs-some", [`"With ${countWords(n)} of ${them} to go on shore, sir, I need land only ${countWords(partyOf(n).ours)} of ours," says ${o}. "That's ${countWords(LANDED - partyOf(n).ours)} who may stay in the ship."`]), o, "counting"));
  else out.push(...line(x, x.pick("theirs-few", [`"${cap(countWords(n))} ${n === 1 ? "soldier is one" : `soldiers are ${countWords(n)}`} of our own who needn't land, sir," says ${o}. "I can't make more of ${n === 1 ? "him" : "them"} than that."`]), o, "counting"));
  if (n && doneNothing(week)) out.push(...line(x, x.pick("theirs-ask-again", [`"They have asked me again this morning, Captain," says ${k}, "and ${led ? "I have no more ways of telling them to wait" : "I have told them that I am a doctor"}."`]), k));
  else if (!dead && n && landed(week)) out.push(...line(x, x.pick("theirs-again", [`"${led ? "My people" : "The men"} have been ashore in France, Captain," says ${k}, "and this morning they have all asked me when they may go again."`]), k));
  else if (!dead && !week.alarmed && n && !led) out.push(...line(x, x.pick("theirs-ask", [`"The men ask when they are to be landed, Captain," says ${k}. "${THEIR_OFFICER} would have known how to put it to you. I can only tell you that they ask."`]), k));
  else if (!dead && !week.alarmed && n) out.push(...line(x, x.pick("theirs-ask", [`${k} has shaved, which nobody else at the table has had time to do. "My people have asked me already when they are to be landed, Captain," he says, "and I have told them that I will ask you."`]), k));
  // Something that he knows, and is not advising: said once in the week (week-jetty.ts; T290, WP7).
  if (worthTelling(week) && !led) out.push(...line(x, x.pick("jetty", [`"One of the men has told me of a thing at Saint-Quay, Captain," says ${k}, "and says that ${THEIR_OFFICER} would have told you of it before now. At Le Portrieux, ten minutes by the road from the battery, there is a jetty of stone, where the fishermen land. The harbour dries, but there is water at it for three hours on each side of the tide. The man who keeps it has let people ashore there before now, by night, for money. He is this man's cousin."`]), k, "plain", THE_JETTY));
  else if (worthTelling(week)) out.push(...line(x, x.pick("jetty", [`"There is one thing that I know of Saint-Quay, Captain," says ${k}. "At Le Portrieux, ten minutes by the road from the battery, there is a jetty of stone, where the fishermen land. The harbour dries, but there is water at it for three hours on each side of the tide. The man who keeps it has let people ashore there before now, by night, for money. One of my people is his cousin."`]), k, "plain", THE_JETTY));
  return out;
}

/** How the plan stands on a later morning: said at the council, and, in one line, with the morning's report. */
export function standing(x: Ctx, s: Stands): { words: string; by: string; mood: string; on?: Whereabouts | undefined } {
  const next = s.next ?? s.today, to = doing(x.week, next), name = placeName(next), o = oneOf(x, "order", "french", "master").name, m = oneOf(x, "master", "order").name, l = oneOf(x, "french", "order", "master").name;
  const by = (who: string, mood: string, key: string, ...ways: string[]) => { const words = x.turn(`stands-${key}`, ways); return { by: who, mood, words, on: words.includes(to) ? whereOf(x.week, next) : ifNamed(x.week, next, words) }; };
  const jot = (who: string, of: Noting["of"], words: string): void => x.note({ id: "stands", at: placeOf(next), of, by: who, words, only: "day", from: "stands-" });
  if (s.after) {
    const { plan } = s, he = plan.by === "captain" ? undefined : plan.name === o ? "I" : plan.name, can = afterWhen(s);
    jot(o, "for", `What was settled is done. ${he ? `${cap(plan.name)} would ${to} next${can}` : `The next thing is to ${to}${can}`}, but that was only spoken of.`);
    return by(o, "counting", "after", ...(he ? [`"What we settled is done, sir," says ${o}. "${he}${he === "I" ? "'d" : " would"} ${to} next${can}; but that was only spoken of, and it's for you to say."`, `"You've had what you settled, sir," says ${o}. "${he} said that we might ${to} after it${can}, and you've not told us whether we are to."`] : [`"What you settled is done, sir," says ${o}, "and I suppose that the next thing is to ${to}${can}. You've not said so."`]));
  }
  if (s.state === "stands" && next.kind !== "offing") jot(o, "for", `What was settled still stands: to ${to}.`);
  if (s.state === "wait") jot(m, "landing", `What was settled must wait: ${s.why === "lee-shore" ? "she cannot go in there with this wind" : s.why === "no-landing" ? "there is too much sea there for a boat" : s.why === "far" ? "she cannot be off it by dark, though she could by the morning if she stood for it all night" : "it is out of reach with this wind"}.`);
  if (s.state === "broken") jot(s.why === "corvette" ? l : o, "against", s.why === "corvette" ? "The corvette had it to herself when we looked last." : s.why === "no-hands" ? "We have not the hands left to land a party and bring her off." : s.why === "late" ? "It is too late for it. Whatever is waked today will be awake tomorrow night." : "They will be looking out for us there. We must think of something else.");
  switch (s.state) {
    case "stands": return next.kind === "offing" ? by(o, "plain", "quiet", `"We settled to lie quiet today, sir, and I know of no reason against it," says ${o}.`, `"We were to keep out of sight, sir," says ${o}, "and we are out of it."`)
      : by(o, "counting", "yes", `"What we settled still stands, sir," says ${o}: "to ${to}. The wind will do for it today."`, `"I've heard nothing against what we settled, sir," says ${o}. "We were to ${to}, and we can."`, `"There's still ${name}, sir, as we settled it," says ${o}, "and today will serve for it."`);
    case "doubt": return by(l, "telling", "doubt", `"There's what the fisherman says, sir," says ${l}. "We settled to ${to}, and he puts soldiers there. I tell you as he told it to me."`, `"By the fisherman, sir, they have soldiers at ${name} now," says ${l}. "It's for you to say whether that alters it."`);
    case "wait": return s.tomorrow && s.why === "lee-shore" ? by(m, "weather", "wind-tomorrow", `"We settled on ${name}, sir, and there's no going in there today," says ${m}. "I can be off it at daylight tomorrow, and if the wind has gone round we'll do it then."`, `"${name} hangs on the wind, sir," says ${m}. "We can't go in today. It may serve us tomorrow."`)
      : s.tomorrow && s.why === "no-landing" ? by(m, "weather", "sea-tomorrow", `"We settled to ${to}, sir," says ${m}, "and there's too much sea for a boat today. Tomorrow it may have gone down. I'd have her off the place at daylight, to look."`, `"Tomorrow for ${name}, sir, if the sea has gone down," says ${m}. "It's too high today."`)
      : s.why === "no-landing" ? by(m, "weather", "sea", `"${name} must wait for the sea to go down, sir," says ${m}. "We settled to ${to}, and ${next.kind === "take" ? "the boats would be swamped before they were halfway to her" : "we'd not get one ashore there today"}."`, `"Not ${name} in this sea, sir," says ${m}. "I'd give it another day."`)
      : s.why === "lee-shore" ? by(m, "weather", "wind", `"${name} must wait until the wind goes round, sir," says ${m}. "What we settled is good, and this is not the day for it."`, `"I'd leave ${name} alone in this wind, sir," says ${m}, "whatever we settled."`)
      : s.why === "far" ? by(m, "dividers", "night", `"We settled on ${name}, sir, and I can't be off it by dark," says ${m}. "Stood for all night, I could, by the morning."`, `"${name} is a night's work from here, sir, and not a day's," says ${m}. "If it still stands I'd begin now."`)
      : by(m, "doubtful", "far", `"${name} is out of our reach today, sir, and tonight as well," says ${m}. "It must stand over."`, `"${name} is too far for us with this wind, sir," says ${m}. "It must wait for another."`);
    case "broken": return s.why === "corvette" ? by(l, "stubborn", "corvette", `"The corvette had ${name} to herself when we looked last, sir," says ${l}. "I'm afraid that's the end of what we settled."`)
      : s.why === "no-hands" ? by(o, "troubled", "no-hands", `"We settled to ${to}, sir," says ${o}, "and we've not the hands to do it. If I land a party now there will be nobody left to bring her off."`)
      : s.why === "late" ? by(o, "counting", "late", `"It's too late for ${name}, sir," says ${o}. "Whatever we wake today will be awake tomorrow night, when the boats go in."`)
      : by(o, "troubled", "beaten", `"I'd not go back to ${name}, sir," says ${o}. "They'll be looking out for us there. We must think of something else."`);
    case "done": return wants(x, "order", "raid") ? by(o, "counting", "done-more", `"What we settled is done, sir," says ${o}. "I've thought of something else for them since."`, `"That's the end of the list, sir," says ${o}. "I've written another, if you'll hear it."`, `"We've done what we said that we would, sir," says ${o}, "and I'm not easy about stopping there."`)
      : by(o, "plain", "done", `"We've done what we settled, sir," says ${o}. "I'd let them go to sleep on it, unless you've something more in mind."`, `"All that we settled is done, sir," says ${o}. "She may lie quiet until the boats go in, for anything I know to the contrary."`, `"There's nothing left upon the list, sir," says ${o}. "We may sit on our hands, or we may write another."`, `"We've kept to what we settled, sir, and come to the end of it," says ${o}.`, `"What we settled is done with, sir," says ${o}, "and I've nothing else written down."`, `"I've crossed off the last of it, sir," says ${o}. "The people think that we ought to go home and be thanked."`);
  }
}

/** What a thing that was only spoken of must wait for, if it must wait. */
const afterWhen = (s: Stands): string => (s.state !== "wait" ? "" : s.tomorrow && s.why === "far" ? ", and be off it at daylight tomorrow" : s.why === "far" ? ", if we stand for it all night" : s.why === "no-landing" ? ", when the sea has gone down" : s.why === "lee-shore" ? ", when the wind has gone round" : ", with another wind");
/** The words by which the captain agrees to it. */
export const agrees = (week: Week, s: Stands): string => (s.after ? `Yes. We'll ${doing(week, s.next!)} next${afterWhen(s)}.` : s.tomorrow ? `We'll do as we settled, and be off ${placeName(s.next!)} at daylight tomorrow.` : s.state === "wait" ? "We'll do as we settled, when the weather lets us." : "We'll go on as we settled.");
/** The same with the morning's report, in a line, whether or not they are called. */
export function standsReport(week: Week, s: Stands, first: string): string {
  const next = s.next ?? s.today, to = doing(week, next), name = placeName(next);
  if (s.after) {
    const { plan } = s, he = plan.by === "captain" ? "The next thing would be to" : first === "First lieutenant" && plan.role === "first-lieutenant" ? "I'd" : `${plan.name} would`;
    return `${first}: What we settled is done, sir. ${he} ${to}${plan.by === "captain" ? "" : " next"}${afterWhen(s)}, if you'd have it so.${s.state === "doubt" ? " But there's what the fisherman says about soldiers there." : ""}`;
  }
  switch (s.state) {
    case "stands": return `${first}: What we settled stands, sir: to ${to}.`;
    case "doubt": return `${first}: What we settled stands, sir, to ${to}, if you make nothing of what the fisherman says about soldiers there.`;
    case "wait": return s.why === "far" ? `Master: We settled on ${name}, sir, and I can't be off it before dark. Stood for all night, I could be, by daylight.`
      : s.tomorrow ? `Master: We settled on ${name}, sir, and we can't do it today, with ${s.why === "lee-shore" ? "the wind on the land" : `too much sea ${next.kind === "take" ? "for the boats" : "for a boat to land"}`}. I can be off it at daylight tomorrow, to see whether we can do it then.` : `Master: ${name} must wait${s.why === "lee-shore" ? " until the wind goes round" : s.why === "no-landing" ? (next.kind === "take" ? " for the sea to go down" : " until a boat can land there") : " for another wind"}, sir. What we settled is as good ${byThree(week) ? "another day" : "tomorrow"}.`;
    case "broken": return `${first}: What we settled is off, sir. ${s.why === "no-hands" ? "We've not the hands left to land a party." : s.why === "late" ? `It's too late in the week for ${name}.` : s.why === "corvette" ? `The corvette has ${name}.` : `They are ready for us at ${name}.`}`;
    case "done": return `${first}: We've done all that we settled, sir.`;
  }
}

// A place asked about.

const GROUND: Readonly<Record<DistrictId, readonly string[]>> = {
  brehat: ["There are rocks for a league round it, and the tide runs very hard among them. I'd show her off it from outside, and keep her there.", "I've been at the book about it since, and the book has found some more rocks."],
  "saint-quay": ["A bank of rock lies off the place, and the harbour is behind the bank. A boat may go in where I should be sorry to follow her.", "Keep outside the bank, sir, and there's nothing there to hurt us but the French."],
  "saint-brieuc": ["The head of the bay is all sand, and dries out for miles. If we stayed too long in there the tide would leave us on it.", "There's no water at the head of it for half the day; so whatever we did, we must do it by the tide."],
  erquy: ["A flat runs out two miles and more from the cape, and dries in patches. I took you round the end of it on the night that we landed them, and I was glad to see it astern.", "I know that ground a little now, sir, and I like it no better."],
  frehel: ["It's steep land, with deep water to the foot of it. You may range along within two cables and never strike soundings that matter. I wish that they were all like it.", "I'd take her in as close as you please, sir. But there's the castle to think of."],
  "saint-cast": ["A clean bay with good sand to it, open to the north-east. I've nothing to say against it.", "There's no harm in the bay itself, sir."],
};

/** The master's hours to a place, and where she cannot go, what would take her there. */
function hours(x: Ctx, p: ChartPlace, m: string): string {
  const { week } = x, w = week.weather[week.day - 1]!, r = passage(week.station, p.id, w), long = r.hours ? hoursWords(r.hours) : "", wants = x.facts.find((f) => f.id === "wants" && f.about === p.id)?.what, stand = standsFor(p);
  const says = x.turn("master-says", [`says ${m}`, `says ${m}, with the dividers on it`, `says ${m}, when he has measured it off`, `says ${m}, without looking at the chart`]);
  if (!r.hours) return x.turn("hours-here", [`"We're off it now, sir," says ${m}.`, `"You may see it from the deck, sir," says ${m}.`, `"No distance at all, sir," says ${m}.`]);
  if (week.hours) { const s = sailing(week, p.id), long = hoursWords(s.long); return s.beating ? x.turn("hours-beat-at", [`"${cap(long)}, sir, and all of it to windward. I'd be off it at ${s.at}," ${says}.`, `"We should have to beat up to it, sir: ${long}. That's ${s.at}," ${says}.`]) : x.turn("hours-free-at", [`"${cap(long)}, sir, with the wind as it is. We'd be there at ${s.at}," ${says}.`, `"I'd be off it at ${s.at}, sir," ${says}.`, `"${cap(p.name)}, sir: ${long}, and so ${s.at}," ${says}.`]); }
  if (p.reach) return r.beating ? x.turn("hours-beat", [`"${cap(long)}, sir, and all of it to windward," ${says}.`, `"We should have to beat up to it, sir: ${long}," ${says}.`, `"${cap(long)} of tack and tack," ${says}.`]) : x.turn("hours-free", [`"${cap(long)}, sir, with the wind as it is," ${says}.`, `"I'd be off it in ${long}, sir," ${says}.`, `"${cap(p.name)}, sir: ${long}," ${says}.`, `"Call it ${long.replace(/^about /, "")}," ${says}.`]);
  const need = wants === "more wind" ? "It wants more wind than this." : `It wants the wind at ${wants}.`;
  if (week.day === weekDays(week)) return x.turn("hours-last", [`"${cap(long)}, sir," ${says}, "and tomorrow she's wanted at the cove."`, `"${cap(long)}, sir, and we have not got them," ${says}.`]);
  return stand ? x.turn("hours-night", [`"${cap(long)}, sir, and the light would be gone first," ${says}. "${need} Or I could stand for it all day and all night, and be off it at daylight."`, `"Not by dark, sir," ${says}: "${long}. ${need} But we could be off it tomorrow at daylight, if we stood on all night and showed no lights."`, `"${cap(long)}," ${says}. "${need} Stood for all night, we'd be there before breakfast."`])
    : x.turn("hours-never", [`"${cap(long)}, sir, which is not today, nor by daylight tomorrow," ${says}. "${need}"`, `"I can't give you that one, sir, by night or by day," ${says}: "${long}. ${need}"`]);
}

const sourced = (x: Ctx, f: CouncilFact) => (f.day === today(x.week) ? ago(x.week, f.day) : `on ${short(f.date ?? "")}`);
/** What the ship has learned of a place, each with its source; undefined if nothing. */
function learned(x: Ctx, p: ChartPlace, self: boolean): string[] {
  const out: string[] = [], at = x.facts.filter((f) => f.about === p.id), I = self ? "I saw her myself" : "We saw her", harbour = (f: CouncilFact) => place(f.harbour!).name;
  for (const f of at.filter((y) => y.id === "lies")) out.push(f.kind === "convoy" ? `There's a convoy of coasters in ${harbour(f)}, with a corvette of sixteen guns sitting over them. ${self ? "I counted her ports" : "We counted her ports"} ${sourced(x, f)}.` : `There's a ${vesselOf(f.kind)} in ${harbour(f)}. ${I} ${sourced(x, f)}.`);
  const quiet = at.filter((y) => y.id === "quiet").sort((a, b) => a.day! - b.day!), days = [...new Set(quiet.map((q) => sourced(x, q)))];
  if (quiet.length) out.push(`We looked into ${list(days.map((d) => `${list(quiet.filter((q) => sourced(x, q) === d).map(harbour))} ${d}`))}, and there was nothing armed ${quiet.length > 1 ? "in any of them" : "in it"}.`);
  const s = at.filter((y) => y.id === "soldiers").at(-1); if (s) out.push(x.turn("soldiers", [`A fisherman told ${self ? "me" : "us"} ${sourced(x, s)} that there were soldiers marched for it.`, `There are soldiers there, by what the fisherman said ${sourced(x, s)}. He had not counted them.`]));
  const g = at.find((y) => y.id === "guard"); if (g?.n) out.push(`They turned out ${g.what} to look at us ${sourced(x, g)}.`); else if (g && s && g.day! >= s.day!) out.push(`But no soldiers turned out for us when we looked in ${sourced(x, g)}.`);
  const c = at.filter((y) => y.id === "corvette").at(-1); if (c) x.note({ id: `corvette-${p.id}`, at: p.id, of: "there", by: nameOf(x, self ? "french" : "order")!, words: `The corvette was off it ${sourced(x, c)}.`, from: "corvette" }); if (c) out.push(`The corvette was off it ${sourced(x, c)}.`);
  const b = at.filter((y) => y.id === "craft").at(-1); if (b) out.push(quiet.some((q) => q.day === b.day) ? `But there ${/ and /.test(b.what!) ? "were" : "was"} ${b.what} lying outside, who came to look at us.` : `We found ${b.what} off it ${sourced(x, b)}.`);
  return out;
}

/** What they say of Erquy when a party has been landed there against all their advice (2026-12-30: "I know that we're to leave it alone", said by the man who had been twice). */
const BEEN_TO_ERQUY = {
  lieutenant: ["We were to leave it alone, sir, and then we went there. I could find the way up to that battery now with my eyes shut.", "They'll know us again at Erquy, sir. I shouldn't care to go in there until they have had time to forget us."],
  orders: ["We have waked it ourselves, sir. The kindest thing that we can do for the cove now is to be seen a long way from it.", "I want everybody in Erquy to go back to thinking about herrings, sir, and they'll not do it while we're there."],
};
/** What they say of Erquy when the cove is the pilot's bay, three miles along the shore from it (T279). */
const BY_THE_BAY = {
  lieutenant: ["I know that we're to leave it alone, sir. It's a pity, for it's the one part of this coast where I could find my way in the dark.", "I'll say nothing of Erquy, sir. I've been asked to say nothing of it, by several people."],
  orders: ["The cove is three miles along the shore from it, sir. I'd as soon fire a gun at the passengers.", "I want everybody in Erquy to be thinking about herrings, sir, on every day from this to the end of it."],
};

const LIEUTENANT: Readonly<Record<DistrictId, readonly string[]>> = {
  brehat: ["If anything lies there, sir, it's because they think that nobody would be fool enough to go in after it.", "My mother was an islander, sir, and so are they all at Bréhat. I believe that I could go ashore there and be told anything that we want to know."],
  "saint-quay": ["I could be in and out of Saint-Quay between two in the morning and six, sir, and bring you something back.", "There's a chapel at Saint-Quay with a light in it, sir. I could steer the boats by it."],
  "saint-brieuc": ["The road from Paris to Brest goes through Saint-Brieuc, sir. Whatever we did there would be known in both.", "They'd have a regiment to send after us at Saint-Brieuc, sir. But I believe that we could be off again before it came."],
  erquy: ["I know that we're to leave it alone, sir. It's a pity, for it's the one place where we have already found the beach.", "I'll say nothing of Erquy, sir. I've been asked to say nothing of it, by several people."],
  frehel: ["There's a drawbridge at Fort-la-Latte, sir. I've wanted to see one from the inside since I was eight years old.", "We might summon them to surrender, sir, before we tried anything else. They might do it."],
  "saint-cast": ["There's not a gun in the place, by the chart. We could land wherever we liked.", "I don't suppose that there's anything at Saint-Cast but fishing boats, sir."],
};
const ORDERS: Readonly<Record<DistrictId, (miles: string) => readonly string[]>> = {
  brehat: (m) => [`It's ${m} miles from the cove. Every man whom they send there is a man they can't send to Erquy.`, "A gun fired at Bréhat is heard of along the whole coast, sir, and it's a long way from our people."],
  "saint-quay": (m) => [`${cap(m)} miles from the cove: far enough to be of use to those people, and not so far that we can't get off again if it goes ill.`, "It's on the road that the post takes, sir. If anything were to go up there, it would be known along the whole of the bay by dinner."],
  "saint-brieuc": () => ["That's where the soldiers live, sir. Wake them there and they have two roads to choose from, and one of the two goes to our cove.", "I'd leave Saint-Brieuc alone, sir, with a garrison in it. There are other places that would serve us as well."],
  erquy: () => ["The cove is under that cape, sir. I'd as soon fire a gun at the passengers.", "I want everybody in Erquy to be thinking about herrings, sir, on every day from this to the end of it."],
  frehel: (m) => [`It's only ${m} miles from the cove, and nobody can blow up a castle quietly.`, "It's a very strong place, sir, and I don't know that we've the men for it."],
  "saint-cast": (m) => [`It's ${m} miles off, and on the other side; so that if they marched to it they'd have their backs to us.`, "They've a memory at Saint-Cast of soldiers coming off the sea, sir. We'd not need to do much, to be believed."],
};
/** Of the ships laid up at Binic, until she has looked in there; and after it, when he has seen them for himself. */
const BINIC = "At Binic they have the Newfoundland ships laid up for the winter, with a boy in each of them to mind her. The boys sleep very well.", BINIC_SEEN = "You have seen the ships at Binic for yourself, Captain. They are on the sand until the spring, and there is not a sail in them. The boys may sleep.";
const PILOT: Readonly<Record<DistrictId, readonly string[]>> = {
  brehat: ["They are pilots on that island, Captain, all of them, and I think their wives also. They would not walk a mile to fight for Paris. But do not touch their boats.", "On Bréhat there is a fig tree, Captain, and no frost. I have often thought that I would go there when I am old, if they would have me."],
  "saint-quay": [BINIC, "In Saint-Quay you go in with the bank on your left, Captain, and the church over the end of the mole. In the dark you go in by the smell."],
  "saint-brieuc": ["The river at Le Légué is mud twice in the day. What goes in there cannot run out again until the water allows it; and that is true for you also, Captain.", "There is a merchant in Saint-Brieuc who still owes me for eleven casks. If you burn anything, Captain, I will tell you which house."],
  erquy: ["The English came to Erquy in March, and spiked the guns. So now there are new guns, and a new gunner, and he has bought himself a dog.", "At Dahouët I have been in and out more often than at Erquy. It is a crack in the rocks, and you cannot see it until you are nearly past. The customs could not see it either."],
  frehel: ["It is an old castle on a rock, Captain. They will tell you there that Gargantua is buried beside it. I have sold brandy to the garrison, and there are not many of them, but the wall is very thick.", "They have an oven in that castle for making the shot hot, Captain. It takes them half an hour. If you mean to stay for longer than that I would like to be told."],
  "saint-cast": ["When I was a boy the English landed ten thousand men there, Captain, and the most unlucky of them are there still. The people are proud of it. They would like to do it again.", "It is a good beach, Captain. I have used it. There is one house, and the woman in it is deaf when she is paid."],
};

/** A harbour nobody has looked into, in different words along the coast. */
const UNSEEN: readonly ((h: string) => string)[] = [(h) => `We've not had a sight of ${h} yet, sir.`, (h) => `I can't tell you what's in ${h}, sir. I wish that I could.`, (h) => `Nobody has been to look at ${h}, sir.`];

/** The spots of each place that a man may name in speaking of it, by the words that he has for them. */
const SPOTS: Readonly<Record<DistrictId, readonly (readonly [RegExp, string])[]>> = {
  brehat: [], "saint-quay": [[/Binic/, "binic"], [/Saint-Quay|and out again between/, "saint-quay"]],
  "saint-brieuc": [[/Le Légué/, "le-legue"], [/Saint-Brieuc|soldiers live/, "saint-brieuc"]], erquy: [[/Dahouët/, "dahouet"], [/battery|guns|from the cape/, "cap-erquy"], [/cove|found the beach|passengers/, "cove"]],
  frehel: [[/castle|Fort-la-Latte|surrender|strong place/, "fort-la-latte"]], "saint-cast": [],
};
/** Where on the chart he speaks of: the place asked about, and the one spot of it that he names, or `of` if it is known. If he names several, the whole of the place. */
export function spotNamed(at: DistrictId, words: string | undefined, of?: string): Whereabouts {
  const named = [...new Set(SPOTS[at].filter(([re]) => re.test(words ?? "")).map(([, s]) => s))], spot = of ?? (named.length === 1 ? named[0] : undefined); return { place: at, ...(spot ? { spot } : {}) };
}

/** What a man has to say of a place: what he knows, and what he makes of it, a paragraph for each; none, if he has said it all. */
export function onPlace(x: Ctx, seat: Seat, p: ChartPlace): Line[] {
  const name = nameOf(x, seat); if (!name) return [];
  const about = (id: CouncilFact["id"]) => x.facts.find((f) => f.id === id && f.about === p.id), miles = numberWords(Math.round(p.fromCove.miles)), out: Line[] = [];
  const speak = (words: string | undefined, mood: string, ways: string[] = [`says ${name}`], of?: CouncilFact["harbour"]) => { if (!words) return void x.made(undefined); const [head, ...rest] = words.split(/(?<=[.!?]) (?=[A-Z])/); out.push(...line(x, rest.length ? `"${head!.replace(/\.$/, ",")}" ${x.turn(`${seat}-says`, ways)}. "${rest.join(" ")}"` : `"${head!.replace(/\.$/, ",")}" ${x.turn(`${seat}-says`, ways)}.`, name, mood, spotNamed(p.id, words, of))); };
  if (seat === "master") { const ground = x.pick(`ground-${p.id}`, GROUND[p.id]), at = hours(x, p, name); return line(x, !ground ? at : at.endsWith(`"`) ? `${at.slice(0, -1)} ${ground}"` : `${at} "${ground}"`, name, p.reach ? "dividers" : "doubtful", spotNamed(p.id, ground)); }
  if (seat === "french") {
    const been = p.id === "erquy" && landed(x.week, "erquy"), known = learned(x, p, true), unseen = been ? [] : x.facts.filter((f) => f.id === "unseen" && f.about === p.id).map((f) => place(f.harbour!).name);
    if (known.length) speak(known.join(" "), "telling"); else if (unseen.length) speak(x.pick(`unseen-${p.id}`, [UNSEEN[x.chart.places.indexOf(p) % UNSEEN.length]!(list(unseen))]), "eager");
    speak(x.pick(`lieutenant-${been ? "been-" : ""}${p.id}`, been ? BEEN_TO_ERQUY.lieutenant : coveOf(x.week).pilots && p.id === "erquy" ? BY_THE_BAY.lieutenant : LIEUTENANT[p.id]), "eager", [`says ${name}`, `${name} says`]);
  } else if (seat === "order") {
    const broken = about("broken"), beaten = about("beaten");
    if (beaten && !broken) x.note({ id: `beaten-${p.id}`, at: p.id, of: "against", by: name, words: "They beat us off, and he expects that they have doubled the guard since.", from: "beaten-" });
    if (!nameOf(x, "french")) { const known = learned(x, p, false); if (known.length) speak(known.join(" "), "plain"); }
    if (broken) speak(x.pick(`broken-${p.id}`, [`We broke ${broken.what} ${sourced(x, broken)}, sir. I don't think that they'll have a gun mounted there again this winter.`, `There's nothing left for us to do at ${p.name}, sir.`]), "amused");
    else if (beaten) speak(x.pick(`beaten-${p.id}`, [`They beat us off there ${sourced(x, beaten)}, sir. I expect that they've doubled the guard since.`]), "troubled");
    else speak(x.pick(`orders-${p.id === "erquy" && landed(x.week, "erquy") ? "been-" : ""}${p.id}`, p.id === "erquy" && landed(x.week, "erquy") ? BEEN_TO_ERQUY.orders : coveOf(x.week).pilots && p.id === "erquy" ? BY_THE_BAY.orders : ORDERS[p.id](miles)), "counting");
  } else if (seat === "pilot") {
    const told = about("told");
    if (told) heardOf(x, told, name, "pilot-said");
    if (told) speak(x.pick(`pilot-said-${p.id}`, [`It was in ${place(told.harbour!).name} that I heard of the ${vesselOf(told.kind)}, Captain. That is three weeks old, and I had it from a man who sells potatoes; he had been paid, so he had no reason to lie.`, `I know no more of ${place(told.harbour!).name} than I told you, Captain.`]), "remembering", undefined, told.harbour);
    speak(x.pick(`pilot-${p.id}`, PILOT[p.id].map((w) => (w === BINIC && x.facts.some((f) => f.id === "quiet" && f.harbour === "binic") ? BINIC_SEEN : w))), "remembering", [`says ${name}`, `says ${name}, after some time`, `says ${name}`, `says ${name}, when he has thought`, `says ${name}, who has shut his eyes to see it`]);
  }
  return out;
}

/** Told when a man has said all that he has to, and nobody else has spoken. */
const BEATS = [
  "Nobody has anything to add to that.", "The steward comes round with the coffee.", "The chart has begun to curl at the corner, and somebody puts the bread on it.", "They all look at the place on the chart.",
  "She rolls, and everybody takes hold of his cup.", "Overhead the watch is washing down, and for a minute nobody can be heard.", "Somebody breaks a biscuit, and knocks it on the table before he eats it.", "The pencil has lost its point, and somebody takes out his knife to it.",
  "The marine at the door coughs.", "Two of them have asked for the bread at once, and it goes round.", "The panes of the skylight have begun to sweat, and somebody wipes a pane with his cuff to look at the weather.", "The bacon has gone cold.",
  "Something heavy is dragged across the deck, and they wait until it has done.", "You can hear the rudder working behind your chair.", "A cup slides as far as Fréhel, and is fetched back.", "The steward comes in to say that there is no more bacon.",
  "The boatswain can be heard through the skylight, giving his opinion of somebody's knot.", "For a little while they only eat.", "Somebody asks for the pencil, and marks the place.", "Two of them begin to speak at once, and each gives way to the other.", "The ship's cat comes in, and the steward puts her out again.", "The pump is heard for a minute or two, and stops.",
  "They move along a little, to give one another room.", "The mustard slides to the edge of the table, and somebody catches it.",
];
export const beat = (x: Ctx): Line => ({ words: x.turn("beat", BEATS), shows: "breakfast-table" });

/** What they do when he asks what else there is in the bay. Twelve, of which a morning is given five, so that no two mornings of the week begin with the same. */
const ELSEWHERE = [
  "Somebody hands the dividers across.", "They all bend over the chart.", "Two of them point, at opposite ends of it.", "They take the plates off the western end of it.", "They take their elbows off the chart.",
  "The coffee-pot has been standing upon Fréhel, and the steward takes it away.", "Somebody lays the ruler along the coast, and it slides away as she rolls.", "They move up a little, so that you may have the whole of it in front of you.", "Somebody unrolls the corner of the chart again, and stands a mug upon it.", "The names are read out from one end to the other, and no two men say them alike.", "The steward unhooks the lamp, and holds it over the table.", "A thumb is found to have been covering eleven miles of France.",
];
export const elsewhere = (x: Ctx): Line => ({ words: x.turn("elsewhere", ELSEWHERE), shows: "breakfast-table" });

const BACK = [
  "They wait to hear what you will ask next.", "You look along the coast for another place.", "Cups are filled, and the chart is turned a little so that you may see it better.", "Two bells are struck on deck.", "Some of the breakfast has got into the bay of Saint-Brieuc, and is brushed out of it.", "The dividers go back into the middle of the bay.",
  "The bread is moved from Saint-Quay to Saint-Cast, so that you may see the western end.", "They lean out of your light.", "You put your finger upon the cove, and look from there to the right and to the left.", "The chart has to be taken from under somebody's plate.", "The steward takes away the plates.", "The lamp swings, and the shadow of it goes along the whole coast and back again.",
];
/** Told as he comes back to the chart. */
export const back = (x: Ctx): Line => ({ words: x.turn("back", BACK), shows: "breakfast-table" });
/** Told when he has begun upon a thing of his own, and when he has heard what is against it. */
export const ownLine = (x: Ctx): Line => { const n = oneOf(x, "master", "order").name; return { words: x.turn("own-of", [`"It will be one that we have all passed over," says ${n}.`, `"There's more than three things to be done in a bay of that size," says ${n}.`, `"I said that he had something," says ${n} to his neighbour.`, `"Where is it to be, sir?" says ${n}.`, `"We're listening, sir," says ${n}.`]), ...seen(n, "plain") }; };
export const yours = (x: Ctx): Line => ({ words: x.turn("yours", ["He has said it, and the rest of them look to you.", "The others leave him to it, and wait to hear what you will say.", "Nobody takes it up, for it is you who must decide it.", "One or two of them nod. They would all go, if you told them to.", "He has done his duty by it, and goes back to his bacon."]), shows: "breakfast-table" });
/** The plans over again, in few words, when he has gone back to the chart and come from it. */
export const inShort = (x: Ctx, plans: readonly Plan[]): Line => ({ words: `${cap(apart(plans.map((p, i) => `${p.name}${i ? "" : " would"} ${doing(x.week, p.aims[0]!)}`)))}: they have not altered their minds.`, shows: "breakfast-table" });
export const veryGood = (x: Ctx): Line => { const n = oneOf(x, "order", "french", "master").name; return { words: x.turn("very-good", [`"Very good, sir," says ${n}.`, `"As you please, sir," says ${n}.`, `"Aye aye, sir," says ${n}, and looks round for his hat.`]), ...seen(n, "plain") }; };

// The plans, and what is said against them.

/** When it would be done, by the master's hours: when she would be off the place, and when the boats would go in (T290). */
function whenDone(x: Ctx, plan: Plan): { words: string; note: string } | undefined {
  const { week } = x; if (!week.hours) return undefined;
  const { legs } = reckoned(week, plan), i = legs.findIndex((r) => { const c = deedOf(r.leg); return c && c.kind !== "beach"; }), r = legs[i]; if (!r) return undefined;
  const before = legs.slice(0, i), sail = before.filter((y) => y.leg.kind === "sail" && y.station === r.station).at(-1), there = hourWords(week, sail?.to ?? week.hours.at), at = placeName(deedOf(r.leg)!), t = hourWords(week, r.from), looks = before.some((y) => y.leg.kind === "look" && y.station === r.station);
  // Where they would land over the dry sand, and the boats come in after the tide, he says that too.
  const sand = r.why.includes("sand") ? " It's dry there at that hour, but the tide would bring the boats in for us before we were back." : "";
  const by = plan.by === "master" ? "" : x.mine[0] === plan ? "By the master's hours " : "", we = by ? "we'd" : "We'd";
  const going = r.leg.kind === "land" || r.leg.kind === "boats", waits = !!sail && r.from - sail.to > 1, dry = sand ? " It is dry there at that hour, but the tide would bring the boats in before they were back." : "", of = (words: string, note: string) => ({ words, note: note.replace(/( on \w+day)(?=.*\1)/, "") });
  if (!going) return !sail ? undefined : waits ? of(`${by}${we} be off ${at} at ${there}, and wait for the light, at ${t}.`, `Off it at ${there}, to wait for the light, at ${t}.`) : of(`${by}${we} be off ${at} at ${there}.`, `Off it at ${there}.`);
  if (waits) return of(`${by}${we} be off ${at} at ${there}${looks ? ", with light enough to look at the landing" : ""}, and the boats would go in at ${t}.${sand}`, `Off it at ${there}${looks ? ", with light enough to look at the landing" : ""}, and the boats in at ${t}.${dry}`);
  return looks ? of(`${by}${we} look at the landing while there's light, and the boats would go in at ${t}.${sand}`, `A look at the landing while there is light, and the boats in at ${t}.${dry}`) : of(`${by}${by ? "the" : "The"} boats would go in at ${t}.${sand}`, `The boats in at ${t}.${dry}`);
}
/** A plan as its own man puts it forward; and by hours, with the hours of it. */
export function planWords(x: Ctx, plan: Plan, stands: Stands): Line {
  const l = planPut(x, plan, stands), when = whenDone(x, plan), put = plan.aims.find((c) => c.kind !== "offing"), on = l.words.includes(doing(x.week, plan.aims[0]!)) || !put ? whereOf(x.week, plan.aims[0]) : whereOf(x.week, put); planNoted(x, plan, l.words); if (!when) return x.made(l, on);
  const a = plan.aims[0]!, at = placeOf(a); x.note({ id: `hours-of-${plan.by}-${at ?? a.kind}`, at, of: "landing", by: plan.name, words: `By his plan: ${when.note.replace(/^./, (c) => c.toLowerCase())}`, only: "hour", from: "plan-" });
  return x.made({ ...l, words: l.words.endsWith("\"") ? `${l.words.slice(0, -1)} ${when.words}"` : `${l.words} "${when.words}"` }, on);
}
/** What may be given for a plan, by the words in which it was put: only what he gave for it is noted. */
export const REASONS: readonly [RegExp, string][] = [
  [/away from our beach/, "it would draw their soldiers away from our beach"], [/must be early, and far off/, "a noise must be early, and far off"], [/out again by breakfast/, "in the dark, and out again by breakfast"], [/near the cove/, "though he does not like it so near the cove"],
  [/needn't cost us a man/, "it rouses the coast, and need not cost us a man"], [/nobody hurt/, "with nobody hurt"], [/land nobody/, "landing nobody"], [/out of reach of their guns/, "out of reach of their guns"], [/as good a noise with topsails/, "it makes as good a noise as powder"], [/as much good as a broadside/, "a rider sent about us does the passengers as much good as a broadside"], [/at three miles/, "at three miles, and slowly"],
  [/three weeks old/, "what he heard is old, but a man stays in a good berth"], [/can't cut out what/, "we cannot cut out what we have not seen"], [/the inside of it|none of us looked/, "none of us has seen the inside of it"], [/soldiers will march|march their soldiers|draw them off|have a walk/, "the soldiers would march to where we were seen"], [/nobody expecting us/, "nobody would be expecting us"],
  [/oars muffled/, "three boats, with the oars muffled, when the watch on deck is asleep"], [/nothing but the three boats/, "with three boats"], [/only the one cable/, "she has only the one cable"], [/sixty men in it/, "there are sixty men in it, and he knows where the stairs are"], [/used to tell them of it/, "the men ask for it, for M. de Kergoat used to tell them of it"], [/of it in Paris/, "they would hear of it in Paris"], [/never expect it/, "they would not expect it"], [/thirty men and a dark night/, "with thirty men and a dark night"], [/send something out to us/, "they might send out something that we could fight"],
  [/have a rest/, "to rest the people"], [/night in their hammocks|whole crew awake/, "with the people rested"], [/not to be seen|see nothing of us/, "the best now is not to be seen"], [/go home to bed|have left off/, "the coast would have time to go to sleep again"], [/less I want to hear of us/, "the less heard of us now the better"], [/four people who will pay/, "if we are seen now it is the passengers who pay for it"],
  [/the most part of them back/, "it would give him back most of his wounded"], [/about half of them back/, "it would give him back about half of his wounded"], [/Let them lie still/, "his wounded want to lie still"], [/She'll lie quiet/, "she would lie quiet, and nobody would come out to look for us"], [/off it at daylight|by daylight tomorrow|By daylight you/, "stood for tonight, and off it at daylight"],
];
/** A plan noted at the place that it is for; one that is for several places at each of them. */
function planNoted(x: Ctx, plan: Plan, said: string): void {
  const { week } = x, [a, b, c] = plan.aims as [Choice, Choice?, Choice?], jot = (id: string, words: string, ...at: (DistrictId | undefined)[]): void => { for (const d of new Set(at)) x.note({ id: `plan-${plan.by}-${id}`, at: d, of: "for", by: plan.name, words, from: `plan-${plan.by}` }); },
    each = (words: string, ...aims: Choice[]): void => { for (const c of aims) jot(`feint-${c.kind === "raid" ? `raid-${c.battery}` : placeOf(c)!}`, words, placeOf(c)); };
  if (plan.by === "order" && a.kind === "raid" && b?.kind === "show") return each(`Would ${doing(week, a)} by night, then show her off ${placeName(b)} by day and land nobody, so that their soldiers march there, and then go in at ${placeName(c!)}.`, a, b, c!);
  if ((plan.by === "order" || plan.by === "master") && a.kind === "show" && b?.kind === "raid" && sitUpFor(week, b.district)) return each(`Would show her off ${placeName(a)} and land nobody, so that their soldiers march there, and then go in at ${placeName(b)}.`, a, b);
  if (plan.by === "order" && a.kind === "raid" && drawnTo(week, a.district)) return jot(`raid-${a.battery}`, `Would ${doing(week, a)} at once, while their soldiers are gone to look for us at ${placeName({ kind: "show", district: drawnTo(week, a.district)! })}.`, a.district);
  const why = REASONS.filter(([re]) => re.test(said)).map(([, w]) => w), at = placeOf(a), miles = at && /miles from the cove/.test(said) ? [`it is ${numberWords(Math.round(x.chart.places.find((p) => p.id === at)!.fromCove.miles))} miles from the cove`] : [], then = b && b.kind !== "offing" && said.includes(doing(week, b)) ? ` And after that, ${doing(week, b)}.` : "", reasons = [...miles, ...why];
  // A plan to wait, and then to do something, is noted where the thing would be done.
  jot(`${a.kind}${a.kind === "raid" ? `-${a.battery}` : at ? `-${at}` : ""}`, `Would ${doing(week, a)}${reasons.length ? `: ${reasons.join("; ")}` : ""}.${then}`, at ?? (then ? placeOf(b) : undefined));
}
/**
 * What is said against that which he has laid off himself (T290, WP5): first what does not fit in it, by whoever says so on the chart; and then what there is against each thing in it. No more than three of them speak, and none twice.
 */
export function againstHis(x: Ctx, his: readonly Choice[]): { lines: Line[]; against?: Sitter } {
  const { week, company } = x, lines: Line[] = [], spoke: string[] = [], who = (role: string): string => (role === "Master" ? nameOf(x, "master") ?? "the quartermaster" : role === "First lieutenant" ? oneOf(x, "order", "master").name : role);
  const add = (l: Line, name: string): void => { if (lines.length < 3 && !spoke.includes(name)) { lines.push(l); spoke.push(name); } };
  const { legs } = reckon(week), said = legs.flatMap((r) => { const c = deedOf(r.leg); return whyWords(week, r).map((y) => ({ ...y, c })); }), late = legs.some((r) => r.why.includes("late-home"));
  for (const { words, c } of [...said.filter((y) => y.wrong && / back at the cove /.test(y.words)), ...said.filter((y) => y.wrong && !/ back at the cove /.test(y.words)), ...said.filter((y) => !y.wrong)]) { const [, role, it] = /^([^:]+): ([^]*)$/.exec(words)!, name = who(role!); const [head, ...rest] = it!.split(/(?<=[.!?]) (?=[A-Z])/); const l = { words: `"${head!.replace(/\.$/, ",")}" says ${name}.${rest.length ? ` "${rest.join(" ")}"` : ""}`, ...seen(name, "plain"), ...placed(/ back at the cove /.test(words) ? { spot: "cove" } : whereOf(week, c)) }; add(c && his.length > 1 && !/ back at the cove /.test(words) ? about(l, c, lines.length > 0) : l, name); }
  for (const c of his) for (const o of objections(week, company, c, "captain", x.facts)) if (lines.length < 3 && !spoke.includes(o.sitter.name) && !(late && o.why === "back-in-time") && o.why !== "men-on-a-beach" && (o.sitter.seat === "master" || !hisShip.includes(o.why) || !nameOf(x, "master"))) { add(his.length > 1 ? about(against(x, o, c), c, lines.length > 0) : against(x, o, c), o.sitter.name); break; }
  const against_ = company.sitters.find((s) => s.name === spoke[0]); return { lines, ...(against_ ? { against: against_ } : {}) };
}
/** What is the master's to speak of, so long as there is a master. */
const hisShip: readonly Objection["why"][] = ["long-way", "shoal-water", "lee-shore", "back-in-time", "cable"];
/** The plans are to be drawn for him. */
export const pencilled = (x: Ctx): Line => { const n = oneOf(x, "master", "order").name; return { words: `"Aye aye, sir," says ${n}, and feels in his pocket for the pencil.`, ...seen(n, "dividers") }; };
function planPut(x: Ctx, plan: Plan, stands: Stands): Line {
  const { week } = x, n = plan.name, [a, b] = plan.aims as [Choice, Choice?], left = weekDays(week) - week.day + 1, late = nearEnd(week, 2), broken = Object.values(week.targets).filter((t) => t === "destroyed").length, at = placeName(a), then = b && b.kind !== "offing" ? doing(week, b) : "", wait = stands.state === "wait";
  const s = (mood: string, key: string, ...ways: string[]): Line => ({ words: x.turn(`plan-${plan.by}-${key}`, ways), ...seen(n, mood) });
  const off = (c: Choice | undefined) => (c && "district" in c ? x.chart.places.find((p) => p.id === c.district)!.fromCove.miles : 0), nearer = off(b) < off(a), been = "district" in a && week.log.some((l) => "district" in l.choice && l.choice.district === a.district && l.choice.kind !== "stand" && l.outcome !== "avoided");
  const miles = "district" in a ? numberWords(Math.round(x.chart.places.find((p) => p.id === a.district)!.fromCove.miles)) : "";
  // The feint (week-feint.ts): all of it on the first morning, and what is left of it on the later ones.
  if (plan.by === "order" && a.kind === "raid" && b?.kind === "show") { const c = placeName(plan.aims[2]!), off = placeName(b); return s("counting", "feint",
    `"Three things, sir, and in this order," says ${n}. "We go in at ${at} by night, where nobody is looking for us. Then we show her off ${off} in broad day, with everything set, and send nobody ashore, and I'd expect them to march their soldiers there to meet us. And then we go in at ${c}, sir, while they're away."`,
    `"I'd have them marching from one end of the bay to the other, sir," says ${n}. "Blow up ${battery(a.battery)}. Show her off ${off}, and send nobody ashore. And while they are digging themselves in at ${off}, go in at ${c}."`); }
  if ((plan.by === "order" || plan.by === "master") && a.kind === "show" && b?.kind === "raid" && sitUpFor(week, b.district)) { const c = placeName(b), P = placeName(sitUpFor(week, b.district)!.choice); return s("counting", "feint-next",
    `"They'll know by now at every battery on this coast that we've been at ${P}, sir," says ${n}, "and I'd not walk up to another while they're sitting up for us. I'd show her off ${at}, and land nobody, and let them march their soldiers there. Then I'd go in at ${c}."`,
    `"${at} next, sir, and only to be looked at," says ${n}. "They'll all be sitting up for us since ${P}. If they had a sight of her at ${at} they'd march their soldiers to it, and then I'd go in at ${c}."`); }
  if (plan.by === "order" && a.kind === "raid" && drawnTo(week, a.district)) { const off = placeName({ kind: "show", district: drawnTo(week, a.district)! }); return s("counting", "feint-last",
    `"They should have gone to look for us at ${off} by now, sir," says ${n}. "I'd go in against ${battery(a.battery)} at once, before anybody has thought of marching them back."`,
    `"There was a great deal of dust on the road to ${off}, sir, when we stood out," says ${n}. "There can't be many of them left at ${at}, and I'd go in there now."`); }
  if (plan.by === "order" && a.kind === "raid") return isFar(a.district) ? s("counting", late ? "far-late" : "far", ...[
    `"I'd ${week.three && late ? "finish" : "begin"} with ${battery(a.battery)}, sir," says ${n}. "It's ${miles} miles from the cove. If we blow that up, they'll send every soldier they can spare to it, and away from our beach.${then ? ` Then I'd ${then}.` : ""}"`,
    `"${cap(battery(a.battery))}, sir, and soon," says ${n}. "A noise is of no use to those people on the last day. It must be early, and far off, ${then ? `and if we're quick we may ${then} too, and still be quiet at the end of it` : "and after it we must be quiet"}."`,
    `"I should like to have ${battery(a.battery)} behind us, sir," says ${n}. "I could man the boats twice over from those who have asked me about it.${then ? ` And I'd ${then} ${nearer ? "on the way home" : "after it, if they gave us the time"}.` : ""}"`,
    `"If you ask me, sir, ${at}," says ${n}, "and in the dark, and out again by breakfast. That's ${miles} miles from the cove."`,
    `"I still say ${battery(a.battery)}, sir," says ${n}. "I've gone over the others, and I don't find a better."`,
  ].filter((_, i) => !late || i !== 1)) : s("counting", "near", `"There's nothing left but ${battery(a.battery)}, sir," says ${n}, "and I don't like it, for it's near the cove. I say it because nobody else will."`, `"${cap(battery(a.battery))}, sir," says ${n}, "if we must have another."`);
  if (plan.by === "order" && a.kind === "offing" && byThree(week)) { if (then) return s("plain", "wait", `"I'd keep her out here for these two days, sir, and let the people have a rest," says ${n}, "and after that I'd ${then}."`, `"I'd wait, sir," says ${n}. "It will be time to ${then} when we can do it with the whole crew awake."`); if (late) return s("plain", "last", `"I'd do nothing at all, sir," says ${n}. "There ${left === 1 ? "is one day" : `are ${plural(left, "day")}`} left, and the best use that we can make of ${left === 1 ? "it" : "them"} is not to be seen."`); }
  if (plan.by === "order" && a.kind === "offing") return then ? s("plain", "wait",
    `"I'd keep her out here today, sir, and let the people have a rest," says ${n}, "and ${then} with the first wind that will take us there."`, `"Nothing today, sir," says ${n}. "Tomorrow, or when the wind lets us, I'd ${then}. The people will do it the better for a night in their hammocks."`, `"I'd wait, sir," says ${n}. "It will be time to ${then} when we can do it with the whole crew awake."`)
    : left <= 1 ? s("plain", "last", `"I'd do nothing at all, sir," says ${n}. "There's one day left, and the best use that we can make of it is not to be seen."`)
    : s("plain", "enough", broken >= 2 ? `"I'd lie out of sight now, sir," says ${n}. "We've made our noise. Every quiet day from this one gives them a chance to go home to bed."` : `"I'd keep out of sight, sir," says ${n}. "The nearer we come to the night, the less I want to hear of us on shore."`, `"I am for the offing, sir," says ${n}. "Let them wonder where we've gone."`, `"Quiet, sir," says ${n}. "They can't watch for us for ever, and I'd like them to have left off by the time the boats go in."`, `"I say what I said before, sir, and I'll say it shorter," says ${n}. "Offing."`, `"If we're seen now, sir, it's those four people who will pay for it," says ${n}. "I'd keep out of it today."`, `"I'd lie well out, sir," says ${n}, "and let them see nothing of us until it's over."`);
  if (plan.by === "surgeon") return s("plain", "rest", `"I would ask for ${byThree(week) ? "two days" : "a day"}, sir," says ${n}, "out of sight of the land, and nothing fired. You would have ${byThree(week) ? "the most part" : "about half"} of them back for it, and I know no other way of getting them.${then ? ` Then ${week.council?.said["plan-master-night#0"] ? "by all means" : "you may"} ${then}, and I'll have the table clear.` : ""}"`, `"My plan is the same as it was, sir," says ${n}. "Let them lie still, and let me look at them by daylight.${then ? ` You may ${then} ${byThree(week) ? "after that" : "on the day after"}.` : ""}"`);
  if (plan.by === "master") {
    if (a.kind === "anchorage") return s("weather", "cove", `"Take her in under the land${coveOf(week).pilots ? "" : " at the cove"}, sir, and let it blow over the top of her," says ${n}. "She'll lie quiet, and nobody on that shore will come out in it to look for us."`, `"${coveOf(week).pilots ? "Under the land" : "The cove"}, sir," says ${n}. "I'd sooner have an anchor on the ground today than the best bed in Plymouth."`);
    if (a.kind === "offing") return s("weather", "sea", `"Keep the sea, sir," says ${n}. "We can go in to any of those places ${byThree(week) ? "when the wind has changed" : "tomorrow"}."`, `"Out here, sir, with the topsails reefed, and wait," says ${n}. "I've done it for a month together off Brest, and never lost a ship by it."`, `"Sea-room, sir," says ${n}. "That's all that I'd ask for today."`);
    if (stands.tomorrow && stands.why !== "far") return s("weather", "tomorrow", `"We could stand along for ${at} now, sir, out of sight," says ${n}, "and be off it at daylight. If the weather will let us ${doing(week, a)} tomorrow, we shall be there to do it."`, `"I'd be off ${at} by daylight tomorrow, sir, and see what the weather has done," says ${n}. "Then you might ${doing(week, a)}."`);
    if (wait && stands.why === "far") return s("dividers", "night", `"Stand for ${at} now, sir, all day and all night," says ${n}, "and at daylight we'd be off it, with nobody expecting us; and then ${week.council?.said["plan-surgeon-rest#0"] ? "it's in your hands to" : "you may"} ${doing(week, a)}."`, `"I'd not waste the night, sir," says ${n}. "Let me have her head for ${at} now. By daylight you could ${doing(week, a)}."`, `"${cap(at)}, sir, by daylight tomorrow," says ${n}. "It costs us nothing but a night on deck, and that's mostly mine."`);
    if (a.kind === "show") return s("dividers", "show", `"Show her off ${at}, sir, in broad day, with everything set," says ${n}. "Let them count the guns. It rouses the whole coast there, and it needn't cost us a man."`, `"I'd take her along by ${at}, sir," says ${n}, "in plain sight, and out of reach of their guns."`, `"You may make as good a noise with topsails as with powder, sir," says ${n}. "I'd let ${at} have a sight of us."`, `"${cap(at)}, sir," says ${n}. "We'd go slowly past it, and have nobody hurt."`, `"Let them see her from ${at}, sir," says ${n}. "If they send a rider to Saint-Brieuc about us, that does those four people as much good as a broadside."`, `"${cap(at)} hasn't had a proper look at us, sir," says ${n}. "I'd go by at three miles, and take my time over it."`, `"I'd still show her off ${at}, sir," says ${n}, "and land nobody."`);
  }
  // The ship is seen as well at a harbour's mouth as anywhere (the user, 2026-12-30; week-feint.ts).
  if (a.kind === "look" && lookDraws(week, a)) { const h = place(a.harbour).name, P = placeName(week.log.find((l) => l.day === heardOn(week))!.choice); return plan.by === "pilot" ? s("plain", "look-draws",
    `"I would look into ${h}, Captain," says ${n}. "They will see you there, and since ${P} that is worth something. The soldiers will march to where you were seen, and they will not be where you go next."`, `"${h} again, Captain," says ${n}. "You look at them, they look at you, and the soldiers have a walk."`)
    : s("eager", "look-draws", `"Let us look into ${h}, sir," says ${n}. "They'll be sitting up for us at every battery since ${P}, and if they saw us at ${h} they'd march their soldiers to it. And we should know what lies there besides."`, `"I still say ${h}, sir," says ${n}. "It would draw them off as well as any other place, and we'd have seen the inside of it."`); }
  if (plan.by === "pilot" && a.kind === "look") { const h = place(a.harbour).name; return s("plain", "look", `"I would look into ${h}, Captain," says ${n}. "What I heard is three weeks old. But when a man has found a good berth he stays in it."`, `"I say again ${h}, Captain," says ${n}. "You can look, and go away. It is what I would do before I bought a horse."`, `"${h}," says ${n}. "I do not like to see a thing wasted."`, `"You know what I think, Captain," says ${n}. "It begins with ${h}."`, `"If it were my ship I would have been to ${h} by now," says ${n}, "but if it were my ship I would have had something to sell there."`, `"It may be that she has sailed from ${h}," says ${n}. "Then you will have seen an empty harbour, and there are worse things to see."`); }
  if (a.kind === "take") return s("eager", "cut-out", `"Cut her out, sir," says ${n}. "Three boats, with the oars muffled, at the hour when the watch on deck is asleep.${then ? ` We could ${then} afterwards.` : ""}"`, `"I dare say that she's still there, sir," says ${n}. "I'd ask for nothing but the three boats."`, `"I've drawn her, sir," says ${n}, and passes a piece of paper across the bacon. "There, and there. She has only the one cable."`);
  if (a.kind === "look") { const h = place(a.harbour).name; return s("eager", "look", `"Let us look into ${h}, sir," says ${n}. "We can't cut out what we haven't seen, and I'd sooner know than guess."`, `"${h}, sir," says ${n}. "If there's nothing in it we've lost a morning; and if there is something, we have found ${byThree(week) && twoDays(week) && !stands.tomorrow ? "our work for tomorrow" : "our day's work"}."`, `"I should like to go and see what they have in ${h}, sir," says ${n}. "We could do it in the day."`, been ? `"We've been off ${h}, sir," says ${n}, "and we have none of us seen the inside of it."` : `"There's ${h}, sir," says ${n}, "that nobody has said a word about, and I think it's because we have none of us looked."`, `"It would be something to be able to say what is in ${h}, sir," says ${n}, "if anybody at the Admiralty were to ask."`, `"I'll say ${h}, sir, since nobody else has," says ${n}. "A sight of it by daylight, and home again."`, `"I can't leave off thinking of ${h}, sir," says ${n}. "There might be anything in it."`); }
  if (plan.by === "royalist" && a.kind === "raid" && !ledBy(week.royalists)) return s("plain", "castle", `"The men ask for ${battery(a.battery)}, Captain," says ${n}. "${THEIR_OFFICER} used to tell them of it, in the wood, and how he would go in at the gate. I said that I would put it to you, and I have put it."`, `"I am to say ${battery(a.battery)} to you again, Captain," says ${n}. "They made me promise it."`, `"It is ${battery(a.battery)} still, Captain," says ${n}. "They speak of nothing else."`);
  if (plan.by === "royalist" && a.kind === "raid") return s("plain", "castle", `"Give me ${battery(a.battery)}, Captain," says ${n}. "It has sixty men in it, and I have ${countWords(partyOf(week.royalists?.fit ?? 0).theirs)}. My grandfather dined there, and I know where the stairs are."`, `"I say again ${battery(a.battery)}, Captain," says ${n}. "It is a castle, and they will hear of it in Paris."`, `"I still ask you for ${battery(a.battery)}, Captain," says ${n}. "My people speak of nothing else."`);
  if (a.kind === "raid") return s("eager", "raid", `"Let me have the boats, sir, and we'll ${doing(week, a)}," says ${n}. "They'd never expect it."`, `"${cap(battery(a.battery))}, sir," says ${n}. "I know what will be said about it, but I believe that we could do it."`, `"We could ${doing(week, a)}, sir," says ${n}, "and I'd ask for nothing but thirty men and a dark night."`);
  if (a.kind === "show") return s("eager", "show", `"We might show her off ${at}, sir," says ${n}, "since it seems that we're not to do anything else."`, `"${cap(at)}, sir," says ${n}. "They might send something out to us, and then we could fight it."`);
  return s("plain", "quiet", `"I'd let it alone today, sir," says ${n}.`, byThree(x.week) ? `"Two more days of it won't hurt us, sir," says ${n}.` : `"Another day of it won't hurt us, sir," says ${n}.`, `"Wait, sir," says ${n}. "It costs nothing."`);
}

/** Who has words of his own for each objection; the rest say it as anybody would, and not twice between them. */
const OWN_WORDS: Partial<Record<Objection["why"], readonly Seat[]>> = { "near-the-cove": ["pilot"], hurt: ["surgeon"], "wakes-them": ["pilot"], "nobody-looked": ["pilot"], "only-paint": ["french"], "a-day-lost": ["french", "pilot"], "men-on-a-beach": ["master"] };
/** The same in few words, for the captain's notes: the sense that all the ways of saying it have. */
function objected(x: Ctx, o: Objection, c: Choice, at: string, d?: ChartPlace): { words: string; only?: "hour" | "day" } {
  const { week } = x, looks = c.kind === "look";
  switch (o.why) {
    case "lee-shore": return { words: twoDays(week) ? "It all hangs on the wind, which is on the land." : "The wind is on the land, and he cannot promise to get her out again.", only: "day" };
    case "no-landing": return { words: c.kind === "take" ? "Too much sea for the boats to reach her." : "Too much sea for a boat to land.", only: "day" };
    case "forbidden": return { words: "There is a corvette over them, and by the orders she is to be let alone." };
    case "sitting-up": { const P = placeName(sitUpFor(week, (c as { district: DistrictId }).district)!.choice); return { words: `Every battery has been sitting up for us since ${P === at ? "we were there last" : `we were at ${P}`}. She should be seen off some other place first.` }; }
    case "near-the-cove": return { words: "It is too near the cove, and whatever is waked there is waked for the passengers too." };
    case "awake": { if (week.alarmed && c.kind === "raid") return { words: "They have been warned by the horseman, and will be standing to their guns." };
      const f = (["beaten", "corvette", "craft", "guard", "soldiers"] as const).map((id) => x.facts.find((y) => y.id === id && (id !== "guard" || !!y.n) && y.about === placeOf(c))).find((y) => !!y)!, when = f.date ? ` on ${short(f.date)}` : "";
      return { words: f.id === "beaten" ? "They have seen us off from there once already." : f.id === "soldiers" ? `There are soldiers there, if the fisherman is to be believed${when}.` : f.id === "guard" ? `They turned out ${f.what} for us${when}, and will be awake.` : `They had ${f.id === "corvette" ? "the corvette" : f.what} off it${when}, and may have again.` }; }
    case "late": return { words: "It is too late in the week. The coast would not be asleep again when the boats go in." };
    case "hurt": return { words: `We have ${plural(onList(week), "man", "men")} hurt already.` };
    case "all-night": return { words: "It is a day and a night in getting there, and may be for nothing if the wind changes.", only: "day" };
    case "long-way": { const s = week.hours && sailing(week, (c as { district: DistrictId }).district); return s && s.long ? { words: `It is ${hoursWords(s.long)} off, and not to be seen before ${s.at}, if the wind holds.`, only: "hour" } : { words: week.hours ? "It is a long way, and the wind may shift." : `It is ${d ? hoursWords(d.hours) : "a day"} off, and the day would be gone in getting there.`, only: "day" }; }
    case "prize-crew": return { words: "A prize would take hands out of the ship to carry her to Jersey." };
    case "wakes-them": return { words: "We cannot look in without being looked at." };
    case "back-in-time": if (week.hours) { const { home } = whole(week, { aims: [c], by: "captain" }); return { words: home.spare < 0 ? "We should not be back at the cove in time." : `It leaves ${lengthWords(home.spare)} over at the end, and no more.`, only: "hour" }; } return { words: `It is ${hoursWords(homeward(week, d!.id, LATEST).hours)} back to the cove, as the wind is, and he will not promise to be there in time.`, only: "day" };
    case "seen-already": return { words: `We have looked into ${at} once already, and know what was there.` };
    case "shoal-water": return { words: looks ? "It is shoal water, and wants care, and the lead going." : "It is bad water to bring the ship near in the dark." };
    case "nobody-looked": return { words: "We have not looked in there first." };
    case "only-paint": return { words: "Only to be seen there breaks nothing." };
    case "cable": return { words: "It is too near the cove to be seen, or to leave an anchor behind." };
    case "a-day-lost": return { words: `To lie quiet is ${byThree(week) ? "two days" : "a day"} gone with nothing done.` };
    case "for-nothing": return { words: "To lie quiet is to finish the week on nothing." };
    case "men-on-a-beach": return { words: o.sitter.seat === "master" ? "It is a long pull in the dark, and he can take off only those who come back to the beach." : "It would cost us some men." };
  }
}
/** What is said against a thing by him whose matter it is. */
export function against(x: Ctx, o: Objection, c: Choice): Line {
  const { week } = x, n = o.sitter.name, { seat } = o.sitter, sir = seat === "pilot" || seat === "royalist" ? "Captain" : "sir", at = c.kind === "look" ? place(c.harbour).name : placeName(c), left = weekDays(week) - week.day + 1, d = "district" in c ? x.chart.places.find((p) => p.id === c.district) : undefined;
  const s = (mood: string, ...ways: string[]): Line => x.made({ words: x.turn(`against-${o.why}${OWN_WORDS[o.why]?.includes(seat) ? `-${seat}` : ""}`, ways), ...seen(n, mood) }, whereOf(week, c));
  const noted = objected(x, o, c, at, d); x.note({ id: `against-${o.why}-${c.kind === "raid" ? `raid-${c.battery}` : `${c.kind}-${placeOf(c) ?? "sea"}`}`, at: placeOf(c), of: "against", by: n, from: `against-${o.why}`, ...noted });
  const s2 = (...ways: string[]): Line => x.made({ words: x.turn(`against-${o.why}-hours`, ways), ...seen(n, "dividers") }, whereOf(week, c));
  switch (o.why) {
    case "lee-shore": if (twoDays(week)) return s("doubtful", `"Not today, ${sir}, with the wind on the land," says ${n}, "and I can't tell you what it'll do by tomorrow. If it stays where it is, that's two days gone, and we'll have been no nearer to ${at} than this."`, `"We should be waiting upon the wind for ${at}, ${sir}," says ${n}. "We might wait for the whole two days."`, `"It all hangs on the wind, ${sir}," says ${n}, "and I'd not count upon it."`);
      return s("doubtful", `"I can take her in to ${at}, sir," says ${n}. "With the wind where it is, I can't promise to get her out again."`, `"Not with this wind, sir," says ${n}, "unless you mean to stay there."`);
    case "no-landing": if (twoDays(week)) return s("doubtful", `"There's too much sea on it today, ${sir}," says ${n}. "It may have gone down by tomorrow, and then I'd say yes to it."`, `"No boat could do it today, ${sir}," says ${n}, "and I can't answer for tomorrow."`);
      return c.kind === "take" ? s("doubtful", `"Not by boat, in this, sir," says ${n}. "They'd be swamped before they were halfway to her."`) : s("doubtful", `"They'd never get ashore, sir," says ${n}. "The sea on that beach today would put the boat down on top of her own crew."`, `"There's no landing in this, sir," says ${n}. "We should go all that way to look at it."`);
    case "forbidden": return s("troubled", `"There's a corvette over them, ${sir}, and our orders speak of her by name," says ${n}. "We might do it, but we were told not to."`, `"I've read the orders again, ${sir}, about the corvette," says ${n}, "and they're plain enough."`);
    case "sitting-up": { const P = placeName(sitUpFor(week, (c as { district: DistrictId }).district)!.choice), since = P === at ? "we were there last" : `we were at ${P}`; return s("troubled", `"They'll have been sitting up for us at every battery since ${since}, ${sir}," says ${n}. "I'd want them to see her off some other place first, to draw them away."`,
      `"I'd look for a double guard at every battery since ${since}, ${sir}," says ${n}. "I'd have given them somewhere else to look, before I went in at ${at}."`, `"They'll have been waiting for us ever since ${since}, ${sir}," says ${n}. "We ought to have shown ourselves somewhere else first."`); }
    case "near-the-cove": return seat === "pilot" ? s("plain", `"It is the next parish to your cove, Captain," says ${n}. "They hear the same bell."`)
      : s(seat === "master" ? "doubtful" : "troubled", `"It's too near the cove, ${sir}," says ${n}. "Whatever we wake there will be awake when the boats go in."`, `"That's ${at}, ${sir}, and ${at} is on the cove's doorstep," says ${n}. "I'd have them all looking the other way."`, `"I can't like ${at}, ${sir}," says ${n}. "Those four people have to walk past it."`, `"If they turn out the guard at ${at}, ${sir}, they turn it out for the cove as well," says ${n}. "It's the same guard."`, `"They'd hear it at the cove, ${sir}, whichever way it blew," says ${n}.`, `"I've no quarrel with it, ${sir}, but for where it is," says ${n}. "Put ${at} ten miles off and I'd be the first in the boat."`, `"I've measured it again, ${sir}," says ${n}. "It's too near the cove."`);
    case "awake": { if (week.alarmed && c.kind === "raid") return seat === "royalist" && !ledBy(week.royalists) ? s("plain", `"They have been warned, Captain," says ${n}. "There will be two men to every gun at ${at}, and both of them awake. The men will go if you send them. I should like to be told of it in good time, for I shall want all the lanterns."`, `"The men have told me what that horseman was, Captain," says ${n}. "He will have been to ${at} also."`) : seat === "royalist" ? s("plain", `"They have been warned, Captain," says ${n}. "There will be two men to every gun at ${at}, and both of them awake. I will go if you send me, and I do not think that I shall come back."`, `"I have told you what that horseman was, Captain," says ${n}. "He will have been to ${at} also."`) : s("troubled", `"They saw us on the sand, ${sir}, and they'll have stood to their guns ever since," says ${n}. "I'd not ask anybody to walk up to ${at} this week."`, `"That horseman will have gone to ${at} with the rest, ${sir}," says ${n}.`);
      const f = (["beaten", "corvette", "craft", "guard", "soldiers"] as const).map((id) => x.facts.find((y) => y.id === id && (id !== "guard" || !!y.n) && y.about === (c as { district?: DistrictId }).district)).find((y) => !!y)!; return f.id === "guard" ? s("telling", `"They turned out ${f.what} for us at ${at} ${sourced(x, f)}, ${sir}, and all that we did was to look," says ${n}.`, `"I saw ${f.what} drawn up at ${at} ${sourced(x, f)}, ${sir}," says ${n}. "They won't all have gone home."`) : f.id === "soldiers" ? s("telling", `"They'll be awake there, ${sir}, if the fisherman is to be believed," says ${n}. "He gave us soldiers for it, ${sourced(x, f)}."`, `"There's the fisherman's word against ${at}, ${sir}," says ${n}. "You have it as I had it."`)
      : f.id === "beaten" ? s("troubled", `"They have seen us off from there once already, ${sir}," says ${n}. "We'd have to tell the people what is different."`) : s("stubborn", `"They had ${f.id === "corvette" ? "the corvette" : f.what} off it ${sourced(x, f)}, ${sir}," says ${n}, "and I'd look to find them there again."`, `"I don't forget what we met off ${at}, ${sir}," says ${n}.`); }
    case "late": return s("counting", left <= 1 ? `"She goes in tomorrow night, ${sir}," says ${n}. "I'd wake nobody today."` : `"There are ${plural(left, "day")} left, ${sir}," says ${n}. "It would not have died down by the time that we go in for them."`, `"If we'd done it on the first day I'd have said yes, ${sir}," says ${n}.`, `"I'd like it better if there were a week to come after it, ${sir}," says ${n}.`, `"What we wake now we shall meet on the beach, ${sir}," says ${n}.`,
      `"It's too late in the week for ${at}, ${sir}," says ${n}.`, `"The orders are to be quiet for the last days, ${sir}," says ${n}.`, `"I'd have the coast asleep again when the boats go in, ${sir}," says ${n}, "and there isn't the time for it."`);
    case "hurt": return seat === "surgeon" ? s("grave", `"I have ${plural(onList(week), "man", "men")} below already," says ${n}. "I make no objection to anybody's plan. I only tell you, sir, what the last one came to."`, `"I would ask whoever goes to remember that I have one table," says ${n}.`, `"If there are to be more of them, sir," says ${n}, "I would ask to have these well first."`) : s("doubtful", `"We've ${plural(onList(week), "man", "men")} hurt, ${sir}," says ${n}, "and it takes the same number to pull a boat as it did before."`);
    case "all-night": return s("dividers", `"I can't have you off ${at} today at all, ${sir}," says ${n}. "It's all day and all night about it, with the lead going and no lights, and then the day's work to begin."`, `"It'll be a night with nobody asleep, ${sir}," says ${n}, "and if the wind changes we've had it for nothing."`, `"That's today gone, ${sir}, whatever we find at ${at} tomorrow," says ${n}.`, `"I'll take her there in the dark, ${sir}," says ${n}, "but I'd sooner have waited for a wind."`);
    case "long-way": if (week.hours) { const s = sailing(week, (c as { district: DistrictId }).district); return s.long ? s2(`"${cap(at)} is ${hoursWords(s.long)} off, ${sir}," says ${n}. "We'd be there at ${s.at}, if the wind stays where it is."`, `"It's ${hoursWords(s.long)} to ${at}, ${sir}, and the wind may have shifted before we're there," says ${n}.`, `"You'd not see ${at} before ${s.at}, ${sir}," says ${n}. "I only say it so that nobody looks for it sooner."`) : s2(`"It's a long way, ${sir}, and the wind may have shifted before we're there," says ${n}.`); }
      return s("dividers", `"${cap(at)} is ${d ? hoursWords(d.hours) : "a day"} off, ${sir}," says ${n}. "We'd be there with the last of the light, and have to feel our way off again in the dark."`, `"That's the whole of the day gone in getting to ${at}, ${sir}," says ${n}, "and nothing done at the end of it unless it's done tired."`, `"It's a long way, ${sir}, and the wind may have shifted before we're there," says ${n}.`, `"I can be there by dark, ${sir}," says ${n}. "I can't be there and away again by dark, and that's what you'll be wanting."`);
    case "prize-crew": return s("counting", `"A prize wants hands to take her to Jersey, ${sir}," says ${n}. "I'd have to find them out of the watches."`, `"I should be sorry to lose another boat's crew to a prize, ${sir}," says ${n}, "though they would not."`);
    case "wakes-them": return seat === "pilot" ? s("amused", `"You will see them, Captain, and they will see you," says ${n}. "It is the same window."`, `"One does not look into a harbour in secret, Captain," says ${n}. "I have tried it with a very small boat."`, `"They will put on their hats and come down to the mole for it," says ${n}. "Not much is to be seen there in December."`, `"If you go to look, Captain, go slowly," says ${n}. "A ship that hurries past a harbour is remembered."`, `"There is always one old man upon the wall, Captain," says ${n}, "and he does nothing else."`, `"I would not do it if I owed anybody money there," says ${n}.`) : s("doubtful", `"We can't look in without being looked at, ${sir}," says ${n}. "Up goes the smoke on every post along the shore; and we may have nothing to show for it."`, `"It lights every fire on the coast, ${sir}," says ${n}, "for the sake of a sight of some fishing boats, as like as not."`, `"I'd want to be sure there was something in there first, ${sir}," says ${n}, "and I know that's the very thing we'd be going to find out."`, `"There will be a man on the cliff counting our gun-ports, ${sir}, while we are counting his boats," says ${n}.`, `"We'd be seen from every house in the place, ${sir}," says ${n}.`, `"They'd have the fire lit before we had the lead wet, ${sir}," says ${n}.`, `"It tells them where we are, ${sir}," says ${n}, "which up to now they've had to guess."`);
    case "back-in-time": if (week.hours) { const { home } = whole(week, { aims: [c], by: "captain" }); return home.spare < 0 ? s2(`"We'd not be back at the cove in time, ${sir}," says ${n}. "It's ${hoursWords(home.hours)} from ${at}, as the wind is."`, `"Not if she's to be at the cove when she's wanted, ${sir}," says ${n}. "I've measured it twice."`)
      : s2(`"That leaves us ${lengthWords(home.spare)} at the end of it, ${sir}," says ${n}, "and I can't answer for the wind. I'd like more in hand."`, `"We'd have ${lengthWords(home.spare)} over, and no more, ${sir}," says ${n}. "If the wind drops we shall be late at the cove."`); }
    { const h = homeward(week, d!.id, LATEST), early = !homeward(week, d!.id, EARLIEST).late;
      return left > 1 ? s("dividers", `"I can have you off ${at} at daylight, ${sir}," says ${n}, "and it's ${hoursWords(h.hours)} back to the cove from there, as the wind is, with only the one day to do anything in. I'd not promise you the beach on the night."`, `"If we go to ${at} tonight, ${sir}, I don't see how I'm to have her back in time," says ${n}.`)
        : s("dividers", `"It's ${hoursWords(h.hours)} back to the cove from ${at}, ${sir}, as the wind is, and we're wanted there by dusk tomorrow," says ${n}. "${early && c.kind !== "look" && c.kind !== "show" ? "If they went in early and came straight off again, I could do it. If they stay till the morning I can't." : "I can't do it, and I'd sooner say so now than then."}"`, `"I've measured it twice, ${sir}," says ${n}. "Go in at ${at} tonight, and there may be a light shown to us at the cove tomorrow, and nobody there to see it."`); }
    case "seen-already": { const l = week.log.filter((y) => y.choice.kind === "look" && y.choice.harbour === (c as { harbour?: string }).harbour && y.outcome === "looked").at(-1)!, when = ago(week, dateOf(l)), f = x.facts.find((y) => y.id === "lies" && y.harbour === (c as { harbour?: string }).harbour), was = f?.kind === "convoy" ? "the convoy was there, with the corvette over it" : f ? `there's a ${vesselOf(f.kind)} in it, as you know` : `there was nothing armed in it${l.met?.patrols?.length ? `, though there ${l.met.patrols.length > 1 ? "were" : "was"} ${patrolWords(l.met.patrols)} outside` : ""}`;
      return s("telling", `"We looked into ${at} ${when}, ${sir}, and ${was}," says ${n}. "They may have had company since. I'd not have thought it likely."`, `"That's ${at} again, ${sir}," says ${n}. "We were there ${when}, and ${was}."`, `"We've had ${at} under the glass once already, ${sir}, ${when}," says ${n}, "and ${was}."`); }
    case "shoal-water": return c.kind === "raid" ? s("doubtful", `"The boats may go in anywhere, ${sir}," says ${n}, "but I must take the ship near enough for them to row it, and the chart of ${at} has more little crosses on it than I like."`, `"It's rocks at ${at}, ${sir}," says ${n}, "and I can't see them in the dark."`, `"I'd want the lead going from three miles out, ${sir}," says ${n}, "and plenty of time to do it in."`, `"The chart gives me one way in to ${at}, ${sir}, and that's right under the battery," says ${n}.`) : s("doubtful", `"To see into ${at} I must take her where the soundings are, ${sir}," says ${n}, "and I have them all from a book that was printed before I was born."`, `"It's shoal water, ${sir}," says ${n}. "I'll take her there, and I'll have two men in the chains from the time that we stand in."`, `"There's less water off ${at} than I care for, ${sir}," says ${n}.`, `"I'd ask you to choose the tide before you choose the hour, ${sir}," says ${n}.`);
    case "nobody-looked": return seat === "pilot" ? s("plain", `"You have not looked there, Captain," says ${n}. "At night I try the window before I open the door."`, `"Who has seen what is behind that battery, Captain?" says ${n}. "Not I, this month."`) : s("stubborn", `"We've not so much as looked in there, sir," says ${n}. "There might be a gun-boat lying under the battery, and we'd find it with the cutter."`, `"I'm for it, sir," says ${n}, "but I'd like to have seen the place first by daylight."`, `"It's a pity to go in blind, sir," says ${n}, "when we might have had a look at it first."`);
    case "only-paint": return seat === "french" ? s("stubborn", `"That's only paint, sir," says ${n}. "They'll count our guns, and light their fire, and go in to dinner."`, `"And then we come away again, sir?" says ${n}.`, `"I never knew a battery to die of being looked at, sir," says ${n}.`, `"They must be tired of our topsails by now, sir," says ${n}.`, `"We've shown them our topsails, sir," says ${n}. "I'd like to show them something else."`, `"It's very safe, sir," says ${n}, who does not mean it for praise.`) : s("doubtful", `"It breaks nothing, ${sir}," says ${n}. "They'd lose a night's sleep by it, and no more."`, `"They will have seen a ship before, ${sir}," says ${n}.`);
    case "cable": return s("troubled", `"${coveOf(week).pilots ? "It's our own piece of coast" : "It's our own cove"}, ${sir}," says ${n}. "If she drags there we leave an anchor on the doorstep, with our name on it."`, `"I'd sooner that nobody saw us ${coveOf(week).pilots ? "so near the cove" : "in the cove"} before the night, ${sir}," says ${n}, "even in weather that would keep a gull at home."`);
    case "a-day-lost": if (byThree(week)) return seat === "french" ? s("stubborn", `"Lying quiet is two days gone, sir," says ${n}; and when nobody takes him up on it, "We've only ${numberWords(left)}."`, `"We could do nothing at Plymouth, sir," says ${n}, "and there we should have fresh bread."`, `"I'm sure that it's right, sir," says ${n}, who is sure of nothing of the kind.`)
      : seat === "pilot" ? s("amused", `"The sea is very large, Captain, and nobody ever won anything by lying in the middle of it," says ${n}.`, `"You pay me the same," says ${n}.`) : s("counting", `"They're two days that we shan't have again, ${sir}," says ${n}.`, `"I grudge the days, ${sir}," says ${n}, "though I can't tell you what I'd do with them."`, `"It's two days' beef and biscuit, ${sir}," says ${n}, "and nothing in the log but the weather."`);
      return seat === "french" ? s("stubborn", `"Lying quiet is a day gone, sir," says ${n}; and when nobody takes him up on it, "We've only ${numberWords(left)}."`, `"We could do nothing at Plymouth, sir," says ${n}, "and there we should have fresh bread."`, `"I'm sure that it's right, sir," says ${n}, who is sure of nothing of the kind.`, `"Another one, sir?" says ${n}.`)
      : seat === "pilot" ? s("amused", `"The sea is very large, Captain, and nobody ever won anything by lying in the middle of it," says ${n}.`, `"You pay me the same," says ${n}.`) : s("counting", `"It's a day we shan't have again, ${sir}," says ${n}.`, `"I grudge the day, ${sir}," says ${n}, "though I can't tell you what I'd do with it."`, `"It's a day's beef and biscuit, ${sir}," says ${n}, "and nothing in the log but the weather."`);
    case "for-nothing": return s(seat === "french" ? "stubborn" : "plain", `"It's the last of the week, ${sir}, and I'd have liked to finish on something," says ${n}.`, `"I suppose that somebody must be sensible, ${sir}," says ${n}.`);
    case "men-on-a-beach": return seat === "master" ? s("doubtful", `"I can put them on the beach, sir, and I can take off those who come back to it," says ${n}. "That's the whole of what I can do for them."`, `"It's a long pull in the dark, sir," says ${n}, "and a longer one if they're hurried."`, `"I've nothing against it on the chart, sir," says ${n}. "The chart don't show muskets."`)
      : s("troubled", `"It will cost us some men, ${sir}," says ${n}.`, `"I'd go myself, ${sir}, and I'd not say that it was safe," says ${n}.`, `"There are always more of them than we counted, ${sir}," says ${n}.`);
  }
}

const OFFICE: Readonly<Record<Seat, string>> = { order: "first lieutenant", french: "second lieutenant", master: "sailing master", surgeon: "surgeon", pilot: "pilot", royalist: "officer of the royalist soldiers aboard" };
/** The pilot and the Breton gentleman are no seamen of the King's. */
const calls = (by: Plan["by"]): string => (by === "pilot" || by === "royalist" ? "Captain" : "sir");
/** He is asked about his plan, and has said all that there is. */
export const nothingMore = (x: Ctx, p: Plan): Line => x.made({ words: `"If there is anything worse to be said of it I don't know it, ${calls(p.by)}," says ${p.name}, "and I have looked for it."`, ...seen(p.name, "plain") }, whereOf(x.week, p.aims[0]));
export const askedTwice = (x: Ctx, p: Plan): Line => x.made({ words: `"I can only say it again, ${calls(p.by)}," says ${p.name}, and he does.`, ...seen(p.name, "plain") }, whereOf(x.week, p.aims[0]));
/** A day's work told to somebody who has not seen the chart: what it is that is done. */
const GLOSS: Partial<Record<Choice["kind"], string>> = { raid: "land men, attack it and blow it up", look: "see what ships lie in the harbour", show: "sail close by it in daylight, so as to be seen", offing: "stay away from the coast, and rest", stand: "sail there all day and all night, and arrive at daylight", anchorage: "anchor there until the gale is over", take: "attack her in the boats, and bring her away" };
const deed = (week: Week, c: Choice): string => `${doing(week, c)}${GLOSS[c.kind] ? ` (${GLOSS[c.kind]})` : ""}`;
/** Surer than this, and it is settled; between a half and this he is asked outright. Higher than elsewhere (own-words.ts, DECIDED): "Nothing today. You may go." was taken at 0.85 for a plan to lie quiet. */
const SETTLED = 0.9;
/**
 * What the captain may be taken to mean where he gives his decision, if he says it in his own words (own-words.ts). A plan of theirs, the plan that stands, and settling nothing are the end of it, and so he is asked outright when
 * it is not certain; anything else is answered, and he goes on.
 */
export function decision(x: Ctx, mine: readonly { plan: Plan; stands: Stands }[], wants: readonly Choice[], next?: Stands | null): Own {
  const { week } = x, o = oneOf(x, "order", "master", "french"), left = weekDays(week) - week.day + 1, sir = (name: string) => (name === nameOf(x, "pilot") || name === nameOf(x, "royalist") ? "Captain" : "sir"), told = (words: string, name: string, mood: string): Line => ({ words, ...seen(name, mood) });
  return {
    matter: `The captain of the King's sloop ${x.company.ship} is at breakfast with his officers, off the north coast of Brittany, in December 1796. There ${left === 1 ? "is one day" : `are ${plural(left, "day")}`} left before she goes back to a cove near Erquy to take off some passengers. He has asked his officers what the ship should do ${week.hours ? "next" : "today"}. ${mine.map(({ plan }) => `${plan.name}, the ${plan.by === "royalist" && !ledBy(week.royalists) ? "royalist soldiers' surgeon" : OFFICE[plan.by as Seat]}, would ${doing(week, plan.aims[0]!)}.`).map(cap).join(" ")} Now he gives his decision.`,
    means: [
      ...mine.map(({ plan: p, stands }, i) => { const it = doing(week, p.aims[0]!), now = doing(week, stands.today); return { act: `take-${i + 1}`, meant: `Agreeing with ${p.name}, or deciding on what ${p.name} proposed: to ${deed(week, p.aims[0]!)}${now === it ? "" : `. Today that means to ${deed(week, stands.today)}`}.`, sure: SETTLED, check: told(`"To ${now}, ${sir(p.name)}?" says ${p.name}. "Is that what we are to do?"`, p.name, "plain") }; }),
      next?.after ? { act: "keep", meant: `Agreeing to what was spoken of as the next thing to do, now that the plan which was settled is done: to ${deed(week, next.next!)}.`, sure: SETTLED, check: told(`"To ${doing(week, next.next!)} next, sir?" says ${o.name}.`, o.name, "plain") }
        : { act: "keep", meant: "Going on with the plan that was settled on an earlier morning.", sure: SETTLED, check: told(`"As we settled it before, sir?" says ${o.name}.`, o.name, "plain") },
      ...wants.map((c, i) => ({ act: `own-${i + 1}`, meant: `Deciding on something that none of them proposed: to ${deed(week, c)}.`, sure: 0.5 })),
      ...mine.map(({ plan: p }, i) => ({ act: `doubt-${i + 1}`, meant: `Asking a question about what ${p.name} proposed, to ${doing(week, p.aims[0]!)}: the danger, the cost, or how it would be done.`, sure: 0.5 })),
      { act: "against", meant: "Asking what they all think of the plans together: what there is against them, or which is the best.", sure: 0.5 },
      { act: "own", meant: "Saying that he has a plan of his own, or that he likes none of theirs, without saying what the ship is to do instead.", sure: 0.5 },
      ...(week.hours ? [{ act: "chart", meant: "Asking to have their plans drawn on the chart, so that he can look at them there before he decides.", sure: 0.5 }, ...(aimsLaid(week).length ? [{ act: "mine", meant: "Speaking of the plan that he has drawn on the chart himself: asking what they say to it, or that it should be followed.", sure: 0.5 }] : [])] : []),
      { act: "bay", meant: "Asking what is known of some place on the coast, or to be told more of it, before he decides.", sure: 0.5 },
      { act: "leave", meant: "Settling nothing now: he will think about it by himself, or thanks them and sends them away.", sure: SETTLED, check: told(`"Then nothing is settled, sir?" says ${o.name}.`, o.name, "plain") },
    ],
    unsure: [told(`They look at one another, to see which of them has understood it. "I beg your pardon, sir," says ${o.name}. "What are we to do?"`, o.name, "plain"), told(`"I should like to be sure that I have it right, sir," says ${o.name}, "before I tell the people. What is it to be?"`, o.name, "counting")],
    beside: [told(`Nobody disagrees with it. "And the ship, sir?" says ${o.name}, when he has given it time.`, o.name, "plain"), told(`"Very true, sir," says ${o.name}. "And what are we to do today?"`, o.name, "plain")],
  };
}

// The captain's answers, and the end of it.

/** How a plan is taken up, when it is another man's: "We'll do as Mr Ashby says, and go in against the battery at Bréhat." */
/** What is said against one of two plans, with the place that it is about, where he has not named it himself (a playtest, 2026-12-28: "against which?"). */
export function about(l: Line, c: Choice, second: boolean): Line {
  const at = c.kind === "look" ? place(c.harbour).name : "district" in c ? placeName(c) : "";
  return !at || l.words.includes(at) ? l : { ...l, words: `${second ? `Then ${at}.` : `They take ${at} first.`} ${l.words}` };
}

export function takes(x: Ctx, plan: Plan, stands: Stands): string {
  const a = plan.aims[0]!, now = stands.today, waits = stands.state === "wait", how = !waits ? doing(x.week, a) : stands.tomorrow ? `${doing(x.week, a)}${stands.why === "far" ? " tomorrow" : `, if the ${stands.why === "lee-shore" ? "wind goes round" : "sea goes down"} by tomorrow`}` : now.kind === "stand" ? `stand for ${placeName(a)} tonight` : `${doing(x.week, a)} when the weather lets us`;
  return `We'll do as ${plan.name} says, and ${how}.`;
}

/** Whether she will be back at the cove when she is wanted, from wherever she may go today; and what is said if he asks it twice. */
export function backInTime(x: Ctx): { first: Line; again: Line } {
  const { week } = x, m = oneOf(x, "master", "order", "french").name, last = week.day === weekDays(week), left = weekDays(week) - week.day, says = (words: string, mood: string): Line => ({ words, ...seen(m, mood), on: { spot: "cove" } });
  const from = x.chart.places.filter((p) => p.reach).map((p) => ({ name: p.name, ...homeward(week, p.id, DUSK), night: homeward(week, p.id, LATEST).late })).sort((a, b) => b.hours - a.hours), late = from.filter((p) => p.late), night = from.filter((p) => p.night).map((p) => p.name), far = from[0], here = homeward(week, week.station, DUSK), again = (fact: string) => says(`"As I said, sir," says ${m}. "${fact}"`, "plain"), names = (xs: readonly string[]) => list(xs).replace(/ and ([^,]*)$/, " or $1");
  if (week.hours) {
    const jot = (words: string): void => x.note({ id: "home", of: "landing", by: m, words, only: "hour", from: "home" }), { home } = reckon(week, []), days = lengthWords(home.spare), here = home.hours ? `${hoursWords(home.hours)} back to the cove` : "no distance to the cove", not = x.chart.places.filter((p) => reckon(week, [{ kind: "sail", to: p.id }]).home.spare < 0).map((p) => p.name);
    jot(`${cap(here)} from where she is, as the wind is, ${home.spare < 0 ? "and the time left is not enough for it" : `which leaves ${days} over${not.length ? `; but not from ${names(not)}` : ""}`}.`);
    return { again: says(`"As I said, sir," says ${m}. "${cap(here)}, and ${home.spare < 0 ? "we're late already" : `${days} over`}."`, "plain"), first: home.spare < 0 ? says(`"No, sir," says ${m}. "It's ${here}, as the wind is, and we've not the time left for it."`, "doubtful")
      : says(`"It's ${here} from where we are, sir, as the wind is, and that leaves ${days} over," says ${m}. "${not.length ? `But if we went to ${names(not)} first I couldn't have her back in time.` : "I'll speak, if it comes to be a near thing."}"`, "dividers") };
  }
  x.note({ id: "home", of: "landing", by: m, words: late.length ? `She would not be back at the cove in time from ${names(late.map((p) => p.name))}.` : `${cap(here.hours ? `${hoursWords(here.hours)} back to the cove` : "no distance to the cove")} from where she lies, as the wind is.`, only: "day", from: "home" });
  const back = (h: number) => (h ? `${hoursWords(h)} back to the cove` : "no distance at all");
  if (!last) return { again: again(`${cap(hoursWords(here.hours))} from where we lie, and I'll speak in time.`), first: says(`"We've ${left === 1 ? "tomorrow" : `${numberWords(left)} days more`} before I need swear to that, sir," says ${m}. "As the wind is, it's ${back(here.hours)} from where we lie${far && far.hours > here.hours ? `, and ${hoursWords(far.hours)} from ${far.name}` : ""}. I'll speak in time, if it comes to be a near thing."`, "dividers") };
  if (late.length) return { again: again(`Not from ${names(late.map((p) => p.name))}.`), first: says(`"Not from ${names(late.map((p) => p.name))}, sir, with this wind: it's ${hoursWords(late[0]!.hours)} back, and we're wanted there by dusk tomorrow," says ${m}. "${late.length < from.length ? "From any other place that I can have you off today, I'll answer for it." : "From out here I'll answer for it, if we don't go in."}"`, "doubtful") };
  return { again: again("Yes, by dusk tomorrow."), first: says(`"Yes, sir, by dusk tomorrow, from any place that I can have you off today," says ${m}. "${far?.hours ? `The longest of them is ${far.name}, and that's ${back(far.hours)}.` : `It's ${back(here.hours)}.`}${night.length ? ` But not from ${names(night)}, if we've boats ashore there until the morning.` : ""}"`, "dividers") };
}

/** How it is taken by him whose plan it was, or by the first lieutenant when it was the captain's own. */
export function taken(x: Ctx, plan: Plan): Line {
  const who = plan.by === "captain" ? oneOf(x, "order", "french", "master") : { seat: plan.by, name: plan.name }, n = who.name, s = (mood: string, key: string, ...ways: string[]): Line => x.made({ words: x.turn(`taken-${key}`, ways), ...seen(n, mood) }, whereOf(x.week, plan.aims[0]));
  if (plan.by === "captain") return s("plain", "captain", `"Aye aye, sir," says ${n}. "I'll go and see to it directly."`, `"Aye aye, sir," says ${n}. "I'll tell the people. They had money on something else."`, `"Very good, sir," says ${n}, and goes to look for his hat.`, `"Aye aye, sir," says ${n}. "I wonder that none of us said it."`);
  switch (who.seat) {
    case "order": return s("plain", "order", `"Aye aye, sir," says ${n}. "I'll see to it now."`, `"Thank you, sir," says ${n}. "I'll have the watch told off before you've finished your coffee."`, `"Aye aye, sir," says ${n}, and is on the ladder already.`, `"Then I'll go and put a stop to the holystoning," says ${n}.`, `${n} says that it shall be done, and it is plain that he had begun upon it before breakfast.`, `"I hoped that you would say that, sir," says ${n}. "I've told the boatswain already."`, `"Aye aye, sir," says ${n}. He writes it on his cuff, under several other things.`);
    case "french": return s("eager", "french", `${n} has stood up, and has hit his head on the beam, before he remembers that nobody else has risen.`, `"Aye aye, sir!" says ${n}, so loudly that the marine looks in.`, `${n} thanks you, and is gone before he has finished his coffee.`, `"Aye aye, sir," says ${n}; and for once he can think of nothing to add.`);
    case "master": return s("dividers", "master", `"Aye aye, sir," says ${n}. He rolls up the chart from Saint-Cast to Bréhat, with a crust in it, and takes it on deck.`, `"Very good, sir," says ${n}, who would have looked no different if you had said the opposite.`, `"Then I'll go up and see to her head," says ${n}, and takes his hat.`, `"I'm obliged to you, sir," says ${n}. "I think that it's the right thing."`);
    case "surgeon": return s("plain", "surgeon", `"I am obliged to you, sir," says ${n}. "It will do them a great deal of good."`, `"Thank you, sir," says ${n}, and goes down to them without waiting for his coffee.`);
    case "royalist": return !ledBy(x.week.royalists) ? s("plain", "royalist", `"Then I will tell them, Captain," says ${n}, and sits for a little before he gets up to do it.`, `"I will tell them," says ${n}. "After that I must ask Mr Rennie for some lint."`) : s("plain", "royalist", `"I thank you, Captain," says ${n}, and bows to you across the bread. "I shall not tell them until dinner, or there will be singing."`, `"Then I will go and count them again," says ${n}.`);
    default: return s("amused", "pilot", `"Good," says ${n}, and finishes what is on his neighbour's plate.`, `"You will not be sorry, Captain," says ${n}. "Or if you are sorry it will be for a small thing."`, `${n} nods, as he would to a man who had offered him the right price.`);
  }
}

export const settledLine = (x: Ctx): Line => ({ words: x.turn("settled", [
  "They go up the ladder one after another, and by the time that you have finished your coffee you can hear it being told to the people.", "The stools are carried out, and the cabin is your own again, and smells of bacon.", "You are left with the chart, and as much of the breakfast as has fallen upon it.",
  "The steward, who has heard all of it, tells it to the cook with improvements.", "They go out one at a time, because of the door.", "On deck somebody has begun to whistle, and is told not to.",
]), shows: "breakfast-after" });
export const leftLine = (x: Ctx, pencil = false): Line => ({ words: pencil ? "They leave you with the chart, and the pencil lying on it." : x.turn("left", [
  "You thank them, and settle nothing. They get up as well as they can, in the order that the door requires, and you have the chart to yourself.", "They finish their coffee standing, and go. If they had hoped to hear more, only one of them lets it be seen.",
  "You tell them that you will think of it. The steward clears everything away but the chart.", "They leave you with it, and nobody asks what you mean to do; though he who goes last looks back at the chart.", "\"Very good, sir,\" says everybody, and the cabin is empty.", "You have heard them all, and want to think of it by yourself. They go up on deck and leave you.",
]), shows: "breakfast-after" });
export const keptLine = (x: Ctx, after = false, next?: Choice): Line => { const o = oneOf(x, "order", "french", "master"); return { words: after ? x.turn("kept-after", [`"Aye aye, sir," says ${o.name}. "Then that's settled as well."`, `"Aye aye, sir," says ${o.name}. "I thought that you might, and I've said nothing to anybody."`]) : x.turn("kept", [`"Aye aye, sir," says ${o.name}. "I like a plan that I've already got used to."`, `"Aye aye, sir," says ${o.name}, and that is all that needs to be said, so that for once there is time to eat.`, `"As we settled, sir," says ${o.name}, and gets up.`, `"I'm glad of it, sir," says ${o.name}. "I've told everybody already."`, `"Very good, sir," says ${o.name}. Nobody else says anything, for they are all pleased, and have their mouths full.`]), ...seen(o.name, "plain"), ...placed(whereOf(x.week, next)) }; };
export const waitingLine = (x: Ctx): Line => ({ words: x.turn("own", ["They wait for you to say what it is.", "Everybody looks at the chart, to see what it can be that he has missed.", "They lay down their forks.", "They sit back as far as the bulkheads allow.", "Nobody seems surprised."]), shows: "breakfast-table" });
export const plansLine = (x: Ctx): Line => ({ words: x.turn("ask-plans", ["For a moment all of them are eating.", "You have asked for it, and you get it.", "It appears that they have talked it over already, and have not agreed.", "They have their answers ready, and each has been waiting for another man to begin.", "You put it to them, and there is a pause, in which the most junior is expected to speak and does not.", "They look at one another across the bay."]), shows: "breakfast-table" });
