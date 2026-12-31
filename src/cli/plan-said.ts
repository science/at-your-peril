/**
 * What is typed at the plan on the chart (docs/design/the-weeks-plan-as-built.md; T290, WP3): a leg laid off ("sail to Bréhat", "wait till dark", "land for three hours", "raid Saint-Quay at midnight"), rubbed out, or altered; or the
 * word to carry it out. As with the week's other choices it is the game's control and no order at sea, and does not go through the order parser. The page sends back the same words.
 */
import type { WeekChart } from "../exercise/week-chart.ts";
import { districtOf, type DistrictId } from "../exercise/week-bay.ts";
import { JETTY_BATTERY, JETTY_DISTRICT, maySpeak } from "../exercise/week-jetty.ts";
import { batteryAt, reckon, type Plan } from "../exercise/week-legs.ts";
import type { Leg, Until } from "../exercise/week-hours.ts";
import { offersAnywhere, offersAt, weekday } from "../exercise/week-plan-words.ts";
import type { Choice, Week } from "../exercise/week.ts";
import { placeIn, plain, readWeek } from "./week-said.ts";

export type Order =
  /** Laid off at the end of the plan, or before the leg of that number. */
  | { do: "lay"; legs: Leg[]; before?: number }
  | { do: "rub"; n: number | "last" | "all" }
  /** So many hours allowed for a landing, or for the boats; the last one, if no number is given. */
  | { do: "allow"; hours: number; n?: number }
  /** A wait, or the arrival of a passage, put to another hour. */
  | { do: "till"; n: number; at: number }
  | { do: "go" } | { do: "plan" } | { do: "place"; id: DistrictId } | { do: "told"; words: string };

const NUMBERS = ["nought", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const COUNT = `(?:\\d+|${NUMBERS.join("|")}|a|an|half)`, num = (s: string): number => (/^\d/.test(s) ? Number(s) : s === "half" ? 0.5 : Math.max(1, NUMBERS.indexOf(s)));

/** So many hours: "3 hours", "three hours and a half", "2½ hours", "half an hour". Undefined, if none are named. */
export function hoursIn(said: string): number | undefined {
  const s = said.toLowerCase().replace(/½|\.5\b/g, " and a half"), m = new RegExp(`\\b(${COUNT})( and a half)?(?: an)? hours?( and a half)?\\b`).exec(s); if (!m) return undefined;
  return num(m[1]!) + (m[2] || m[3] ? 0.5 : 0);
}

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
/** An hour that is named, as the next one after `from`: "nine in the evening", "9 pm", "half past seven", "21:30", "midnight", "four in the morning on Friday". With no word of which half of the day, the next time that the clock says it. */
export function hourIn(week: Week, said: string, from: number): number | undefined {
  const s = said.toLowerCase().replace(/[’']/g, "").replace(/\bp\.\s?m\b\.?/g, "pm").replace(/\ba\.\s?m\b\.?/g, "am");
  let at: number | undefined, half: "am" | "pm" | "either" = "either";
  if (/\bmidnight\b/.test(s)) { at = 0; half = "am"; } else if (/\bnoon\b/.test(s)) { at = 12; half = "am"; } else {
    const m = new RegExp(`\\b(half past |quarter past |a quarter past |quarter to |a quarter to )?(\\d{1,2}|${NUMBERS.slice(1).join("|")})(?:[:.](\\d\\d))?\\s?(am|pm)?\\b`).exec(s); if (!m) return undefined;
    let h = num(m[2]!) + Number(m[3] ?? 0) / 60; if (h >= 24) return undefined;
    const part = m[1] ?? ""; h += part.startsWith("half") ? 0.5 : / past|^quarter past/.test(part) ? 0.25 : part ? -0.25 : 0;
    half = m[4] === "pm" || /\b(evening|afternoon|night)\b/.test(s) ? "pm" : m[4] === "am" || /\bmorning\b/.test(s) ? "am" : h > 12.99 || (m[2]!.length === 2 && m[2]!.startsWith("0")) ? "am" : "either";
    // Twelve at night is midnight; and one at night comes after it.
    if (half === "pm" && /\bnight\b/.test(s) && (h < 5 || h >= 12)) half = "am"; if (h >= 12 && h < 13 && half !== "either") h -= 12;
    at = h + (half === "pm" ? 12 : 0);
  }
  const step = half === "either" ? 12 : 24, day = DAYS.find((d) => s.includes(d)) ?? (/\btomorrow\b/.test(s) ? weekday(week, week.hours!.at + 24).toLowerCase() : undefined);
  let t = Math.floor(from / 24) * 24 + (at % step); while (t < from - 0.01) t += step;
  if (day) for (let i = 0; i < 14 && weekday(week, t).toLowerCase() !== day; i++) t += step;
  return t;
}

/** What a wait is for, however it is said. */
function untilIn(week: Week, said: string, from: number): Until | undefined {
  const s = plain(said);
  if (/\bmoon\b/.test(s)) return "moon"; if (/\b(tide|water|flood|ebb|slack)\b/.test(s)) return "tide";
  const at = hourIn(week, said, from); if (at !== undefined) return { at };
  if (/\b(daylight|day|light|dawn|daybreak|sunrise|morning)\b/.test(s) && !/\blight (goes|is going|has gone|is gone|fails|s gone)\b/.test(s)) return "light";
  if (/\b(dusk|sunset|sundown|evening|twilight|light)\b/.test(s)) return "dusk";
  return /\b(dark|night|nightfall)\b/.test(s) ? "dark" : undefined;
}

/** A thing chosen from the chart, as a leg. */
function legOf(week: Week, c: Choice, d: DistrictId | undefined): Leg | null {
  switch (c.kind) {
    case "offing": return { kind: "sail", to: "offing" }; case "show": return { kind: "show", district: c.district }; case "look": return { kind: "harbour", district: c.district, harbour: c.harbour };
    case "raid": return { kind: "land", district: c.district, battery: c.battery }; case "beach": return { kind: "look", district: c.district, from: c.from };
    case "take": return week.temptations.find((t) => t.id === c.temptation)?.kind === "convoy" ? null : { kind: "boats", district: c.district, temptation: c.temptation };
    default: return d ? { kind: "sail", to: d } : null;
  }
}
const CONVOY = "Master: There's a corvette with that convoy, sir, and the orders are that we're to leave her alone.";

export function readPlan(week: Week, chart: WeekChart, said: string, plan: Plan = reckon(week)): Order | null {
  const raw = said.trim().replace(/[.!]+$/, ""), line = plain(raw), { at, station } = plan.ends; if (!line) return null;
  // Exactly as it is offered.
  const offered = [...chart.places.flatMap((p) => [...offersAt(week, p.id, plan), ...(station === p.id ? [] : [{ leg: { kind: "sail" as const, to: p.id }, label: `Sail to ${p.name}.` }])]), ...offersAnywhere(week, plan)].find((o) => plain(o.label) === line);
  if (offered) return { do: "lay", legs: [offered.leg] };
  if (/^(go|go on|carry on|carry (it|this|plan) out|carry out( (it|this|plan))?|begin|proceed|make it so|start|yes|aye|make sail|as laid off)$/.test(line)) return { do: "go" };
  if (/^(plan|show plan|read plan|legs)$/.test(line)) return { do: "plan" };
  if (/^(rub|strike|erase|remove|cancel|undo|scratch|delete)\b/.test(line)) {
    if (/\b(all|everything|whole|plan)\b/.test(line)) return { do: "rub", n: "all" };
    const m = new RegExp(`\\b(\\d+|${NUMBERS.slice(1).join("|")})\\b`).exec(line); return { do: "rub", n: m ? num(m[1]!) : "last" };
  }
  const allow = /^(?:allow|give)\b(.*?)(?:\b(?:for|to) (?:leg |number )?(\d+))?$/i.exec(raw);
  if (allow) { const hours = hoursIn(allow[1]!) ?? (/^\s*[\d.]+/.test(allow[1]!) ? parseFloat(allow[1]!) : undefined); return hours === undefined ? { do: "told", words: "(Allow how many hours? allow 3 hours, or allow 3 hours for 4, for the fourth leg.)" } : { do: "allow", hours, ...(allow[2] ? { n: Number(allow[2]) } : {}) }; }
  const till = /^(?:leg |number )?(\d+)\s+(?:till|until|by|at)\s+(.+)$/i.exec(raw), of = till && plan.legs[Number(till[1]) - 1];
  if (till && of) { const t = hourIn(week, till[2]!, of.from); if (t !== undefined) return { do: "till", n: Number(till[1]), at: t }; }
  // Before another leg.
  const ahead = /^(.*?)\s*\bbefore (?:leg |number )?(\d+)$/i.exec(raw), words = ahead ? ahead[1]! : raw, before = ahead ? { before: Number(ahead[2]) } : {}, from = ahead ? (plan.legs[Number(ahead[2]) - 1]?.from ?? at) : at, W = plain(words);
  if (/^(stand off|wait|lie to|lie off|heave to|hold off|stay)\b/.test(W) && !/\boffing\b/.test(W)) {
    const long = hoursIn(words), until = long !== undefined && !/\b(until|till|to)\b/.test(W) ? { at: from + long } : untilIn(week, words, from); return until === undefined ? { do: "told", words: "(Wait until when? till dark, till the light goes, till daylight, till the moon is down, till the tide serves, or till an hour: wait till 9 pm.)" } : { do: "lay", legs: [{ kind: "wait", until }], ...before };
  }
  const p = placeIn(chart, W);
  // A man put ashore to speak with the fisherman of the jetty, once it has been spoken of.
  if (week.jetty && /\b(fisherm[ae]n|jetty|portrieux)\b/.test(W) && /^(speak|talk|send|put|pay|offer|bribe|give)\b/.test(W)) {
    if (!maySpeak(week)) return { do: "told", words: week.jetty.paid ? "(The man who keeps the jetty has been spoken to already.)" : "(There is nothing to speak to him about now.)" };
    const louis = /\b(25|twenty five)\b/.test(W) ? 25 : /\b(5|five)\b/.test(W) ? 5 : undefined; return louis === undefined ? { do: "told", words: "(With how much money, five louis or twenty-five?)" } : { do: "lay", legs: [{ kind: "speak", district: "saint-quay", louis }], ...before };
  }
  // A landing at the jetty is a landing at Saint-Quay: which of the places they go in at is settled on the night.
  if (week.jetty && /\b(jetty|portrieux)\b/.test(W) && /^(use|land|go in|raid|attack|storm|put|send)\b/.test(W)) {
    if (maySpeak(week)) return { do: "told", words: "(Nobody has spoken to the man who keeps it. Put a man ashore at Le Portrieux with money for him first, and it may be used from the night after.)" };
    if (week.hours!.legs.some((l) => l.kind === "land" && l.district === JETTY_DISTRICT)) return { do: "told", words: "(The landing at Saint-Quay is laid off already. Whether it is to be at the jetty is settled with your officers when the boats are alongside.)" };
    if (week.targets[JETTY_BATTERY] === "standing") return { do: "lay", legs: [{ kind: "land", district: JETTY_DISTRICT, battery: JETTY_BATTERY }], ...before };
  }
  if (/^show (her|the ship|the pelican|ourselves|us)$/.test(W)) return station === "offing" ? { do: "told", words: "(Show her off which place?)" } : { do: "lay", legs: [{ kind: "show", district: station }], ...before };
  if (/^(home|(go|sail|stand|come|get|return|back|make) .*\b(home|cove)|back to cove|return)$/.test(W)) return { do: "lay", legs: [{ kind: "home" }] };
  if (/\blandings?\b|\bbeach(es)?\b|\bshore\b/.test(W) && /^(look|see|view|examine|inspect|reconnoitre|scout|spy|study)\b/.test(W)) {
    const d = p?.id ?? (station === "offing" ? undefined : station); if (!d) return { do: "told", words: "(The landing at which place?)" };
    if (!batteryAt(week, d)) return { do: "told", words: `(There is nothing at ${districtOf(d).name} to land for.)` };
    return { do: "lay", legs: [{ kind: "look", district: d, from: /\b(close|near|in close|half mile)\b/.test(W) ? "near" : "far" }], ...before };
  }
  // The hours that he allows and the hour that he names are taken out of it before what is to be done is read.
  const long = hoursIn(words), time = /\b(?:at|by|for|after|before) (?:about )?((?:half past|a quarter past|quarter past|a quarter to|quarter to|midnight|noon|\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b(?!\s*(?:and a half )?hours?).*)$/i.exec(words), night = /\b(after dark|in the dark|by night|at night|tonight|when it is dark|when it's dark)\b/i.test(words) && !time;
  const thing = (time ? words.slice(0, time.index) : words).replace(new RegExp(`\\s*,?\\s*\\b(?:and )?(?:for|allow(?:ing)?) (?:about )?${COUNT}(?:½|\\.5)?(?: and a half)?(?: an)? hours?(?: and a half)?.*$`, "i"), "").trim();
  if (/^(sail|stand|make|go|steer|beat|run|bear up|proceed|head|shape course|set course)\b.*\b(to|for|over to|in to|off)\b/.test(plain(thing)) && p && !/^(go in|go after|stand in)\b/.test(plain(thing))) {
    const d = p.id, arrives = time && hourIn(week, time[1]!, reckon(week, [...week.hours!.legs, { kind: "sail", to: d }]).ends.at - 0.25); return { do: "lay", legs: [station === d && arrives && (!week.hours!.here || plan.legs.length) ? { kind: "wait", until: { at: arrives } } : { kind: "sail", to: d, ...(arrives ? { by: arrives } : {}) }] };
  }
  let leg: Leg | null = null;
  if (/^(land|put (them|party) ashore|send (them|party) (in|ashore))\b/.test(plain(thing)) && !p) {
    const b = station === "offing" ? undefined : batteryAt(week, station); if (!b) return { do: "told", words: "(Land them where? Sail to a place first, or name it: land at Bréhat.)" };
    leg = { kind: "land", district: station as DistrictId, battery: b };
  } else {
    const read = readWeek(chart, thing || words, week); if (!read) return null;
    if ("told" in read) return { do: "told", words: read.told };
    if ("place" in read) return read.why ? { do: "told", words: read.why } : { do: "place", id: read.place.id };
    leg = legOf(week, read.thing.choice, undefined); if (!leg) return { do: "told", words: CONVOY };
  }
  if (leg.kind !== "land" && leg.kind !== "boats") return { do: "lay", legs: [leg], ...before };
  if (long !== undefined) leg.allow = long;
  if (!time && !night) return { do: "lay", legs: [leg], ...before };
  const to: Leg[] = station === leg.district && (!week.hours!.here || plan.legs.length) ? [] : [{ kind: "sail", to: leg.district }], there = reckon(week, [...week.hours!.legs, ...to]).ends.at;
  return { do: "lay", legs: [...to, { kind: "wait", until: time ? { at: hourIn(week, time[1]!, there)! } : "dark" }, leg] };
}
