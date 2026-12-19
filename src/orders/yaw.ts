/**
 * Yawing to fire (T97, the user's decision 2026-12-18; docs/review/vigilante-fight-analysis.md, "Ranging up from his
 * quarter"). Chasing an enemy who lies forward of her broadside, a period captain yawed: he put the helm over until his
 * broadside bore, fired, and came back to his course, losing ground by it (the Endymion "kept her position by yawing"
 * on the President's quarter, Roosevelt ch. VIII; Douglas held that a broadside so fired did little).
 *
 * "Yaw" has the master turn her until the vessel lies abeam on the side she is on, for YAW_S, the guns firing as they
 * bear on her, and then come back: to the course or the wind she was steering, or hove to again; within a station he
 * cons, back to his station (as his turn from a rake, ticket T20). Under any other order in hand (a chase, laying her
 * aboard) the turn is made and the helm is the captain's after it.
 */
import { compassName, norm180, norm360 } from "../core/angles.ts";
import { dodgeWithin } from "../crew/station.ts";
import { fireAsTheyBear, setGunTarget } from "./firing.ts";
import { issueOrders } from "./orders.ts";
import { atQuarters } from "./quarters.ts";
import { trackedVessel } from "./tracked.ts";
import type { OrderSpec } from "./types.ts";
import { ours, type Vessel, type World } from "./world.ts";

/** How long she is held on the yaw (s): the turn, and the guns firing as they bear (ESTIMATE). */
export const YAW_S = 90;
/** Her broadside bears within this of abeam (deg): the guns' training either side of square (GunKind.train). */
const BEARS_WITHIN = 25;

/**
 * What a turn for the minute comes back to, with no station conned: lying to, the course she was steering, or full and
 * by. Null under any other order in hand (a chase, a route, laying her aboard): the turn is then the captain's helm.
 */
export function turnBack(v: Vessel): { spec: OrderSpec; words: string } | null {
  const { crew } = v, spec = v.order?.spec;
  if (crew.station?.conned) return null;
  if (crew.manoeuvre?.kind === "heave-to" || spec?.kind === "heave-to") return { spec: { kind: "heave-to" }, words: "heave her to again" };
  if (spec && spec.kind !== "steer" && spec.kind !== "full-and-by") return null;
  if (spec?.kind === "steer" && spec.distanceNm !== undefined) return null;
  const helm = crew.helm.order;
  if (helm.kind === "course") return { spec: { kind: "steer", heading: Math.round(helm.heading) }, words: `come back to ${compassName(helm.heading)}` };
  if (helm.kind === "wind") return { spec: { kind: "full-and-by" }, words: "bring her to the wind again" };
  return null;
}

/** Yaw to bring the broadside to bear on vessel `id`, the guns firing as they bear: the master's answer. */
export function yaw(world: World, id: string): string {
  const us = ours(world);
  if (!atQuarters(world)) return "We're not at quarters, sir: the guns would not fire. Beat to quarters first.";
  const her = trackedVessel(world, id);
  if (!her) return "I can't see her, sir.";
  const bearing = (Math.atan2(her.x - us.ship.x, her.y - us.ship.y) * 180) / Math.PI;
  const rel = norm180(bearing - us.ship.heading), side = rel >= 0 ? "starboard" : "larboard";
  if (Math.abs(Math.abs(rel) - 90) <= BEARS_WITHIN) return `She bears on our ${side} broadside already, sir.`;
  const heading = Math.round(norm360(us.ship.heading + rel - (rel >= 0 ? 90 : -90)));
  const twa = Math.abs(norm180(world.wind.meanDir + world.wind.veer - heading));
  if (twa < us.crew.weatherliness.closeHauledTwa) return `She'll not lie ${compassName(heading)} with the wind where it is, sir: the ${side} broadside won't come to bear on her by a yaw.`;
  setGunTarget(world, id);
  fireAsTheyBear(world);
  const turn = `Aye aye, sir: I'll yaw her to ${compassName(heading)} to bring the ${side} broadside to bear, the guns firing as they bear`;
  if (dodgeWithin(us.crew, heading, world.t, YAW_S)) return `${turn}, and then take up our station on her again.`;
  const back = turnBack(us);
  issueOrders(world, [{ kind: "steer", heading, forS: YAW_S }, ...(back ? [back.spec] : [])]);
  return back ? `${turn}, and then ${back.words}.` : `${turn}. The helm's yours after, sir.`;
}
