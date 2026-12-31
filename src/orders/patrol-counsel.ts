/**
 * The officers' counsel on the night with the patrol lugger about (docs/design/the-patrol-lugger.md, "Where she lies" and
 * "What is left to do"): what each berth would cost him, worked out from the coast, the tide, the sky and what the orders
 * told of the lugger's road; and, the alarm once given, what is still open to him. They put it to the captain; he decides.
 */
import * as Maths from "../core/maths.ts";
import type { Pt } from "../core/relative.ts";
import { KNOT, NAUTICAL_MILE } from "../core/units.ts";
import { norm180 } from "../core/angles.ts";
import { depthAt, chartedDepth, tideHeight, tideTurns } from "../coast/coast.ts";
import { waterEdge } from "../coast/beach.ts";
import { luxAt, nightRange } from "../weather/light.ts";
import { momentOf } from "./clarity.ts";
import { BARE } from "./night-sight.ts";
import { errandBoat } from "./landing.ts";
import { OFFING, patrolOf, patrolVessel, placeOnBeat } from "./patrol.ts";
import { ours, type GameEvent, type World } from "./world.ts";

/** A place the orders give her to lie in. */
export interface Berth extends Pt { id: string; name: string }

/** What a berth costs, as the officers would tell it. */
export interface BerthCost {
  id: string;
  name: string;
  /** How far off the shore (nm), and how it lies to the lugger's road, as the orders told of it. */
  off: number;
  road: "outside" | "in" | "inside";
  /** The boat's pull to the beach (minutes) at three knots. */
  pull: number;
  /** The water there now and at the next low water (m). */
  water: number;
  low: number;
  /** How far the watch-house is (m), and whether a ship is made out from it there under sail, and with her sails furled. */
  house?: { name: string; m: number; sail: boolean; bare: boolean };
}

/** The night as it bears on where she lies. */
export interface NightFacts { overcast: boolean; /** How far she is made out once it is quite dark, under sail and furled (m), and when that is (game s). */ sail: number; bare: number; dark: number; onshore: boolean }

/** A boat's pull (m/s): three knots, as she makes with her people in her. */
const PULL = 3 * KNOT;
/** The wind within this of blowing square on to the shore is on the land (deg). */
const ONSHORE = 67.5;
/** How long after the alarm he puts it to the captain what is left to do (s). */
const COUNSEL_AFTER = 20;

export function nightFacts(world: World): NightFacts {
  const c = patrolOf(patrolVessel(world))!, at = (t: number) => nightRange(luxAt(world.origin, momentOf(world) + (t - world.t) * 1000, world.overcast));
  const r = Math.min(at(world.t), at(Math.max(world.t, world.lanterns?.[0]?.from ?? world.t)));
  let dark = world.t;
  while (at(dark) > 1.1 * r && dark < world.t + 6 * 3600) dark += 300;
  return { overcast: !!world.overcast, sail: r, bare: r * BARE, dark, onshore: Math.abs(norm180(world.wind.meanDir - c.beat.seaward)) <= ONSHORE };
}

export function berthCosts(world: World): BerthCost[] {
  const n = world.patrol!, c = patrolOf(patrolVessel(world)), beach = world.shorePlaces?.[0];
  if (!c || !beach) return [];
  const night = nightFacts(world), low = tideTurns(world, world.t, 13 * 3600).find((x) => x.kind === "low");
  const lowest = low ? tideHeight(world, low.t, beach) : 0;
  return (n.berths ?? []).map((b): BerthCost => {
    const edge = waterEdge(world, b, beach) ?? beach;
    const off = placeOnBeat(c.beat, b).off / NAUTICAL_MILE, h = n.house, m = h ? Maths.hypot(h.x - b.x, h.y - b.y) : 0;
    return {
      id: b.id, name: b.name, off, road: off > OFFING[1] + 0.2 ? "outside" : off < OFFING[0] - 0.1 ? "inside" : "in",
      pull: Maths.hypot(edge.x - b.x, edge.y - b.y) / PULL / 60,
      water: depthAt(world, b), low: chartedDepth(world, b) + lowest,
      ...(h ? { house: { name: h.name, m, sail: m < night.sail, bare: m < night.bare } } : {}),
    };
  });
}

/** Not yet at an anchor with the night's landing to make: the choice of berth is before him. */
export function choosingBerth(world: World): boolean {
  const n = world.patrol, p = world.shoreParties?.find((x) => x.id === world.service?.party);
  return !!n?.berths && !n.roused && !n.before && p?.where === "ship" && !ours(world).crew.moored && !errandBoat(world);
}

/** Once a second: the berths told at the level's start, and what is left to do once the alarm is given. */
export function stepPatrolCounsel(world: World): GameEvent[] {
  const n = world.patrol!, t = world.t;
  if (n.berths && !n.berthsTold && world.officers.enabled) {
    n.berthsTold = true;
    const data = { costs: berthCosts(world), night: nightFacts(world), stop: true };
    return [
      { t, type: "NightPatrol", significance: 2, data: { what: "berths", who: "master", ...data } },
      { t, type: "NightPatrol", significance: 2, data: { what: "berths-boat", who: "first-lieutenant", ...data } },
    ];
  }
  const r = n.roused;
  if (r && !r.unheard && !r.counselled && t - r.t >= COUNSEL_AFTER && !n.taken && !world.service?.ended) {
    r.counselled = true;
    const p = world.shoreParties?.find((x) => x.id === world.service?.party), boat = errandBoat(world);
    // The boat away: off the beach, if our deck has seen her or her lantern; else in, and whether they are out of her is not known.
    const left = boat && p?.where !== "ship" ? (n.watch?.boatSeen || n.watch?.boatLight !== undefined ? "off" : "in") : p?.where === "ship" ? "aboard" : null;
    if (!left) return [];
    const again = n.second !== undefined && t < n.second && !n.before;
    return [{ t, type: "NightPatrol", significance: 2, data: { what: "left-to-do", who: "first-lieutenant", stop: true, left, riding: !!ours(world).crew.moored, ...(boat ? { name: boat.ship.name } : {}), ...(again ? { again: n.second } : {}) } }];
  }
  return [];
}
