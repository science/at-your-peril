/**
 * A level played from the career on the career's own day (J6, the agent's UAT of mission 2): the week's weather and
 * a seed of the week's. The raid's options are in raid-level.ts (`raidOptionsFor`); the pickup's are here.
 */
import type { Career } from "../exercise/career.ts";
import { weatherAfter, weekDays } from "../exercise/week.ts";
import { forceToKnots } from "../weather/beaufort.ts";
import type { CoveDay } from "./landing-level.ts";

export { careerDaySeed } from "./raid-level.ts";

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
  return { wind: { from: day.from, kn: forceToKnots(day.force) } };
}
