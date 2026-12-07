/**
 * The vessels the master may keep station on, close or separate from
 * (docs/design/keeping-station.md, section "Targets"): a sea object with a motion of her own (the
 * dockyard hoy) or another ship in `world.ships` (the cutter, later a ship of the line), seen the
 * same way. A buoy, a mark boat or a raft is no vessel; nor is our own ship.
 *
 * This is the truth. The master works from his own estimate of her (`src/crew/estimate.ts`),
 * which he builds from sightings of where she is.
 */
import { groundVelocity } from "../sailing/apparent.ts";
import { velocityOf } from "../objects/motion.ts";
import { isSet } from "../ship/ship.ts";
import { ours, type World } from "./world.ts";
import { norm180 } from "../core/angles.ts";
import type { Hand } from "../core/marks.ts";
import type { SeaObject } from "../objects/objects.ts";

export interface TrackedVessel {
  id: string;
  name: string;
  /** Where she is (m) and her heading (deg true). */
  x: number;
  y: number;
  heading: number;
  /** Her way over the ground, the current included (m/s east and north). */
  east: number;
  north: number;
  /** Half her beam (m). */
  halfBeam: number;
  /** A ship with no canvas set: she has lowered her sails and lies to, which anyone can see. */
  lyingTo?: boolean;
}

/** The vessel with this id, as she is now, or null if there is none or it is no vessel. */
export function trackedVessel(world: World, id: string): TrackedVessel | null {
  const o = world.objects.find((x) => x.id === id);
  if (o) {
    if (!o.motion) return null;
    const v = velocityOf(o);
    const carried = o.motion.state === "moored" || o.motion.state === "lashed" ? { east: 0, north: 0 } : world.current;
    return { id, name: o.name, x: o.x, y: o.y, heading: o.heading, east: v.east + carried.east, north: v.north + carried.north, halfBeam: o.footprint.radius };
  }
  const s = world.ships.find((x) => x.id === id);
  if (!s || s === ours(world)) return null;
  const g = groundVelocity(s.ship, world.current);
  // A boat is spoken of by what she is ("the cutter"); a ship by her name.
  const name = s.cls.boat ? `the ${s.ship.name}` : s.ship.name;
  const bare = !Object.values(s.ship.sails).some((x) => isSet(x));
  return { id, name, x: s.ship.x, y: s.ship.y, heading: s.ship.heading, east: g.east, north: g.north, halfBeam: s.cls.hull.beam / 2, ...(bare ? { lyingTo: true } : {}) };
}

/** Her weather side: the side the wind blows on, on the course she steers (her heading if she lies still). */
export function weatherSide(o: SeaObject, windFrom: number): Hand {
  const course = o.motion?.state === "under way" ? o.motion.course : o.heading;
  return norm180(windFrom - course) > 0 ? "starboard" : "larboard";
}
