/**
 * The ship gives way to her own boat (tickets.md, T41). Found at seed 1 in the first command: the cutter, away to
 * her prize, lay in irons by her own ship, and the sloop, keeping station on the Marie-Jeanne, turned onto her; the
 * officer of the watch cried out and nothing gave way.
 *
 * Whoever has the helm on the master's orders (keeping station, steering a vessel's course or a route, or holding a
 * course) looks along his way for a boat of ours. If his course will bring her within close quarters, and she cannot
 * keep clear (lying to, pulling, in irons, with no way on her) or the ship is the one closing, he gives way: he bears
 * up or luffs, by as little as passes her clear, says so, and steers that until she is past. A boat that can keep
 * clear of the ship does (T39: she passes astern of a ship under way), so it is the ship that gives way to one that
 * cannot. The officer of the watch's cry at close quarters (world.ts) is the floor, and is as it was.
 */
import { ropesOf } from "./berths.ts";
import * as Maths from "../core/maths.ts";
import { besideHer } from "./boat-at-work.ts";
import { norm180 } from "../core/angles.ts";
import { setHelmOrder } from "../crew/helmsman.ts";
import { bearingTo, closestApproach } from "../core/relative.ts";
import { boatOfficerOf, meantClose } from "./boat-officer.ts";
import { boatName } from "./boats.ts";
import { overGround } from "./reckoning.ts";
import type { GameEvent } from "./types.ts";
import type { Vessel, World } from "./world.ts";
import type { HelmOrder } from "../crew/helmsman.ts";
import { streamAt } from "../coast/streams.ts";

/**
 * He looks this far ahead (s: a ship answers her helm slowly at a few knots, and the officer of the watch cries out
 * 45 s from touching), and passes a boat with this much water between her and our side (m).
 */
export const GIVE_WAY_LOOK = 150, GIVE_WAY_ROOM = 20;
/** A boat with less way than this (m/s, about a knot) cannot keep clear of a ship. */
const HELPLESS_WAY = 0.5;
/** He turns by this much at least, and at most (deg), and keeps this far off the wind's eye beyond close-hauled. */
const LEAST_TURN = 10, MOST_TURN = 90, TURN_STEP = 5, OFF_WIND = 5;
/** Past her (her bearing this far abaft the bow, deg) or opening from her, he goes back to his work. */
const PASSED = 100;
/** Come to within this of his new heading (deg), he looks again whether it clears her. */
const STEADY = 5;

/** The water he leaves between a boat's centre and ours (m): her half-length and ours, and the room. */
function room(me: Vessel, boat: Vessel): number {
  return me.cls.hull.lwl / 2 + boat.cls.hull.lwl / 2 + GIVE_WAY_ROOM;
}

/** Where a boat of ours will pass the ship on `heading` at her present speed: the time and distance of closest approach. */
function passing(world: World, me: Vessel, boat: Vessel, heading: number) {
  const g = overGround(me.ship, streamAt(world, me.ship)), speed = Math.max(Maths.hypot(g.east, g.north), 0.5), h = (heading * Math.PI) / 180;
  const b = overGround(boat.ship, streamAt(world, boat.ship));
  return closestApproach({ x: me.ship.x, y: me.ship.y, east: speed * Maths.sin(h), north: speed * Maths.cos(h) }, { x: boat.ship.x, y: boat.ship.y, east: b.east, north: b.north });
}

/** A boat of ours that his present course runs down, within the look ahead; and whether she cannot keep clear of us. */
function inTheWay(world: World, me: Vessel, heading: number): Vessel | null {
  let best: { boat: Vessel; t: number } | null = null;
  for (const boat of world.ships.slice(1)) {
    const o = boatOfficerOf(boat);
    if (!o || meantClose(boat) || o.duty === "in-tow" || o.duty === "making-sail" || besideHer(me, boat)) continue;
    // The boat he keeps station on, or steers after, he means to be near: he heaves to astern of her (the boat ahead).
    if (me.crew.station?.vessel === boat.id || me.crew.herCourse?.vessel === boat.id) continue;
    // Abaft his beam she is past him, as `past` has it: bearing up for her there he left off at once, and began again (T186).
    if (abaft(me, boat)) continue;
    const cpa = passing(world, me, boat, heading);
    if (cpa.t <= 0 || cpa.t > GIVE_WAY_LOOK || cpa.distance >= room(me, boat)) continue;
    if (!cannotKeepClear(world, me, boat)) continue;
    if (!best || cpa.t < best.t) best = { boat, t: cpa.t };
  }
  return best?.boat ?? null;
}

/** She is lying to, pulling, in irons or without way; or the ship is closing her faster than she closes the ship. */
function cannotKeepClear(world: World, me: Vessel, boat: Vessel): boolean {
  const o = boatOfficerOf(boat)!;
  if (o.duty === "lying-to" || o.duty === "lying-by" || o.oars || o.irons || o.signalled || Math.abs(boat.ship.u) < HELPLESS_WAY) return true;
  const dx = boat.ship.x - me.ship.x, dy = boat.ship.y - me.ship.y, d = Maths.hypot(dx, dy) || 1;
  const ours = overGround(me.ship, streamAt(world, me.ship)), hers = overGround(boat.ship, streamAt(world, boat.ship));
  return (ours.east * dx + ours.north * dy) / d >= -(hers.east * dx + hers.north * dy) / d;
}

/**
 * The least turn from `from` that passes `boat` clear, bearing up if any turn that way will do it, else luffing (a
 * ship answers the helm off the wind; working her sails for a station she is slow to come up), never inside
 * close-hauled; on `only` that side, if given. If no turn clears her, the one that passes her widest.
 */
function clearHeading(world: World, me: Vessel, boat: Vessel, from: number, only?: 1 | -1): { heading: number; side: 1 | -1 } {
  const wind = world.wind.meanDir, close = me.crew.weatherliness.closeHauledTwa + OFF_WIND;
  const up: 1 | -1 = norm180(wind - from) >= 0 ? -1 : 1; // the wind on her starboard side: she bears up to larboard
  const sides = only ? [only] : [up, -up as 1 | -1];
  let best = { heading: from, side: sides[0]!, distance: -Infinity };
  for (const side of sides) {
    for (let turn = LEAST_TURN; turn <= MOST_TURN; turn += TURN_STEP) {
      const heading = Math.round((from + side * turn + 360) % 360);
      if (Math.abs(norm180(wind - heading)) < close) continue;
      const cpa = passing(world, me, boat, heading);
      if (cpa.t <= 0 || cpa.distance >= room(me, boat)) return { heading, side };
      if (cpa.distance > best.distance) best = { heading, side, distance: cpa.distance };
    }
  }
  return best;
}

/** Whether she lies abaft his beam. */
const abaft = (me: Vessel, boat: Vessel): boolean => Math.abs(norm180(bearingTo(me.ship, boat.ship) - me.ship.heading)) > PASSED;

/** Whether she is past: abaft his beam, or opening from him. */
function past(world: World, me: Vessel, boat: Vessel): boolean {
  if (abaft(me, boat)) return true;
  return passing(world, me, boat, me.ship.heading).t <= 0;
}

/**
 * She is past (T52): under the captain's own course or wind, the master steers it again and says so ("Back on
 * northeast, sir"). A station, chase or route takes back its own helm, and nothing is said.
 */
function backOnCourse(world: World, me: Vessel, order: HelmOrder | undefined): GameEvent[] {
  if (!order || (order.kind !== "course" && order.kind !== "wind")) return [];
  setHelmOrder(me.crew.helm, order);
  return [{ t: world.t, type: "BackOnCourse", significance: 1, data: order.kind === "course" ? { heading: order.heading } : { wind: true } }];
}

/** Each step, before the crew's: give way to a boat of ours his course runs down, or go back to his work once she is past. */
export function giveWay(world: World, me: Vessel): GameEvent[] {
  const crew = me.crew, held = crew.giveWay;
  const conning = !!crew.station || !!crew.herCourse || !!crew.route || crew.helm.order.kind === "course" || crew.helm.order.kind === "wind" || !!held;
  if (!conning || crew.manoeuvre || crew.task?.kind === "alongside" || ropesOf(me).length) { delete crew.giveWay; return []; }
  if (held) {
    const boat = world.ships.find((v) => v.id === held.vessel);
    if (!boat || !boatOfficerOf(boat) || past(world, me, boat)) { delete crew.giveWay; return backOnCourse(world, me, held.order); }
    // She may have drifted into his new way: he turns further, the same way.
    const cpa = passing(world, me, boat, held.heading);
    if (Math.abs(norm180(held.heading - me.ship.heading)) < STEADY && cpa.t > 0 && cpa.distance < room(me, boat)) held.heading = clearHeading(world, me, boat, held.from, held.side).heading;
    return [];
  }
  const boat = inTheWay(world, me, me.ship.heading);
  if (!boat) return [];
  const { heading, side } = clearHeading(world, me, boat, me.ship.heading);
  // Under the captain's own course or wind, with no station, chase or route to go back to, he keeps it to steer again (T52).
  const own = !crew.station && !crew.herCourse && !crew.route ? { order: { ...crew.helm.order } } : {};
  crew.giveWay = { vessel: boat.id, heading, from: Math.round(me.ship.heading), side, ...own };
  const wind = world.wind.meanDir, up = Math.abs(norm180(wind - heading)) > Math.abs(norm180(wind - me.ship.heading));
  return [{ t: world.t, type: "GivingWay", significance: 2, data: { boat: boat.id, name: boatName(me.cls, boat.id), up } }];
}
