/**
 * What is said of the plan on the chart (docs/design/the-weeks-plan-as-built.md; T290): each leg as it is pencilled in the list, with its hours; what is wrong with it, in the words of the man whose matter it is; what is offered next; and
 * the hint to an empty plan. Speech goes by docs/references/period-language.md. A figure that nobody aboard could know is not here.
 */
import { compassWords } from "../core/angles.ts";
import { numberWords } from "../core/words.ts";
import { place } from "../coast/places.ts";
import { districtOf, type DistrictId, type Station } from "./week-bay.ts";
import { BATTERY_NAMES, reporter, WEEKDAYS } from "./week-day.ts";
import { dayOf, moonAt, sunAt, timeWords, type Leg, type Until } from "./week-hours.ts";
import { advised, batteryAt, floatsAt, isWrong, PULL, pullIn, reckon, tideGoes, landingTakes, type Plan, type Reckoned, type Why } from "./week-legs.ts";
import { hoursWords } from "./week-chart.ts";
import { ledBy, THEIR_OFFICER } from "./royalists.ts";
import { SITES } from "./storming.ts";
import { maySpeak, PURSES, wetWords } from "./week-jetty.ts";
import type { Week } from "./week.ts";

/** Where a passage goes, or where she lies. */
export const stationName = (s: Station): string => (s === "offing" ? "the offing" : districtOf(s).name);
/** The day of the week that an hour is in by the calendar, from midnight to midnight. */
export const weekday = (week: Week, t: number): string => WEEKDAYS[new Date(Date.UTC(1796, 10, week.first ?? 30) + Math.floor(t / 24) * 86_400_000).getUTCDay()]!;
/** An hour, with its day if it is not in the same one as `from`: "nine o'clock in the evening", "four o'clock in the morning on Friday". */
export const hourWords = (week: Week, t: number, from = week.hours!.at): string => { const q = Math.round(t * 4) / 4, on = q - 0.1; return `${timeWords(q)}${Math.floor(on / 24) === Math.floor(from / 24) ? "" : ` on ${weekday(week, on)}`}`; };
/** How long: "about four hours"; to the half hour. */
export const lengthWords = (h: number): string => (h < 0.26 ? "no time at all" : h < 23.75 ? hoursWords(h) : daysWords(h));
/** Longer than a day, as days and hours. */
function daysWords(h: number): string { const all = Math.round(h), d = Math.floor(all / 24), r = all % 24; return `about ${numberWords(d)} day${d === 1 ? "" : "s"}${r ? ` and ${numberWords(r)} hour${r === 1 ? "" : "s"}` : ""}`; }

const vessel = (week: Week, id: string) => { const t = week.temptations.find((x) => x.id === id)!; return `${t.kind === "privateer" ? "the privateer lugger" : "the gun-boat"} in ${place(t.harbour).name}`; };
const UNTIL: Readonly<Record<Exclude<Until, object>, string>> = { light: "until daylight", dusk: "until the light goes", dark: "until it is dark", moon: "until the moon is down", tide: "until the tide serves for the boats" };

/** What a leg is, as it is written in the list. */
export function legWords(week: Week, leg: Leg): string {
  switch (leg.kind) {
    case "sail": return leg.to === "offing" ? "Stand out to the offing" : `Sail to ${stationName(leg.to)}`;
    case "look": return `Look at the landing at ${stationName(leg.district)}, from ${leg.from === "far" ? "well out" : "close in"}`;
    case "harbour": return `Look into ${place(leg.harbour).name}`;
    case "show": return `Show her off ${stationName(leg.district)}`;
    case "wait": return `Stand off and wait ${typeof leg.until === "object" ? `until ${hourWords(week, leg.until.at, 1e6)}` : UNTIL[leg.until]}`;
    case "land": return `Land the party against ${BATTERY_NAMES[leg.battery] ?? leg.battery}`;
    case "boats": return `Send in the boats for ${vessel(week, leg.temptation)}`;
    case "speak": return `Put a man ashore at Le Portrieux with ${numberWords(leg.louis)} louis, to speak with the fishermen`;
    case "home": return "Back to the cove, and keep out of sight until she is wanted";
  }
}
const LIGHT = { day: "in daylight", dusk: "in the half light", dark: "in the dark" } as const;
/** Its hours, under it: when it begins and how long it is, and what light there is at the end of a passage and at the beginning of anything else. */
export function legHours(week: Week, r: Reckoned, then?: Reckoned["light"]): string {
  const start = r.from, to = hourWords(week, r.to, start), long = lengthWords(r.to - r.from), P = r.passage;
  if (P) return P.hours ? `${cap(lengthWords(P.hours))}${P.beating ? ", beating to windward" : ""}${r.to - r.from > P.hours + 0.3 ? ", going easy" : ""}. There at ${to}${then ? `, ${LIGHT[then]}` : ""}.${r.guessed ? " By today's wind." : ""}` : `She lies there at ${to}.`;
  if (r.leg.kind === "wait") return r.to - r.from < 0.26 ? "No waiting." : typeof r.leg.until === "object" ? `${cap(long)}.` : `${cap(long)}, till ${to}.`;
  if (r.leg.kind === "land") return `The boats go in at ${hourWords(week, start, start)}, ${LIGHT[r.light]}. ${cap(allowWords(r.to - r.from))} for it; back aboard at ${to}.`;
  return `At ${hourWords(week, start, start)}, ${LIGHT[r.light]}. ${cap(long)}.`;
}
/** So long as he allows, which is his own figure and is not "about" anything. */
const allowWords = (h: number): string => { const n = Math.floor(h), half = h - n > 0.3; return n ? `${numberWords(n)}${half ? " and a half" : ""} hour${n === 1 && !half ? "" : "s"}` : "half an hour"; };
const cap = (s: string) => `${s[0]!.toUpperCase()}${s.slice(1)}`;

/** Who speaks of a landing by daylight: their own officer, who knows what is behind that beach, or the first lieutenant, who leads it. */
const speaker = (week: Week) => (week.royalists?.fit && ledBy(week.royalists) ? THEIR_OFFICER : reporter(week));

/** What is to be said of a leg, by whoever has the right to say it. The weightiest first; what is only worth knowing comes last. */
export function whyWords(week: Week, r: Reckoned): { words: string; wrong: boolean }[] {
  const one = reporter(week), at = placeNamed(r.leg), sir = speaker(week) === THEIR_OFFICER ? "Captain" : "sir", blind = r.why.includes("unseen"), takes = r.leg.kind === "land" ? landingTakes(r.leg.battery, "far", blind) : 0;
  const say: Record<Why, () => string> = {
    daylight: () => r.leg.kind === "speak" ? `${one}: A stranger who walks up that road by daylight will be asked his business, sir. It must be dark.` : r.leg.kind === "boats" ? `${one}: In broad day, sir? They'd watch the boats the whole way in, and be waiting for them.` : `${speaker(week)}: At that hour it is broad day, ${sir}. They will see us before we are out of the boats, and shoot us down upon the beach.`,
    dusk: () => r.leg.kind === "speak" ? `${one}: Somebody might see the boat still at that hour, sir.` : `${one}: There'd be light enough still for them to see the boats come in, sir.`,
    "light-back": () => r.leg.kind === "speak" ? `${one}: It would be light before he was off again, sir.` : `${one}: It would be light before we were off again, sir, and we'd have them behind us to the water's edge.`,
    "too-dark": () => r.leg.kind === "show" ? `${one}: They'd not see us at that hour, sir.` : `${one}: There'd be nothing to be seen at that hour, sir. We'd want daylight for it.`,
    sea: () => `Master: No boat can land on this coast in today's wind, sir.`,
    hands: () => `${one}: We've not the hands to land a party, sir, and work the ship as well.`,
    spent: () => `${one}: They'd have had no sleep since they were last away, sir. Men as tired as that can't keep quiet, and can't keep together. I think they'd be beaten off, and we'd lose a great many.`,
    again: () => speaker(week) === THEIR_OFFICER ? `${THEIR_OFFICER}: They have beaten us off from there once, Captain. They will have brought more men into it since, and they know where we come ashore. It is reckless to try it again. We shall not get in, and we shall lose more than we did the last time.`
      : `${one}: They've beaten us off from there once, sir. They'll have brought more men into it since, and they know where we land. I must call it reckless to try it again. We'll not get in, and we'll lose more than we did the last time.`,
    down: () => `${one}: There's nothing left there to land for, sir.`,
    "no-water": () => `Master: The boats would take the ground a quarter of a mile from the shore at that hour, sir.`,
    "boats-dry": () => `Master: They'd find the boats high and dry when they came back to them, sir.`,
    sand: () => { const { battery } = r.leg as Extract<Leg, { kind: "land" }>; return `Master: It would be dry there at that hour, sir, and they'd walk in over a quarter of a mile of it. The boats can lie off meanwhile, and come in with the tide. There'd be water for them from about ${timeWords(floatsAt(week, battery, r.from + pullIn(blind)))}, and by the longer way the party would be back at about ${timeWords(r.to - PULL)}.`; },
    moon: () => `Master: There'd be a moon at that hour, sir, to see by and to be seen by.`,
    unseen: () => week.royalists?.fit ? `Master: None of our own people has seen that beach by daylight, sir. The boats may be some time in finding it.` : `${one}: Nobody aboard has seen that beach by daylight, sir, nor the way up from it.`,
    "late-home": () => `Master: If we stay for that, sir, we'll not be back at the cove when we're wanted.`,
    "late-there": () => `Master: We can't be there by that time, sir, with this wind.`,
    jetty: () => `Master: There'd be water at the jetty at that hour, sir, if you mean to use it.`,
    "jetty-dry": () => `Master: There'd be no water at the jetty at that hour, sir. That night there is some ${wetWords(week, dayOf(r.from))}.`,
    "on-sand": () => `Master: She lies where it dries, sir, and at that hour she'd be on the sand. They'd not shift her.`,
    "jetty-soon": () => `${one}: The man at the jetty asked for a day to speak to the others, sir. It couldn't be by the jetty at that hour.`,
    past: () => `Master: That hour will be gone by then, sir.`,
  };
  const out = [...r.why].sort((a, b) => Number(isWrong(b)) - Number(isWrong(a))).map((w) => ({ words: say[w](), wrong: isWrong(w) }));
  if (r.leg.kind === "land" && r.to - r.from < takes - 0.26) out.push({ words: `${one}: I'd want ${allowWords(advised(r.leg, blind))} for that ground${at ? ` at ${at}` : ""}, sir, by the longer way. It will take as long as it takes.`, wrong: false });
  return out;
}
const placeNamed = (leg: Leg): string => ("district" in leg ? stationName(leg.district) : "");

/** The things that he may do against all advice, and that he is asked about once more with the boats alongside. */
export const RECKLESS: readonly Why[] = ["daylight", "again", "spent"];
/** What is said then, for each of them that is so. */
export const beforeTheyGo = (week: Week, leg: Leg, why: readonly Why[]): string[] => RECKLESS.filter((w) => why.includes(w)).map((w) => (w === "daylight" ? byDay(week, leg) : w === "spent" ? `${reporter(week)}: They've turned out, sir, and half of them are asleep on their feet. If they go in like this, a good many of them won't come back.`
  : speaker(week) === THEIR_OFFICER ? `${THEIR_OFFICER}: They are waiting for us there, Captain. I believe that we shall be beaten again, and lose more men than the last time.` : `${reporter(week)}: They're waiting for us there, sir. I believe we'll be beaten again, and lose more men than the last time.`));
const byDay = (week: Week, leg: Leg): string => (leg.kind === "boats" ? `${reporter(week)}: It's as light as noon, sir, and there's nobody ashore who can't see us. Are we to go?`
  : speaker(week) === THEIR_OFFICER ? `${THEIR_OFFICER}: It is day, Captain, and they are awake. We shall be cut to pieces if we land now. I will go if you order it.` : `${reporter(week)}: They can see us as plainly as we see them, sir. We'll likely be cut to pieces if we land now.`);

/**
 * How far the plan is carried out at his word before he is asked again (week-carry.ts, `carryOn`): she stops when anything has been done at a place, before a party or the boats go in, and where the plan ends. Undefined, when nothing stops
 * her before the cove, or nothing is laid off. The user took it that he must plan the whole week at once (2026-12-31).
 */
export function untilWords(week: Week, { legs }: Plan): string | undefined {
  const i = legs.findIndex(({ leg }) => !["sail", "wait", "home"].includes(leg.kind)), leg = legs[i]?.leg, rest = i >= 0 && i < legs.length - 1 ? " You may alter the rest then, or let it stand." : "";
  if (!leg) return !legs.length || legs.at(-1)!.leg.kind === "home" ? undefined : "She goes as far as this, and then waits for your orders.";
  if (leg.kind === "land" || leg.kind === "boats") return `She goes as far as ${leg.kind === "land" ? "the landing at " : ""}${stationName(leg.district)}, and you are asked again before the boats go in.${rest}`;
  const far = leg.kind === "look" ? `as far as the look at the landing at ${stationName(leg.district)}` : leg.kind === "harbour" ? `as far as the look into ${place(leg.harbour).name}` : leg.kind === "show" ? `on until she has shown herself off ${stationName(leg.district)}` : "on until the man is back from Le Portrieux";
  return `She goes ${far}, and then waits for your orders.${rest}`;
}
/** Said beside the officers' plans, which are for the whole week. */
export const FIRST_PART = "You may carry out the first part of any of them, and alter the rest when you see what comes of it.";

/** The way home from the end of the plan, and what is left: which is still his to lay off, unless the plan goes home itself. */
export function homeWords(week: Week, { home: h, legs }: Plan): string {
  const way = h.hours ? `It's ${hoursWords(h.hours)}${h.beating ? ", beating," : ""} back to the cove from there` : "She'd be off the cove already";
  if (h.spare >= 12 && legs.at(-1)?.leg.kind !== "home") return `Master: ${way}, sir. You'd have ${lengthWords(h.spare)} in hand still, and no need to settle them now.`;
  return h.spare < -0.02 ? `Master: ${way}, sir. That's ${lengthWords(-h.spare)} too late.` : `Master: ${way}, sir${h.spare < 0.5 ? ", and not an hour to spare" : `, and that leaves ${lengthWords(h.spare)} over`}.`;
}

/** An empty plan: the first step, or the next, from the man who has the dividers in his hand; and that one step is enough. */
export function hintWords(week: Week): string {
  const w = week.weather[week.day - 1]!, free = (["brehat", "saint-quay", "erquy", "frehel"] as const).find((d) => (d !== week.station || !!week.hours!.here) && !reckon(week, [{ kind: "sail", to: d }]).legs[0]!.passage!.beating);
  const ask = week.hours!.at > 8 || week.log.some((l) => !l.between) ? "Where next, sir? One thing at a time will do." : "Where are we to go first, sir? Put your finger on any place, and I'll prick off the hours to it. You need lay off no more than the first thing, for we'll want your orders again when it's done.";
  return `Master: ${ask} With the wind ${compassWords(w.from)} ${free ? `we've a fair passage to ${stationName(free)}` : "it's all to windward"}.`;
}

/** Something that may be laid off next: the leg, and what it is called where it is offered. */
export interface Offer { leg: Leg; label: string }
/** What may be laid off at a place, wherever the plan ends: she is sent there first, if need be. */
export function offersAt(week: Week, d: DistrictId, plan: Plan = reckon(week)): Offer[] {
  const D = districtOf(d), battery = batteryAt(week, d), here = plan.ends.station === d && (!week.hours!.here || plan.legs.length > 0), of = (leg: Leg): Offer => ({ leg, label: `${legWords(week, leg)}.` });
  return [
    ...(here ? [] : [of({ kind: "sail", to: d })]),
    ...(battery ? [of({ kind: "look", district: d, from: "far" }), of({ kind: "look", district: d, from: "near" }), of({ kind: "land", district: d, battery })] : []),
    ...(d === "saint-quay" && maySpeak(week) && !week.hours!.legs.some((l) => l.kind === "speak") ? PURSES.map((louis) => of({ kind: "speak", district: d, louis })) : []),
    ...D.harbours.map((harbour) => of({ kind: "harbour", district: d, harbour })), of({ kind: "show", district: d }),
    ...week.temptations.filter((t) => t.district === d && t.known !== undefined && t.state === "there" && t.kind !== "convoy").map((t) => of({ kind: "boats", district: d, temptation: t.id })),
  ];
}
/** The waits that would be any use from the end of the plan, the offing, and the way home. */
export function offersAnywhere(week: Week, plan: Plan = reckon(week)): Offer[] {
  if (plan.legs.at(-1)?.leg.kind === "home") return [];
  const { at, station } = plan.ends, up = sunAt(week, at) > -6, dark = sunAt(week, at) <= -12, b = station === "offing" ? undefined : batteryAt(week, station), wait = (until: Until): Offer => ({ leg: { kind: "wait", until }, label: `${legWords(week, { kind: "wait", until })}.` });
  return [
    ...(up ? [wait("dusk")] : []), ...(!dark ? [wait("dark")] : [wait("light")]), ...(moonAt(week, at) || (!dark && moonAt(week, at + 3)) ? [wait("moon")] : []), ...(b && SITES[b]?.tide !== "ledge" && !tideGoes(week, station as DistrictId, b, at) ? [wait("tide")] : []),
    ...(station === "offing" && !week.hours!.here ? [] : [{ leg: { kind: "sail" as const, to: "offing" as const }, label: "Stand out to the offing." }]), { leg: { kind: "home" as const }, label: `${legWords(week, { kind: "home" })}.` },
  ];
}
/** Where she is, at the hour that it is. */
export function shipWords(week: Week): string {
  const h = week.hours!; if (!h.here) return week.station === "offing" ? "in the offing" : `off ${stationName(week.station)}, out of sight of the land`;
  if (week.gorey && h.at === 8) return "on her way from Gorey, to the south of Jersey";
  const to = h.legs.find((l) => l.kind === "sail" || l.kind === "home"); return to ? `on her way to ${to.kind === "sail" ? stationName(to.to) : "the cove"}` : "at sea, out of sight of the land";
}
