/**
 * Our ship's boats in the world (docs/design/the-boat-ahead.md, model 2). The evolutions
 * themselves, their stages, times and dangers, are the crew's (crew/boats.ts). This module
 * gives the orders, and puts the boat in the world and takes her out of it:
 *
 * - "Hoist out the cutter." When she is lowered and unhooked she becomes a vessel of her own,
 *   under the ship's lee, held alongside by her boat rope (a line from well forward in the ship
 *   to the boat's bow, by which she lies abreast the main mast) while her crew go down into
 *   her. On the boat rope she goes wherever the ship goes.
 * - "Hoist in the cutter", when she lies on her boat rope. She leaves the world as she is swayed
 *   up out of the water.
 * - Stove against the side, she is lost for the day: hoisting out, no vessel ever appears;
 *   hoisting in, the vessel is gone.
 */
import { norm180 } from "../core/angles.ts";
import { toKnots } from "../core/units.ts";
import { boatWorkInHand, startHoistIn, startHoistOut, stepBoats, type BoatAnswer, type BoatEvent, type BoatWorkKind } from "../crew/boats.ts";
import type { Weatherliness } from "../crew/master.ts";
import { CUTTER } from "../ship/classes/cutter.ts";
import { bodyToWorld } from "../ship/outline.ts";
import type { ShipClass } from "../ship/types.ts";
import type { GameEvent } from "./types.ts";
// world.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import { addVessel, DT, ours, removeVessel, type Vessel, type World } from "./world.ts";

/** The boat sent away in working up, by her id in the ship's class. */
export const FIRST_CUTTER = "first-cutter";

/** The vessel class each kind of boat sails as (`BoatSpec.vessel`). */
const VESSEL_CLASSES: Record<string, ShipClass> = { [CUTTER.id]: CUTTER };

/**
 * How close the cutter lies and what she makes good, leeway counted
 * (test/trials/cutter-calibration.test.ts: 62° is the research's close-hauled course).
 */
export const CUTTER_WEATHERLINESS: Weatherliness = { closeHauledTwa: 62, madeGoodTwa: 73 };

/** Clear water between the ship's side and a boat on her boat rope (m). */
const ALONGSIDE_GAP = 0.8;

/** A boat held alongside: the vessel, and where she lies in the ship's body axes (m, +x forward, +y to starboard). */
export interface BoatRope {
  vessel: string;
  x: number;
  y: number;
}

export type HoistAnswer = BoatAnswer | { ok: false; why: "not alongside" };

/** What the boat is called on deck: the first cutter is "the cutter". */
export function boatName(cls: ShipClass, id: string): string {
  return (cls.boats?.find((b) => b.id === id)?.name ?? id).replace(/^first /, "");
}

/** The boat as a vessel in the world, or null while she is aboard (or lost). */
export function boatVessel(world: World, id: string = FIRST_CUTTER): Vessel | null {
  return world.ships.slice(1).find((v) => v.id === id) ?? null;
}

/** The boat lying alongside on her boat rope, if one is. */
export function boatAlongside(world: World): string | null {
  return ours(world).boatRope?.vessel ?? null;
}

const windKn = (world: World) => toKnots(world.wind.meanSpeed);

/** "Hoist out the cutter": begin, or say why not. With way on the ship she may be stove (crew/boats.ts). */
export function hoistOut(world: World, id: string = FIRST_CUTTER): HoistAnswer {
  const me = ours(world);
  return startHoistOut(me.boats, id, windKn(world), me.ship.crew);
}

/** "Hoist in the cutter": only when she lies alongside on her boat rope. */
export function hoistIn(world: World, id: string = FIRST_CUTTER): HoistAnswer {
  const me = ours(world);
  if (me.boats.boats[id]?.stage === "afloat" && !me.boats.work && me.boatRope?.vessel !== id) return { ok: false, why: "not alongside" };
  return startHoistIn(me.boats, id, windKn(world), me.ship.crew);
}

/** A boat on her boat rope keeps her place alongside: called after the ship has moved. */
export function holdBoat(world: World): void {
  const me = ours(world), rope = me.boatRope;
  if (!rope) return;
  const boat = boatVessel(world, rope.vessel);
  if (!boat) { me.boatRope = null; return; }
  const at = bodyToWorld(me.ship, rope.x, rope.y);
  Object.assign(boat.ship, { x: at.x, y: at.y, heading: me.ship.heading, u: me.ship.u, v: me.ship.v, r: me.ship.r, rudder: 0, rudderCmd: 0 });
}

/** She takes the water under the lee, abreast the main mast, on her boat rope, her masts not yet stepped. */
function launch(world: World, id: string): void {
  const me = ours(world);
  const cls = VESSEL_CLASSES[me.boats.boats[id]!.vessel!]!;
  const lee = norm180(world.wind.meanDir - me.ship.heading) > 0 ? -1 : 1; // the wind on the starboard side: the lee is larboard
  const rope: BoatRope = { vessel: id, x: 0, y: lee * (me.cls.hull.beam / 2 + cls.hull.beam / 2 + ALONGSIDE_GAP) };
  const at = bodyToWorld(me.ship, rope.x, rope.y);
  addVessel(world, {
    id, cls, name: boatName(me.cls, id), preset: "bare poles", heading: me.ship.heading, speedKn: toKnots(me.ship.u),
    x: at.x, y: at.y, weatherliness: CUTTER_WEATHERLINESS,
  });
  me.boatRope = rope;
  holdBoat(world);
}

/** She is out of the water, or a wreck: no longer a vessel in the world. */
function unship(world: World, id: string): void {
  removeVessel(world, id);
}

/** One step of the evolution in hand, and what it does to the world. */
export function stepBoatWork(world: World): GameEvent[] {
  const me = ours(world), work = me.boats.work;
  if (!work) return [];
  const kind: BoatWorkKind = work.kind, t = world.t;
  const raw = stepBoats(me.boats, { windKn: windKn(world), wayKn: toKnots(me.ship.u), crew: me.ship.crew }, DT, world.rng);
  return raw.map((e: BoatEvent): GameEvent => {
    const data = { boat: e.boat, name: boatName(me.cls, e.boat), kind };
    switch (e.type) {
      case "BoatStage": return { t, type: "BoatStage", significance: 0, data: { ...data, stage: e.stage } };
      case "BoatInWater":
        launch(world, e.boat);
        return { t, type: "BoatInWater", significance: 0, data };
      case "BoatManned": return { t, type: "BoatHoistedOut", significance: 2, data };
      case "BoatOutOfWater":
        unship(world, e.boat);
        return { t, type: "BoatOutOfWater", significance: 0, data };
      case "BoatStowed": return { t, type: "BoatStowed", significance: 2, data };
      case "BoatStove":
        unship(world, e.boat);
        return { t, type: "BoatStove", significance: 3, data: { ...data, cause: e.cause } };
    }
  });
}

const STAGE_WORDS: Record<string, string> = {
  "clear away": "clearing away", "hook on": "hooking on", "sway up": "swaying up", "sway out": "swaying out",
  lower: "lowering", "man the boat": "manning her", "sway in": "swaying in", "lower into the chocks": "lowering her into the chocks",
};

/**
 * What the captain can see of his boats, for `status`: the evolution in hand with its stage and
 * the whole minutes it has still to run, a boat alongside or away, a boat stove. Null when all
 * are stowed. `minutes` puts a number of seconds in words ("five minutes").
 */
export function boatsReport(world: World, minutes: (seconds: number) => string): string | null {
  const me = ours(world), work = boatWorkInHand(me.boats);
  if (work) {
    const left = minutes(Math.max(1, Math.round(work.left / 60)) * 60);
    return `Hoisting ${work.kind === "hoist-out" ? "out" : "in"} the ${boatName(me.cls, work.boat)}: ${STAGE_WORDS[work.stage] ?? work.stage}, ${left} more`;
  }
  for (const [id, b] of Object.entries(me.boats.boats)) {
    const name = boatName(me.cls, id);
    if (b.stage === "stove") return `The ${name} is stove`;
    if (b.stage === "afloat") return me.boatRope?.vessel === id ? `The ${name} lies alongside under our lee, manned` : `The ${name} is away`;
  }
  return null;
}
