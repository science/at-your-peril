/**
 * A level played from the career on the career's own day (J6, the agent's UAT of mission 2): the week's weather and
 * a seed of the week's. The raid's options are in raid-level.ts (`raidOptionsFor`); the pickup's are here.
 */
import type { Career } from "../exercise/career.ts";
import { roundsAtCove } from "../exercise/cove-kept.ts";
import { weatherAfter, weekDays } from "../exercise/week.ts";
import { forceToKnots } from "../weather/beaufort.ts";
import type { CoveDay } from "./landing-level.ts";

export { careerDaySeed } from "./raid-level.ts";

/** The levels that are the pickup's night: in the old cove, and in the pilot's bay for a career that has his channel (the-night-joined.md, J4). */
export const isPickup = (level: string): boolean => level === "pickup" || level === "pickup-bay";

/** The royalist soldiers still in the ship when the week is over, the fit and the wounded; undefined where there are none. */
export function royalistsAboard(c: Pick<Career, "service"> | null | undefined): number | undefined {
  // Where he lay at Gorey till the last day, they are on shore there.
  const w = c?.service?.week, r = w?.lay ? undefined : w?.royalists;
  return r && r.fit + r.wounded > 0 ? r.fit + r.wounded : undefined;
}

/**
 * The pickup's day from the career: the seventh night is the evening after the week's last morning, so the wind is
 * that morning's (the week draws no weather for a seventh day). Each night after it the wind goes on changing as the
 * week's did (T218: it blew the same gale on all four, and she could never be got off). Null with no week.
 */
export function pickupOptionsFor(c: Pick<Career, "service">): CoveDay | null {
  const week = c.service?.week;
  if (!week) return null;
  const last = week.weather[Math.min(week.day, weekDays(week)) - 1] ?? week.weather.at(-1)!;
  const day = weatherAfter(last, week.seed, (c.service?.pickupNight ?? 6) - 6);
  const rounds = roundsAtCove(week);
  return { wind: { from: day.from, kn: forceToKnots(day.force) }, ...(rounds ? { rounds } : {}) };
}
