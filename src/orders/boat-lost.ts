/**
 * A boat of ours lost (night-and-boats.md, NB15; T89 item 6, from T90's UAT: the raid's cutter bilged on the Cap
 * d'Erquy on her way back, and nothing was said). Bilged on the ground she is lost: her officer commands her no
 * more. The ship is told at once if her watch sees the boat or is near enough to hear her strike; else she is missed
 * only when she is overdue at the time her officer named (`watchOverdue`).
 *
 * ESTIMATES: a boat striking, and her people's cries, are heard half a mile over the water.
 */
import { ropeOf } from "./berths.ts";
import * as Maths from "../core/maths.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { norm180 } from "../core/angles.ts";
import { boatOfficerOf, type Said } from "./boat-officer.ts";
import { boatName, boatOfficerName, boatVessel } from "./boats.ts";
import { shipSees, vesselTarget } from "./clarity.ts";
import { ours, type Vessel, type World } from "./world.ts";

/** A boat striking is heard this far (m). ESTIMATE. */
export const WRECK_HEARD = 0.5 * NAUTICAL_MILE;

/** Whether our boat `id` is lost: bilged on the ground, told or not. The raid reads it to end. */
export function boatLost(world: World, id: string): boolean {
  return boatOfficerOf(boatVessel(world, id))?.wrecked !== undefined;
}

/** Whether the ship has been told her boat `id` is lost. */
export function boatLostTold(world: World, id: string): boolean {
  return boatOfficerOf(boatVessel(world, id))?.wreckTold !== undefined;
}

/**
 * Our boat bilged: she is lost, her helm and sails left as they are. What the ship is told: she is seen to strike, or
 * heard to; nothing if neither.
 */
export function wreckBoat(world: World, boat: Vessel): Said[] {
  const o = boatOfficerOf(boat);
  if (!o || o.wrecked !== undefined) return [];
  o.wrecked = world.t;
  boat.crew.route = null;
  boat.crew.manoeuvre = null;
  const me = ours(world);
  const seen = shipSees(world, me, vesselTarget(boat));
  const r = Maths.hypot(boat.ship.x - me.ship.x, boat.ship.y - me.ship.y);
  if (!seen && r > WRECK_HEARD) return [];
  o.wreckTold = world.t;
  const bearing = (Maths.atan2(boat.ship.x - me.ship.x, boat.ship.y - me.ship.y) * 180) / Math.PI;
  return [{
    type: "BoatWrecked", significance: 3,
    data: { boat: boat.id, name: boatName(me.cls, boat.id), rel: norm180(bearing - me.ship.heading), ...(seen ? { seen: true } : { heard: true }) },
  }];
}

/**
 * A boat of ours not back alongside by the time her officer named (NB15): the first lieutenant says so, once. Her
 * name and the time named are in the words; whether she is lost the ship does not know.
 */
export function watchOverdue(world: World): Said[] {
  const said: Said[] = [], me = ours(world);
  for (const v of world.ships) {
    const o = boatOfficerOf(v);
    if (!o || o.due === undefined || o.overdueTold !== undefined || o.wreckTold !== undefined || world.t < (o.overdueAt ?? o.due)) continue;
    if (ropeOf(me, v.id)) continue;
    if (shipSees(world, me, vesselTarget(v))) continue; // late, but there she is (T246): no news to the captain
    o.overdueTold = world.t;
    said.push({ type: "BoatOverdue", significance: 3, data: { boat: v.id, name: boatName(me.cls, v.id), officer: boatOfficerName(me.cls, v.id), due: o.due } });
  }
  return said;
}
