/**
 * What the captain works her to windward by at the chart (docs/design/the-chart-instruments.md, I1): the wind as he has it, the angle from it
 * that she makes good full and by, the speed the master looks for from her there, the tack she is on, and the set as his pilot gives it.
 * Nothing he could not be told: on deck the wind is what he feels, to half a point; below, as he last had it.
 */
import { norm180, norm360 } from "../core/angles.ts";
import { toKnots } from "../core/units.ts";
import { tableSpeed } from "../orders/objectives.ts";
import { stationOf } from "../orders/cabin.ts";
import { reckonedOf } from "../orders/dead-reckoning.ts";
import { pilotSet } from "../orders/pilot-aboard.ts";
import { ours, type World } from "../orders/world.ts";
import { presetSet } from "../ship/ship.ts";
import { clockTime } from "./text.ts";

export interface ChartBeat {
  /** Where the wind is from (deg true), and when he last had it; null, he is on deck in it. */
  wind: number; when: string | null;
  /** How far from the wind she makes good, her leeway in it (deg). */
  made: number;
  /** What she should make full and by (kn, to a half). */
  kn: number;
  tack: "starboard" | "larboard";
  set?: { toward: number; kn: number };
}

const HALF_POINT = 5.625;
/** With no figure in the master's table for her as she is. ESTIMATE. */
const SAY_KN = 4;

export function beatOf(world: World): ChartBeat | null {
  const v = ours(world), st = stationOf(world), below = st.at === "below";
  const had = below ? st.wind : { from: norm360(world.wind.meanDir), kn: toKnots(world.wind.meanSpeed), t: null };
  if (!had) return null;
  const wind = norm360(Math.round(had.from / HALF_POINT) * HALF_POINT), { closeHauledTwa, madeGoodTwa } = v.crew.weatherliness;
  const table = (sail: string) => tableSpeed(v.cls, sail, had.kn, closeHauledTwa);
  const sail = presetSet(v.ship, v.cls), kn = (sail && sail !== "bare poles" ? table(sail) : null) ?? table("plain sail") ?? SAY_KN;
  const s = pilotSet(world, reckonedOf(world)), setKn = Math.round(toKnots(Math.hypot(s.east, s.north)) * 4) / 4;
  return {
    wind, when: had.t === null ? null : clockTime(had.t), made: Math.round(madeGoodTwa), kn: Math.max(1, Math.round(kn * 2) / 2),
    tack: norm180(had.from - v.ship.heading) >= 0 ? "starboard" : "larboard",
    ...(setKn > 0 ? { set: { toward: norm360(Math.round((Math.atan2(s.east, s.north) * 180) / Math.PI / HALF_POINT) * HALF_POINT), kn: setKn } } : {}),
  };
}
