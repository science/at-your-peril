/**
 * How the boats' work is reckoned when the captain asks of it (docs/review/pilots-channel-newcomer.md, "Left, and why"): how many each boat carries, how long
 * she is there and back, and how many trips there is time for before the ship must be got out over the bar. By the figures the boats themselves go by
 * (ferry.ts), and from where the ship is known to lie: by the master's reckoning, or by the pilot's marks when she is in his channel.
 */
import { boatBar, channelStage, barWater, outsideTheBar, pilotAway } from "./channel.ts";
import { boatName, shoreBoat } from "./boats.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { ferryLeft, GETTING_OUT, holdsOf, JOLLY, lastOverBar, soldiersGone, soldiersOf, tripsTillGone, tripTakes } from "./ferry.ts";
import { boatCarries } from "./raid-ashore.ts";
import { ours, type World } from "./world.ts";
import type { Pt } from "../core/shapes.ts";

export interface BoatTrips { id: string; name: string; holds: number; /** There and back, with the men in and out of her (s). */ takes: number; /** How many trips there is time for, where the tide sets an end to them. */ trips?: number }
export interface Trips { boats: BoatTrips[]; /** From outside: when the bar dries for the boats (game time), if it is that which ends the trips, and not the men going up from the beach. */ dries?: number; /** Still to come aboard. */ left: number; /** She must be weighed by this (game time), to be out over the bar. */ by?: number; /** The bar has shut on her: the tide is lost. */ shut?: true; /** They are off the beach by this (game time), where that is what ends the trips. */ gone?: number }

/** Where the officers have her. */
export const knownAt = (world: World): Pt => (world.channel && channelStage(world) !== "offing" ? ours(world).ship : reckonedOf(world));

const sound = (world: World, id: string): boolean => ours(world).boats.boats[id] !== undefined && ours(world).boats.boats[id]!.stage !== "stove";

/** The boats there are to send, and how many men each carries beside her own: not the launch, kept for the anchors, unless it is she that goes. */
export function boatsHold(world: World): { id: string; name: string; holds: number }[] {
  const cls = ours(world).cls, goes = shoreBoat(world), raid = !!world.raidGround && !world.service;
  return (cls.boats ?? []).filter((b) => b.vessel && sound(world, b.id) && (!b.heavy || b.id === goes)).map((b) => ({ id: b.id, name: boatName(cls, b.id), holds: raid ? boatCarries(world, b.id) : holdsOf(cls, b.id) }));
}

/** From the order to her pulling away with the four in her: the boat manned, and the passengers got down into her (s; twelve minutes, by scripted evenings). ESTIMATE. */
const AWAY_IN = 720;
/** No more than the jolly boat can carry: too few to be called a load. */
export const JOLLY_HOLDS = 6;
/** Outside with the four yet to be landed: how many of the men could be brought off after it. The jolly boat goes as soon as the four are met; the cutter must be back from landing them. */
export function loadAfterFour(world: World, from: Pt = knownAt(world)): number {
  const p = soldiersOf(world), t = tripsFor(world, from);
  if (!p || !t) return 0;
  const last = Math.min(lastOverBar(world, p, from), p.ferried!.until ?? Infinity);
  return t.boats.reduce((n, b) => n + (world.t + AWAY_IN + (b.id === JOLLY ? b.takes / 2 : b.takes) <= last ? b.holds : 0), 0);
}

/** The men to be brought off by loads: what the boats can do from `from`. Null with none to bring. */
export function tripsFor(world: World, from: Pt = knownAt(world)): Trips | null {
  const p = soldiersOf(world), left = ferryLeft(world);
  if (!p || !left || soldiersGone(world)) return null;
  const bar = barWater(world), inside = !outsideTheBar(world), shut = inside && !!bar && world.t < bar.from, by = inside && bar && !shut ? bar.until - GETTING_OUT : undefined;
  const tide = (takes: number) => (by === undefined ? Infinity : Math.max(0, Math.floor((by - world.t) / takes))), till = p.ferried!.until;
  const boats = [shoreBoat(world), JOLLY].filter((id, i, all) => all.indexOf(id) === i && sound(world, id) && !(id === JOLLY && pilotAway(world)));
  const dries = lastOverBar(world, p, from);
  return {
    left, ...(till !== undefined && dries < till ? { dries: boatBar(world)!.until } : {}), ...(by !== undefined ? { by } : {}), ...(by === undefined && till !== undefined ? { gone: till } : {}), ...(shut ? { shut: true as const } : {}),
    boats: boats.map((id) => {
      const takes = tripTakes(world, p, id, from);
      const n = Math.min(tide(takes), tripsTillGone(world, takes, from));
      return { id, name: boatName(ours(world).cls, id), holds: holdsOf(ours(world).cls, id), takes, ...(Number.isFinite(n) ? { trips: n } : {}) };
    }),
  };
}
