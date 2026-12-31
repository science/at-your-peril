/**
 * The clock of a week that goes by hours (docs/design/the-weeks-plan-as-built.md; T290): the hour, the day that it is in, the sun, the moon and the tide, and the hour at which she must be back off the cove. An hour is counted
 * from the midnight before the first day, so that eight on the first morning is 8 and eight on the second is 32. A day of the week runs from eight in the morning to eight the next, and a landing at two in the morning belongs to
 * the day before. The light and the moon are the almanac's (core/sky.ts), as they are seen at Erquy.
 */
import { aboutTimeWords } from "../core/clock.ts";
import type { LatLon } from "../core/geo.ts";
import { altitude, moonPhase } from "../core/sky.ts";
import { highWater } from "./cutting-out.ts";
import { COVE_AT, type DistrictId, type Station } from "./week-bay.ts";
import type { Louis } from "./week-jetty.ts";
import { dayEpoch, weekDays, type Week } from "./week.ts";

/** What a wait may be for: daylight, the light going, the dark, the moon down, the tide serving at the place where she lies, or an hour. */
export type Until = "light" | "dusk" | "dark" | "moon" | "tide" | { at: number };
/** One leg of the plan. `by`: she goes easy, and is not to be there before that hour. `allow`: the hours that he gives it, if not the first lieutenant's. */
export type Leg =
  | { kind: "sail"; to: Station; by?: number }
  | { kind: "look"; district: DistrictId; from: "far" | "near" }
  | { kind: "harbour"; district: DistrictId; harbour: string }
  | { kind: "show"; district: DistrictId }
  | { kind: "wait"; until: Until }
  | { kind: "land"; district: DistrictId; battery: string; allow?: number }
  | { kind: "boats"; district: DistrictId; temptation: string; allow?: number }
  /** A man put ashore with money, to speak with the fisherman of the jetty (week-jetty.ts). */
  | { kind: "speak"; district: DistrictId; louis: Louis }
  | { kind: "home" };

export interface Hours {
  at: number;
  legs: Leg[];
  /** Where she was stopped between two places; absent, when she lies off one or in the offing. */
  here?: LatLon;
  /** The time that the last thing done has taken, and that has not been told off yet: until this hour. */
  owes?: number;
  /** He has been told that she has too few hands left to land another party (week-carry.ts). */
  short?: true;
  /** What has been told since he last gave the word to go on. */
  told?: string[];
  /** The way back to the cove, when it has been made: the week is over with it. */
  back?: { from: Station | "sea"; hours: number; beating: boolean; late: boolean };
}
type ByHours = Pick<Week, "first"> & { hours?: Hours };

/** Eight in the morning of a day of the week, and the day that an hour is in. */
export const eightOn = (day: number): number => 24 * (day - 1) + 8;
export const dayOf = (t: number): number => Math.floor((t - 8) / 24) + 1;
/** The hour on its own day's clock, from 8 to 32: the clock that cutting-out.ts and storming.ts go by. */
export const clockOf = (t: number): number => t - 24 * (dayOf(t) - 1);
/** Six in the evening of the day after the last: she must have raised the cape by then, for it is dark after that. */
export const endOf = (week: Partial<Week>): number => eightOn(weekDays(week)) + 34;

/** An hour as a time of the world (Greenwich ms), and back. */
export const epochAt = (week: ByHours, t: number): number => dayEpoch(1, week.first) + (t - 8) * 3_600_000;
export const timeWords = (t: number): string => aboutTimeWords((t - 8) * 3600);

/** The sun's height at an hour (deg), and what it leaves to see by: day while any of him is up; dusk until he is twelve degrees down; and then dark. */
export const sunAt = (week: ByHours, t: number): number => altitude("sun", epochAt(week, t), COVE_AT);
const SUNSET = -0.8333, GONE = -6, DARK = -12;
export type Light = "day" | "dusk" | "dark";
export const lightAt = (week: ByHours, t: number): Light => { const a = sunAt(week, t); return a > SUNSET ? "day" : a > DARK ? "dusk" : "dark"; };
/** How much of the day there is at an hour, from one to nothing: all of it until he sets, and none when it is dark. */
export const daylight = (week: ByHours, t: number): number => Math.max(0, Math.min(1, (sunAt(week, t) - DARK) / (SUNSET - DARK)));

/** When the sun passes a height, going down or coming up, between two hours; undefined, if he does not. */
function passes(week: ByHours, height: number, from: number, to: number): number | undefined {
  let lo = from, hi = to; const above = sunAt(week, lo) > height; if ((sunAt(week, hi) > height) === above) return undefined;
  while (hi - lo > 0.01) { const mid = (lo + hi) / 2; if ((sunAt(week, mid) > height) === above) lo = mid; else hi = mid; }
  return hi;
}
/** The night that begins on a day: the sun down, the light gone, dark; and the next morning the first of the light, light enough to see by, and the sun up. */
export interface Night { sunset: number; dusk: number; dark: number; first: number; dawn: number; sunrise: number }
export function nightOn(week: ByHours, day: number): Night {
  const noon = 24 * (day - 1) + 12, midnight = noon + 12, down = (h: number) => passes(week, h, noon, midnight)!, up = (h: number) => passes(week, h, midnight, noon + 24)!;
  return { sunset: down(SUNSET), dusk: down(GONE), dark: down(DARK), first: up(DARK), dawn: up(GONE), sunrise: up(SUNSET) };
}

/** Whether there is a moon to see by. */
const LIT = 0.1;
export const moonAt = (week: ByHours, t: number): boolean => { const ms = epochAt(week, t); return moonPhase(ms).fraction > LIT && altitude("moon", ms, COVE_AT) > 0; };
/** The hours in which there is one, between two hours, to the quarter. */
export function moonsIn(week: ByHours, from: number, to: number): { from: number; to: number }[] {
  const out: { from: number; to: number }[] = []; let up: number | undefined;
  for (let t = from; t <= to; t += 0.25) { const now = moonAt(week, t); if (now && up === undefined) up = t; if (!now && up !== undefined) { out.push({ from: up, to: t }); up = undefined; } }
  if (up !== undefined) out.push({ from: up, to });
  return out;
}

/** High water in the evening of the day that an hour is in, on the week's hours: the figure that the boats and the landings go by. */
export const highOn = (week: ByHours, day: number): number => highWater(dayEpoch(day, week.first) + 12 * 3_600_000) + 24 * (day - 1);
const TIDE = 12.42;
/** The high waters between two hours: the evening's of each day, and the one before it. */
export function highsIn(week: ByHours, from: number, to: number): number[] {
  const out: number[] = [];
  for (let d = dayOf(from); d <= dayOf(to) + 1; d++) for (const h of [highOn(week, d) - TIDE, highOn(week, d)]) if (h >= from && h <= to && !(out.at(-1)! > h - 6)) out.push(h);
  return out;
}

/** When a wait is over that begins at an hour, but for the tide, which is a matter of the place (week-legs.ts). One for an hour that is past, or for a dark that is come, is over at once. */
export function waited(week: ByHours, until: Exclude<Until, "tide" | "light">, from: number): number {
  if (typeof until === "object") return Math.max(from, until.at);
  if (until === "moon") { let t = from; while (moonAt(week, t) && t < from + 24) t += 0.25; return t; }
  const height = until === "dusk" ? GONE : DARK; if (sunAt(week, from) <= height) return from;
  // From the morning side of noon as well: the sun may be coming up still.
  const { [until]: tonight } = nightOn(week, dayOf(from)); return tonight >= from ? tonight : nightOn(week, dayOf(from) + 1)[until];
}
