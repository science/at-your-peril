/**
 * The chart of the whole bay (docs/design/the-council.md, part 1; T227, C1): what the sheet on the cabin table shows on a
 * morning of the week, from the week alone. The terminal (src/cli/week-flow.ts) and the sheet's page both draw this.
 *
 * It holds what the captain can know: the printed chart, the master's reckoning in this morning's wind, and what his own
 * ship has done, seen or been told, each fact with where it came from and its day. The French attention, a vessel
 * nobody has seen, the warships at sea and the weather to come are never in it, nor anything worked out from them
 * (test/exercise/week-chart.test.ts holds it to that).
 */
import { JETTY_DISTRICT, wetWords, type Jetty } from "./week-jetty.ts";
import { dayOf, timeWords } from "./week-hours.ts";
import { ledBy, THEIR_OFFICER } from "./royalists.ts";
import type { LatLon } from "../core/geo.ts";
import { compassWords } from "../core/angles.ts";
import { numberWords } from "../core/words.ts";
import { place } from "../coast/places.ts";
import { beaufortName } from "../weather/beaufort.ts";
import { BATTERY_PLACES, coveOf, DAY_HOURS, DISTRICTS, districtOf, passage, passageFrom, passageLine, stationAt, type District, type DistrictId, type Passage, type Station } from "./week-bay.ts";
import { BATTERY_NAMES, dayDone, dayName, GUARDS, morningChoices, morningReport, quietWords, temptationWords } from "./week-day.ts";
import { patrolWords } from "./week-patrols.ts";
import { choiceNumber, daysOfChoice, isChoice, newsFrom, whenDone, type Wait } from "./week-three.ts";
import { dateOf, isLeeShore, today, weekDays, type Choice, type DayLog, type Week } from "./week.ts";

/** Something known of a place, and its source, so that the captain can weigh it (the-council.md, Decided 1): the printed chart, our own eyes, or what a fisherman or a paper told us. */
export interface Fact {
  from: "chart" | "seen" | "fisherman" | "papers" | "pilot";
  /** The day it was learned, and its date; none for what the chart prints. */
  day?: number;
  date?: string;
  words: string;
}

/** Something that may be done, as it is offered; typed as its label, it is chosen. */
export interface Thing { choice: Choice; label: string; /** When it would be done, if not today (T260): said beside the label, and no part of it. */ note?: string }

/** What the chart prints at one spot of a district: a lookout post, a battery, a harbour, or more than one of them. */
export interface Mark { id: string; name: string; at: LatLon; post?: true; harbour?: true; battery?: string; destroyed?: true;
  /** What was last seen in the harbour, short enough to pencil beside it, and its date. */
  seen?: { words: string; date: string } }

export interface Bearing { miles: number; bearing: number; words: string }

export interface ChartPlace {
  /** Its number, west to east: the same every morning. */
  n: number;
  id: DistrictId;
  name: string;
  at: LatLon;
  /** The station off it, where she would lie. */
  off: LatLon;
  marks: Mark[];
  fromCove: Bearing;
  /** From where she lies to the station off it: what the hours are for. */
  fromShip: Bearing;
  hours: number;
  hoursWords: string;
  /** The hours as they are told of it, or that it is too far: a sentence's end. */
  howFar: string;
  /** Whether she can be off it by the evening; if not, or if nothing is to be done there today, the master's reason. */
  reach: boolean;
  why?: string;
  known: Fact[];
  /** Its harbours that nobody has looked into, in a sentence; none when there are none. */
  unseen?: string;
  things: Thing[];
}

export interface WeekChart {
  day: number;
  days: number;
  /** Which choice it is of how many, in a week that goes by three (week-three.ts); absent in an older one, and on a morning on which he has none. */
  choice?: { n: number; of: number };
  date: string;
  wind: { from: number; force: number; words: string };
  /** What the master and the first lieutenant report at eight. */
  report: string[];
  ship: { at: LatLon; station: Station; words: string };
  offing: LatLon;
  cove: { at: LatLon; /** In words: "under the Cap d'Erquy". */ where: string; pickup: string };
  places: ChartPlace[];
  /**
   * What may be done that is not at a place: the offing, and the blow ridden out in the cove. "Call the officers to
   * council" (the-council.md, Decided 2) comes after these, and is put there by the week's flow (src/cli/council-flow.ts).
   */
  apart: Thing[];
  /** What was told that names no place. */
  told: Fact[];
  /** Where she lay at the end of each day done. */
  track: { day: number; date: string; station: Station; at: LatLon }[];
}

const capital = (s: string) => `${s[0]!.toUpperCase()}${s.slice(1)}`;
const listed = (xs: readonly string[], and = "and") => (xs.length < 2 ? (xs[0] ?? "") : xs.length === 2 ? `${xs[0]} ${and} ${xs[1]}` : `${xs.slice(0, -1).join(", ")}, ${and} ${xs.at(-1)}`);

/** A choice as it is offered in the morning. */
export function choiceLabel(week: Week, c: Choice): string {
  if (c.kind === "offing") return "Lie in the offing, out of sight of the land.";
  if (c.kind === "anchorage") return `Ride out the blow at anchor ${coveOf(week).ridesLong}.`;
  if (c.kind === "stand") return `Stand for ${districtOf(c.district).name} all day and all night, and be off it at daylight tomorrow.`;
  if (c.kind === "show") return `Show her off ${districtOf(c.district).name}.`;
  if (c.kind === "look") return `Look into ${place(c.harbour).name}.`;
  if (c.kind === "raid") return `Raid ${BATTERY_NAMES[c.battery] ?? c.battery}.`;
  if (c.kind === "beach") return `Look at the landing at ${districtOf(c.district).name} from ${c.from === "far" ? "well out" : "close in"}.`;
  if (c.kind === "speak") return `Put a man ashore at Le Portrieux with ${numberWords(c.louis)} louis, to speak with the fishermen.`;
  const t = week.temptations.find((x) => x.id === c.temptation)!, harbour = place(t.harbour).name;
  if (t.kind === "convoy") return `Go after the convoy in ${harbour} (a corvette guards it, and the orders forbid her).`;
  return `Cut out the ${t.kind === "privateer" ? "privateer lugger" : "gun-boat"} in ${harbour}.`;
}

/** The master's hours to the half hour: "about four hours", "about seven and a half hours". */
export function hoursWords(h: number): string {
  if (h === 0) return "she lies off it now";
  const halves = Math.max(1, Math.round(h * 2)), whole = Math.floor(halves / 2);
  if (halves === 1) return "about half an hour";
  if (whole === 1) return halves % 2 ? "about an hour and a half" : "about an hour";
  return `about ${numberWords(whole)}${halves % 2 ? " and a half" : ""} hours`;
}

/** Why she cannot be off a place by the evening, as the master says it. */
function whyNot(p: Passage): string {
  const hours = capital(hoursWords(p.hours)), late = "the light would be gone before we were off it";
  return p.beating ? `Master: ${hours}' beating to windward, sir: ${late}.` : `Master: ${hours}, sir, with no more wind than this: ${late}.`;
}

/** In a week of three choices: why nothing is to be done at a place today, and whether it may be tomorrow. */
function whyThree(week: Week, d: District, p: Passage): string | undefined {
  const w = week.weather[week.day - 1]!, when = whenDone(week, { kind: "show", district: d.id }), lee = isLeeShore(w.from), can = when?.day === 1, time = daysOfChoice(week) > 1;
  if (when?.day === 0) return undefined;
  if (lee) return can ? "Master: It's blowing onto the land, sir, and I'd not take her in there today for anybody. We'll keep the sea, and be off it at daylight tomorrow, and if the wind has gone round we can go in."
    : time ? `Master: It's blowing onto the land, sir, and ${hoursWords(p.hours)}${p.beating ? ", with the wind against us," : ""} is more than we could do by tomorrow, if it did go round.` : "Master: It's blowing onto the land, sir, and there's only today to do it in. We can't go in there.";
  return can ? `${whyNot(p)} We can be off it at daylight tomorrow, if we stand on through the night.` : time ? `${whyNot(p)} Nor should we be off it by daylight tomorrow, if we stood on all night.` : whyNot(p);
}
/** What stands beside a thing that must wait for tomorrow. Of tomorrow's wind nothing is known, and nothing is promised. */
const WAITS: Readonly<Record<Wait, string>> = { far: "Off it at daylight tomorrow.", "lee-shore": "Tomorrow, if the wind goes round.", "no-landing": "Tomorrow, if the sea goes down." };

/** How far one place lies from another, and which way: "24 miles west-northwest of the cove". */
function bearingFrom(a: LatLon, b: LatLon, name: string): Bearing {
  const { nm, course } = passageLine(a, b), miles = Math.round(nm);
  return { miles: nm, bearing: course, words: miles < 1 ? `close to ${name}` : `${miles} mile${miles === 1 ? "" : "s"} ${compassWords(course)} of ${name}` };
}

/** What was last seen in a harbour, in a word or two: the vessel lying there, one we cut out, or nothing. */
function lastSeen(week: Week, harbour: string): Mark["seen"] {
  const l = week.log.filter((x) => (x.choice.kind === "look" && x.choice.harbour === harbour && x.outcome === "looked") || (x.outcome === "taken" && tookIn(week, x) === harbour)).at(-1);
  if (!l) return undefined;
  const t = week.temptations.find((x) => x.harbour === harbour && x.known !== undefined), short = t && { privateer: "a privateer", "gun-boat": "a gun-boat", convoy: "a convoy, a corvette" }[t.kind];
  return { words: l.outcome === "taken" ? `${short} cut out` : sawIn(week, l, harbour) ? short! : l.masts ? "masts, and no hull seen" : l.missed ? "not made out" : "nothing armed", date: dayName(dateOf(l), false, week.first) };
}
/** The harbour a vessel was cut out of on a day. */
const tookIn = (week: Week, l: DayLog) => { const c = l.choice; return c.kind === "take" ? week.temptations.find((t) => t.id === c.temptation)?.harbour : undefined; };

function marksOf(week: Week, d: District): Mark[] {
  const out: Mark[] = [];
  const mark = (id: string): Mark => {
    let m = out.find((x) => x.id === id);
    if (!m) { const { name, lat, lon } = place(id); out.push((m = { id, name, at: { lat, lon } })); }
    return m;
  };
  mark(d.post).post = true;
  for (const b of d.batteries) { const m = mark(BATTERY_PLACES[b]!); m.battery = b; if (week.targets[b] === "destroyed") m.destroyed = true; }
  for (const h of d.harbours) { const m = mark(h), seen = lastSeen(week, h); m.harbour = true; if (seen) m.seen = seen; }
  return out;
}

/** The place a district is measured to and written at: the harbour it is named for or comes to, else its headland. */
const seatOf = (d: District) => place(d.harbours[0] ?? d.post);

/** What the chart prints of a district, in a sentence. Post and battery on one headland are said together. */
function printed(d: District): string {
  const post = place(d.post).name, on = post === d.name ? "" : ` on ${post}`, harbours = d.harbours.map((h) => place(h).name);
  const beside = d.batteries.filter((b) => BATTERY_PLACES[b] === d.post).length > 0, apart = d.batteries.filter((b) => BATTERY_PLACES[b] !== d.post).map((b) => place(BATTERY_PLACES[b]!));
  const parts = [
    ...(beside && on ? [`a lookout post and a battery${on}`] : [`a lookout post${on}`, ...(beside ? ["a battery"] : [])]),
    ...apart.map((b) => (b.kind === "fort" ? `the guns of ${b.name}` : `a battery at ${b.name}`)),
    ...(harbours.length === 1 && harbours[0] === d.name ? ["a harbour"] : harbours.length ? [`the harbour${harbours.length > 1 ? "s" : ""} of ${listed(harbours)}`] : []),
  ];
  return `${capital(on && parts.length === 2 ? parts.join(", and ") : listed(parts))}.`;
}

/** What was seen in a harbour on a day she looked into it: the vessel found there, unless she had been cut out by then; undefined, if there was none. */
function sawIn(week: Week, log: DayLog, harbour: string): string | undefined {
  const t = week.temptations.find((x) => x.harbour === harbour && x.known !== undefined && x.known <= log.day);
  const cutOut = t && week.log.some((l) => l.day < log.day && l.outcome === "taken" && l.choice.kind === "take" && l.choice.temptation === t.id);
  return t && !cutOut ? temptationWords(t) : undefined;
}

/** A day's doings in a district, as the ship herself knows them. */
function doneThere(week: Week, l: DayLog): string {
  const c = l.choice, craftOut = !!l.met?.patrols?.length, saw = c.kind === "look" && l.outcome === "looked" ? `: ${sawIn(week, l, c.harbour) ?? (l.masts ? `no more than this was made out: ${l.masts.replace(/\.$/, "")}` : l.missed ? "what lies there was not made out" : week.log.some((x) => x.day < l.day && x.choice.kind === "look" && x.choice.harbour === c.harbour && x.outcome === "looked" && !x.missed && !sawIn(week, x, c.harbour)) ? `as it was before${craftOut ? "" : ", with nothing armed"}` : quietWords(c.harbour, craftOut))}` : "";
  const craft = l.met?.patrols?.length ? ` ${capital(patrolWords(l.met.patrols))} ${c.kind === "raid" ? "lay under the battery" : c.kind === "look" ? "lay outside it" : "came out"}.` : "";
  const when = c.kind === "beach" && l.at !== undefined ? `, at ${timeWords(l.at)}` : "";
  return `We ${dayDone(l, week)}${when}${saw}.${craft}${l.saw ? ` ${capital(GUARDS[l.saw])} turned out on the shore.` : ""}`;
}

/** The jetty, once it has been spoken of: what it is, whether the man who keeps it has been paid, and when there is water at it. */
function jettyFact(week: Week, j: Jetty): string {
  const tonight = week.day, on = j.paid && dayOf(j.paid.at) >= tonight ? tonight + 1 : tonight, water = wetWords(week, on), hours = water ? ` There is water at it ${on > today(week) ? "tomorrow night" : "tonight"} ${water}.` : "";
  if (j.done) return "The jetty at Le Portrieux can't be used again: they know of it.";
  if (j.paid) return `The man who keeps the jetty at Le Portrieux has been paid.${hours}`;
  return `${j.by === "pilot" ? "Renouf" : ledBy(week.royalists) ? THEIR_OFFICER : "One of the Bretons"} knows of a stone jetty at Le Portrieux, ten minutes by the road from the guns, where a party might be landed if the fisherman who keeps it were spoken to and paid. A louis is most of a month's money to him. The harbour dries.${hours}`;
}

function knownOf(week: Week, d: District): Fact[] {
  const dated = (l: { day: number; at?: number }) => ({ day: dateOf(l), date: dayName(dateOf(l), false, week.first) });
  const done = week.log.filter((l) => "district" in l.choice && l.choice.kind !== "stand" && l.choice.district === d.id).map((l): Fact => ({ from: "seen", ...dated(l), words: doneThere(week, l) }));
  const told = week.known.filter((k) => k.how !== "looked" && k.about === d.id).map((k): Fact => ({ from: k.how as Exclude<Fact["from"], "chart" | "seen">, ...dated(k), words: k.text }));
  return [{ from: "chart", words: printed(d) }, ...[...done, ...told, ...(d.id === JETTY_DISTRICT && week.jetty ? [{ from: "seen" as const, ...dated({ day: week.jetty.day, ...week.jetty.paid }), words: jettyFact(week, week.jetty) }] : [])].sort((a, b) => a.day! - b.day!)];
}

function unseenOf(week: Week, d: District): string | undefined {
  const seen = (h: string) => week.log.some((l) => l.choice.kind === "look" && l.choice.harbour === h && l.outcome === "looked");
  const not = d.harbours.filter((h) => !seen(h)).map((h) => place(h).name);
  if (!not.length) return undefined;
  return `Nobody has looked into the harbour${not.length > 1 ? "s" : ""} of ${listed(not)} yet.`;
}

/** What a fisherman said of the coast at large stands on the chart so many mornings after the one it was reported on; then it is old news. */
const NEWS_FOR = 2;

/** The sheet as it lies on the table this morning. */
export function weekChart(week: Week): WeekChart {
  const today = week.weather[week.day - 1]!, here = stationAt(week.station), cove = coveOf(week), offered = morningChoices(week);
  const thing = (choice: Choice): Thing => { const when = week.three && whenDone(week, choice); return { choice, label: choiceLabel(week, choice), ...(when && when.day ? { note: WAITS[when.why] } : {}) }; };
  const places = DISTRICTS.map((d, i): ChartPlace => {
    const p = passage(week.station, d.id, today), reach = p.hours <= DAY_HOURS, unseen = unseenOf(week, d), { lat, lon } = seatOf(d), why = week.three ? whyThree(week, d, p) : reach ? undefined : whyNot(p);
    const things = offered.filter((c) => "district" in c && c.district === d.id).map(thing), // By hours she may be between two places, or on her way from Gorey.
      way = week.hours?.here ? passageFrom(week.hours.here, stationAt(d.id), today) : p, against = way.beating ? ", beating to windward" : "", hours = `${hoursWords(way.hours)}${against}`, from = way.hours ? `${hoursWords(way.hours)} from here${against}` : hours;
    return {
      n: i + 1, id: d.id, name: d.name, at: { lat, lon }, off: stationAt(d.id), marks: marksOf(week, d),
      fromCove: bearingFrom(cove.at, { lat, lon }, "the cove"), fromShip: bearingFrom(here, stationAt(d.id), "the ship"),
      hours: way.hours, hoursWords: hours, howFar: reach ? `${from}.` : things.some((t) => t.note) ? `${from}, and so not until tomorrow.` : "out of reach today.", reach, ...(why ? { why } : {}),
      known: knownOf(week, d), ...(unseen ? { unseen } : {}),
      things,
    };
  });
  return {
    day: week.day, days: weekDays(week), ...(week.three && isChoice(week) ? { choice: choiceNumber(week) } : {}), date: dayName(week.day, true, week.first),
    wind: { from: today.from, force: today.force, words: `${compassWords(today.from)}, a ${beaufortName(today.force)}` },
    report: morningReport(week),
    ship: { at: here, station: week.station, words: week.gorey && week.hours?.at === 8 ? "on her way from Gorey" : week.station === "offing" ? "in the offing" : `off ${districtOf(week.station).name}` },
    offing: stationAt("offing"),
    cove: { at: cove.at, where: cove.where, pickup: `the night of ${dayName(weekDays(week) + 1, false, week.first)}` },
    places,
    apart: offered.filter((c) => !("district" in c)).map(thing),
    told: week.known.filter((k) => k.how !== "looked" && !k.about).slice(-1).filter((k) => k.day < newsFrom(week) && k.day >= newsFrom(week) - NEWS_FOR).map((k) => ({ from: k.how as Exclude<Fact["from"], "chart" | "seen">, day: k.day, date: dayName(k.day, false, week.first), words: k.text })),
    track: week.log.map((l) => { const station: Station = "district" in l.choice ? l.choice.district : "offing"; return { day: dateOf(l), date: dayName(dateOf(l), false, week.first), station, at: stationAt(station) }; }),
  };
}
