/**
 * The week (docs/design/the-week.md, models 1 and 6; ticket T88): the six days between the landing and the pickup,
 * kept as plain data in the career while mission 2 is under way. This step holds the days, their dates and the
 * week's weather, drawn at its start by its own seed, where she lies, the hidden attention, the batteries' states,
 * her hurt and the log of the days (WK5); the alarm, the patrols and the temptations follow (WK6 to WK8).
 */
import { Rng } from "../core/rng.ts";
import { DISTRICTS, type DistrictId, type Station } from "./week-bay.ts";
import { restingAttention, type Attention } from "./week-attention.ts";
import type { PatrolKind } from "./week-patrols.ts";

/** The days of the week, from the morning after the landing to the morning before the pickup's night. */
export const WEEK_DAYS = 6;

/**
 * The epoch of a day of the week (Greenwich ms at 08:00 local mean time at Erquy, ten minutes behind Greenwich):
 * day 1 is 30 November 1796, the morning after the landing on the dark of the moon.
 */
export function dayEpoch(day: number): number {
  return Date.UTC(1796, 10, 29 + day, 8, 10);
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
  | { kind: "look"; district: DistrictId; harbour: string }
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
  how: "looked" | "fisherman" | "papers";
  text: string;
}

/** How a day went, in a word: for the log and the week's report. */
export type Outcome = "quiet" | "seen" | "looked" | "destroyed" | "spiked" | "beaten-off" | "withdrawn" | "avoided" | "taken" | "failed"
  | "rode-it-out" | "dragged" | "lost-anchor" | "put-to-sea"
  /** The day spent with the carpenter after she was holed on a rock at the landing (J7 1). */
  | "repaired";

/** A day done: the choice, how it was done (left to the officers, or taken in hand), and what came of it. */
export interface DayLog {
  day: number;
  choice: Choice;
  how: "reported" | "in-hand";
  outcome: Outcome;
  words: string;
}

export interface Week {
  /** The week's own seed: its weather and every roll of a day left to the officers come from it. */
  seed: number;
  /** The day in hand, 1 to WEEK_DAYS (WEEK_DAYS + 1 on the morning the week ends). */
  day: number;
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
}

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
const MEAN_FROM = 247.5;
/** Two points: a day's ordinary shift. */
const TWO_POINTS = 22.5;

/** Whether a wind from here blows onto this coast (the bay of Saint-Brieuc faces north): north-west to north-east. */
export function isLeeShore(from: number): boolean {
  const f = ((from % 360) + 360) % 360;
  return f >= 315 || f <= 45;
}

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
 */
function drawWeather(rng: Rng, westerly: boolean): DayWeather[] {
  const blowDay = rng.chance(0.5, "week: a blow") ? 2 + Math.floor(rng.next() * 4) : 0;
  const days: DayWeather[] = [];
  let from = norm(MEAN_FROM + rng.range(-TWO_POINTS, TWO_POINTS)), force = 3 + Math.floor(rng.next() * 2);
  for (let day = 1; day <= WEEK_DAYS; day++) {
    if (day > 1) {
      const quarter = rng.chance(0.25, "week: the wind goes round");
      from = norm(from + (quarter ? (rng.next() < 0.5 ? -90 : 90) : 0) + rng.range(-TWO_POINTS, TWO_POINTS));
      force = Math.max(2, Math.min(6, force + Math.floor(rng.next() * 3) - 1));
    }
    if (day === blowDay) {
      const onto = norm(Math.round(rng.range(-45, 45)));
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

/** A new week from its seed, on its first morning. */
export function createWeek(seed: number): Week {
  const rng = new Rng(seed * 7919 + 88);
  const weather = drawWeather(rng, new Rng(seed * 7919 + WESTERLY_DICE).chance(0.5, "week: the blow from the west"));
  const temptations = drawTemptations(rng);
  const targets = Object.fromEntries(DISTRICTS.flatMap((d) => d.batteries).map((b) => [b, "standing" as const]));
  return { seed, day: 1, weather, station: "offing", attention: restingAttention(), targets, wounded: 0, killed: 0, log: [],
    patrols: Object.fromEntries(DISTRICTS.map((d) => [d.id, []])) as unknown as Record<DistrictId, PatrolKind[]>,
    temptations, known: [], prizes: [] };
}
