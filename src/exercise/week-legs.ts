/**
 * The plan that he lays off on the chart of the bay (docs/design/the-weeks-plan-as-built.md; T290, WP2): one leg after another, each reckoned from where and when the one before it ends, and what of it does not fit, and why. Every passage
 * is by the wind that blows now, for nobody knows tomorrow's. The rule alone: what is told of it is in week-plan-words.ts, and it is carried out in week-carry.ts.
 */
import type { LatLon } from "../core/geo.ts";
import { floatsIn, waterAt } from "./cutting-out.ts";
import { shortOfHands } from "./royalists.ts";
import { JETTY_BATTERY, jettyAt, SPEAK } from "./week-jetty.ts";
import { beatenAt, lastBack, RESTED } from "./week-reckless.ts";
import { afloatIn, ashore, landsBy, LOOKED, SITES, type Known, type Landing } from "./storming.ts";
import { COVE_DISTRICT } from "./week-attention.ts";
import { districtOf, passageFrom, stationAt, type DistrictId, type Passage, type Station } from "./week-bay.ts";
import { dayOf, daylight, eightOn, endOf, highOn, lightAt, moonAt, nightOn, waited, type Leg, type Light, type Until } from "./week-hours.ts";
import { NO_LANDING_FORCE, type Choice, type DayLog, type DayWeather, type Week } from "./week.ts";

/** The boats, from the ship to the shore, and the same back; and how long the work ashore is taken to be at Erquy, whose raid is played and has no ground in storming.ts (ESTIMATES). */
export const PULL = 0.5;
/** What the boats lose in the dark in finding a beach that nobody in them has seen by day, whoever is to lead them when they are on shore (an ESTIMATE; WP4). */
const SEARCH = 0.5;
/** From the ship to the beach. */
export const pullIn = (unseen: boolean): number => PULL + (unseen ? SEARCH : 0);
const ASHORE_AT_ERQUY = 2.4;
/** How long a look at the landing takes, from well out and from close in; a look into a harbour; and to stand in, be seen, and haul off (ESTIMATES). */
const LOOK = { far: 0.5, near: 1.5 }, HARBOUR = 1.5;
export const SHOW = 2;
/** The boats sent in for a vessel, from the time that they are lowered to the time that they are back: from a mile off, and from three (ESTIMATES, by cutting-words.ts). */
const BOATS = { near: 1.5, far: 3 };

/** From the first boat's leaving the ship to the last one's coming back, by the short way up from the beach or the long one. */
export const landingTakes = (battery: string, beach: Landing = "far", unseen = false): number => pullIn(unseen) + PULL + (SITES[battery] ? ashore({ site: SITES[battery] }, beach) : ASHORE_AT_ERQUY);
const upToHalf = (h: number): number => Math.ceil(h * 2 - 0.01) / 2;
/** What the first lieutenant would allow for it: the long way, and a little over. */
export const advised = (leg: Extract<Leg, { kind: "land" | "boats" }>, unseen = false): number => (leg.kind === "land" ? upToHalf(landingTakes(leg.battery, "far", unseen)) : BOATS.far);

/** Everything that may be wrong with a leg, or that should be known of it. */
export type Why = "daylight" | "dusk" | "light-back" | "too-dark" | "sea" | "hands" | "spent" | "again" | "down" | "no-water" | "boats-dry" | "sand" | "moon" | "late-home" | "late-there" | "past" | "unseen" | "jetty" | "jetty-dry" | "jetty-soon" | "on-sand";
/** Those for which a thing is not to be done, or is not to be done then; the others he is told of. */
const WRONG: readonly Why[] = ["daylight", "too-dark", "sea", "hands", "spent", "again", "down", "no-water", "late-home"];
export const isWrong = (w: Why): boolean => WRONG.includes(w);

export interface Reckoned {
  leg: Leg;
  from: number; to: number;
  /** Where she lies when it is done. */
  station: Station;
  passage?: Passage;
  light: Light;
  /** The passage is made on a later day than this one, and is reckoned by a wind that may have changed. */
  guessed?: true;
  why: Why[];
}
/** The way home from the end of all that is laid off: when she would be off the cove, and how many hours are over; fewer than none, if she would be late. */
export interface Home { from: number; hours: number; beating: boolean; arrives: number; spare: number }
export interface Plan { legs: Reckoned[]; home: Home; /** Where and when the last leg ends. */ ends: { at: number; station: Station } }

const windNow = (week: Week): DayWeather => week.weather[Math.min(week.day, week.weather.length) - 1]!;
/** Where she is now. */
export const whereNow = (week: Week): LatLon => week.hours!.here ?? stationAt(week.station);

/** The water at a landing place at an hour of the week; undefined, where nothing is known of it. */
function water(week: Week, battery: string, t: number) { const s = SITES[battery]; return s && waterAt(highOn(week, dayOf(t)), t, afloatIn(s.tide)); }
/** From the time that the boats are sent in for a vessel until they are alongside of her (nightFor, week-day.ts). */
const ALONGSIDE = 1;
/** Whether a vessel that the boats are sent in for would be on the sand when they came to her, where the harbour dries: the master has it from the chart. */
function onSand(week: Week, leg: Extract<Leg, { kind: "boats" }>, t: number): boolean { const h = week.temptations.find((x) => x.id === leg.temptation)?.harbour, at = t + ALONGSIDE; return !!h && waterAt(highOn(week, dayOf(at)), at, floatsIn(h)) === "aground"; }
/** Whether the boats will be afloat for them when they come away, and will not be left by the tide; it may be dry when they land, for then they walk in over the sand, and the boats lie off and come in with the tide. And at Bréhat, where it runs like a mill-race, whether they come away as it turns. */
export function tideServes(week: Week, battery: string, t: number, takes: number, unseen = false): boolean {
  const off = water(week, battery, t + takes - PULL); if (!off) return true;
  return SITES[battery]!.tide === "race" ? off === "slack" : off !== "aground" && off !== "ebb";
}
/** The hour, to the quarter, from which there is water for a boat again at a landing place that is dry. */
export function floatsAt(week: Week, battery: string, t: number): number { let at = Math.ceil(t * 4) / 4; while (water(week, battery, at) === "aground") at += 0.25; return at; }
/** The battery of a place that is standing, if there is one. */
export const batteryAt = (week: Week, d: DistrictId): string | undefined => districtOf(d).batteries.find((b) => week.targets[b] === "standing");
/** The next hour, to the quarter, at which the tide serves at a place. */
function tideAt(week: Week, station: Station, from: number): number {
  const b = station === "offing" ? undefined : batteryAt(week, station); if (!b) return from;
  for (let t = from; t < from + 13; t += 0.25) if (tideGoes(week, station as DistrictId, b, t)) return t;
  return from;
}
/** The same, at a place whose landing has been looked at or has not. */
export function tideGoes(week: Week, d: DistrictId, battery: string, t: number): boolean { const unseen = isUnseen(week, d, t); return tideServes(week, battery, t, landingTakes(battery, "far", unseen), unseen); }
/** When a wait is over. */
export const waitEnds = (week: Week, until: Until, from: number, station: Station): number =>
  until === "tide" ? tideAt(week, station, from) : until === "light" ? lightFrom(week, from) : waited(week, until, from);
function lightFrom(week: Week, from: number): number {
  if (daylight(week, from) > 0.5) return from;
  const { dawn } = nightOn(week, dayOf(from)); return dawn >= from ? dawn : nightOn(week, dayOf(from) + 1).dawn;
}

/** The better of two sights of a place. */
const better = (a: Known | undefined, b: Known | undefined): Known | undefined => (a === "near" || b === "near" ? "near" : (a ?? b));
/**
 * What our own people have seen of the landing at a place by daylight; undefined, if nothing. Those who have been ashore there know it, and so does the captain at Erquy, where he landed in March; and from the mouth of a harbour as much is seen
 * of the shore beside it as from well out.
 */
export const landingSeen = (week: Week, d: DistrictId): Known | undefined => week.log.reduce<Known | undefined>((k, { choice: c, outcome, led, raid }) => !("district" in c) || c.district !== d ? k
  : better(k, c.kind === "beach" && outcome === "looked" ? c.from : c.kind === "raid" && (led || raid) && raid?.went !== "turned" ? "near" : c.kind === "look" && outcome === "looked" ? "far" : undefined), d === COVE_DISTRICT ? "near" : undefined);
/** Whether a landing at an hour would be at a beach that nobody has seen; by daylight they see it as they come. */
export const isUnseen = (week: Week, d: DistrictId, t: number, seen = landingSeen(week, d)): boolean => !seen && daylight(week, t + PULL) < 0.5;

/** What is to be said of a thing that is done at a place, begun at an hour; `back`, when the last party or boats before it were aboard again. */
function notes(week: Week, leg: Leg, from: number, to: number, back: number, unseen: boolean): Why[] {
  if (leg.kind === "look" || leg.kind === "harbour" || leg.kind === "show") return daylight(week, from) < 0.5 ? ["too-dark"] : [];
  // One man and a boat's crew: he is to walk among houses, and must be there and back in the dark; and no boat can land him in too much sea.
  if (leg.kind === "speak") { const lands = from + PULL, on = daylight(week, lands), off = daylight(week, to - PULL); return [...(on >= 1 ? (["daylight"] as const) : on > 0 ? (["dusk"] as const) : off > 0.3 ? (["light-back"] as const) : []), ...(windNow(week).force >= NO_LANDING_FORCE && dayOf(from) <= dayOf(week.hours!.at) ? (["sea"] as const) : [])]; }
  if (leg.kind !== "land" && leg.kind !== "boats") return [];
  const out: Why[] = [], pull = pullIn(unseen), on = daylight(week, from + pull), off = daylight(week, to - PULL), force = windNow(week).force;
  if (leg.kind === "land" && week.targets[leg.battery] !== "standing") out.push("down");
  if (leg.kind === "land" && shortOfHands(week)) out.push("hands");
  if (from < back + RESTED - 0.01) out.push("spent");
  if (leg.kind === "land" && beatenAt(week, leg.battery)) out.push("again");
  // Nobody knows tomorrow's sea.
  if (force >= NO_LANDING_FORCE && dayOf(from) <= dayOf(week.hours!.at)) out.push("sea");
  if (on >= 1) out.push("daylight"); else if (on > 0) out.push("dusk");
  if (on < 1 && off > 0.3) out.push("light-back");
  if (!on && moonAt(week, from + pull)) out.push("moon");
  if (unseen) out.push("unseen");
  if (leg.kind === "land") { const at = water(week, leg.battery, from + pull), off = water(week, leg.battery, to - PULL); if (at === "aground") out.push(off === "aground" ? "no-water" : "sand"); else if (off === "aground") out.push("boats-dry"); }
  if (leg.kind === "boats" && onSand(week, leg, from)) out.push("on-sand");
  // The jetty, once it has been arranged for: whether he may land there at that hour. In too much sea for a boat there is nothing to be said of it.
  if (leg.kind === "land" && !out.includes("sea") && leg.battery === JETTY_BATTERY) { const j = jettyAt(week, from + pull); if (j) out.push(j === "serves" ? "jetty" : j === "dry" ? "jetty-dry" : "jetty-soon"); }
  return out;
}

/** The whole of the plan, reckoned from this hour and this wind. */
export function reckon(week: Week, legs: readonly Leg[] = week.hours!.legs): Plan {
  const wind = windNow(week), end = endOf(week), tomorrow = eightOn(dayOf(week.hours!.at) + 1), out: Reckoned[] = [];
  let at = week.hours!.at, spot = whereNow(week), station: Station = week.station, late = false, away = lastBack(week); const seen = new Map<DistrictId, Known | undefined>();
  for (const leg of legs) {
    const from = at, why: Why[] = [], d = placeOf(leg), blind = leg.kind === "land" && isUnseen(week, leg.district, from, seen.get(leg.district) ?? landingSeen(week, leg.district)); let to = at, p: Passage | undefined, lies = station;
    switch (leg.kind) {
      case "sail": case "home": {
        lies = leg.kind === "home" ? COVE_DISTRICT : leg.to;
        const there = stationAt(lies); p = spot === there ? { nm: 0, course: 0, hours: 0, beating: false } : passageFrom(spot, there, wind); to = from + p.hours;
        if (leg.kind === "sail" && leg.by !== undefined) { if (to > leg.by + 0.25) why.push("late-there"); to = Math.max(to, leg.by); }
        break;
      }
      case "wait": to = waitEnds(week, leg.until, from, station); if (typeof leg.until === "object" && leg.until.at < from - 0.01) why.push("past"); break;
      case "look": to = from + LOOK[leg.from]; break;
      case "harbour": to = from + HARBOUR; break;
      case "show": to = from + SHOW; break;
      case "speak": to = from + SPEAK; break;
      case "land": case "boats": to = from + (leg.allow ?? advised(leg, blind)); break;
    }
    why.push(...notes(week, leg, from, to, away, blind)); if (d && (leg.kind === "look" || leg.kind === "harbour") && !why.includes("too-dark")) seen.set(d, better(seen.get(d), leg.kind === "look" ? leg.from : "far")); if (leg.kind === "land") seen.set(leg.district, "near"); if (leg.kind === "land" || leg.kind === "boats") away = to;
    const back = passageFrom(stationAt(lies), stationAt(COVE_DISTRICT), wind).hours || 0;
    if (!late && to + (lies === COVE_DISTRICT ? 0 : back) > end) { late = true; why.push("late-home"); }
    out.push({ leg, from, to, station: lies, light: lightAt(week, from), ...(p ? { passage: p } : {}), ...(p?.hours && to > tomorrow ? { guessed: true as const } : {}), why });
    at = to; station = lies; if (p) spot = stationAt(lies);
  }
  const p = station === COVE_DISTRICT && spot === stationAt(COVE_DISTRICT) ? null : passageFrom(spot, stationAt(COVE_DISTRICT), wind), hours = p?.hours ?? 0;
  return { legs: out, home: { from: at, hours, beating: !!p?.beating, arrives: at + hours, spare: end - at - hours }, ends: { at, station } };
}

/** The place at which a leg is done; none for a wait, or for the way home. */
export const placeOf = (leg: Leg): DistrictId | undefined => ("district" in leg ? leg.district : undefined);
/** A leg laid off after all the others: the passage to its place before it, if she would not be lying there. Nothing comes after the way home, and so that is rubbed out first. */
export function lay(week: Week, leg: Leg): void {
  const h = week.hours!; h.legs = h.legs.filter((l) => l.kind !== "home");
  const { station } = reckon(week).ends, at = placeOf(leg), here = !h.here || h.legs.some((l) => l.kind === "sail");
  if (at && (station !== at || !here)) h.legs.push({ kind: "sail", to: at });
  h.legs.push(leg);
}
/** A leg rubbed out, and with a passage all that was to be done at the end of it. What comes after is as it was. */
export function rub(week: Week, i: number): void {
  const { legs } = week.hours!; if (legs[i]?.kind !== "sail") { legs.splice(i, 1); return; }
  let n = 1; while (legs[i + n] && legs[i + n]!.kind !== "sail" && legs[i + n]!.kind !== "home") n++;
  legs.splice(i, n);
  // What went before it may have lain at the same place as what comes after: she is not sent twice to where she lies.
  const next = legs[i]; if (next?.kind === "sail" && next.by === undefined && !week.hours!.here && reckon(week, legs.slice(0, i)).ends.station === next.to) legs.splice(i, 1);
}

/** A thing that the officers have proposed or he has settled with them, as a leg; undefined for what is none. */
function legFor(c: Choice): Leg | undefined {
  switch (c.kind) {
    case "offing": return { kind: "sail", to: "offing" }; case "show": return { kind: "show", district: c.district }; case "look": return { kind: "harbour", district: c.district, harbour: c.harbour }; case "beach": return { kind: "look", district: c.district, from: c.from };
    case "raid": return { kind: "land", district: c.district, battery: c.battery }; case "take": return { kind: "boats", district: c.district, temptation: c.temptation }; case "speak": return { ...c }; default: return undefined;
  }
}
/** The hour at which the officers would have a party go, or the boats: rested, and late, when people are asleep, and yet to be off again before the first light; and an hour or two before that, if the tide or the moon is better then. A vessel that lies where it dries is gone for while she floats, at whatever hour of the night that is. Undefined, to go at once. */
function lateHour(week: Week, leg: Extract<Leg, { kind: "land" | "boats" }>, now: number): Until | undefined {
  const from = Math.max(now, RESTED + Math.max(lastBack(week), ...reckon(week).legs.filter((r) => r.leg.kind === "land" || r.leg.kind === "boats").map((r) => r.to)));
  // What is laid off before it may be a look at the place.
  const unseen = leg.kind === "land" && !landingSeen(week, leg.district) && !reckon(week).legs.some((r) => (r.leg.kind === "look" || r.leg.kind === "harbour") && r.leg.district === leg.district && !r.why.includes("too-dark"));
  const takes = advised(leg, unseen), night = [dayOf(from), dayOf(from) + 1].map((d) => nightOn(week, d)).find((n) => n.first - takes > from); if (!night) return undefined;
  const latest = Math.floor((night.first - takes) * 2) / 2, earliest = Math.max(from, night.dark); let best = latest, worth = -Infinity;
  for (let t = latest; t >= earliest && (leg.kind === "boats" || t > latest - 5); t -= 0.5) { const v = (leg.kind === "boats" ? (onSand(week, leg, t) ? -100 : 0) : tideServes(week, leg.battery, t, takes, unseen) ? 0 : water(week, leg.battery, t + pullIn(unseen)) === "aground" ? -8 : -4) - (moonAt(week, t + PULL) ? 1.5 : 0) - (latest - t) / 2; if (v > worth) { worth = v; best = t; } }
  return best > now + 0.25 ? { at: best } : undefined;
}
/** One thing after another laid off at the end of the plan, each at an hour that suits it: the late hours of the night for a party or the boats, and daylight for what is to see or be seen. */
export function layAims(week: Week, aims: readonly Choice[]): void {
  for (const leg of aims.map(legFor)) {
    if (!leg) continue; const d = placeOf(leg); if (!d) { lay(week, leg); continue; }
    if (reckon(week).ends.station !== d || week.hours!.here) lay(week, { kind: "sail", to: d });
    const { at } = reckon(week).ends, dark = leg.kind === "land" || leg.kind === "boats";
    if (leg.kind === "speak") { if (daylight(week, at) > 0) lay(week, { kind: "wait", until: "dark" }); lay(week, leg); continue; }
    const until: Until | undefined = dark ? lateHour(week, leg as Extract<Leg, { kind: "land" | "boats" }>, at) : daylight(week, at) < 0.5 ? "light" : undefined; if (until) lay(week, { kind: "wait", until });
    lay(week, leg);
  }
}

/** The deed of a leg, as the week keeps it; undefined for one that is only time. */
export function deedOf(leg: Leg): Choice | undefined {
  switch (leg.kind) {
    case "look": return { kind: "beach", district: leg.district, from: leg.from };
    case "harbour": return { kind: "look", district: leg.district, harbour: leg.harbour };
    case "show": return { kind: "show", district: leg.district };
    case "land": return { kind: "raid", district: leg.district, battery: leg.battery };
    case "boats": return { kind: "take", district: leg.district, temptation: leg.temptation };
    case "speak": return { ...leg };
    default: return undefined;
  }
}
/** The hours that a party is gone which never finds the place: it walks till it comes back to its own boats. */
const ASTRAY = 4;
/** How long a deed took, by what was done; one that came to nothing, for the sea or for a ship lying there, no longer than it took to look at it. */
export function deedTook(c: Choice, done: Pick<DayLog, "raid" | "night" | "outcome" | "how">, unseen = false): number {
  if (done.outcome === "repaired") return 24;
  switch (c.kind) {
    case "beach": return LOOK[c.from];
    case "look": return HARBOUR;
    case "show": return SHOW;
    case "speak": return done.outcome === "avoided" ? 1 : SPEAK;
    case "raid": return done.raid?.went === "turned" ? pullIn(unseen) + LOOKED + PULL : done.outcome === "avoided" || (done.outcome === "withdrawn" && !done.raid) ? 1 : done.raid?.went === "lost" ? pullIn(unseen) + PULL + ASTRAY : landingTakes(c.battery, done.raid && landsBy(done.raid.plan), unseen) + (done.raid?.plan.look ? LOOKED : 0);
    case "take": return done.night ? BOATS[done.night.plan.pull] : 1;
    default: return 0;
  }
}
/** What of a plan is wrong, as one line for each fault, so that one reckoning may be held against another. */
export const faults = (p: Plan): string[] => p.legs.flatMap((r, i) => r.why.filter(isWrong).map((w) => `${i} ${w}`)).concat(p.home.spare < 0 ? ["home"] : []);
