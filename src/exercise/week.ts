/**
 * The week (docs/design/the-week.md, models 1 and 6; ticket T88): the six days between the landing and the pickup,
 * kept as plain data in the career while mission 2 is under way. This step holds the days, their dates and the
 * week's weather, drawn at its start by its own seed, where she lies, the hidden attention, the batteries' states,
 * her hurt and the log of the days (WK5); the alarm, the patrols and the temptations follow (WK6 to WK8).
 */
import type { KeptPassage } from "./kept-passages.ts";
import { Rng } from "../core/rng.ts";
import { DISTRICTS, outOfGorey, type DistrictId, type Station } from "./week-bay.ts";
import { restingAttention, WARNED_ATTENTION, type Attention } from "./week-attention.ts";
import type { PatrolKind } from "./week-patrols.ts";
import type { LostMen } from "./lost-men.ts";
import type { NightPlan, Went } from "./cutting-out.ts";
import type { RaidPlan, RaidWent } from "./storming.ts";
import type { Jetty, Louis } from "./week-jetty.ts";
import type { Royalists } from "./royalists.ts";
import type { Counsel, CouncilsHeld, Plan, Put } from "./council-plans.ts";
import type { Hours } from "./week-hours.ts";

/** The days of a week from the landing on the 29th: the morning after it to the morning before the pickup's night. */
export const WEEK_DAYS = 6;
/** The week's last morning, the 5th of December (T170): the pickup's first night is the 6th. */
const LAST_MORNING = { month: 11, day: 5 };

/**
 * The epoch of a day of the week (Greenwich ms at 08:00 local mean time at Erquy, ten minutes behind Greenwich): day 1
 * is the morning after the landing, `first` November 1796 (T170: the 29th or the 30th; older weeks the 30th).
 */
export function dayEpoch(day: number, first = 30): number {
  return Date.UTC(1796, 10, first - 1 + day, 8, 10);
}

/** How many days a week has (T170): from its first morning to the morning of the 5th of December. */
export function weekDays(week: Partial<Week>): number {
  const first = week.first ?? 30;
  return Math.round((Date.UTC(1796, LAST_MORNING.month, LAST_MORNING.day) - Date.UTC(1796, 10, first)) / 86_400_000) + 1;
}

/** A day's weather: the wind's direction (deg true, from) and force (Beaufort), and whether it is the week's blow. */
export interface DayWeather {
  from: number;
  force: number;
  blow?: true;
}

/** A morning's choice (model 9): lie in the offing, show her off a district, look into a harbour, raid a battery. */
export type Choice =
  | { kind: "offing" }
  /** A westerly blow's day ridden out at anchor in the cove under the land (J4). */
  | { kind: "anchorage" }
  | { kind: "show"; district: DistrictId }
  /** A place out of reach today, stood for through the day and the night out of sight of the land, to be off it at daylight (T227). */
  | { kind: "stand"; district: DistrictId }
  | { kind: "look"; district: DistrictId; harbour: string }
  /** The landing looked at, from well out or from close in: in a week that goes by hours alone (T290). */
  | { kind: "beach"; district: DistrictId; from: "far" | "near" }
  /** A man put ashore by night with so much money, to speak with the fisherman who keeps the jetty at Saint-Quay (week-jetty.ts): in a week that goes by hours alone. */
  | { kind: "speak"; district: DistrictId; louis: Louis }
  | { kind: "raid"; district: DistrictId; battery: string }
  | { kind: "take"; district: DistrictId; temptation: string };

/**
 * A temptation (model 7): a convoy of coasters under a corvette's guard, a privateer lugger at anchor, or a gun-boat
 * at her moorings under a battery; where she lies, the day the captain learned of her, and whether she is still there.
 */
export interface Temptation {
  id: string;
  kind: "convoy" | "privateer" | "gun-boat";
  district: DistrictId;
  harbour: string;
  known?: number;
  state: "there" | "taken";
}

/** Something the captain has learned (model 8): the day, the way it came, and its words. */
export interface Known {
  day: number;
  /** In a week that goes by hours: the hour at which it was learned. */
  at?: number;
  /** `pilot`: what Renouf had heard in Gorey (council-facts.ts). */
  how: "looked" | "fisherman" | "papers" | "pilot";
  text: string;
  /** The district the news is of, when it names one (T227: so the chart can put it there; older weeks have none). */
  about?: DistrictId;
  /** The harbour the pilot spoke of. */
  harbour?: string;
  /** It is not so. Kept so that nothing the captain is told costs him badly (the-council.md, Decided 1); never shown, nor hinted at. */
  false?: true;
}

/** How a day went, in a word: for the log and the week's report. */
export type Outcome = "quiet" | "seen" | "looked" | "destroyed" | "spiked" | "beaten-off" | "withdrawn" | "avoided" | "taken" | "failed"
  /** A man has been ashore, and has spoken with the fisherman (week-jetty.ts). */
  | "spoken"
  | "rode-it-out" | "dragged" | "lost-anchor" | "put-to-sea" | "stood"
  /** The day spent with the carpenter after she was holed on a rock at the landing (J7 1). */
  | "repaired"
  /** The wind blew onto the land on both the days of a choice (T260), and what was ordered was not done. */
  | "kept-off";

/** A day done: the choice, how it was done (left to the officers, or taken in hand), and what came of it. */
export interface DayLog {
  day: number;
  choice: Choice;
  how: "reported" | "in-hand";
  outcome: Outcome;
  words: string;
  /** A day on which he had nothing to choose, and nothing was done (T260): `words` are the narrator's, and not an officer's report. */
  between?: true;
  /** A raid that he played, by night: it is told as a night's work, and not an evening's. */
  dark?: true;
  /** A raid that came to nothing, but was seen or fought: the coast has heard of it (week-feint.ts). */
  woke?: true;
  /** In a week that goes by hours: the hour at which it was begun, and the hour at which it was over. */
  at?: number;
  until?: number;
  /** Who led the party of a raid left to chance (T233), told so that no one takes it for one he played; absent when no party was sent. */
  led?: "first-lieutenant" | "second-lieutenant" | "master's-mate";
  /** A vessel tried for with the boats: how it went, by what the captain settled, or, if he left it to them, by what they did (T227; older weeks have none). */
  night?: { went: Went; plan: NightPlan; settled?: true };
  /** A raid left to chance on any battery but Erquy's: how it went, and by what plan, his or the officers' own (T227; older weeks have none). */
  raid?: { went: RaidWent; plan: RaidPlan; settled?: true };
  /** How many turned out for her when she looked into a harbour: none, a guard, or a company (`GUARDS`, week-day.ts); by how awake the place truly was, so that a look is worth something. Absent on other days and in older weeks. */
  saw?: 0 | 1 | 2;
  /** He looked into a harbour for himself (T312), and did not make out what lies in it. */
  missed?: true;
  /** But for the masts of it over the land, and how she may be rigged; her hull was not seen. */
  masts?: string;
  /** They saw her from the shore, though she lay well out (T290). */
  noticed?: true;
  /** Who fell, on a day left to the officers on which anybody did (T214): the marines from the flagship apart from the seamen. Absent on a day in hand, and in older weeks. */
  lost?: LostMen;
  /** What was done with the dead of a raid, in a week that has royalists or is of three choices: brought off, and buried at sea the next morning; or left (royalists.ts). */
  dead?: "brought" | "left";
  /** What of the enemy's was met there, as the evening's report told it (T227; older weeks have none). */
  met?: { patrols?: PatrolKind[]; corvette?: true };
}

export interface Week {
  /** The week's own seed: its weather and every roll of a day left to the officers come from it. */
  seed: number;
  /** The day in hand, 1 to `weekDays` (one more on the morning the week ends). */
  day: number;
  /** The date in November 1796 of the first morning, the morning after the landing (T170); absent, the 30th. */
  first?: number;
  weather: DayWeather[];
  /** Where she lies this morning. */
  station: Station;
  /** The French attention by district, never shown (model 3). */
  attention: Attention;
  /** The batteries the week knows (T85's ids) and their state. */
  targets: Record<string, "standing" | "destroyed">;
  /**
   * Her officers lost or hurt in the week (J7 2): killed or taken, gone; wounded, on the surgeon's list until the
   * morning of the day `until`.
   */
  officers?: { role: string; name?: string; fate: "killed" | "taken" | "wounded"; until?: number }[];
  /** Her people hurt in the week: the wounded on the surgeon's list now, and the killed (and taken). */
  wounded: number;
  killed: number;
  log: DayLog[];
  /** The craft keeping each district this morning (model 5). */
  patrols: Record<DistrictId, PatrolKind[]>;
  /** The corvette out of Saint-Malo: the morning she is first at sea, and the district she searches. */
  corvette?: { from: number; searching: DistrictId };
  /** The frigate ordered round from Brest: the morning she is on the coast. */
  frigate?: { from: number };
  /** The week's temptations (model 7), what the captain has learned (model 8), and the prizes taken (temptations' ids). */
  temptations: Temptation[];
  known: Known[];
  prizes: string[];
  /** The officers' council (T227; council-plans.ts): what was settled for the week, every plan that was and how it came out, and what has been said there. Absent until one is held. */
  plan?: Plan;
  counsel?: Counsel[];
  council?: CouncilsHeld;
  /** In a week by hours: the fishermen's jetty at Saint-Quay, once somebody has spoken of it (week-jetty.ts; T290, WP7). */
  jetty?: Jetty;
  /** In a week by hours: what the officers put to him last, to be looked at on the chart (T290). */
  put?: Put;
  /** The royalist soldiers brought off the beach on the landing night (the-royalists.md, R3). Absent in a week that has none, in which nothing is changed by there being such a thing. */
  royalists?: Royalists;
  /** Every battery has been warned (R3): she was among the sands of the pilot's channel when the day broke, on them or afloat (`Channel.seen`, `src/orders/shut-in.ts`; the user, 2026-12-30), or `--alarmed`, in the week or a level played by itself. Shut in and got away in the dark, she was fired into there and then, and the week begins no worse for it. */
  alarmed?: true;
  /** So warned, she was afloat inside the bar, and not on the sand. */
  afloat?: true;
  /** The passages he has laid off in the book of charts behind the chart of the bay (the-chart-book.md). Nothing in the week reads them. */
  passages?: KeptPassage[];
  /** It is begun under way from Gorey, on the morning after the day at Jersey (docs/design/the-wounded-first.md). Absent in a week that is begun in the offing, as every older one is. */
  gorey?: true;
  /** He lay at Gorey till the last day, and there was no week off the coast at all. */
  lay?: true;
  /** The field-piece was fired into her on the landing night, and she got away (`Fired on`, service.ts). */
  shelled?: true;
  /** The first lieutenant has said that a raid at Erquy rouses the cove: once in the week, at the chart (week-flow.ts) or at the council. */
  coveTold?: true;
  /** The day of the raid for which they are sitting up along the coast, when he has been told that they are (week-feint.ts). */
  sittingTold?: number;
  /** It goes by three choices, each of two days (week-three.ts; T260), and `hand` is what has been ordered and is not done yet. Absent in an older week, which has a choice every morning. */
  three?: { hand?: Choice };
  /** It goes by hours, and by a plan laid off on the chart (T290; week-hours.ts): the hour, what is laid off, and what has been told. Such a week has `three` as well, for the rules that came with it, but none of its choices. Absent in every older week. */
  hours?: Hours;
  /** The last day by whose result those who advised it have been judged. */
  judged?: number;
}

/** The day by the calendar on which a thing was done or learned, for its date: a day of the week runs from eight in the morning to eight the next, and what was done at seven was done on that morning's date (a newcomer's play, 2026-12-30: seen at seven on Saturday, and "on Friday" at breakfast). */
export const dateOf = (l: { day: number; at?: number | undefined }): number => (l.at === undefined ? l.day : Math.floor(l.at / 24) + 1);
/** Today's. */
export const today = (week: Week): number => dateOf({ day: week.day, at: week.hours?.at });

/** Where each kind of temptation may lie, by harbour (place ids); a gun-boat lies under a battery. */
const TEMPTATION_PLACES: Readonly<Record<Temptation["kind"], readonly string[]>> = {
  convoy: ["le-legue", "erquy"], privateer: ["saint-quay", "brehat"], "gun-boat": ["saint-quay", "le-legue", "erquy", "brehat"],
};
/** Each kind is in the bay this often in a week (ESTIMATE). */
const TEMPTED = 0.7;

/** The week's temptations, drawn after its weather from the same dice: each kind by chance, in a harbour of its own. */
function drawTemptations(rng: Rng): Temptation[] {
  const out: Temptation[] = [];
  for (const kind of ["convoy", "privateer", "gun-boat"] as const) {
    if (!rng.chance(TEMPTED, `week: a ${kind}`)) continue;
    const free = TEMPTATION_PLACES[kind].filter((h) => !out.some((t) => t.harbour === h));
    const harbour = free[Math.floor(rng.next() * free.length)];
    if (!harbour) continue;
    const district = DISTRICTS.find((d) => d.harbours.includes(harbour))!.id;
    out.push({ id: kind, kind, district, harbour, state: "there" });
  }
  return out;
}

/** The season's wind in the mouth of the Channel in late November: from the west-south-west. */
export const MEAN_FROM = 247.5;
/** Two points: a day's ordinary shift. */
export const TWO_POINTS = 22.5;

/** Whether a wind from here blows onto this coast (the bay of Saint-Brieuc faces north): north-west to north-east. */
export function isLeeShore(from: number): boolean {
  const f = ((from % 360) + 360) % 360;
  return f >= 315 || f <= 45;
}

/** The wind in which no boat can land a party on this coast: a raid is not to be made in it (T233). */
export const NO_LANDING_FORCE = 6;

const norm = (d: number) => ((d % 360) + 360) % 360;
/** The westerly blow's middle: west; it comes from up to two points either side. */
const WESTERLY_BLOW = 270;
/** The westerly blow's own dice, apart from the week's: chosen so the week's demo seed (132) keeps its lee shore. */
const WESTERLY_DICE = 93;

/**
 * The week's weather (model 6): the first day near the season's wind, a moderate breeze or less; each day after near
 * the last (a shift of up to two points), but one day in four the wind goes round a quarter; its force a step up or
 * down at most, between 2 and 6. In about half the weeks one day (the second to the fifth) brings a blow, force 6,
 * from the north-west to the north-east: a lee shore. No other day blows onshore: a wind that would is turned off it.
 * In about half of those weeks (`westerly`, its own dice, so the rest of the week is unchanged) the blow is a westerly
 * gale along the coast instead, from west-south-west to west-north-west, and the cove under the land is shelter (J4).
 * A week of three choices has no blow (the user, 2026-12-29; T278): it is drawn as ever, so that every other day is what it was, and on its day there is the ordinary wind that would have blown.
 */
function drawWeather(rng: Rng, westerly: boolean, n = WEEK_DAYS, gales = true): DayWeather[] {
  const blowDay = rng.chance(0.5, "week: a blow") ? 2 + Math.floor(rng.next() * 4) : 0;
  const days: DayWeather[] = [];
  let from = norm(MEAN_FROM + rng.range(-TWO_POINTS, TWO_POINTS)), force = 3 + Math.floor(rng.next() * 2);
  for (let day = 1; day <= n; day++) {
    if (day > 1) ({ from, force } = nextDay(rng, from, force));
    if (day === blowDay) {
      const onto = norm(Math.round(rng.range(-45, 45)));
      if (!gales) { const f = norm(Math.round(from)); days.push({ from: isLeeShore(f) ? norm(f + 180) : f, force }); continue; }
      // A westerly gale along the coast instead (J4): the cove under the land is shelter from it.
      // The same draw, halved about west: up to two points either side of it.
      days.push({ from: westerly ? norm(WESTERLY_BLOW + (onto > 180 ? onto - 360 : onto) / 2) : onto, force: 6, blow: true });
      continue;
    }
    from = norm(Math.round(from));
    if (isLeeShore(from)) from = norm(from + 180);
    days.push({ from, force });
  }
  return days;
}

/** The next day's wind from the last: a shift of up to two points, one day in four round a quarter, a step of force at most. */
function nextDay(rng: Rng, from: number, force: number): { from: number; force: number } {
  const quarter = rng.chance(0.25, "week: the wind goes round");
  return {
    from: norm(from + (quarter ? (rng.next() < 0.5 ? -90 : 90) : 0) + rng.range(-TWO_POINTS, TWO_POINTS)),
    force: Math.max(2, Math.min(6, force + Math.floor(rng.next() * 3) - 1)),
  };
}

/** The weather so many days after the week's last morning (the pickup's later nights, T218), by the week's own rules, and no blow drawn. */
export function weatherAfter(last: DayWeather, seed: number, days: number): DayWeather {
  const rng = new Rng(seed * 7919 + 606);
  let { from, force } = last;
  for (let i = 0; i < days; i++) {
    ({ from, force } = nextDay(rng, from, force));
    from = Math.round(from);
    if (isLeeShore(from)) from = norm(from + 180);
  }
  return days > 0 ? { from: norm(from), force } : last;
}

/** A new week from its seed, after the landing on the night `landed` (T170: the 28th or, as before, the 29th). What that night left her with, if it was the pilot's channel (the-royalists.md): the soldiers brought off, and whether the coast has been warned of her. `three`: it goes by three choices, as every week does that is begun now (T260). `hours`: it goes by hours (T290), and the morning of the pickup has the wind of the day before it, as the pickup's night has. `gorey`: she is in her way from Gorey, by hours alone. */
export function createWeek(seed: number, landed = 29, { royalists, alarmed, three: byThree, hours, gorey }: { royalists?: Royalists; alarmed?: boolean; three?: boolean; hours?: boolean; gorey?: boolean } = {}): Week {
  const three = byThree || hours, rng = new Rng(seed * 7919 + 88), first = landed + 1;
  const weather = drawWeather(rng, new Rng(seed * 7919 + WESTERLY_DICE).chance(0.5, "week: the blow from the west"), weekDays({ first }), !three);
  if (hours) weather.push({ ...weather.at(-1)! });
  const temptations = drawTemptations(rng);
  const targets = Object.fromEntries(DISTRICTS.flatMap((d) => d.batteries).map((b) => [b, "standing" as const]));
  return { seed, day: 1, first, weather, station: "offing", attention: restingAttention(alarmed ? WARNED_ATTENTION : undefined), targets, wounded: 0, killed: 0, log: [],
    patrols: Object.fromEntries(DISTRICTS.map((d) => [d.id, []])) as unknown as Record<DistrictId, PatrolKind[]>,
    temptations, known: [], prizes: [], ...(royalists ? { royalists: { ...royalists } } : {}), ...(alarmed ? { alarmed } : {}), ...(three ? { three: {} } : {}), ...(hours ? { hours: { at: 8, legs: [], ...(gorey ? { here: outOfGorey(weather[0]!) } : {}) } } : {}), ...(gorey ? { gorey } : {}) };
}
