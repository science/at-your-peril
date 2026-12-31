/**
 * How the boats' work is reckoned when the captain asks of it (docs/review/pilots-channel-newcomer.md, "Left, and why"): how many each boat carries, how long
 * she is there and back, and how many trips there is time for before the ship must be got out over the bar. By the figures the boats themselves go by
 * (ferry.ts), and from where the ship is known to lie: by the master's reckoning, or by the pilot's marks when she is in his channel.
 */
import { toKnots } from "../core/units.ts";
import { boatWorkInHand, boatWorkScale, secondsOut, waiting } from "../crew/boats.ts";
import { channelStage, barWater, outsideTheBar, guideAway } from "./channel.ts";
import { boatName, boatVessel, FIRST_CUTTER, shoreBoat } from "./boats.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { ferryLeft, flatDries, GETTING_OUT, carriesOff, JOLLY, LAUNCH, loadWithFour, MANNED_IN, shuttleOf, soldiersGone, soldiersOf, tripsTillGone, tripTakes, wantedForAnchor } from "./ferry.ts";
import { landsOf } from "./raid-ashore.ts";
import { ours, type World } from "./world.ts";
import type { Pt } from "../core/shapes.ts";

/** Whether he puts her name to it unasked: the launch only when she is at it or in the water, and the captain has not said no to her. */
export const wouldSend = (world: World, id: string): boolean => { const f = soldiersOf(world)?.ferried; return id !== LAUNCH || (!f?.launchNo && !!(shuttleOf(f, id) || boatVessel(world, id))); };

/**
 * The order for all that he would send himself: the two boats, and the launch with them when she is in the water, or the captain has said yes to her. That she lies on the booms he says at one moment, and once
 * (launch-offer.ts).
 */
export function sendThem(world: World): string {
  return wouldSend(world, LAUNCH) && !wantedForAnchor(world, LAUNCH) ? "send all the boats for the soldiers" : "send both boats for the soldiers";
}

export interface BoatTrips { id: string; name: string; holds: number; /** There and back, with the men in and out of her (s). */ takes: number; /** How many trips there is time for, where the tide sets an end to them. */ trips?: number }
export interface Trips { boats: BoatTrips[]; /** Still to come aboard. */ left: number; /** She must be weighed by this (game time), to be out over the bar. */ by?: number; /** The bar has shut on her: the tide is lost. */ shut?: true; /** There is too little water before the beach for a boat after this (game time), where that is what ends the trips. */ gone?: number }

/** Where the officers have her. */
export const knownAt = (world: World): Pt => (world.channel && channelStage(world) !== "offing" ? ours(world).ship : reckonedOf(world));

const sound = (world: World, id: string): boolean => ours(world).boats.boats[id] !== undefined && ours(world).boats.boats[id]!.stage !== "stove";

/** The boats there are to send, and how many men each carries beside her own: not the launch, kept for the anchors, unless it is she that goes, or there are soldiers to bring off a beach, or a party goes in with the cutter to take a battery. */
export function boatsHold(world: World): { id: string; name: string; holds: number }[] {
  const cls = ours(world).cls, goes = shoreBoat(world), raid = !!world.raidGround && !world.service, all = !!world.channel && !!soldiersOf(world);
  return (cls.boats ?? []).filter((b) => b.vessel && sound(world, b.id) && (!b.heavy || all || raid || b.id === goes)).map((b) => ({ id: b.id, name: boatName(cls, b.id), holds: raid ? landsOf(world, b) : carriesOff(world, b.id) }));
}

/** From the order to her pulling away with the four in her: the boat manned, and the passengers got down into her (s; twelve minutes, by scripted evenings). ESTIMATE. */
const AWAY_IN = 720;
/** Outside with the four yet to be landed: how many of the men the boats would bring back with them, sent in now; both, or one of them. */
export function backWithFour(world: World, from: Pt = knownAt(world)): number {
  const t = tripsFor(world, from);
  return t ? loadWithFour(world, AWAY_IN, t.boats.map((b) => b.id).filter((id) => id !== LAUNCH), from) : 0; // as many come down as the two hold (ferry.ts, `oneLoad`)
}

/** The boat that lies on the boat rope for the trips: the cutter, with the launch hoisted out to it too. */
const roper = (world: World): string => { const id = shoreBoat(world); return id === LAUNCH && sound(world, FIRST_CUTTER) ? FIRST_CUTTER : id; };

/** How long till a boat could be manned and away, ordered now (s): what the hands have in hand first, and then hers from the state she is in. */
export function awayIn(world: World, id: string = LAUNCH): number {
  const me = ours(world), b = me.boats, hand = boatWorkInHand(b), scale = boatWorkScale(me.ship.crew, toKnots(world.wind.meanSpeed));
  if (boatVessel(world, id) && hand?.boat !== id) return MANNED_IN;
  if (hand?.boat === id && hand.kind === "hoist-out") return hand.left;
  return (hand?.left ?? 0) + waiting(b).filter((x) => x.boat !== id).reduce((n, x) => n + secondsOut(b, x.boat) * scale, 0) + secondsOut(b, id, hand?.boat === id && hand.kind === "clear-away") * scale;
}

/** The men to be brought off by loads: what the boats can do from `from`, every sound one of them; from outside the sands the two, for no more come down than they hold. Null with none to bring. */
export function tripsFor(world: World, from: Pt = knownAt(world), three = !outsideTheBar(world)): Trips | null {
  const p = soldiersOf(world), left = ferryLeft(world);
  if (!p || !left || soldiersGone(world)) return null;
  const bar = barWater(world), inside = !outsideTheBar(world), shut = inside && !!bar && world.t < bar.from, by = inside && bar && !shut ? bar.until - GETTING_OUT : undefined;
  const tide = (takes: number, late: number) => (by === undefined ? Infinity : Math.floor((by - world.t - late) / takes)), till = flatDries(world);
  const boats = [roper(world), JOLLY, ...(three ? [LAUNCH] : [])].filter((id, i, all) => all.indexOf(id) === i && sound(world, id) && !(id === JOLLY && guideAway(world)) && !wantedForAnchor(world, id));
  return {
    left, ...(by !== undefined ? { by } : {}), ...(by === undefined && Number.isFinite(till) ? { gone: till } : {}), ...(shut ? { shut: true as const } : {}),
    boats: boats.map((id) => {
      // The launch is long in getting out: her first trip begins so much later.
      const takes = tripTakes(world, p, id, from), late = id === LAUNCH && !shuttleOf(p.ferried, id) ? awayIn(world, id) : 0;
      const n = Math.max(0, Math.min(tide(takes, late), tripsTillGone(world, takes, id, from, late)));
      return { id, name: boatName(ours(world).cls, id), holds: carriesOff(world, id), takes, ...(Number.isFinite(n) ? { trips: n } : {}) };
    }),
  };
}
