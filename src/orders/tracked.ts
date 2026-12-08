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
import { ours, type Vessel, type World } from "./world.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { reckoningOf, type Sighted } from "../crew/watch.ts";
import { fixIn } from "../crew/estimate.ts";
import { toldLately } from "../crew/station.ts";
import { toKnots } from "../core/units.ts";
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

/** The vessel with this id, as she is now, or null if there is none, it is no vessel, or it is the ship looking (`from`, ours unless named). */
export function trackedVessel(world: World, id: string, from: Vessel = ours(world)): TrackedVessel | null {
  const o = world.objects.find((x) => x.id === id);
  if (o) {
    if (!o.motion) return null;
    const v = velocityOf(o);
    const carried = o.motion.state === "moored" || o.motion.state === "lashed" ? { east: 0, north: 0 } : world.current;
    return { id, name: o.name, x: o.x, y: o.y, heading: o.heading, east: v.east + carried.east, north: v.north + carried.north, halfBeam: o.footprint.radius };
  }
  const s = world.ships.find((x) => x.id === id);
  if (!s || s === from) return null;
  const g = groundVelocity(s.ship, world.current);
  // A boat is spoken of by what she is ("the cutter"); a ship by her name.
  const name = s.cls.boat ? `the ${s.ship.name}` : s.ship.name;
  const bare = !Object.values(s.ship.sails).some((x) => isSet(x));
  return { id, name, x: s.ship.x, y: s.ship.y, heading: s.ship.heading, east: g.east, north: g.north, halfBeam: s.cls.hull.beam / 2, ...(bare ? { lyingTo: true } : {}) };
}

/** How far off a buoy, a boat or a ship can be made out in clear weather (m), by its height above the water (m). */
export const sightRange = (height: number) => (height >= 5 ? 4 : 2.5) * NAUTICAL_MILE;
/** A boat's masthead and a ship's, above the water (m), for how far off they are seen. */
export const BOAT_HEIGHT = 6, SHIP_HEIGHT = 40;

/**
 * The vessels in sight from `from`, for her watch (`src/crew/watch.ts`): every sea object with a
 * motion of her own that is not made fast alongside, and every other ship (her own boat on the
 * boat rope is alongside, and no sail in sight), within the range her height can be made out at.
 * The same rule as the captain's view (`sightedMarks` in `src/present/view.ts`).
 */
export function vesselsInSight(world: World, from: Vessel): Sighted[] {
  const seen: Sighted[] = [], us = from.ship;
  const near = (x: number, y: number, height: number) => Math.hypot(x - us.x, y - us.y) <= sightRange(height);
  for (const o of world.objects) if (o.motion && o.motion.state !== "lashed" && near(o.x, o.y, o.height)) seen.push({ id: o.id, x: o.x, y: o.y });
  for (const v of world.ships) {
    if (v === from || from.boatRope?.vessel === v.id) continue;
    if (near(v.ship.x, v.ship.y, v.cls.boat ? BOAT_HEIGHT : SHIP_HEIGHT)) seen.push({ id: v.id, x: v.ship.x, y: v.ship.y });
  }
  return seen;
}

/** What the watch can say of a vessel: her figure (her speed to a quarter knot, her course to a degree), or how long until it has one (s). */
export type WatchFigure = { speedKn: number; course: number } | { wait: number };

/** What our watch has of a vessel now, or null if she is no vessel or is not in sight. */
export function watchFigure(world: World, id: string): WatchFigure | null {
  const me = ours(world), her = trackedVessel(world, id), watch = me.crew.watch;
  if (!her) return null;
  const about = me.crew.station?.vessel === id || me.crew.herCourse?.vessel === id;
  if (!about && !watch.on[id] && !vesselsInSight(world, me).some((s) => s.id === id)) return null;
  const est = reckoningOf(watch, id).est;
  if (!est.ready) return { wait: fixIn(est, Math.hypot(her.x - me.ship.x, her.y - me.ship.y)) };
  return { speedKn: Math.round(toKnots(est.speed!) * 4) / 4, course: Math.round(est.course!) };
}

/**
 * What the master says of a vessel with an order about her (docs/design/the-watch-on-vessels.md,
 * V3): her figure, which he then has told the captain; or how long until he has it; or nothing
 * (null) if he told the captain the same figure lately.
 */
export function figureWithOrder(world: World, id: string): WatchFigure | null {
  const f = watchFigure(world, id);
  if (!f || "wait" in f) return f;
  const watch = ours(world).crew.watch, r = reckoningOf(watch, id);
  if (toldLately(r.said, watch.t, f.speedKn, f.course)) return null;
  r.said = { t: watch.t, ...f };
  return f;
}

/** The vessels the captain may ask the watch about, by the name he says without "the" ("hoy", "cutter"), to their ids. */
export function vesselNames(world: World): Record<string, string> {
  const names: Record<string, string> = {};
  const add = (id: string) => { const v = trackedVessel(world, id); if (v) names[v.name.toLowerCase().replace(/^the /, "")] = id; };
  for (const o of world.objects) if (o.motion) add(o.id);
  for (const v of world.ships) if (v !== ours(world)) add(v.id);
  return names;
}

/** Her weather side: the side the wind blows on, on the course she steers (her heading if she lies still). */
export function weatherSide(o: SeaObject, windFrom: number): Hand {
  const course = o.motion?.state === "under way" ? o.motion.course : o.heading;
  return norm180(windFrom - course) > 0 ? "starboard" : "larboard";
}
