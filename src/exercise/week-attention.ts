/**
 * The French attention (docs/design/the-week.md, model 3; WK3): for each district a hidden number from 0 (no one
 * looking) to 1 (troops on every beach). Noise raises it, most where it was made and less with each district
 * between; a raid far from the cove draws troops away from it; quiet days let it drift back to the coast's ordinary
 * watch. Never shown to the player as a number.
 */
import * as Maths from "../core/maths.ts";
import { DISTRICTS, type DistrictId } from "./week-bay.ts";

export type Attention = Record<DistrictId, number>;

/** The coast's ordinary watch since the raid on Erquy in March 1796 (ESTIMATE). */
export const REST = 0.2;

/** What each kind of noise adds where it is made (ESTIMATES, the plan's to tune). */
export const NOISE = {
  "seen-by-day": 0.05,
  "seen-at-night": 0.03,
  raid: 0.3,
  destroyed: 0.4,
  taken: 0.2,
  fight: 0.2,
  prisoner: 0.3,
  "on-the-beach": 0.4,
  /** The alarm given at a district's post (model 4). */
  alarm: 0.05,
} as const;
/** Every district's on a coast that was warned (`Week.alarmed`; ESTIMATE; the-royalists.md): uneasy, the double guards being the rest of it. It wears off as any noise does; the batteries' double guards do not (`Week.alarmed`). */
export const WARNED_ATTENTION = 0.3;
export type Noise = keyof typeof NOISE;

/** The district where the passengers were landed: the cove is below the Cap d'Erquy. */
export const COVE_DISTRICT: DistrictId = "erquy";

export function restingAttention(at = REST): Attention {
  return Object.fromEntries(DISTRICTS.map((d) => [d.id, at])) as Attention;
}

const indexOf = (id: DistrictId) => DISTRICTS.findIndex((d) => d.id === id);
const clamp = (a: number) => Math.max(0, Math.min(1, a));

/**
 * Noise in a district: the district takes it whole, its neighbours a third, the next beyond a ninth, the rest none.
 * Made two or more districts from the cove's, it draws the troops away: the cove's district loses a tenth of it
 * (Decided here, 2).
 */
export function raise(att: Attention, where: DistrictId, noise: Noise): void {
  const amount = NOISE[noise], at = indexOf(where);
  for (const d of DISTRICTS) {
    const apart = Math.abs(indexOf(d.id) - at);
    if (apart <= 2) att[d.id] = clamp(att[d.id] + amount / Maths.pow(3, apart));
  }
  if (Math.abs(indexOf(COVE_DISTRICT) - at) >= 2) att[COVE_DISTRICT] = clamp(att[COVE_DISTRICT] - amount / 10);
}

/** The end of a day: every district where nothing was done drifts half way back to the ordinary watch. */
export function quietDay(att: Attention, busy: readonly DistrictId[]): void {
  for (const d of DISTRICTS) if (!busy.includes(d.id)) att[d.id] = REST + (att[d.id] - REST) / 2;
}

/** What is left at a place, after so many quiet days, of one noise made at another, with the alarm that ran along the coast from it. */
export function leftOf(where: DistrictId, noise: Noise, at: DistrictId, days: number): number {
  const a = restingAttention(); raise(a, where, noise);
  return (a[at] - REST + NOISE.alarm) / Maths.pow(2, days);
}

/** The attention summed over the bay: what sends the warship out (model 5). */
export function roused(att: Attention): number {
  return DISTRICTS.reduce((s, d) => s + att[d.id], 0);
}
