/**
 * A brig sailed fuller under close-reefed topsails in a gale (T136, the coordinator, 2026-12-22).
 *
 * With the boom mainsail balance-reefed and no course set to pay her head off, a brig comes up to the wind so readily
 * that at her own six points she is sometimes caught aback (the Albatross, 5 of 12 two-hour runs in 30 and 36 knots). Half
 * a point further off she was not, in 36 trials. So under that sail, in force 6 and up, the master keeps her half a point
 * fuller: what he knows of how close she lies (`crew.weatherliness`) is altered for as long as she carries it, and all
 * his work to windward goes by it. For our ship he says so once, warns once of a course the captain names closer than
 * that, which he carries out, and, taken aback under that sail, boxes her off without waiting to be told: other than on
 * a route or a beat of his own he would only offer it (`handlingChecks`, officers.ts).
 */
import { norm180 } from "../core/angles.ts";
import { KNOT, toKnots } from "../core/units.ts";
import type { Weatherliness } from "../crew/master.ts";
import { startBoxOff } from "../crew/manoeuvres.ts";
import { inIrons } from "../crew/under-way.ts";
import type { Env } from "../sailing/step.ts";
import { kindOfSail } from "../ship/groups.ts";
import { isSet, reefBands } from "../ship/ship.ts";
import { TRIM_GROUPS } from "../ship/types.ts";
import { boatOfficerOf } from "./boat-officer.ts";
import type { GameEvent } from "./types.ts";
import type { Vessel, World } from "./world.ts";

/** How much fuller he keeps her: half a point (degrees). */
const FULLER_DEG = 5.625;
/** From force 6 by the mean wind (knots); once kept fuller, till it falls below the second. ESTIMATE. */
const FROM_KN = 22, UNTIL_KN = 20;
/** In irons so long before he boxes her off (s): not for a moment's luff. ESTIMATE. */
const CAUGHT_S = 10;
/** A course is closer than he would sail her when it is this much inside it (degrees): as near as a helmsman steers. */
const CLOSER_DEG = 1;

/** What he has said and seen while she is kept fuller (`Vessel.fuller`). */
export interface Fuller { told?: boolean; warned?: number; caught?: number }

/** How close she could lie, her sail not considered: a course outside this she can be steered. */
export const couldLie = (v: Vessel): number => (v.crew.weatherliness.fuller ?? v.crew.weatherliness).closeHauledTwa;

/** Her boom mainsail drawing with the balance reef in it, and no course set. */
function balancedAlone(v: Vessel): boolean {
  const { cls, ship } = v;
  const boom = cls.sails.find((s) => s.reefCeX && isSet(ship.sails[s.id]!) && !ship.sails[s.id]!.storm && ship.sails[s.id]!.reef > reefBands(s));
  return !!boom && !cls.sails.some((s) => kindOfSail(s, cls) === "course" && isSet(ship.sails[s.id]!));
}

/** Stopped on purpose (under-way.md, U3): no canvas set to drive her, a yard laid aback or waiting to be, or a boat of hers away. */
export function stoppedOnPurpose(world: World, v: Vessel): boolean {
  const canvas = v.cls.sails.some((s) => (s.id.endsWith("-topsail") || s.id.endsWith("-course")) && isSet(v.ship.sails[s.id]!));
  return !canvas || !!v.backing || TRIM_GROUPS.some((g) => v.ship.trim[g].mode === "aback")
    || (v === world.ships[0] && world.ships.slice(1).some((x) => (boatOfficerOf(x)?.duty ?? "at-work") !== "at-work"));
}

/** Each step, for every ship, before the crew works her. */
export function keepFuller(world: World, v: Vessel, env: Env): GameEvent[] {
  const { crew, ship } = v, kn = toKnots(world.wind.meanSpeed), mine = v === world.ships[0];
  if (!balancedAlone(v) || kn < (v.fuller ? UNTIL_KN : FROM_KN)) {
    if (crew.weatherliness.fuller) crew.weatherliness = crew.weatherliness.fuller;
    delete v.fuller;
    return [];
  }
  const was = (v.fuller ??= {});
  if (!crew.weatherliness.fuller) {
    const lies: Weatherliness = crew.weatherliness;
    crew.weatherliness = { closeHauledTwa: lies.closeHauledTwa + FULLER_DEG, madeGoodTwa: lies.madeGoodTwa + FULLER_DEG, fuller: lies };
  }
  const close = crew.weatherliness.closeHauledTwa, order = crew.helm.order, out: GameEvent[] = [];
  const free = !crew.manoeuvre && !crew.underWay && !crew.moored && !ship.aground;
  if (mine && free && order.kind === "wind" && order.full && !was.told) {
    was.told = true;
    out.push({ t: world.t, type: "KeptFuller", significance: 1, data: { role: "master" } });
  }
  const id = v.order?.id;
  if (mine && free && order.kind === "course" && order.ordered !== undefined && id !== undefined && was.warned !== id
    && Math.abs(norm180(world.wind.meanDir + world.wind.veer - order.ordered)) < close - CLOSER_DEG) {
    was.warned = id;
    out.push({ t: world.t, type: "MayBeTakenAback", significance: 2, data: { role: "master" } });
  }
  // A route, a beat, a station he cons: the crew box her off there already (stepCrew).
  const steered = (order.kind === "wind" || order.kind === "course") && !crew.route && !crew.task && !crew.station;
  const caught = free && steered && ship.u < 0 && env.wind.speed > KNOT && inIrons(ship, env, close) && !stoppedOnPurpose(world, v);
  was.caught = caught ? (was.caught ?? 0) + 0.5 : 0;
  if (was.caught >= CAUGHT_S) {
    was.caught = 0;
    const twa = order.kind === "wind" ? order.twa : order.kind === "course" ? norm180(env.wind.dir - order.heading) : 0;
    crew.manoeuvre = startBoxOff(ship, env, close, twa >= 0 ? 1 : -1);
    crew.then = order;
    if (mine) out.push({ t: world.t, type: "BoxingOff", significance: 2, data: { role: "master" } });
  }
  return out;
}
