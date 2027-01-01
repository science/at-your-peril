/**
 * A ship aground (docs/design/the-coast.md, model 3; CS5). After her sailing step, her keel is tested
 * against the bottom (sailing/ground.ts). Where she lacks water, the ground bears part of her weight,
 * by the water she lacks over her waterplane, and its friction on that weight takes the way off her;
 * while nothing drives her harder than the friction holds, she does not move at all. She floats when
 * the tide makes up the water she lacks, or when her sails or a pull drive her off into deeper water
 * (the pulls are in the sailing step's forces already, so a kedge or a tow heaves her off by the same
 * rule). While she is on the ground her way is kept over the ground, and not through the water as when she is afloat
 * (sailing/step.ts): the stream runs past her and does not carry her (T241, PC8: hove on, she crept up a bank the way the
 * stream set, whichever way the cable pulled). The stream's own push on a hull held in it is left out. Rock struck with way on her holes her below the waterline; held on rock as the tide falls
 * and taking much of her weight there, she bilges.
 *
 * ESTIMATES, all of them, until a source is found (the-coast.md, "Not verified"): the waterplane as
 * three quarters of her length by her beam, and its inertia; the friction by bottom; the hole's size by
 * her speed.
 */
import * as Maths from "../core/maths.ts";
import { keelOnGround, type KeelPoint } from "../sailing/ground.ts";
import type { Telemetry } from "../sailing/step.ts";
import { rocky, type Bottom } from "../coast/coast.ts";
import { RHO_SEA } from "../core/units.ts";
import type { ShipClass, ShipState } from "../ship/types.ts";
import { isSet } from "../ship/ship.ts";
import { pullSum } from "./pulls.ts";
import { draughtOf, dugUnder } from "./lighten.ts";
import { bankSide } from "./on-the-ground.ts";
import { rulingsOf } from "./rulings.ts";
import { onLandingErrand } from "./landing.ts";
import { streamAt } from "../coast/streams.ts";
import type { GameEvent, Vessel, World } from "./world.ts";

const G = 9.81;
/** The world's step (s). */
const STEP_S = 0.5;
/**
 * The share of her lost buoyancy the ground bears at each point of her keel. Bearing amidships, all of it.
 * At an end (0.45 of her length from the middle) she trims about her centre of flotation as she is lifted,
 * so the ground takes R = ρg·Aw·lacking / (1 + x²·Aw/I): with her waterplane's inertia I about Aw·L²/16
 * (ESTIMATE: a rectangle's is /12, a ship's finer ends less), about a quarter.
 */
const END_SHARE = 1 / (1 + 0.45 ** 2 * 16);
const SHARE: Record<KeelPoint, number> = { forefoot: END_SHARE, midships: 1, heel: END_SHARE };
/** Friction of a hull's bottom on each kind of ground (ESTIMATES). */
export const GROUND_FRICTION: Record<Bottom, number> = {
  mud: 0.2, sand: 0.4, shell: 0.4, gravel: 0.5, rock: 0.6, unknown: 0.4, "fine sand": 0.35, "coarse sand": 0.45, stones: 0.55, weed: 0.55,
};
/** Rock struck faster than this (m/s, about half a knot) starts a plank. */
const HOLING_SPEED = 0.25;
/** The hole's diameter (m) for each m/s she struck at, and the most (ESTIMATES: a shot hole is about 0.15 m). */
const HOLE_PER_MS = 0.06, HOLE_MOST = 0.3;
/** Clear of the ground this long (s) before she is told afloat (ESTIMATE). */
const FLOAT_TOLD = 10;
/**
 * Off the ground for less than this (s), touching again so gently (m/s) she is working on the same bank: told, and the clock let run (T284: lifting and touching every minute or two on a
 * lee bank, she stopped it each time). It stops again when she is off, with so much water (m) under her or clear so long, for then he can do something; and for harm, or the tide lost. ESTIMATES.
 */
const WORKING = 180, GENTLY = 0.75, OFF_WITH = 0.3;
/** She has touched and lifted already on this bank, and has not the water under her yet to be called off it. */
const worksYet = (world: World, v: Vessel): boolean => !!v.bumped?.times && world.t - (v.clearSince ?? world.t) < WORKING
  && !!keelOnGround(world, v.ship, { lwl: v.cls.hull.lwl, beam: v.cls.hull.beam, draught: draughtOf(v) - dugUnder(v) + OFF_WITH });
/**
 * Touching again within this long (s) of the last touch told is bumping on the same ground: each time doubles the wait before
 * she is told afloat, up to the most (s). ESTIMATES. (Found in play: on a lee bank with the tide making she lifted and touched
 * every few minutes, and each was told.)
 */
const BUMPING = 900, FLOAT_TOLD_MOST = 180;
/** Our ship on the pilot's sand, and he has said that this tide won't take her off it: lifted for a moment she is not afloat, or two of them say two things in a minute (T284). */
const STAYS_TOLD = 120;
const floatTold = (world: World, v: Vessel): number => Math.max(v === world.ships[0] && world.channel?.sand?.says === "stays" ? STAYS_TOLD : 0, Math.min(FLOAT_TOLD_MOST, FLOAT_TOLD * Maths.pow(2, v.bumped?.times ?? 0)));
/** Held on rock bearing more than this share of her weight, she bilges: a hole of this size (ESTIMATE). */
const BILGE_SHARE = 0.5, BILGE_HOLE = 0.4;
/**
 * A boat of ours touching lacks no more than this (m), measured as `keelOnGround` gives it (the end that lacks most,
 * or the mean of her three ends when she lies level), and her people go over the side and ease her off by hand
 * (boat-officer.ts, `shoveOff`): she does not bilge while they can (NB20; 4b: a cutter bearing her whole weight on
 * rock 0.18 m short of water bilged in the step she touched). ESTIMATE.
 */
export const SHOVE_MOST = 0.5;

/** Whether her people are at her and easing her off the ground by hand: a boat of ours, not lost, a little short. */
const easedByHand = (v: Vessel, lacking: number) => v.officer?.kind === "boat" && v.officer.wrecked === undefined && lacking <= SHOVE_MOST;

/** The weight (N) the ground bears of her when her keel lacks `lacking` m of water at `at`; never more than her weight. */
export function borneOf(cls: ShipClass, lacking: number, at: KeelPoint = "midships"): number {
  if (lacking <= 0) return 0;
  const { lwl, beam, displacement } = cls.hull;
  return Math.min(RHO_SEA * G * 0.75 * lwl * beam * lacking * SHARE[at], displacement * G);
}

/** Her way through the water turned into her way over the ground (`by` 1), or back again (-1). */
function byTheStream(ship: ShipState, c: { east: number; north: number }, by: 1 | -1): void {
  const h = (ship.heading * Math.PI) / 180, sin = Maths.sin(h), cos = Maths.cos(h);
  ship.u += by * (c.north * cos + c.east * sin);
  ship.v += by * (c.east * cos - c.north * sin);
}

/**
 * One step of the ground under her, after her sailing step: `prev` is where she lay before it. Returns
 * what is told: her touching ("Grounded"), floating ("Floated"), and her bilging ("Bilged").
 */
export function stepGround(world: World, v: Vessel, prev: { x: number; y: number; heading: number }, tel: Telemetry | undefined): GameEvent[] {
  if (!world.coast) return [];
  // A boat landing people is run up and shoved off by hand: the errand holds her, not the ground (night-and-boats.md, 7).
  if (onLandingErrand(v)) return [];
  const ship = v.ship, cls = v.cls, stream = streamAt(world, prev);
  // The sailing step carried her with the stream, which it cannot do on the ground.
  if (ship.aground) { ship.x -= stream.east * STEP_S; ship.y -= stream.north * STEP_S; }
  const g = keelOnGround(world, ship, v.lightened ? { lwl: cls.hull.lwl, beam: cls.hull.beam, draught: draughtOf(v) - dugUnder(v) } : cls.hull);
  if (!g) {
    // Clear of the ground: told only once she has stayed clear a while (T89: "she floats" and "she's taken the
    // ground" told in the same second, driven up a slope or lifting on the last of the flood).
    if (ship.aground) {
      const from = ship.aground.since;
      if (!v.layAground || world.t - from > v.layAground.to - v.layAground.from) v.layAground = { from, to: world.t };
      delete ship.aground; v.clearSince = world.t; delete v.floatSaid; if (v.bumped) v.bumped.lifted = world.t; byTheStream(ship, stream, -1);
    }
    if (v.clearSince === undefined || world.t - v.clearSince < floatTold(world, v) || worksYet(world, v)) return [];
    delete v.clearSince;
    // Told of it already, by whoever spoke first, he is not told again; and where the tide had no more to give her and she came off under sail, it is the sails that did it (a night's play, 2027-01-01).
    const said = v.floatSaid; delete v.floatSaid;
    const sails = world.channel?.sand?.says === "stays" && v === world.ships[0] && v.cls.sails.some((s) => isSet(ship.sails[s.id]!)) && !v.anchors?.some((a) => a.where === "down");
    return [{ t: world.t, type: "Floated", significance: said ? 0 : 2, data: { ...(said ? { said } : {}), ...(sails ? { sails } : {}) } }];
  }
  const events: GameEvent[] = [];
  if (!ship.aground) byTheStream(ship, stream, 1);
  const borne = borneOf(cls, g.lacking, g.at);
  const speed = Maths.hypot(ship.u, ship.v);
  if (!ship.aground) {
    // On again before she was told afloat: the same grounding, nothing new to tell.
    if (v.clearSince !== undefined) delete v.clearSince;
    else {
      const was = v.bumped;
      v.bumped = { t: world.t, times: v.bumped && world.t - v.bumped.t < BUMPING ? v.bumped.times + 1 : 0 };
      const side = bankSide(world, v), again = !!v.bumped.times && was?.lifted !== undefined && world.t - was.lifted < WORKING && speed < GENTLY && !rocky(g.bottom);
      events.push({ t: world.t, type: "Grounded", significance: again ? 1 : 3, data: { ...(again ? { again } : {}), at: g.at, bottom: g.bottom, speedKn: speed / 0.514444, ...(side ? { side } : {}) } });
    }
    if (rocky(g.bottom) && speed > HOLING_SPEED) hole(world, v, Math.min(HOLE_MOST, HOLE_PER_MS * speed), "struck");
  }
  // Rewritten each step: what stays with her (when she took the ground, and when she bilged) is carried over; her bottom stove in, she has bilged though she lifts and comes down again.
  const bilged = ship.aground?.bilged ?? v.bilged;
  ship.aground = { since: ship.aground?.since ?? world.t, at: g.at, lacking: g.lacking, borne, bottom: g.bottom, ...(bilged !== undefined ? { bilged } : {}) };

  // The friction takes the way off her, by her mass and the water she carries with her.
  const mass = cls.hull.displacement * (1 + cls.hull.addedMassSurge);
  const loss = (GROUND_FRICTION[g.bottom] * borne / mass) * STEP_S;
  const after = Math.max(0, speed - loss);
  const driven = tel ? driveOn(ship, tel) : 0;
  if (after === 0 && driven <= GROUND_FRICTION[g.bottom] * borne) {
    // Held: she lies where she lay, her way and her swing gone.
    ship.x = prev.x; ship.y = prev.y; ship.heading = prev.heading;
    ship.u = 0; ship.v = 0; ship.r = 0;
  } else if (speed > 0) {
    const k = after / speed;
    ship.u *= k; ship.v *= k; ship.r *= k;
  }

  // Held on rock with the tide leaving her, the rock takes her weight through her bottom: she bilges.
  if (rocky(g.bottom) && borne > BILGE_SHARE * cls.hull.displacement * G && ship.aground.bilged === undefined && !easedByHand(v, g.lacking)) {
    ship.aground.bilged = v.bilged = world.t;
    hole(world, v, BILGE_HOLE, "bilged");
    events.push({ t: world.t, type: "Bilged", significance: 3, data: {} });
  }
  return events;
}

/** The force (N) her sails, her windage and her pulls put on her along the ground: what the friction must hold. */
function driveOn(ship: ShipState, tel: Telemetry): number {
  const f = tel.forces, h = (ship.heading * Math.PI) / 180, sh = Maths.sin(h), ch = Maths.cos(h);
  // Her sails and windage from her own frame into the world's, with the pulls (a kedge's cable, a tow) beside them.
  const x = f.sails.x + f.windage.x, y = f.sails.y + f.windage.y;
  const pull = pullSum(ship);
  return Maths.hypot(x * sh + y * ch + pull.fx, x * ch - y * sh + pull.fy);
}

/** A hole in her bottom, low on the side she lies over to. */
function hole(world: World, v: Vessel, d: number, how: "struck" | "bilged"): void {
  const r = rulingsOf(v);
  (r.holes ??= []).push({ z: -0.8 * v.cls.hull.draught, side: v.ship.heel < 0 ? "larboard" : "starboard", d, at: world.t, ...(how === "bilged" ? { unreachable: true } : {}) });
}
