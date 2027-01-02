/**
 * The week at the terminal (docs/design/the-week.md, model 9; WK9): a state machine like the career flow, fed the
 * lines typed and handing back lines to print. Each morning at eight the master's and the first lieutenant's
 * report and the chart of the bay (week-chart.ts; the-council.md, C1): a place is chosen, and then what is done there, or
 * the day's choice is typed outright (week-said.ts). It is the game's control, not an order through the parser
 * (Decided here, 7). The sheet's page is told the same by `weekOpen`, and sends back what would be typed. On a day
 * blowing onto the land the master questions standing in. The day is left to the officers and reported that evening, or
 * in the career played as a level (`inHand`). The seventh morning, the week's report.
 *
 * A week goes by three choices, each of two days (week-three.ts; T260): when a day is done the week goes on by itself, telling the days between, until he is to be asked something (`goesOn`). A save from before that has a choice
 * every morning still.
 */
import { beatenAt } from "../exercise/week-reckless.ts";
import { replyOffline } from "../command/replies.ts";
import { numberWords } from "../core/words.ts";
import type { LatLon } from "../core/geo.ts";
import { whereNow } from "../exercise/week-legs.ts";
import { sailingOf, type SailingFrame } from "../present/sailing-frame.ts";
import { SHIP_CLASSES } from "../ship/classes/index.ts";
import { beaufortName, forceToKnots } from "../weather/beaufort.ts";
import { wrap } from "../exercise/intro.ts";
import { place } from "../coast/places.ts";
import { coveOf, districtOf, type DistrictId } from "../exercise/week-bay.ts";
import { sitUpFor } from "../exercise/week-feint.ts";
import { hoursWords, choiceLabel, weekChart, type ChartPlace, type Fact, type WeekChart } from "../exercise/week-chart.ts";
import { plain, readWeek } from "./week-said.ts";
import { createWeek, isLeeShore, weekDays, type DayLog, type Week } from "../exercise/week.ts";
import { theirLook } from "./look-in-level.ts";
import { BATTERY_NAMES, dayName, firstLieutenantAway, morningReport, NO_LANDING_FORCE, reportDay, tooLate, weekReport, type Choice, type Settled } from "../exercise/week-day.ts";
import type { FlowResult } from "./career-flow.ts";
import { marinesLeft } from "../exercise/promises.ts";
import type { InHand } from "../exercise/service.ts";
import { PELICAN_PEOPLE, type Career } from "../exercise/career.ts";
import type { Ask } from "../core/questions.ts";
import { CALL, callCouncil, canCall, councilHeard, councilLine, goOn, settledToday, UNREAD, type Sitting } from "./council-flow.ts";
import { boatsLine, canSettle, openBoats, tonight, whoLeads, type Boats } from "./night-flow.ts";
import { openingWords } from "../exercise/royalists.ts";
import { choiceNumber, choicesLeft, isChoice, newsFrom, nextStep, whenDone } from "../exercise/week-three.ts";
import { passDay, passOn, standDay } from "../exercise/week-between.ts";
import { hoursLines, planLine, planOpen, type PlanAt } from "./plan-flow.ts";
import { hasNotes, notedMark, notesLines, placeNotes, weekNotes, type WeekNotes } from "./week-notes.ts";
import { isStormed } from "../exercise/storming.ts";
import { pilotsWord } from "../exercise/council-facts.ts";
import type { SceneAt } from "./scene-server.ts";

/** The level's name: `npm start the-week`. Not in the level menu yet, so that no level's number moves. */
export const WEEK_LEVEL = "the-week";

export interface WeekFlow {
  week: Week;
  /** The place on the chart that is being looked at, if one is (T227): a number typed is one of what may be done there. */
  at?: DistrictId;
  /** A choice the master has questioned, or in a week of three choices the first lieutenant, waiting on the captain's word. */
  questioned?: Choice;
  /**
   * In the career (mission-2-joined.md, J3): which choices can be played as a level, not left to the officers. What is
   * to be played is kept in `play` for the career to begin the level.
   */
  inHand?: (c: Choice) => c is InHand;
  /** A harbour that she lies off, and whether he will go aloft and look into it for himself (T312), waiting on his word. */
  looking?: Extract<Choice, { kind: "look" }>;
  /** The first lieutenant's name in the career ("Mr Ashby"), who leads the raids left to chance. */
  firstLieutenant?: string | undefined;
  /** A raid chosen, or a vessel to be cut out, and the question how it is to be done waiting (T233): to be played, or settled, or left to chance. Neither is settled without it. */
  asking?: Extract<Choice, { kind: "raid" | "take" }>;
  /** With that question the first lieutenant says what there is against the raid, the first time that there is anything (`forewarned`). */
  warned?: string[];
  /** She was found by looking in yesterday, and is asked about for the first time: he has not ordered it. */
  found?: true;
  /** It is to be played: by day or by night is being asked. */
  playing?: true;
  play?: { choice: InHand; night: boolean };
  /** The career, whose officers they are that are called to council; without one, the Pelican's people as they were at first. */
  career?: Career;
  /** The officers' council, while it sits (T227; council-flow.ts). */
  sitting?: Sitting;
  /** The boats sent in for a vessel or against a battery, while it is being settled and seen (T227; night-flow.ts). */
  boats?: Boats;
  /** The last council, or night's boats, as it ended: for its page, which said the last thing in it. */
  sat?: SceneAt;
  /** The council has just settled something and offered it: a plain yes said next goes on with it, and at no other time. */
  offered?: true;
  /** What was answered to the last line typed at the plan, when nothing came of it: for the page, which has no other way to know (T290). */
  reply?: string;
  /** Somebody can read what the captain says for himself (a key for Jev). */
  own?: true;
}

const MENU: FlowResult["then"] = { menu: true };

/** Paragraphs wrapped for the terminal, a blank line between them. */
const paras = (ps: string[]) => ps.flatMap((p, i) => [...(i ? [""] : []), ...wrap(p)]);

const NTH = ["first", "second", "third"];
/** What the choices mean, said on the first morning (T218: the test players could not tell showing her off from looking in). */
const firstMorning = (week: Week) => `First lieutenant: We have ${numberWords(weekDays(week))} days before the pickup, sir, and what we do with them tells on it. ${week.three ? `By the time that we have got to a place, and done what we went for, and got clear of it again, that's two days gone; and so there's time for ${numberWords(choiceNumber(week).of)} things, and no more. ` : ""}`
  + "Lying in the offing, nobody sees us. Showing her off a place, we stand in by day to be seen, and the coast there is roused: well away from the cove it draws their eyes off it, and near the cove it brings them. "
  + "Looking into a harbour, we go close enough to see what lies there, and they see us as well as if we had only come to be looked at. A raid lands a party after dark to blow up a battery, and may cost us men.";

/** Whether there is anything to be done there, today or tomorrow, but to stand for it. */
const hasWork = (p: ChartPlace): boolean => p.things.some((t) => t.choice.kind !== "stand");

/** The bay on the morning's chart, place by place: how it lies, the hours to it, what is printed there and the last thing learned. */
function placeLines(p: ChartPlace, noted = ""): string[] {
  const last = p.known.at(-1)!;
  return [
    ...wrap(`${p.n}. ${p.name}, ${p.fromCove.words}: ${p.howFar}${p.reach || hasWork(p) ? "" : ` ${p.why}`}${noted}`, "     ", "  "),
    ...[p.known[0]!.words, ...(last.date ? [`${last.date}: ${last.words}`] : [])].flatMap((w) => wrap(w, "       ", "     ")),
  ];
}

const footer = (c: WeekChart, week: Week) => {
  const call = canCall(week), settled = !!settledToday(week)?.choice;
  const at = (kind: string) => c.places.length + 1 + c.apart.findIndex((t) => t.choice.kind === kind);
  const anchor = c.apart.some((t) => t.choice.kind === "anchorage") ? `, ${at("anchorage")} to ride out the blow` : "";
  return wrap(`(A place, by its number or its name, or ${at("offing")} to lie in the offing${anchor}${call ? "; council to call the officers" : ""}${hasNotes(week) ? "; notes reads what the officers said" : ""}${settled ? "; go for what was settled" : ""}; quit to leave the week.)`);
};

/** What the officers' council puts on the chart (T227), after everything else there: that they may be called, and what they settled. */
function councilThings(week: Week): { label: string; choice?: Choice }[] {
  const s = settledToday(week);
  return [...(canCall(week) ? [{ label: CALL }] : []), ...(s?.label ? [{ label: s.label, choice: s.choice! }] : [])];
}

/** The chart of the bay in words, and what is offered on it. What is apart from the places is numbered after them. */
function chartLines(week: Week, c = weekChart(week)): string[] {
  const more = councilThings(week).map((t) => t.label), notes = weekNotes(week);
  return [
    ...paras([`The chart of the bay is on the table. She lies ${c.ship.words}; the cove is ${c.cove.where}, and she goes back to it on ${c.cove.pickup}. From west to east, the miles from the cove, and the master's hours from where she lies:`]),
    "", ...c.places.flatMap((p) => placeLines(p, notedMark(notes, p.id))), "", ...(c.told.length ? [...c.told.flatMap((f) => wrap(`${f.date}: ${f.words}`)), ""] : []), ...[...c.apart.map((t) => t.label), ...more].flatMap((l, i) => wrap(`${c.places.length + i + 1}. ${l}`, "     ", "  ")), "", ...footer(c, week),
  ];
}

const morningOf = (week: Week): string => { const c = week.three && isChoice(week) ? choiceNumber(week) : null; return `THE MORNING OF ${dayName(week.day, true, week.first).toUpperCase()}  (day ${week.day} of ${weekDays(week)}${c ? `; the ${NTH[c.n - 1]} of ${numberWords(c.of)} choices` : ""})`; };
/** The first morning on which he has orders to give: in an older week, the first of it. */
const isFirst = (week: Week): boolean => (week.three ? isChoice(week) && choiceNumber(week).n === 1 : week.day === 1);
function morningLines(week: Week): string[] {
  const stands = settledToday(week)?.report;
  return [
    "", morningOf(week), "",
    ...paras([...morningReport(week), ...(stands ? [stands] : [])]), ...(isFirst(week) ? ["", ...paras([firstMorning(week)])] : []), "", week.three ? "What are your orders, sir?" : "What are your orders for the day, sir?", "",
    ...chartLines(week),
  ];
}

/** Where a fact comes from, before it. */
const source = (f: Fact) => (f.from === "chart" ? "By the chart" : f.date!);

/** One place looked at on the chart: all that is known of it, and what may be done there today. */
function thereLines(week: Week, p: ChartPlace, why?: string): string[] {
  const doing = p.things.map((t) => (t.note ? `${t.label} (${t.note})` : t.label));
  return [
    "", ...wrap(`${p.name.toUpperCase()}, ${p.fromCove.words}: ${p.howFar}`), "",
    ...p.known.flatMap((f) => wrap(`- ${source(f)}: ${f.words}`, "    ", "  ")), ...(p.unseen ? wrap(`- ${p.unseen}`, "    ", "  ") : []), "", ...placeNotes(week, p.id),
    ...(why ? [...wrap(why), ""] : []), ...(p.why && doing.length ? [...wrap(p.why), ""] : []),
    ...(doing.length
      ? ["What is to be done there, sir?", ...[...doing, "Back to the chart of the bay."].flatMap((l, i) => wrap(`${i + 1}. ${l}`, "     ", "  ")), ""]
      : [...wrap(p.why!), "", "(Another place, by its number or its name; back for the chart.)"]),
  ];
}

/** Whoever leads the boats tonight, by his post and his name: the first lieutenant, or whoever has his place while he is away. */
export const hisName = (flow: WeekFlow): string => { const l = whoLeads(flow)[0]!; return l.post === "master's-mate" ? "the master's mate" : `your ${l.post.replace("-", " ")}, ${l.name},`; };
/** Who leads the raid on Erquy, left to chance, today. */
export const leads = (flow: WeekFlow) => (firstLieutenantAway(flow.week) ? "the master's mate leads it, with your first lieutenant away from his duty" : `your first lieutenant${flow.firstLieutenant ? `, ${flow.firstLieutenant},` : ""} leads it`);

/** Whether how it is done may be settled with the officers: a vessel cut out, and a raid on any battery but Erquy's. */
const settles = (c: Choice): boolean => c.kind === "take" || (c.kind === "raid" && isStormed(c.battery));

/** The ways a raid may be done (T233): played, where its battery can be; left to chance; or not at all. */
function raidWays(flow: WeekFlow, c: Choice): { way: "play" | "settle" | "chance" | "back"; label: string }[] {
  if (settles(c)) return [
    ...(blows(flow) || !canSettle(flow) ? [] : [{ way: "settle" as const, label: "Settle with your officers how it is to be done, and be on deck for it tonight." }]),
    { way: "chance", label: blows(flow) ? "Stand in all the same." : `Leave all of it to them: ${hisName(flow)} leads the ${c.kind === "take" ? "boats" : "party"} in his own way, and you hear of it when it is over.` },
    { way: "back", label: leaves(flow) },
  ];
  return [
    ...(flow.inHand?.(c) ? [{ way: "play" as const, label: `Play it yourself, by day or by night${HIS_GROUND}` }] : []),
    { way: "chance", label: `Leave it to chance: ${leads(flow)}, the dice decide, and you hear of it this evening.` },
    { way: "back", label: leaves(flow) },
  ];
}
/** What it is to answer no: another choice; or, on the second day of one, nothing done with it. */
const leaves = (flow: WeekFlow): string => (isChoice(flow.week) ? "Back to the chart of the bay." : flow.found ? "Let her be." : "Call it off: we stand out to sea, and nothing is done.");
const outOf = (flow: WeekFlow): string => (isChoice(flow.week) ? "back for the chart" : flow.found ? "no to let her be" : "back to call it off");

/** Whether it blows too hard today for boats. */
const blows = (flow: WeekFlow): boolean => flow.week.weather[flow.week.day - 1]!.force >= NO_LANDING_FORCE;

/**
 * What the first lieutenant looks for from a raid at Erquy (the user, 2026-12-28), before it is settled. He says no more than may come of it: soldiers seen on that cliff, or told of, when the week ends, if it was lately; the
 * passengers' story of them afterwards (`weekReport`, `errandTold`); and the rounds at the cove (cove-rounds.ts; the user, 2026-12-29), which make the pickup a little harder.
 */
const ROUSES_THE_COVE = "The cove is under that same cape, sir, where we're to take the passengers off. A raid will rouse the whole place, and I'd look to see soldiers on the cliff after it, over the very ground where those people must wait for our boat. They might keep us waiting for the light, or make us go in for them twice. I'd sooner make our noise farther along the coast.";

/** What the first lieutenant has to say of a raid before it is settled, each thing said once, and not if he has said it at the council: that it rouses the cove; and that they are sitting up for her since the last one, and she has been seen nowhere since (week-feint.ts). */
export function forewarned(flow: WeekFlow, c: Extract<Choice, { kind: "raid" }>): string[] {
  const { week } = flow, out: string[] = [], raid = sitUpFor(week, c.district);
  if (c.battery === "erquy" && !week.coveTold) { week.coveTold = true; out.push(rousesTheCove(week)); }
  if (raid && !beatenAt(week, c.battery) && week.sittingTold !== raid.day && !(isStormed(c.battery) && whenDone(week, c)?.day === 0 && blows(flow))) {
    week.sittingTold = raid.day; const P = districtOf(raid.choice.district).name, at = districtOf(c.district).name;
    out.push(`They know at every battery on this coast that we've been at ${P}, sir, and they'll be sitting up for us ${P === at ? "there" : `at ${at}`}. ${choicesLeft(week) > 1 ? "I'd sooner show her off some other place first, or look into a harbour there, and land nobody. They'd see her either way, and march their soldiers to it." : "If they had seen her off some other place since, half of them would have been marched to it by now."}`);
  }
  return out;
}

/** The same, by where the cove of this week is (`coveOf`): the pilot's bay is three miles from the battery, and has no cliff. */
const rousesTheCove = (week: Week): string => (coveOf(week).pilots ? ROUSES_THE_COVE.replace("The cove is under that same cape", "The cove is only three miles from there").replace("soldiers on the cliff after it", "soldiers along that shore after it") : ROUSES_THE_COVE);

/** He was at Erquy in March, and went up to those guns (T290, WP6): what is said of it when the raid there may be his to command, and what the answer that takes it adds. */
export const beenThere = (who: string): string => `${who}: You've been up to those guns yourself, sir, in March, and nobody else in the ship has. I'd have you tell us where to land, and how to go up.`;
export const HIS_GROUND = ": you know that ground, and you command it from the deck.";
/** How it is to be done. Of the raid that can be played it is asked plainly, outside the story (the user, 2026-12-25: "I think we can engage in metagaming here"). */
function raidAsked(flow: WeekFlow, c: Extract<Choice, { kind: "raid" | "take" }>): string[] {
  const { force } = flow.week.weather[flow.week.day - 1]!, played = !!flow.inHand?.(c), erquy = BATTERY_NAMES.erquy!, who = firstLieutenantAway(flow.week) ? "Master" : "First lieutenant", warned = (flow.warned ?? []).map((w) => `${who}: ${w}`);
  // What cannot be played is spoken of by the officers, and nothing breaks in upon it (a playtest, 2026-12-26): that the plan tells on what comes of it is in the help.
  if (settles(c)) {
    const t = c.kind === "take" ? flow.week.temptations.find((x) => x.id === c.temptation)! : undefined, what = t ? `The ${t.kind === "privateer" ? "privateer" : "gun-boat"} in ${place(t.harbour).name}` : capital(BATTERY_NAMES[(c as { battery: string }).battery] ?? "The battery");
    if (blows(flow)) return [`Master: It's blowing a ${beaufortName(force)}, sir, and no boat can ${t ? "cut a vessel out" : "land a party"} on this coast in that. I'll take you in to look at it, if you wish; but you'd come away again with nobody sent and nobody hurt.`];
    if (flow.found && t) return [`${who}: That ${t.kind === "privateer" ? "privateer" : "gun-boat"} was at her moorings in ${place(t.harbour).name} when we lost the light last night, sir, and I don't believe that she'll have stirred. We might have her out of it tonight. ${canSettle(flow) ? "Will you settle with us how it's to be done?" : "There's no lieutenant on his legs to settle it with, and the master's mate must have the boats. Is it to be done?"}`];
    return [...warned, canSettle(flow) ? `${who}: ${what}, sir, tonight. Will you settle with us how it's to be done?` : `${who}: ${what}, sir, tonight. There's no lieutenant on his legs to settle it with, and the master's mate must have ${t ? "the boats" : "the party"}. Is it to be done?`];
  }
  if (c.kind !== "raid") return [];
  return [
    ...warned,
    ...(played && c.battery === "erquy" ? [beenThere(who)] : []),
    `(Outside the story) How is the raid on ${BATTERY_NAMES[c.battery] ?? c.battery} to be done?`,
    ...(played ? [] : [flow.inHand ? `It can't be played yet: only the raid on ${erquy} can.` : `It can't be played from the week by itself. In your career the raid on ${erquy} can.`]),
    ...(force >= NO_LANDING_FORCE ? [`It blows a ${beaufortName(force)}, force ${force}. In force ${NO_LANDING_FORCE} or more no boat can land a party on this coast, or cut a vessel out: left to chance, they come back with nobody sent and nobody hurt.${played ? " Play it, and you will find the same sea on the beach." : ""}`] : []),
  ];
}

/** Before the evening's report of a raid left to chance: who led it, and that it was not one he played. */
export function chanceNote(flow: WeekFlow, l: DayLog): string | undefined {
  // What he settled himself, he has just seen; what he left to them, he is told who did.
  const did = l.night ?? l.raid, his = l.led === "master's-mate" ? "The master's mate" : `Your ${l.led?.replace("-", " ")}, ${(flow.career?.people ?? PELICAN_PEOPLE).find((p) => p.role === l.led)?.short},`;
  if (did) return did.settled ? undefined : `(${his} led ${l.night ? "the boats in" : `the raid on ${BATTERY_NAMES[(l.choice as { battery: string }).battery]}`}, in his own way. You were aboard your ship.)`;
  if (l.choice.kind !== "raid" || l.how !== "reported") return undefined;
  const raid = `the raid on ${BATTERY_NAMES[l.choice.battery] ?? l.choice.battery}`;
  if (!l.led) return isStormed(l.choice.battery) ? undefined : `(Left to chance: no party was landed, and ${raid} was not made.)`;
  return `(Left to chance: ${l.led === "first-lieutenant" ? `your first lieutenant${flow.firstLieutenant ? `, ${flow.firstLieutenant},` : ""}` : "the master's mate"} led ${raid}. You were not ashore.)`;
}

/** On the last day, what the master has to say of a night's work so far off that she might not be back at the cove for the first of the pickup's nights. */
function wayHome(week: Week, c: Extract<Choice, { kind: "raid" | "take" }>): string[] {
  const home = week.day === weekDays(week) ? tooLate(week, c.district) : undefined; if (!home) return [];
  return [`Master: It's ${hoursWords(home.hours)} back to the cove from there, sir, as the wind is, and she's wanted off it tomorrow at dusk. ${home.late.includes("early") ? "We'd not be there, whatever hour they came off at." : "We may do it if they go in early. We can't if they go in towards morning."}`];
}

/** The question that waits on the captain's word before the day is begun, and its answers: the master's on a lee shore, how a raid is to be done, or by day or by night. */
function questionOf(flow: WeekFlow): { words: string[]; answers: string[] } | null {
  if (flow.asking && !flow.playing) return { words: [...raidAsked(flow, flow.asking), ...wayHome(flow.week, flow.asking)], answers: raidWays(flow, flow.asking).map((w) => w.label) };
  if (flow.asking?.kind === "raid") return {
    words: [`First lieutenant: ${capital(BATTERY_NAMES[flow.asking.battery] ?? flow.asking.battery)}, sir: by day or by night?`],
    answers: ["By day: the party lands in daylight under the guns, and sees what it is about.", "By night: the party lands in the dark, unseen if all goes well, and finds its way as it can."],
  };
  if (flow.questioned && flow.week.three) return { words: (flow.warned ?? []).map((w) => `${firstLieutenantAway(flow.week) ? "Master" : "First lieutenant"}: ${w}`), answers: ["Go on with it all the same.", "Back to the chart of the bay."] };
  if (flow.questioned) return { words: ["Master: With the wind where it is, sir, I'd keep her off the land today."], answers: ["Stand in all the same.", "Keep the sea."] };
  return null;
}
const questionLines = (q: NonNullable<ReturnType<typeof questionOf>>) => ["", ...q.words.flatMap((w) => wrap(w)), ...q.answers.flatMap((a, i) => wrap(`${i + 1}. ${a}`, "     ", "  ")), ""];

/** Where the week stands, for the sheet's own page (scene-server.ts): what lies on the table, and the lines that may be sent back, each as if it were typed. */
export interface WeekAt {
  /** The morning, and the question if one is asked: a page that is behind it is told so. */
  key: string;
  chart: WeekChart;
  /** What his officers have told him in council, beside each place and by itself (T309). */
  notes: WeekNotes;
  /** Said on the first morning: what each kind of day is for. */
  first?: string;
  /** `of`: the choice it is asked of. */
  question?: { of: string; words: string[]; answers: string[] };
  /** Each day since he was last at the chart, as it was reported in the evening: one, in an older week. `between`: nothing was done on it, and it is told and not reported. */
  days?: { date: string; words: string; note?: string; /** It was done by night. */ night?: true; between?: true }[];
  /** The officers' council (T227): the words by which they are called; that they are sitting now, which is played on the scene's page; and what they settled, as it was reported this morning and as it is gone on with. */
  council?: string;
  sitting?: true;
  stands?: string;
  settled?: string;
  /** What was settled, on the chart: the place it is done at, if at one, and the thing as it is offered there. */
  plan?: { at?: DistrictId; as: string };
  says: string[];
  /** For the book of wider charts behind this one (the-chart-book.md): where she is, and what a passage laid off in it goes by. */
  sea: { here: LatLon; sailing: SailingFrame };
  /** In a week that goes by hours (T290): the plan, its strip of hours and its line on the chart. */
  hours?: PlanAt;
  /** And he may send a line of his own, which is on no list. */
  typed?: true;
}

/** The chart as it lies open, and what the book of charts behind it goes by; null when the week is over. */
export function weekOpen(flow: WeekFlow): WeekAt | null {
  const at = flow.week.hours ? planOpen(flow) : morningOpen(flow);
  return at && { ...at, sea: seaOf(flow, at.chart) };
}
/** Where she is, and how she sails in the wind of the day (the-chart-book.md). */
function seaOf(flow: WeekFlow, chart: WeekChart): WeekAt["sea"] {
  const ship = flow.career?.ship, cls = SHIP_CLASSES.find((c) => c.id === (ship?.cls ?? "albatross"))!;
  return { here: flow.week.hours ? whereNow(flow.week) : chart.ship.at, sailing: sailingOf(cls, ship?.name ?? "Pelican", { from: chart.wind.from, kn: forceToKnots(chart.wind.force) }) };
}
/** One of a week that goes by days. */
function morningOpen(flow: WeekFlow): Omit<WeekAt, "sea"> | null {
  const { week } = flow;
  if (week.day > weekDays(week) || flow.play) return null;
  const chart = weekChart(week), question = questionOf(flow), now = settledToday(week), more = councilThings(week).map((t) => t.label), sitting = !!flow.sitting || !!flow.boats, news = week.log.filter((l) => l.day >= newsFrom(week));
  return {
    key: `${week.day}${flow.playing ? " playing" : flow.asking ? " asking" : flow.questioned ? " questioned" : flow.boats ? " boats" : sitting ? " council" : now?.report === "" ? " settled" : ""}`, chart, notes: weekNotes(week), ...(sitting ? { sitting } : {}), ...(canCall(week) && !sitting ? { council: CALL } : {}), ...(now?.report ? { stands: now.report } : {}), ...(now?.label && !sitting ? { settled: now.label, plan: { ...("district" in now.choice! ? { at: now.choice.district } : {}), as: choiceLabel(week, now.choice!) } } : {}), ...(isFirst(week) ? { first: firstMorning(week) } : {}), ...(question ? { question: { of: choiceLabel(week, (flow.asking ?? flow.questioned)!), ...question } } : {}),
    ...(news.length ? { days: news.map((l) => { const note = chanceNote(flow, l); return { date: dayName(l.day, false, week.first), words: l.words, ...(note ? { note } : {}), ...(l.night || l.raid ? { night: true as const } : {}), ...(l.between ? { between: true as const } : {}) }; }) } : {}),
    says: sitting ? [] : question ? question.answers.map((_, i) => String(i + 1)) : [...[...chart.places.flatMap((p) => p.things), ...chart.apart].map((t) => t.label), ...more],
  };
}

/** A new week from its seed, on its first morning; `as`, how the landing night left it (the-royalists.md, R3): the soldiers brought off the beach, and a coast that was warned. */
export function openWeek(seed: number, as: NonNullable<Parameters<typeof createWeek>[2]> = {}): { flow: WeekFlow; lines: string[] } {
  const flow: WeekFlow = { week: createWeek(seed, undefined, { three: true, ...as }) };
  return { flow, lines: weekLines(flow) };
}

/** The week's pages where it stands: on the first morning, the opening; on a later one, taken up again, the morning alone. In a week of three choices the days that pass by themselves are told and done with first, or the question of the second day is put; it may be over then. */
export function weekLines(flow: WeekFlow): string[] {
  if (flow.week.hours) return hoursLines(flow);
  const { week } = flow, opening = `The Pelican lies in the offing at first light, out of sight of the land. The passengers were landed at the cove last night; in ${numberWords(weekDays(week))} days she goes back for them.${openingWords(week)}`;
  return week.day === 1 && !week.log.length ? ["", ...wrap(opening), ...morningLines(week)] : goesOn(flow).lines;
}

/** Left to them, a night's work is done by whoever is there to do it, as the first lieutenant would have it. */
export function does(flow: WeekFlow, c: Choice, settled?: Settled): void {
  reportDay(flow.week, c, settled ?? (c.kind === "raid" || (c.kind === "take" && isArmed(flow.week, c)) ? tonight(flow, c) : undefined), !flow.career || flow.career.service?.pilot === "smuggler" ? pilotsWord(flow.week) : null, flow.career ? marinesLeft(flow.career) : 0, theirLook(flow.week, c));
}
/** The last day as it is told: reported in the evening, with its date when others were told before it; or, if nothing was done on it, told in a few lines. */
function dayTold(flow: WeekFlow, dated: boolean): string[] {
  const l = flow.week.log.at(-1)!, words = l.words.split("\n").flatMap((w, i) => [...(i ? [""] : []), ...wrap(w)]), note = chanceNote(flow, l); if (l.between) return ["", ...words];
  return ["", `${l.night || l.raid || l.dark ? "THE NIGHT" : "THE EVENING"}${dated ? ` OF ${dayName(l.day, false, flow.week.first).toUpperCase()}` : ""}`, "", ...(note ? [...wrap(note), ""] : []), ...words];
}

/** The week goes on from where it stands until he is to be asked something: the days that pass, or on which she only does what was ordered, are done and told, and then comes the morning, or the question of a second day, or the end. */
function goesOn(flow: WeekFlow, told: string[] = []): FlowResult {
  const { week } = flow, lines = [...told]; delete flow.asking; delete flow.found; delete flow.warned;
  for (;;) {
    const s = nextStep(week);
    if (s.do === "over") return { lines: [...lines, "", "THE WEEK'S END", "", ...paras(weekReport(week)), ""], then: MENU };
    if (s.do === "choose") return { lines: [...lines, ...morningLines(week)] };
    if (s.do === "ask") {
      flow.asking = s.choice as NonNullable<WeekFlow["asking"]>; if (s.found) flow.found = true;
      return { lines: [...lines, "", morningOf(week), "", ...paras(morningReport(week)), ...questionLines(questionOf(flow)!)] };
    }
    passOn(week, s, (c) => does(flow, c)); lines.push(...dayTold(flow, !!lines.length));
  }
}

/** The day done as chosen: the evening's report, then whatever comes after it. A thing for which this is not the day is stood for, and done tomorrow. */
function doDay(flow: WeekFlow, c: Choice, settled?: Settled): FlowResult {
  delete flow.questioned; delete flow.asking; delete flow.found;
  const when = flow.week.three && isChoice(flow.week) && whenDone(flow.week, c);
  if (when && when.day) standDay(flow.week, c, when.why); else does(flow, c, settled);
  return goesOn(flow, dayTold(flow, false));
}
/** Not to be done after all: on the second day of a choice, the day passes. */
function calledOff(flow: WeekFlow): FlowResult { delete flow.asking; delete flow.found; passDay(flow.week, true); return goesOn(flow, dayTold(flow, false)); }

/** A line, with the captain's own words at the council read first, by whoever is asked: for the week played by itself (the career does the same, career-flow.ts). */
export async function weekSaid(flow: WeekFlow, line: string, ask: Ask): Promise<FlowResult> {
  const heard = await councilHeard(flow, line, ask); return heard === null ? { lines: wrap(UNREAD), unread: true } : weekLine(flow, heard ?? line);
}

/** One line typed during the week. */
export function weekLine(flow: WeekFlow, said: string): FlowResult {
  const line = said.trim().toLowerCase();
  if (line === "quit") return { lines: ["", "(The week is left where it stands.)"], then: MENU };
  if (flow.week.hours) return planLine(flow, said);
  const agreed = flow.offered && replyOffline(line) === "yes"; delete flow.offered;
  if (agreed) return weekLine(flow, "go");
  if (flow.sitting) { const r = councilLine(flow, said); return { lines: r.over ? [...r.lines, ...back(flow).lines] : r.lines }; }
  if (flow.boats) { const r = boatsLine(flow, said); return r.done ? closed(r.lines, doDay(flow, r.done.choice, r.done.settled)) : { lines: r.over ? [...r.lines, ...back(flow).lines] : r.lines }; }
  if (flow.asking && !flow.playing) {
    const ways = raidWays(flow, flow.asking), yes = replyOffline(line), second = !isChoice(flow.week), way = (second || ways[0]!.way === "settle") && yes === "yes" ? ways[0]!.way : second && (yes === "no" || /^(call it off|let (her|it) be)\b/.test(line)) ? "back" : /^\d+$/.test(line) ? ways[Number(line) - 1]?.way : /^play\b/.test(line) ? "play" : /^settle\b/.test(line) ? "settle" : /^(leave|chance)\b/.test(line) ? "chance" : /^back\b/.test(line) ? "back" : undefined;
    if (way === "chance") return doDay(flow, flow.asking);
    if (way === "back") { if (second) return calledOff(flow); delete flow.asking; return back(flow); }
    if (way === "settle" && ways[0]!.way === "settle") { const c = flow.asking; delete flow.asking; return { lines: openBoats(flow, c) }; }
    if (settles(flow.asking)) return { lines: [ways.length === 3 ? `(1 to settle how it is done, 2 to leave it to them, 3 or ${outOf(flow)}.)` : blows(flow) ? `(1 to stand in, 2 or ${outOf(flow)}.)` : `(1 to leave it to them, 2 or ${outOf(flow)}.)`] };
    if (way === "play" && ways[0]!.way === "play") { flow.playing = true; delete flow.warned; return { lines: questionLines(questionOf(flow)!) }; }
    return { lines: [ways.length === 3 ? `(1 to play it, 2 to leave it to chance, 3 or ${outOf(flow)}.)` : `(1 to leave it to chance, 2 or ${outOf(flow)}.)`] };
  }
  if (flow.asking) {
    const c = flow.asking, night = /^(2|(by |at )?night|tonight)$/.test(line);
    if (c.kind !== "raid") return back(flow);
    if (line === "back") { delete flow.playing; return { lines: questionLines(questionOf(flow)!) }; }
    if (!night && !/^(1|(by )?day)$/.test(line)) return { lines: ["(1 to go in by day, 2 to go in tonight; back for the question before.)"] };
    delete flow.asking; delete flow.playing;
    flow.play = { choice: c, night };
    return { lines: [], then: { level: night ? "raid-night" : "raid", service: true } };
  }
  if (flow.questioned) {
    if (line === "1") return choose(flow, flow.questioned);
    if (line === "2" && !flow.week.three) return doDay(flow, { kind: "offing" });
    if (flow.week.three && (line === "2" || replyOffline(line) === "no")) { delete flow.questioned; return back(flow); }
    if (flow.week.three && replyOffline(line) === "yes") return doDay(flow, flow.questioned);
    if (line === "back") { delete flow.questioned; return back(flow); }
    return { lines: [flow.week.three ? "(1 to go on with it, 2 or back for the chart.)" : "(1 to stand in all the same, 2 to keep the sea; back for the chart.)"] };
  }
  const notes = notesLines(flow, said); if (notes) return { lines: [...notes, ...footer(weekChart(flow.week), flow.week)] };
  const chart = weekChart(flow.week), n = chart.places.length, k = /^\d+$/.test(line) ? Number(line) : 0;
  const there = flow.at && chart.places.find((p) => p.id === flow.at);
  if (there) {
    if (k >= 1 && k <= there.things.length) return ordered(flow, there.things[k - 1]!.choice);
    if (k === there.things.length + 1) return back(flow);
    if (k || /^\d/.test(line)) return { lines: [`(Choose 1 to ${there.things.length + 1}, or another place by its name.)`] };
  }
  if (line === "back" || line === "chart") return back(flow);
  if (k >= 1 && k <= n) return lookAt(flow, chart.places[k - 1]!);
  if (k > n && k <= n + chart.apart.length) return ordered(flow, chart.apart[k - n - 1]!.choice);
  // A thing by its whole name, as the page sends what is pressed on it: before any reading, for "Go after the convoy" was read as "go", and went on with what was settled or did nothing.
  const pressed = [...chart.places.flatMap((p) => p.things), ...chart.apart].find((t) => plain(t.label) === plain(line)); if (pressed) return ordered(flow, pressed.choice);
  const more = councilThings(flow.week), extra = more[k - n - chart.apart.length - 1] ?? more.find((t) => plain(t.label) === plain(line));
  if (extra?.choice) { goOn(flow.week); return ordered(flow, extra.choice); }
  if (extra || /\b(council|officers)\b/.test(line)) { delete flow.at; return { lines: canCall(flow.week) ? callCouncil(flow) : wrap(`(The officers have gone to their duties. ${!flow.week.three ? "They can be called again tomorrow; and whatever was settled" : choicesLeft(flow.week) > 1 ? "They can be called again when there is next something to choose; and whatever was settled" : "Whatever was settled"}, you may choose any other thing on the chart.)`) }; }
  if (/^(go|go on|carry on|as (we )?settled|as before|the plan)\b/.test(line)) { const go = more.find((t) => t.choice); if (go) goOn(flow.week); return go ? ordered(flow, go.choice!) : { lines: ["(Nothing has been settled to go on with. Type council to call the officers.)"] }; }
  const read = readWeek(chart, line, flow.week);
  if (!read) return { lines: there ? [`(Choose 1 to ${there.things.length + 1}, or another place by its name.)`] : footer(chart, flow.week) };
  if ("told" in read) return { lines: ["", ...wrap(read.told), "", ...(there ? [`(Choose 1 to ${there.things.length + 1}, or another place by its name.)`] : footer(chart, flow.week))] };
  return "place" in read ? lookAt(flow, read.place, read.why) : ordered(flow, read.thing.choice);
}

/** The whole chart again. */
function back(flow: WeekFlow): FlowResult {
  delete flow.at;
  // On the second day of a choice there is no chart to go back to, but the question whether it is to be done.
  if (!isChoice(flow.week)) { const s = nextStep(flow.week); if (s.do === "ask") { flow.asking = s.choice as NonNullable<WeekFlow["asking"]>; if (s.found) flow.found = true; } return { lines: questionLines(questionOf(flow)!) }; }
  return { lines: ["", ...chartLines(flow.week)] };
}

/** A place looked at. One where nothing can be done is told of and not gone into: a number typed next is still a place's. */
function lookAt(flow: WeekFlow, p: ChartPlace, why?: string): FlowResult {
  if (p.things.length) flow.at = p.id; else delete flow.at;
  return { lines: thereLines(flow.week, p, why) };
}

/** The day's choice given: on a day blowing onto the land the master questions it first. */
function ordered(flow: WeekFlow, c: Choice): FlowResult {
  delete flow.at;
  if (!flow.week.three && c.kind !== "offing" && isLeeShore(flow.week.weather[flow.week.day - 1]!.from)) {
    flow.questioned = c;
    return { lines: questionLines(questionOf(flow)!) };
  }
  return choose(flow, c);
}

/** Whether it is a vessel that the boats would try: not the convoy, which the orders forbid with the corvette there. */
const isArmed = (week: Week, c: Extract<Choice, { kind: "take" }>): boolean => week.temptations.find((t) => t.id === c.temptation)?.kind !== "convoy";
/** What was told last in the scene, before the day's report. */
const closed = (lines: string[], r: FlowResult): FlowResult => ({ ...r, lines: [...lines, ...r.lines] });

/** A choice made: a raid, or a vessel to be cut out, asks how it is to be done (T233); the blow at anchor is played as a level in an older career's week; the rest are left to the officers. */
function choose(flow: WeekFlow, c: Choice): FlowResult {
  // Not to be done until tomorrow: she stands for it at once. Of a raid he is told first what there is against it, for tomorrow is late to be told of it.
  if (flow.week.three && whenDone(flow.week, c)?.day !== 0) {
    const warned = c.kind === "raid" ? forewarned(flow, c) : []; if (!warned.length) return doDay(flow, c);
    flow.questioned = c; flow.warned = warned; return { lines: questionLines(questionOf(flow)!) };
  }
  if (c.kind === "raid" || (c.kind === "take" && isArmed(flow.week, c))) {
    delete flow.questioned; delete flow.warned;
    flow.asking = c;
    if (c.kind === "raid") { const warned = forewarned(flow, c); if (warned.length) flow.warned = warned; }
    return { lines: questionLines(questionOf(flow)!) };
  }
  // Of three choices none is a day with nothing in it to decide: the blow is told in the evening (a newcomer's play, 2026-12-28).
  if (flow.week.three || !flow.inHand?.(c)) return doDay(flow, c);
  delete flow.questioned;
  // In a week that goes by mornings his officers look for him, as they did before there was any other way.
  if (c.kind === "look") return doDay(flow, c);
  // The blow ridden out at anchor (J4): no question, the level at once.
  flow.play = { choice: c, night: false };
  return { lines: [], then: { level: "anchorage", service: true } };
}

const capital = (s: string) => `${s[0]!.toUpperCase()}${s.slice(1)}`;
