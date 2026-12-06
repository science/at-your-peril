/**
 * The officer of the boat (docs/design/the-boat-ahead.md, model 3): a midshipman in the cutter
 * with her crew, commanding her by rule. No AI.
 *
 * - "Away the cutter." Still on the boat rope he makes the sail the wind allows. When it draws
 *   he casts off, sheers off to leeward until he is clear of the side, and then sails his
 *   course: a few legs, each a reach, laid from the dice as he casts off. The captain is not
 *   told the course.
 * - At the end of it he lowers his sails and lies to, his crew holding her with the oars.
 * - "Recall the cutter." He leaves whatever he is doing and comes back. He makes first for a
 *   gate to leeward of the ship (round her stern, well clear of it, if he is to windward of
 *   her). The gate lies off her quarter or off her bow, whichever lets him run in on a reach:
 *   beside a ship hove to it is ahead of her, and he comes in on the other tack. From the gate
 *   he runs in toward his place under her lee, letting fly his sheets to slow as he closes. Within a heaving line's reach of his
 *   place, at little more than the ship's own speed, a line is hove to him and the boat is
 *   hauled alongside. He will not come alongside a ship with way on her: he stands by under her
 *   lee, and the captain is told.
 *
 * He steers through the pilot's code (crew/pilot.ts) and works his sails through the master's
 * (crew/master.ts), as the frigate's officers do. His chance is the boat's own, so nothing he
 * does moves the world's dice.
 */
import { norm180 } from "../core/angles.ts";
import { bearingTo } from "../core/relative.ts";
import type { Rng } from "../core/rng.ts";
import type { Pt } from "../core/shapes.ts";
import { CABLE, toKnots } from "../core/units.ts";
import { makeSail } from "../crew/master.ts";
import { followRoute, keep, navigateTo } from "../crew/pilot.ts";
import { groundVelocity } from "../sailing/apparent.ts";
import type { Env } from "../sailing/step.ts";
import { bodyToWorld, worldToBody } from "../ship/outline.ts";
import { isSet } from "../ship/ship.ts";
import { TRIM_GROUPS } from "../ship/types.ts";
import { ALONGSIDE_GAP, boatName, boatVessel, FIRST_CUTTER } from "./boats.ts";
import type { GameEvent } from "./types.ts";
// world.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import { DT, ours, rngOf, type Vessel, type World } from "./world.ts";

export type BoatDuty = "making-sail" | "leading" | "lying-to" | "returning";

export interface BoatOfficer {
  duty: BoatDuty;
  /** When the duty began (s). */
  since: number;
  /** The turning points of his course, in order (m). At the last he lies to. Empty until he casts off. */
  course: Pt[];
  /** The point he is making for, an index into `course`; its length when the course is run. */
  leg: number;
  /** The sail plan he has ordered. */
  plan: string;
  /** He has got clear of the ship's side since casting off; until then he sheers off on `sheer` (deg true). */
  clear: boolean;
  sheer: number;
  /** Recalled with way on the ship: he stands by, and has told the captain so. */
  standingOff: boolean;
  /** Coming alongside: he has made his gate and is running in to his place. */
  runIn: boolean;
  /** The way in he has chosen (kept unless the other becomes much the better). */
  wayIn?: WayIn;
  /** A course given him (a test's); else it is laid from the boat's dice as he casts off. */
  given?: Pt[];
  /** What he has to report at the next step. */
  say: Said[];
}

/** A report for the captain, to be stamped with the time of the step it is made in. */
export type Said = Omit<GameEvent, "t">;

export type AwayAnswer = { ok: true } | { ok: false; why: "not afloat" | "in hand" | "stove" | "away" | "hauling in" };
export type RecallAnswer = { ok: true } | { ok: false; why: "not away" | "returning" };

/** The reaching band: how far off the wind every leg lies (deg). ships-boats.md: she is at her best on a reach. */
const BAND: [number, number] = [70, 140];
/** How long a leg is (cables), and how many there are. */
const LEG_CABLES: [number, number] = [3, 5];
const LEGS = 4;
/** The least alteration of course at a turn (deg): two points, so that each turn is worth a signal. */
const MIN_TURN = 22.5;
/** He has reached a turning point within this (m). */
const ARRIVAL = 20;
/** Beating up to a point, how far he stands either side of the wind's line through it (m). */
const LANE = 150;

/** Casting off, he sheers this far off the ship's heading, to leeward (deg), until he is this far from her (m). */
const SHEER = 35;
const CLEAR = 60;

/** Lying to on her oars, her way along her keel dies away with this time constant (s). */
const OARS_HOLD = 3;

/** The cutter's sail by the wind (ships-boats.md, sail limits): the mean wind (kn) at which he takes each step down. */
const PLANS = ["both lugs", "reefed main lug", "double-reefed lugs", "double-reefed fore lug"];
const REEF_AT = [17, 22, 28];
/** He shakes a reef out when the wind has fallen this far under the limit that made him take it (kn). */
const SHAKE_OUT_UNDER = 2;

/**
 * Coming alongside. Under the ship's lee, within a heaving line's reach of his place (m), at no more than this
 * over the ship's own speed (m/s), a line is hove to him: his bowman takes a turn with it, the sails come
 * down, and the boat is hauled in to her place (boats.ts).
 */
const HEAVE = 25;
const HEAVE_SPEED = 1.5;
/**
 * The way he allows himself (m/s over the ship's) by the distance still to go: this much at his place, and
 * more by this factor for each metre further off. With her sheets flying a boat's way falls off by about
 * 0.028 of itself for each metre run (measured: 5.1 to 3.0 knots in 36 m), so this is a little inside what she can do.
 */
const WAY_AT_PLACE = 0.8;
const WAY_PER_METRE = 0.022;
/** Steering for a drifting mark, he allows for her drift over the time he will take, at most this (s), reckoned at no less than this closing speed (m/s). */
const LEAD_MOST = 30;
const LEAD_SLOWEST = 0.5;
/**
 * The run in to his place is a reach, as near this far off the wind (deg) as the way the ship lies allows, so
 * that he can both lie it and check his way. It meets the line of her side from leeward at between the least
 * and the most angle (deg): a ship lying to yaws through 15 or 20 degrees, and on a flatter run in her bow
 * swings across his path. The gate it starts from is this far from his place (m), and is made within the
 * last (m). He keeps to the way in he has chosen unless the other is better by the margin (deg).
 */
const RUN_IN_OFF_WIND = 82;
const MEET_LEAST = 14;
const MEET_MOST = 60;
const RUN_IN = 120;
const GATE_REACHED = 20;
const KEEP_WAY_IN = 25;
/** To windward of her he passes this far astern of her stern (m). */
const ROUND_STERN = 25;
/**
 * Until he runs in he keeps this far to leeward of her centre line (m), or as far as the gate lies less a
 * margin if that is nearer. Nearer than that he bears away, steering for a point this far further out and
 * as far along her as the gate lies.
 */
const KEEP_OUT = 40;
const BEAR_AWAY = 50;
/** Beating up to the gate he stands no further than this either side of the wind's line through it (m). */
const RETURN_LANE = 80;
/**
 * He looks ahead: if the way he has over the ship would bring him, within this many seconds, inside a box
 * round her hull this much larger than it fore and aft and on each side (m), he turns away, to leeward of
 * her (to windward of her, down her side toward her stern). Running in he must enter the box, and does so
 * as long as his way is no more than this many times what the distance allows, or this (m/s) if that is more.
 */
const LOOK_AHEAD = 20;
const BOX_FORE_AFT = 15;
const BOX_ABEAM = 12;
const RUN_IN_TOO_FAST = 2;
const RUN_IN_WAY_LEAST = 1.2;
/** Running in, this far past his place (m) he has overshot, and goes round again. */
const OVERSHOT = 10;
/** He will not come alongside with more way on the ship than this (kn), and comes in again when it has fallen to the second. */
const TOO_MUCH_WAY = 2;
const WAY_OFF = 1.5;
/** Standing by: this far out on the lee quarter (m). */
const STAND_BY = 50;

/**
 * A course for the boat from where she lies: LEGS reaches, all with the wind on the side given
 * (+1 starboard, as norm180(wind − heading) has it), each BAND off the wind and LEG_CABLES long,
 * each turn at least MIN_TURN. The turning points, in order.
 */
export function layCourse(rng: Rng, from: Pt, windFrom: number, side: 1 | -1): Pt[] {
  const out: Pt[] = [];
  let at = from, last: number | null = null;
  for (let i = 0; i < LEGS; i++) {
    let twa = rng.range(BAND[0], BAND[1]);
    while (last !== null && Math.abs(twa - last) < MIN_TURN) twa = rng.range(BAND[0], BAND[1]);
    last = twa;
    const heading = ((windFrom - side * twa) * Math.PI) / 180, length = rng.range(LEG_CABLES[0], LEG_CABLES[1]) * CABLE;
    at = { x: at.x + length * Math.sin(heading), y: at.y + length * Math.cos(heading) };
    out.push(at);
  }
  return out;
}

/** The most way a boat coming alongside allows herself (m/s over the ship's) with this far still to go (m). */
export function wayFor(left: number): number {
  return WAY_AT_PLACE * Math.exp(WAY_PER_METRE * Math.max(0, left - HEAVE));
}

/** The sail plan for a mean wind (kn). Given the plan he has, a reef stays in until the wind is well under its limit. */
export function planFor(windKn: number, now?: string): string {
  let n = REEF_AT.filter((k) => windKn >= k).length;
  let have = now ? PLANS.indexOf(now) : -1;
  while (have > n && windKn <= REEF_AT[have - 1]! - SHAKE_OUT_UNDER) have--;
  if (have > n) n = have;
  return PLANS[n]!;
}

/** The officer of the boat while he has her away, or is taking her away or bringing her back; else null. */
export function officerOf(world: World, id: string = FIRST_CUTTER): BoatOfficer | null {
  return boatVessel(world, id)?.officer ?? null;
}

const windKn = (world: World) => toKnots(world.wind.meanSpeed);
const named = (world: World, id: string) => ({ boat: id, name: boatName(ours(world).cls, id) });
const setSail = (world: World, boat: Vessel, plan: string) => makeSail(boat.crew, boat.ship, boat.cls, plan, windKn(world));

/** "Away the cutter": she makes sail on her boat rope, casts off, and stands away on her course (`course` for a test; else laid from her dice). */
export function awayBoat(world: World, id: string = FIRST_CUTTER, course?: Pt[]): AwayAnswer {
  const me = ours(world), b = me.boats.boats[id];
  if (me.boats.work?.boat === id) return { ok: false, why: "in hand" };
  if (b?.stage === "stove") return { ok: false, why: "stove" };
  const boat = boatVessel(world, id);
  if (!b || b.stage !== "afloat" || !boat) return { ok: false, why: "not afloat" };
  if (me.boatRope?.vessel === id && me.boatRope.to) return { ok: false, why: "hauling in" }; // she has the line, and is not yet in her place
  if (boat.officer || me.boatRope?.vessel !== id) return { ok: false, why: "away" };
  const plan = planFor(windKn(world));
  boat.officer = { duty: "making-sail", since: world.t, course: [], leg: 0, plan, clear: false, sheer: 0, standingOff: false, runIn: false, say: [] };
  if (course) boat.officer.given = course;
  setSail(world, boat, plan);
  return { ok: true };
}

/** "Recall the cutter": she leaves her course, or makes sail again where she lies, and comes back. */
export function recallBoat(world: World, id: string = FIRST_CUTTER): RecallAnswer {
  const boat = boatVessel(world, id), o = boat?.officer;
  if (!boat || !o) return { ok: false, why: "not away" };
  if (o.duty === "returning") return { ok: false, why: "returning" };
  if (o.duty === "making-sail") { // not yet cast off: her sails come down again, and she lies as she lay
    boat.officer = null;
    setSail(world, boat, "bare poles");
    return { ok: true };
  }
  if (o.duty === "lying-to") setSail(world, boat, o.plan);
  o.duty = "returning";
  o.since = world.t;
  o.clear = true;
  o.standingOff = false;
  o.runIn = false;
  delete o.wayIn;
  boat.crew.route = null;
  return { ok: true };
}

/** Whether a boat away from the ship is meant to be close to her just now: shoving off, or coming back. */
export function meantClose(v: Vessel): boolean {
  return !!v.officer && (!v.officer.clear || v.officer.duty === "returning");
}

/** One step of the officer's command, before his boat is stepped. What he reports is for the captain. */
export function commandBoat(world: World, boat: Vessel, env: Env): Said[] {
  const o = boat.officer;
  if (!o) return [];
  const said = o.say.splice(0);
  const me = ours(world);
  if (o.duty !== "lying-to") {
    const plan = planFor(windKn(world), o.plan);
    if (plan !== o.plan) {
      o.plan = plan;
      setSail(world, boat, plan);
    }
  }
  if (o.duty === "making-sail") {
    const rope = me.boatRope;
    if (!rope || rope.vessel !== boat.id) boat.officer = null; // she is no longer on her boat rope: nothing to cast off
    else if (boat.cls.presets[o.plan]!.every((e) => isSet(boat.ship.sails[e.sail]!))) {
      const lee = Math.sign(rope.y) || 1; // the side of the ship she lies on; the wind is on the other
      me.boatRope = null;
      o.duty = "leading";
      o.since = world.t;
      o.sheer = me.ship.heading + lee * SHEER;
      o.course = o.given ?? layCourse(rngOf(world, boat), { x: boat.ship.x, y: boat.ship.y }, world.wind.meanDir, lee > 0 ? -1 : 1);
      said.push({ type: "BoatAway", significance: 1, data: named(world, boat.id) });
    }
  }
  if (o.duty === "leading") {
    if (!o.clear) {
      if (Math.hypot(boat.ship.x - me.ship.x, boat.ship.y - me.ship.y) < CLEAR) keep(boat.crew, { kind: "course", heading: o.sheer });
      else {
        o.clear = true;
        followRoute(boat.crew, o.course.map((point) => ({ kind: "reach" as const, point, arrival: ARRIVAL })), { lane: LANE });
      }
    } else if (!boat.crew.route) {
      o.duty = "lying-to";
      o.since = world.t;
      o.leg = o.course.length;
      setSail(world, boat, "bare poles");
      said.push({ type: "BoatLyingTo", significance: 2, data: named(world, boat.id) });
    } else o.leg = boat.crew.route.index;
  }
  // Lying to, her crew hold her with the oars: what way the wind gives her along her keel is taken off, and
  // she only drifts to leeward. (Under bare poles alone she drives astern at a knot, down her own wake and
  // onto a ship following her.) Boats are not yet rowed anywhere: this is all the oars do.
  if (o.duty === "lying-to") boat.ship.u *= Math.exp(-DT / OARS_HOLD);
  if (o.duty === "returning") said.push(...comeAlongside(world, boat, o, env));
  return said;
}

/** Let fly or haul aft every sheet. Left alone while he tacks or wears: the manoeuvre works them. */
function sheets(boat: Vessel, fly: boolean): void {
  if (boat.crew.manoeuvre) return;
  for (const g of TRIM_GROUPS) {
    const t = boat.ship.trim[g];
    if (fly && t.mode === "auto") t.mode = "luff";
    else if (!fly && t.mode === "luff") t.mode = "auto";
  }
}

/** Which way he runs in along the ship's side: toward her bow (heading much as she heads), or toward her stern. */
export type WayIn = "fore" | "aft";

export interface AlongsideMarks {
  /** His place under the lee, and the gate he runs in from, in the ship's body axes (m, +x forward, +y to starboard). */
  place: Pt;
  gate: Pt;
  way: WayIn;
  /** The run in: its direction in the ship's body axes (a unit vector), and how far off the wind it lies (deg). */
  track: Pt;
  twa: number;
}

/**
 * Where a boat coming alongside steers. `halfBeams` is half the ship's beam and half the boat's
 * (m); `lee` is +1 when the ship's lee side is starboard; `shipTwa` is how far off the wind the
 * ship lies (deg, 0 to 180).
 *
 * The boat must reach her place from leeward, and she cannot sail close to the wind. Beside a
 * ship lying close to the wind (hove to, about 60 degrees off it) no course toward her bow will
 * do: the only reach that meets her lee side comes from ahead, on the other tack, toward her
 * stern, and the boat rounds to as she catches the rope. Beside a ship lying broad off the wind
 * the boat runs up from astern. Of the two ways in, each tried at every angle to the ship's side
 * from MEET_LEAST to MEET_MOST, he takes the one nearest RUN_IN_OFF_WIND off the wind.
 */
export function alongsideMarks(halfBeams: number, lee: 1 | -1, shipTwa: number, prefer?: WayIn): AlongsideMarks {
  const wind = -lee * shipTwa; // where the wind comes from, off the ship's head (+ to starboard)
  let best: { way: WayIn; psi: number; twa: number; score: number } | null = null;
  for (const way of ["fore", "aft"] as const) {
    for (let meet = MEET_LEAST; meet <= MEET_MOST; meet++) {
      const psi = way === "fore" ? -lee * meet : 180 + lee * meet; // his heading off the ship's head
      const twa = Math.abs(norm180(wind - psi));
      const score = Math.abs(twa - RUN_IN_OFF_WIND) - (way === prefer ? KEEP_WAY_IN : 0);
      if (!best || score < best.score - 1e-9) best = { way, psi, twa, score };
    }
  }
  const a = (best!.psi * Math.PI) / 180, track = { x: Math.cos(a), y: Math.sin(a) };
  const place = { x: 0, y: lee * (halfBeams + ALONGSIDE_GAP) };
  return { place, gate: { x: place.x - RUN_IN * track.x, y: place.y - RUN_IN * track.y }, way: best!.way, track, twa: best!.twa };
}

/** How the ship lies to the mean wind, for a boat coming alongside: her lee side (+1 starboard) and how far off the wind she heads (deg). */
function lying(world: World): { lee: 1 | -1; shipTwa: number } {
  const lies = norm180(world.wind.meanDir - ours(world).ship.heading);
  return { lee: lies > 0 ? -1 : 1, shipTwa: Math.abs(lies) }; // the wind on the starboard side: the lee is larboard
}

/** For the god view: where a boat recalled is steering, on the sea (m): her place under the lee and the gate she runs in from. */
export function returnMarks(world: World, boat: Vessel): { place: Pt; gate: Pt; runIn: boolean } | null {
  const o = boat.officer;
  if (o?.duty !== "returning") return null;
  const me = ours(world), { lee, shipTwa } = lying(world);
  const m = alongsideMarks(me.cls.hull.beam / 2 + boat.cls.hull.beam / 2, lee, shipTwa, o.wayIn);
  return { place: bodyToWorld(me.ship, m.place.x, m.place.y), gate: bodyToWorld(me.ship, m.gate.x, m.gate.y), runIn: o.runIn };
}

/** Recalled: one step of coming back to the ship's lee side and catching the boat rope. */
function comeAlongside(world: World, boat: Vessel, o: BoatOfficer, env: Env): Said[] {
  const me = ours(world), T = me.ship, said: Said[] = [];
  const { lee, shipTwa } = lying(world); // from the mean wind: a gust that veers must not move his marks
  const half = me.cls.hull.lwl / 2, beam = me.cls.hull.beam / 2;
  const marks = alongsideMarks(beam + boat.cls.hull.beam / 2, lee, shipTwa, o.wayIn);
  const { place, gate, track } = marks;
  o.wayIn = marks.way;
  const b = worldToBody(T, boat.ship);
  const way = toKnots(Math.abs(T.u));
  if (!o.standingOff && way > TOO_MUCH_WAY) {
    o.standingOff = true;
    said.push({ type: "BoatStandingOff", significance: 2, data: { ...named(world, boat.id), wayKn: way } });
  } else if (o.standingOff && way < WAY_OFF) o.standingOff = false;

  const out = b.y * lee; // how far to leeward of the ship's centre line he is
  const off = Math.hypot(b.x - place.x, b.y - place.y);
  if (!o.runIn) o.runIn = Math.hypot(b.x - gate.x, b.y - gate.y) < GATE_REACHED;
  // He has missed it, and goes round to the gate again: past his place, inside the line of her side, or driven off.
  else if ((b.x - place.x) * track.x + (b.y - place.y) * track.y > OVERSHOT || out < beam - 1 || off > RUN_IN + 30) o.runIn = false;
  if (o.standingOff) o.runIn = false;
  // Making for the gate he keeps clear of her, for a boat tacking or turning under a ship's side is in her way:
  // to windward of her, he goes round her stern, well astern of it; close under her lee, or astern of her, he
  // bears away to leeward, toward the end of her the gate lies off, and comes up to the gate from there.
  const keepOut = Math.min(KEEP_OUT, lee * gate.y - 10);
  let aim = o.standingOff ? { x: -half, y: lee * STAND_BY }
    : o.runIn ? place
    : out < 0 && b.x > -(half + ROUND_STERN) ? { x: -(half + ROUND_STERN + 15), y: -lee * 15 }
    : out < keepOut ? { x: b.x + Math.sign(gate.x) * BEAR_AWAY, y: lee * (Math.max(out, 0) + BEAR_AWAY) }
    : gate;
  const mine = groundVelocity(boat.ship, world.current), hers = groundVelocity(T, world.current);
  const ve = mine.east - hers.east, vn = mine.north - hers.north, over = Math.hypot(ve, vn); // his way over hers
  // Looking ahead: would his way over hers take him into the box round her hull?
  const h = (T.heading * Math.PI) / 180;
  const vx = ve * Math.sin(h) + vn * Math.cos(h), vy = ve * Math.cos(h) - vn * Math.sin(h); // his way over hers, in her body axes
  let threat = false;
  for (let t = 0; t <= LOOK_AHEAD && !threat; t++) threat = Math.abs(b.x + vx * t) < half + BOX_FORE_AFT && Math.abs(b.y + vy * t) < beam + BOX_ABEAM;
  const toPlace = Math.hypot(b.x - place.x, b.y - place.y);
  if (threat && o.runIn && over > Math.max(RUN_IN_WAY_LEAST, RUN_IN_TOO_FAST * wayFor(toPlace))) o.runIn = false; // too fast to go on in
  const avoid = threat && !o.runIn;
  if (avoid) aim = out >= 0 ? { x: b.x, y: lee * (out + 100) } : { x: b.x - 100, y: b.y };
  let to = bodyToWorld(T, aim.x, aim.y);
  const dx = boat.ship.x - to.x, dy = boat.ship.y - to.y, r = Math.hypot(dx, dy);
  const closing = r > 0 ? -(dx * ve + dy * vn) / r : 0;

  if (o.runIn && toPlace < HEAVE && out > beam + 1 && over < HEAVE_SPEED) {
    // The line is hove and caught: she is hauled in from where she lies, and her sails come down.
    me.boatRope = { vessel: boat.id, x: b.x, y: b.y, to: place, yaw: norm180(boat.ship.heading - T.heading) };
    boat.officer = null;
    boat.crew.manoeuvre = null;
    boat.crew.route = null;
    for (const g of TRIM_GROUPS) boat.ship.trim[g].mode = "auto";
    setSail(world, boat, "bare poles");
    return said;
  }

  // Running in, or standing by, he steers for where the mark will be when he reaches it: the ship is drifting.
  if (o.runIn || o.standingOff) {
    const lead = Math.min(LEAD_MOST, r / Math.max(closing, LEAD_SLOWEST));
    to = { x: to.x + hers.east * lead, y: to.y + hers.north * lead };
  }
  // Running in he never tacks: headed off his place, he hugs the wind on the tack he is on, and the ship's drift
  // brings her down to him, or he passes her and goes round again.
  const side = norm180(env.wind.dir - boat.ship.heading) >= 0 ? 1 : -1;
  const headed = o.runIn && Math.abs(norm180(env.wind.dir - bearingTo(boat.ship, to))) < boat.crew.weatherliness.madeGoodTwa;
  if (boat.crew.manoeuvre) { /* a tack or wear in hand: let it finish */ }
  else if (avoid) keep(boat.crew, { kind: "course", heading: bearingTo(boat.ship, to) }); // the helm over, away from her: no tack
  else if (headed) keep(boat.crew, { kind: "wind", twa: side * boat.crew.weatherliness.closeHauledTwa });
  else navigateTo(boat.crew, boat.ship, env, to, RETURN_LANE);
  // Slowing as he closes: the sheets fly whenever he has more way than the distance still to go allows. A boat
  // with her sheets flying loses her way slowly, so he begins before the gate. Standing by, the distance is to
  // his station; else to his place, by the gate if he has not made it.
  const left = o.runIn || o.standingOff ? r : Math.hypot(b.x - gate.x, b.y - gate.y) + RUN_IN;
  sheets(boat, !avoid && (o.runIn || o.standingOff ? closing : over) > wayFor(left));
  return said;
}
