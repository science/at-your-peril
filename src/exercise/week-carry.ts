/**
 * The plan carried out (docs/design/the-weeks-plan-as-built.md; T290, WP2): one leg after another, the day turned at eight every morning with all that a day does, until he is wanted: when something has been done at a place, before a
 * party or the boats go in, when the wind has changed and the plan no longer fits, or when there is nothing more laid off. What is told on the way is in order, and is kept in the week for a page that is loaded afresh.
 */
import { compassWords } from "../core/angles.ts";
import { beaufortName } from "../weather/beaufort.ts";
import { rubOut } from "./council-notes.ts";
import { burialWords, leftWords, shortOfHands } from "./royalists.ts";
import { COVE_DISTRICT } from "./week-attention.ts";
import { passageFrom, stationAt, type Passage, type Station } from "./week-bay.ts";
import { passDay } from "./week-between.ts";
import { reporter, turnDay } from "./week-day.ts";
import { dayOf, daylight, eightOn, endOf, timeWords, type Leg } from "./week-hours.ts";
import { deedOf, faults, reckon, waitEnds, whereNow } from "./week-legs.ts";
import { lookTold } from "./week-look.ts";
import { maySpeak } from "./week-jetty.ts";
import { hourWords, stationName, weekday, whyWords } from "./week-plan-words.ts";
import { weekDays, type Choice, type Week } from "./week.ts";

/** Why it has stopped. `ask`: the party or the boats are to go in now. `dark`: there is nothing to be seen at this hour of what he would look at. */
export type Stopped = { why: "done" | "told" | "wind" | "dark" | "over" } | /** He may go up and look for himself. */ { why: "look"; leg: Extract<Leg, { kind: "harbour" }> } | { why: "ask"; leg: Extract<Leg, { kind: "land" | "boats" }> };

const tell = (week: Week, ...words: (string | undefined)[]): void => { (week.hours!.told ??= []).push(...words.filter((w): w is string => !!w)); };

/** The day turned at eight: what a day with nothing done in it comes to, the dead of the night before, what is heard, and the wind if it is another. */
function morning(week: Week): void {
  const h = week.hours!, was = week.weather[week.day - 1]!, deeds = week.log.filter((l) => l.day === week.day);
  if (!deeds.length) { passDay(week, true, true); tell(week, week.log.at(-1)!.words); }
  turnDay(week);
  for (const l of deeds) if (l.dead === "brought") tell(week, burialWords({ ...week, log: week.log.slice(0, week.log.indexOf(l) + 1) }));
  tell(week, leftWords(week, reporter(week)));
  const w = week.weather[week.day - 1]!, round = Math.abs(((w.from - was.from + 540) % 360) - 180);
  // Two mornings may be told together, and so each has its day.
  if (h.at < endOf(week) && (round >= 11 || w.force !== was.force)) tell(week, `Master: It's ${weekday(week, h.at)} morning, sir, and the wind's ${round >= 11 ? `gone round to ${compassWords(w.from)}` : `still ${compassWords(w.from)}`}: a ${beaufortName(w.force)}.`);
}
/** The hours told off until then. Every morning that comes in them is turned. `woken`: asked at each of them, and it stops there if it says so. */
function pass(week: Week, until: number, woken: (at: number) => boolean = () => false): boolean {
  const h = week.hours!;
  // No morning is turned after the last: she is wanted that evening, and what is left is the way home.
  for (let next = eightOn(week.day + 1); next <= until && week.day <= weekDays(week); next = eightOn(week.day + 1)) { h.at = next; morning(week); if (woken(next) && next < until) return false; }
  h.at = Math.max(h.at, until); return true;
}

/** What she makes of a passage, or of as much of it as is done by the morning. */
function sails(week: Week, to: Station, by = 0): { arrived: boolean; passage: Passage } {
  const h = week.hours!, from = whereNow(week), end = stationAt(to), p = from === end ? { nm: 0, course: 0, hours: 0, beating: false } : passageFrom(from, end, week.weather[week.day - 1]!);
  const arrives = Math.max(h.at + p.hours, by), next = eightOn(dayOf(h.at) + 1);
  if (arrives <= next || week.day > weekDays(week)) { h.at = arrives; week.station = to; delete h.here; if (arrives === next && week.day <= weekDays(week)) morning(week); return { arrived: true, passage: p }; }
  const part = (next - h.at) / (arrives - h.at);
  h.here = { lat: from.lat + (end.lat - from.lat) * part, lon: from.lon + (end.lon - from.lon) * part }; week.station = "offing"; h.at = next; morning(week);
  return { arrived: false, passage: p };
}

const LYING_OFF = [
  (at: string, t: string, light: string) => `Master: That's ${at}, sir, under our lee, and it's ${t}. ${light}`,
  (at: string, t: string, light: string) => `Master: We've ${at} to leeward of us, sir, at ${t}. ${light}`,
  (at: string, t: string, light: string) => `Master: I make us off ${at}, sir, and it wants a minute or two of ${t}. ${light}`,
];
const arrivedWords = (week: Week, s: Station): string => {
  const h = week.hours!, t = timeWords(h.at); if (s === "offing") return `Master: We're well out, sir, at ${t}, with nothing of the land in sight.`;
  const light = daylight(week, h.at); return LYING_OFF[(week.seed + Math.floor(h.at)) % LYING_OFF.length]!(stationName(s), t, light >= 1 ? "They can't see us from there." : light > 0 ? "The light's going." : "There's nothing to be seen of it.");
};

/** The way home: made at once, and then she lies out of sight of the cove until she is wanted. */
function goesHome(week: Week): Stopped {
  const h = week.hours!, from = h.here ? "sea" as const : week.station, began = h.at; let beating = false, sailing = 0;
  for (;;) { const s = sails(week, COVE_DISTRICT); beating ||= s.passage.beating; if (s.arrived) break; }
  sailing = h.at - began; const late = h.at > endOf(week) + 0.02;
  if (!late) pass(week, endOf(week));
  h.legs = []; h.back = { from, hours: sailing, beating, late }; week.day = weekDays(week) + 1; return { why: "over" };
}

/** It goes on from where it stands. `does` does a thing at a place, and tells of it by the log. `himself`: whether the captain is to be asked if he will look into that harbour for himself (T312). What was reckoned for him from where she lay before is rubbed out. */
export function carryOn(week: Week, does: (c: Choice) => unknown, himself: (c: Choice) => boolean = () => false): Stopped { const stopped = goesOn(week, does, himself); rubOut(week); return stopped; }
function goesOn(week: Week, does: (c: Choice) => unknown, himself: (c: Choice) => boolean): Stopped {
  const h = week.hours!; if (h.back) return { why: "over" };
  // What is wrong with it is known to him when he gives the word: only what is wrong besides, by another wind, brings him back to the chart.
  let known = faults(reckon(week));
  const spoiled = (): boolean => { const now = faults(reckon(week)), worse = now.length > known.length; known = now; if (worse) tell(week, `Master: I've gone over the plan again by this wind, sir, and it won't do as it stands.`); return worse; };
  settleUp(week);
  for (;;) {
    const leg = h.legs[0];
    // The hour at which she is wanted comes before whatever else is laid off, though he has let it go by.
    if (h.at >= endOf(week)) { if (leg && leg.kind !== "home") tell(week, "Master: They're looking for us at the cove by now, sir. I've put her head for it."); return goesHome(week); }
    if (!leg) return { why: "done" };
    switch (leg.kind) {
      case "sail": {
        const { arrived } = sails(week, leg.to, leg.by); if (arrived) { h.legs.shift(); known = faults(reckon(week)); tell(week, arrivedWords(week, leg.to)); } else if (spoiled()) return { why: "wind" };
        break;
      }
      case "wait": {
        const until = Math.min(endOf(week), waitEnds(week, leg.until, h.at, week.station)), began = h.at; if (!pass(week, until, spoiled)) return { why: "wind" };
        h.legs.shift(); known = faults(reckon(week)); if (until > began + 0.25) tell(week, `Master: It's ${hourWords(week, h.at)}, sir${WAITED[typeof leg.until === "object" ? "hour" : leg.until]}`);
        break;
      }
      case "home": return goesHome(week);
      case "land": case "boats": return { why: "ask", leg };
      // A man put ashore to speak with the fisherman: in the dark, and when a boat can land.
      case "speak": {
        if (!maySpeak(week)) { h.legs.shift(); tell(week, `${reporter(week)}: There's nobody to be spoken to there now, sir. That has been settled.`); known = faults(reckon(week)); break; }
        const first = reckon(week).legs[0]!, not = first.why.filter((w) => w === "daylight" || w === "sea"); if (not.length) { tell(week, ...whyWords(week, { ...first, why: not }).map((w) => w.words)); return { why: "dark" }; }
        does(deedOf(leg)!); tell(week, week.log.at(-1)!.words); settleUp(week); return { why: "told" };
      }
      default: {
        if (daylight(week, h.at) < 0.5) { tell(week, `${reporter(week)}: There's nothing to be seen of it at this hour, sir. We must have daylight for that.`); return { why: "dark" }; }
        if (leg.kind === "harbour" && himself(deedOf(leg)!)) return { why: "look", leg };
        does(deedOf(leg)!); { const l = week.log.at(-1)!; tell(week, l.words, ...lookTold(week, l)); } settleUp(week); return { why: "told" };
      }
    }
  }
}
const WAITED = { light: ", and light enough to see by.", dusk: ", and the light's gone.", dark: ", and as dark as it will be.", moon: ", and the moon's down.", tide: ", and there's water for the boats.", hour: "." } as const;

/** The hours that the last thing done has taken, told off. */
export function settleUp(week: Week): void {
  const h = week.hours!; if (h.owes === undefined) return; const until = h.owes; delete h.owes;
  // What a deed has cost her in hands is said as those who are left come back over the side, and not when the next raid is laid off.
  if (!shortOfHands(week)) delete h.short; else if (!h.short) { h.short = true; tell(week, `${reporter(week)}: We've not the hands now to land another party, sir, and work the ship as well. It must be something else, until the surgeon can give us some of them back.`); }
  pass(week, until);
}

/** A party or the boats sent in, as `does` does it, and what is told of it. */
export function sendIn(week: Week, does: () => unknown): Stopped { does(); tell(week, week.log.at(-1)!.words); settleUp(week); rubOut(week); return { why: "told" }; }
