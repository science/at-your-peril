/**
 * The umpires' rulings: the damage model (docs/design/gunnery.md, D8, model 5). Every strike on a
 * ship (`ShotStruck`, D5) is ruled by her umpire from where it struck and how fast it was going:
 *
 * - **Whether it goes through.** Its depth into sound oak, by its diameter and its speed at the
 *   strike, against the thickness of oak along its path. A ball that cannot pierce lodges or falls
 *   back, and does nothing (the user's ball that bounces off).
 * - **What a ball through her does,** each a chance drawn from the umpire's own stream: men out of
 *   action by splinters among the groups nearest the place struck; a gun dismounted near its port;
 *   a leak below the water; the wheel shot away; more along her deck if it rakes her.
 * - **The rig:** holes in a sail, shot away at last; a brace or sheet cut; a mast wounded.
 *
 * The rulings are enforced in the simulation (the groups' numbers, `hands`, `fouled`, `steering`,
 * `wounded`, dismounted guns), repaired where the period repaired in action, ruled beaten past the
 * thresholds, and lifted at the retreat. Milestone 2 keeps this model for real shot and drops only
 * the umpire's label (roadmap.md, step 7). Every figure marked ESTIMATE is a design figure.
 */
import * as Maths from "../core/maths.ts";
import { BELOW_HANDS } from "./disguise.ts";
import { sweepStruck } from "./sweeps.ts";
import { lookAtHer, type SeenOfHer } from "./seen.ts";
import { strikesWhy } from "./strike.ts";
import { roomToWork, shotAmongSoldiers } from "./soldiers.ts";
import { nobodyIn } from "./dry-boat.ts";
import { RAID_HANDS } from "./raid-hands.ts";
import { atHome, GUN_CREWS, idlersLeft, MADE_UP, makeUpGuns, menAt, menAway, partyOf, setGunCrewsDraft, strikeMan, SURPLUS_SHARE, surplusLeft, TRIMMERS_TO_GUNS } from "./parties.ts";
import { atQuarters } from "./quarters.ts";
import { rigWorkSeconds, type RigWork } from "./rig-work.ts";
import { rigFactor } from "./repairs.ts";
import { toKnots } from "../core/units.ts";
import { norm180 } from "../core/angles.ts";
import { bearingTo } from "../core/relative.ts";
import { poisson, Rng } from "../core/rng.ts";
import { mastSections, sweepLine } from "../ballistics/strike.ts";
import { ballsInRound } from "../ballistics/flight.ts";
import { mastStation, planSailArea } from "../ship/ship.ts";
import { overTheSide } from "./wreck.ts";
import { hullOutline } from "../ship/outline.ts";
import { billFor } from "../crew/quarter-bill.ts";
import { nerveSkill, nerveWork } from "../crew/company.ts";
import { gunStruckShock, rakedShock } from "./nerve.ts";
import { GUN_KINDS, type GunSide, type GunSpec, type ShotKind } from "../ship/guns.ts";
import { gunOf } from "./battery.ts";
import type { MastId, ShipClass, TrimGroupId } from "../ship/types.ts";
import { ensureGuns } from "./guns.ts";
import { castles, noteFindings, SEEN_S, tellFindings, type Finding } from "./damage.ts";
import { DISABLED_FEET, NEAR_WATER, stepWater, wellFeet, type Hole } from "./water.ts";
import type { EngageSeen } from "../exercise/exercise.ts";
import type { GameEvent } from "./types.ts";
// world.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import { hotBall } from "./fire.ts";
import { DT, seedFor, type Vessel, type World } from "./world.ts";
import { strikeCaptain } from "./wounded.ts";

// --- Whether it goes through -------------------------------------------------------------------

/** Depth into sound oak (m) = PENETRATION × diameter × (speed / 366 m/s)^1.3 (fitted to Robins and the Victory's figures; addendum D8). */
export const PENETRATION = 5.8;
const PEN_SPEED = 366, PEN_POWER = 1.3;
/** Cast iron (kg/m³), for a ball's diameter from its weight. */
const IRON = 7200;
const LB = 0.4536;

/** A ball's diameter (m) from its weight (lb). */
export function ballDiameter(lb: number): number {
  return Maths.cbrt((6 * lb * LB) / (Math.PI * IRON));
}

/** How deep a ball goes into sound oak (m), by its diameter (m) and its speed at the strike (m/s). */
export function penetration(diameter: number, speed: number): number {
  return PENETRATION * diameter * Maths.pow(Math.max(0, speed) / PEN_SPEED, PEN_POWER);
}

/**
 * The wood's thickness (m) at each place (ESTIMATES, but for BRIG_TOPSIDE below). The bow below the upper deck is
 * her stem, apron, knightheads and hawse timbers: Douglas's "great masses of timber at her bow".
 */
export interface Scantlings { /** Her side at the guns, where a source has it thinner than at the wales; `side` is then the wales'. */ topside?: number; side: number; bow: number; bulwark: number; stern: number; deck: number }
const SCANTLINGS: Record<string, Scantlings> = {
  apollo: { side: 0.42, bow: 0.60, bulwark: 0.12, stern: 0.10, deck: 0.10 },
  thames: { side: 0.38, bow: 0.54, bulwark: 0.12, stern: 0.10, deck: 0.10 },
};
/**
 * A brig's side at the guns (m), to her breadth (m). From the one builder's contract that has been read, for an English brig of sixteen 32-pounder carronades and two 6-pounders, 100 ft by 30 ft 6 in and
 * 12 ft 9 in deep, as the Albatross is (David Steel, Naval Architecture, 1822, pp. lix to lxiv). Plank of 2 to 3½ in outside and 2 to 3 inside, and timbers of 6 in that fill rather more than half her
 * length: 11 in of wood at a timber and 5 between, 8½ on the average. At the wales it is about 13, which is what her breadth gives her. A French brig's is as an English one's of her size (the user,
 * 2027-01-01: "hull strength is comparable between french and english vessels"), less by her breadth as her side at the wales is (docs/review/shot-through-the-side.md).
 */
const BRIG_TOPSIDE = 0.21 / 9.3, BRIGS = ["albatross", "brig-corvette", "gun-brig"];
/** A class with none of its own: a side and bow by her beam (an Apollo's 0.42 m and 0.60 m at 11.7 m broad). */
export function scantlingsOf(cls: ShipClass): Scantlings {
  const k = cls.hull.beam / 11.68;
  return SCANTLINGS[cls.id] ?? { ...(BRIGS.includes(cls.id) ? { topside: BRIG_TOPSIDE * cls.hull.beam } : {}), side: 0.42 * k, bow: 0.60 * k, bulwark: 0.12, stern: 0.10, deck: 0.10 };
}
/**
 * A ball meeting the planks at less than this angle (deg) to their face glances off (raking-fire.md,
 * R1; ESTIMATE: Douglas gives 25 degrees for iron plate, and oak takes a ball's bite better).
 */
export const GLANCE = 20;

/** The weight (lb) of one ball of the shot fired: a single ball, or one of grape's nine or canister's half-pound balls. */
function ballLb(gunLb: number, shot: ShotKind): number {
  return shot === "grape" ? gunLb / 9 : shot === "canister" ? 0.5 : shot === "chain" || shot === "bar" ? gunLb / 2 : gunLb;
}

/**
 * The men aloft (the user's decision, 2026-12-18: "grape is probably very dangerous for topmen, which are prime
 * seamen"). They are counted among her sail trimmers, as the quarter bill has them. A full round of grape or
 * canister through her rigging, sails or masts within a cable and a half puts out TOPMEN_ROUND of them on average,
 * falling to none at four cables, where the balls are spent and scattered. All ESTIMATES: no figure was found for
 * the men in the tops or how often grape found them. A single ball (round, double, chain, bar) aloft cuts; it does
 * not sweep the tops.
 */
const TOPMEN_ROUND = 0.8, TOPMEN_FULL_M = 1.5 * 185.2, TOPMEN_NONE_M = 4 * 185.2;
/**
 * The men stationed aloft at quarters, to each mast (ESTIMATE): topmen to repair the rigging and work the sails above
 * the courses. Only they can be put out aloft; once the tops are cleared, grape there finds no one (the first
 * command's demo at seed 1 had 32 of 73 men lost "aloft" before this, as if every sail trimmer were in the tops).
 */
const ALOFT_PER_MAST = 5;

/** The men she has aloft at quarters: a few to each mast, never more than her sail trimmers; none in a boat. */
export function menAloft(cls: ShipClass): number {
  if (cls.boat) return 0;
  const masts = new Set(cls.sails.filter((x) => x.mast !== "bowsprit").map((x) => x.mast)).size;
  const trimmers = billFor(cls).groups.find((g) => g.id === "sail-trimmers")?.men ?? 0;
  return Math.min(trimmers, ALOFT_PER_MAST * masts);
}

/** The men aloft a strike puts out, by its shot, its share of the round, and the range it was fired from. */
function topmenOut(rng: Rng, v: Vessel, r: Rulings, s: { shot: ShotKind; from: { x: number; y: number } }, gunLb: number, pellets: number): number {
  if (s.shot !== "grape" && s.shot !== "canister") return 0;
  const range = Maths.hypot(v.ship.x - s.from.x, v.ship.y - s.from.y);
  const reach = range <= TOPMEN_FULL_M ? 1 : Math.max(0, (TOPMEN_NONE_M - range) / (TOPMEN_NONE_M - TOPMEN_FULL_M));
  const left = menAloft(v.cls) - (r.aloft ?? 0);
  if (reach <= 0 || left <= 0) return 0;
  const done = putOut(rng, v, r, { "sail-trimmers": 1 }, Math.min(left, poisson(rng, TOPMEN_ROUND * roundShare(s.shot, gunLb, pellets) * reach)));
  r.aloft = (r.aloft ?? 0) + done;
  return done;
}

/**
 * The diameter a ball strikes the hull with (m). Chain and bar are two half-balls joined (the user's decision,
 * 2026-12-18): half the weight, and half the round ball's diameter for piercing, so they seldom go through a side
 * except very close. Every other shot, its own ball's diameter.
 */
function strikingDiameter(gunLb: number, shot: ShotKind): number {
  return shot === "chain" || shot === "bar" ? ballDiameter(gunLb) / 2 : ballDiameter(ballLb(gunLb, shot));
}

// --- The decks and where the men are -------------------------------------------------------------

/** Heights (m above the water) of her decks: the upper deck, and the quarterdeck and forecastle, from her guns' sills. */
/** Her bulwarks' top above the water (m): the spar deck's height and a man's height of bulwark (ESTIMATE), for T106's aim. */
export function hullTopOf(cls: ShipClass): number {
  return decks(cls).spar + BULWARK_M;
}
const BULWARK_M = 1.5;

function decks(cls: ShipClass): { upper: number; spar: number } {
  const arm = cls.armament ?? [];
  const sill = (d: string) => Math.min(...arm.filter((g) => g.deck === d).map((g) => g.sill), Infinity);
  const upper = Number.isFinite(sill("upper")) ? sill("upper") - 0.6 : 1.7;
  const spar = Math.min(sill("quarterdeck"), sill("forecastle"));
  return { upper, spar: Number.isFinite(spar) ? spar - 0.6 : upper + 2.1 };
}

/** Men put out of action on average by one ball through her (ESTIMATES). */
const SPLINTERS = { side: 2.5, low: 1.25, bulwark: 2.0, ball: 0.4 } as const;
/** Grape over her rail strikes the men within this far (m) fore and aft of where it crossed (ESTIMATE). */
const OVER_RAIL_SPAN = 3;
/**
 * Guns dismounted along a ball's sweep (raking-fire.md, R3; ESTIMATES): a carriage stands this far
 * (m) inboard of her side, and lies in the sweep if the ball's line passes within NEAR_GUN of it;
 * each such gun is dismounted with DISMOUNT, and a ball that dismounts one stops there with STOP_AT_GUN.
 * The wheel is shot away with WHEEL.
 */
const CARRIAGE_IN = 1.5, NEAR_GUN = 0.8, DISMOUNT = 0.35, STOP_AT_GUN = 0.5, WHEEL = 0.15;
/**
 * What each kind of shot does, for its whole round (raking-fire.md, R4; ESTIMATES): a mast's wound as
 * a multiple of the gun's round shot's (its ball's diameter over the section's); the chance of cutting
 * a brace or sheet. When only some of a round's balls strike, each figure is shared among them. Chain
 * does a quarter of round shot's work on a mast and four times its work on rigging; grape barely
 * scratches a mast, and cuts rigging more often than round shot but less than chain.
 */
const SHOT_WORK: Record<ShotKind, { mast: number; cut: number }> = {
  round: { mast: 1, cut: 0.10 },
  double: { mast: 2, cut: 0.15 },
  bar: { mast: 0.4, cut: 0.30 },
  chain: { mast: 0.25, cut: 0.45 },
  grape: { mast: 0.02, cut: 0.18 },
  canister: { mast: 0.01, cut: 0.10 },
};
/**
 * The canvas a whole round holes (m², for an 18-pounder's; T105 item 4, the user's decision 2026-12-18; ESTIMATES
 * from docs/review/mast-hits-2026-12-18.md, proposal 4): a round shot's hole with the tearing about it, chain and bar
 * swinging through, grape's nine balls. Over the sail's area: a hole in a course is a small share of it, in a
 * topgallant a larger one. Other guns' shot by the ball's size (its weight to the two thirds). Holed canvas is
 * weaker under the wind's strain (`holedStrength` in sailing/canvas.ts), and splits there, not at a count of hits.
 */
export const HOLE_M2: Record<ShotKind, number> = { round: 0.5, double: 1, bar: 2, chain: 3, grape: 0.5, canister: 0.3 };
/** The gun whose shot HOLE_M2 measures (lb). */
const HOLE_GUN_LB = 18;
/**
 * A ball wounds a mast by its diameter over the section's, times this (raking-fire.md, R4): halved,
 * as the plan said it would be if masts came down in more than one fight in eight with the guns
 * aimed at the hull (they came down in 7 of 10, and in 3 of 10 before R4).
 */
const MAST_WOUND = 0.5;
/** A sail shot to rags, this share of its canvas holed, is shot away (ESTIMATE); short of it, the wind decides. */
export const RAGS = 0.5;
/**
 * Repairs (s): relieving tackles rigged; the wheel repaired (ESTIMATES). A brace or sheet rove anew, a stay
 * knotted and the preventer set up in its place take the times in `rig-work.ts` (balance-and-spares.md, C3).
 */
export const TACKLES_S = 120, WHEEL_S = 600;
/** Of the cuts a shot through a mast's rigging makes, this share is a stay or shroud, the rest a brace or sheet of its sails (ESTIMATE). */
const STAY_SHARE = 1 / 3;
/** Steered by relieving tackles, the rudder moves at this share of its rate; with neither, at this. */
const TACKLES_RATE = 0.4, NO_WHEEL_RATE = 0.1;
/** The umpire reports his rulings this long (s) after the first of them, a broadside's balls being some seconds arriving. */
export const REPORT_S = 10;
/** Ruled beaten: this share of her complement out of action, or this share of a broadside's guns dismounted. */
export const BEATEN_MEN = 1 / 3, BEATEN_GUNS = 0.5;

// --- The record ------------------------------------------------------------------------------------

/** One strike ruled. */
export interface Ruling {
  t: number;
  by: string;
  /** "lodged": it did not go through; "glanced": it struck the planks too slantingly to bite. */
  kind: "through" | "lodged" | "glanced" | "sail" | "mast" | "rigging" | "deck";
  /** A stay of this mast cut. */
  stay?: MastId;
  /** A ball through her: its sweep along her deck, in her frame (m forward of midships, to starboard), for the god view. */
  sweep?: { from: { x: number; y: number }; to: { x: number; y: number } };
  /** A raking ball: in at her stern or her bow. */
  rakedFrom?: "astern" | "ahead";
  raking?: boolean;
  men: number;
  /** With --nerve, the stretch of her deck its men were struck along (wounded.ts reads it for the captain). */
  swept?: { deck: string; u0: number; u1: number };
  /** The first gun it dismounted; `guns`, every one, in order along its sweep. */
  gun?: string;
  guns?: string[];
  leak?: boolean;
  /** A hole at or near the waterline (water.ts): its height above the water (m), her side and its diameter (m). */
  hole?: { z: number; side: GunSide; d: number };
  wheel?: boolean;
  sail?: string;
  away?: boolean;
  cut?: TrimGroupId;
  mast?: string;
  /**
   * A mast struck (or a lower mast below decks, by a ball through her side): the section, the share of its strength the
   * shot took, what it has left (0 shot away), and whether it was grape or canister (T105: what the carpenter tells).
   */
  section?: string;
  took?: number;
  left?: number;
  small?: true;
}

export interface Rulings {
  /** Men out of action by quarter-bill group. */
  out: Record<string, number>;
  dismounted: string[];
  /** Cut braces and sheets waiting for the boatswain's mates, the first being knotted now, done at `done`. */
  cut: { group: TrimGroupId; done: number }[];
  /** Masts with a stay cut, waiting for the boatswain's mates, the first being knotted now (raking-fire.md, R4). */
  stays?: { mast: MastId; done: number; at?: number; up?: number }[];
  /** The wheel shot away: when the relieving tackles are rigged, and when the wheel is repaired. */
  wheel?: { tackles: number; repaired: number };
  leaks: number;
  /** The men aloft put out by grape or canister (`menAloft` at most). */
  aloft?: number;
  log: Ruling[];
  beaten?: { t: number; why: "men" | "guns" | "unmanageable" | "water" | "nerve" };
  /** The sails and spars a ruling has touched, as they were, for the retreat. */
  touched: { sails: string[]; sections: string[] };
  /** Rulings made and not yet reported: he reports a broadside's together (REPORT_S). */
  unsaid?: Ruling[];
  /** Struck by real shot as well as notional: such harm is not lifted at the retreat. */
  real?: boolean;
  /** Real damage: findings noted and not yet told (damage.ts). */
  found?: Finding[];
  /** Real damage: the men struck killed and wounded (damage.ts), how many the surgeon has counted, and when harm last came. */
  killed?: number;
  wounded?: number;
  /** Another ship's: how many of her men were down in all, and when her captain knows of it (damage.ts, TALLY_S). */
  tally?: { due: number; men: number }[];
  /** A boat of ours: how many of her people struck are already in the ship's own count (one-job.ts). */
  reckoned?: { men: number; killed: number; wounded: number };
  counted?: number;
  /** The surgeon's figures as he gave them, at his last count (status shows these, not men struck since). */
  countedAs?: { killed: number; wounded: number };
  harmed?: number;
  /** Real damage: what has been told the captain, and when (damage.ts), for `status`. */
  told?: { t: number; items: Finding[] }[];
  /** Her people were fought hand to hand: the men down he knew of when the ships parted, and fought on (strike.ts). */
  borne?: number;
  /** Real damage: the holes she has taken (water.ts), and the well's last sounding. */
  holes?: Hole[];
  sounded?: { t: number; feet: number; gain?: number; rising?: number; toldAt?: number };
  /** Real damage: when the master last told holed canvas (damage.ts: at most every HOLES_EVERY). */
  holesToldAt?: number;
  /** Real damage: when the boatswain last told cut braces and sheets (damage.ts: at most every BRACES_EVERY, T105). */
  bracesToldAt?: number;
  /** Real damage: the gun crews the first lieutenant has said cannot be worked for want of men (T19). */
  silentTold?: string[];
  /** Real damage: what our officers have remarked of her harm, seen from our deck (seen.ts). */
  seenFromUs?: SeenOfHer;
}

export function rulingsOf(v: Vessel): Rulings {
  return v.rulings ??= { out: {}, dismounted: [], cut: [], leaks: 0, log: [], touched: { sails: [], sections: [] } };
}

/** Her umpire's own chance, seeded once from the world's state and her name, so the rulings change nothing else. */
function umpire(world: World, v: Vessel): Rng {
  world.umpires ??= {};
  return world.umpires[v.id] ??= new Rng(seedFor(world.rng, `umpire:${v.id}`));
}


const totalOut = (r: Rulings) => Object.values(r.out).reduce((n, m) => n + m, 0);

/** Put `n` men out of action, one by one, among those who stand at each group's station now (parties.ts, `menAt`), by weight. */
function putOut(rng: Rng, v: Vessel, r: Rulings, weights: Record<string, number>, n: number): number {
  let done = 0;
  for (let i = 0; i < n; i++) {
    const ids = Object.keys(weights).filter((id) => weights[id]! > 0 && menAt(v, id) > 0);
    if (!ids.length) break;
    if (strikeMan(v, r.out, ids[rng.weighted(ids.map((x) => weights[x]!))]!)) done++;
  }
  return done;
}

/**
 * The groups along a ball's sweep, weighted: the crews of the guns on that deck by their distance
 * along her from the stretch [u0, u1] it swept (a side shot's stretch is the place struck), and the
 * others on it.
 */
function groupsNear(cls: ShipClass, deck: Deck, u0: number, u1: number): Record<string, number> {
  const w: Record<string, number> = {}, lo = Math.min(u0, u1), hi = Math.max(u0, u1);
  for (const g of cls.armament ?? []) {
    const onDeck = deck === "spar" ? g.deck === "quarterdeck" || g.deck === "forecastle" : g.deck === "upper";
    if (!onDeck) continue;
    const id = `${g.deck}-${g.number}`, off = g.x < lo ? lo - g.x : g.x > hi ? g.x - hi : 0;
    w[id] = Math.max(w[id] ?? 0, Maths.exp(-off / 4));
  }
  if (deck === "low") for (const id of Object.keys(w)) w[id] = w[id]! * 0.3; // powder boys and the gun crews' reliefs below
  w["sail-trimmers"] = deck === "spar" ? 0.5 : 0.3;
  if (deck === "spar" && lo < 0) { w.marines = 0.6; w.officers = 0.3; }
  return w;
}

// --- The sweep (raking-fire.md, R2) -----------------------------------------------------------------

type Deck = "upper" | "spar" | "low";
/** The height (m) of the band above a deck where its men stand; the lower deck's depth below the upper (ESTIMATES). */
const BAND = 2.0, LOWER_DECK = 2.1;
/** A ball's harm is the side shot's times its sweep over her beam, held within these. */
const SWEEP_MIN = 1, SWEEP_MAX = 3;

/** The deck whose men a ball at height z (m above the water) is among, and their band of heights. */
function deckAt(cls: ShipClass, z: number): { deck: Deck; lo: number; hi: number } {
  const { upper, spar } = decks(cls);
  const deck: Deck = z >= spar ? "spar" : z >= upper ? "upper" : "low";
  const lo = deck === "spar" ? spar : deck === "upper" ? upper : upper - LOWER_DECK;
  return { deck, lo, hi: lo + BAND };
}


/** The share of the stretch from u0 to u1 that lies within the given stretches of her length. */
function shareWithin(u0: number, u1: number, within: [number, number][]): number {
  const lo = Math.min(u0, u1), hi = Math.max(u0, u1);
  if (hi - lo < 1e-6) return within.some(([a, b]) => lo >= a && lo <= b) ? 1 : 0;
  return within.reduce((n, [a, b]) => n + Math.max(0, Math.min(hi, b) - Math.max(lo, a)), 0) / (hi - lo);
}

/** A strike on her hull as the umpire reads it: where it struck, and its line in her frame. */
type HullStrike = Record<string, unknown>;

/**
 * How far a ball through her sweeps her deck (raking-fire.md, R2): the length of its line inside her
 * plan while it stays in the band where that deck's men stand, counted on the quarterdeck and
 * forecastle only where they are. `ratio` is that over her beam, held between SWEEP_MIN and SWEEP_MAX;
 * u0 and u1 the stretch of her length it swept. A strike with no line (one made by hand) is taken
 * square on to its face.
 */
export function sweepOf(cls: ShipClass, s: HullStrike): { length: number; ratio: number; deck: Deck; u0: number; u1: number; from: { x: number; y: number }; to: { x: number; y: number } } {
  const u = Number(s.u), z = Number(s.z), face = String(s.face), half = cls.hull.beam / 2;
  const across = s.side === "starboard" ? half : -half;
  const w = typeof s.w === "number" ? s.w : face === "side" ? across : 0;
  const dir = (s.dir as { x: number; y: number; z: number } | undefined)
    ?? (face === "bow" ? { x: -1, y: 0, z: 0 } : face === "stern" ? { x: 1, y: 0, z: 0 } : face === "deck" ? { x: 0, y: 0, z: -1 } : { x: 0, y: -Math.sign(across), z: 0 });
  const { deck, lo, hi } = deckAt(cls, z);
  const line = sweepLine(hullOutline(cls.hull.lwl, cls.hull.beam), { x: u, y: w, z }, dir, lo, hi);
  const u0 = line.length > 0 ? line.from.x : u, u1 = line.length > 0 ? line.to.x : u;
  const length = deck === "spar" ? line.length * shareWithin(u0, u1, castles(cls)) : line.length;
  const from = line.length > 0 ? line.from : { x: u, y: w }, to = line.length > 0 ? line.to : { x: u, y: w };
  return { length, ratio: Math.min(SWEEP_MAX, Math.max(SWEEP_MIN, length / cls.hull.beam)), deck, u0, u1, from: { x: from.x, y: from.y }, to: { x: to.x, y: to.y } };
}

/** Her half-breadth (m) at x forward of midships, from her waterline plan. */
function halfBeamAt(cls: ShipClass, x: number): number {
  const stbd = hullOutline(cls.hull.lwl, cls.hull.beam).filter(([, y]) => y >= 0).sort((a, b) => a[0] - b[0]);
  if (x <= stbd[0]![0]) return stbd[0]![1];
  for (let i = 1; i < stbd.length; i++) {
    const [x0, y0] = stbd[i - 1]!, [x1, y1] = stbd[i]!;
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / Math.max(1e-9, x1 - x0);
  }
  return stbd.at(-1)![1];
}

/**
 * What lies in a ball's sweep, in order along it: the guns on that deck whose carriages it passes
 * (raking-fire.md, R3), and the lower masts, which stand through every deck on her centre line (R4).
 * `d` is the ball's diameter (m).
 */
function inSweep(cls: ShipClass, sw: ReturnType<typeof sweepOf>, d: number): ({ kind: "gun"; gun: GunSpec } | { kind: "mast"; mast: string })[] {
  const ax = sw.from.x, ay = sw.from.y, dx = sw.to.x - ax, dy = sw.to.y - ay, len2 = dx * dx + dy * dy;
  const near = (px: number, py: number) => {
    const t = len2 > 1e-9 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2)) : 0;
    return { t, off: Maths.hypot(ax + dx * t - px, ay + dy * t - py) };
  };
  const found: { o: { kind: "gun"; gun: GunSpec } | { kind: "mast"; mast: string }; t: number }[] = [];
  if (sw.deck !== "low") for (const g of cls.armament ?? []) {
    const onDeck = sw.deck === "spar" ? g.deck !== "upper" : g.deck === "upper";
    if (!onDeck) continue;
    const n = near(g.x, (g.side === "starboard" ? 1 : -1) * (halfBeamAt(cls, g.x) - CARRIAGE_IN));
    if (n.off <= NEAR_GUN) found.push({ o: { kind: "gun", gun: g }, t: n.t });
  }
  if (len2 > 1e-9) for (const span of mastSections(cls)) {
    if (span.level !== 0) continue;
    const n = near(mastStation(cls, span.mast), 0);
    if (n.off <= (span.diameter + d) / 2) found.push({ o: { kind: "mast", mast: span.mast }, t: n.t });
  }
  return found.sort((a, b) => a.t - b.t).map((f) => f.o);
}

/** The men a ball through her puts out on average: the side shot's figure for its deck and kind, times its sweep. */
export function meanMen(cls: ShipClass, s: HullStrike, shot: ShotKind, pellets = 1): number {
  const sw = sweepOf(cls, s);
  const multi = shot === "grape" || shot === "canister";
  const base = multi ? SPLINTERS.ball * pellets : sw.deck === "spar" ? SPLINTERS.bulwark : sw.deck === "low" ? SPLINTERS.low : SPLINTERS.side;
  return base * sw.ratio;
}

/** The section of a mast struck at height z (m): lower mast, topmast or topgallant mast, as strike.ts spans them. */
function sectionAt(cls: ShipClass, mast: string, z: number): string | null {
  const secs = mastSections(cls).filter((s) => s.mast === mast).sort((a, b) => a.level - b.level);
  if (!secs.length) return null;
  let at = secs[0]!;
  for (const s of secs) if (z >= s.z0) at = s;
  return at.id;
}

/**
 * Wound a section of a mast by `by` of its strength; shot away at nothing left, with every section and
 * sail above it, as a spar carried away (restored at the retreat). The sections that went, or null.
 * In real damage the wreck goes over the side (wreck.ts); the umpires' notional mast leaves none.
 */
function woundSection(world: World, v: Vessel, r: Rulings, sec: string, by: number): string[] | null {
  const cls = v.cls;
  if (!r.touched.sections.includes(sec)) r.touched.sections.push(sec);
  v.ship.wounded ??= {};
  const left = (v.ship.wounded[sec] ?? 1) - by;
  if (left > 0) { v.ship.wounded[sec] = left; return null; }
  delete v.ship.wounded[sec];
  const mast = cls.sections.find((y) => y.id === sec)!;
  const lost = cls.sections.filter((x) => x.mast === mast.mast && x.level >= mast.level).map((x) => x.id);
  for (const id of lost) { v.ship.sectionsLost[id] = true; if (!r.touched.sections.includes(id)) r.touched.sections.push(id); }
  for (const sail of cls.sails) if (lost.includes(sail.section)) {
    if (!r.touched.sails.includes(sail.id)) r.touched.sails.push(sail.id);
    v.ship.sails[sail.id] = { ...v.ship.sails[sail.id]!, stage: "furled", lost: true };
  }
  overTheSide(world, v, lost, world.damage === "real");
  return lost;
}

/** What a wound of `by` takes from a section, and what it leaves (T105: the carpenter's report). */
function struckBy(v: Vessel, sec: string, by: number): { section: string; took: number; left: number } {
  const before = v.ship.wounded?.[sec] ?? 1;
  return { section: sec, took: Math.min(before, by), left: Math.max(0, before - by) };
}

/** The share of a round's work that `pellets` of its balls carry: all of it for a single ball. */
function roundShare(shot: ShotKind, gunLb: number, pellets: number): number {
  return Math.min(1, pellets / Math.max(1, ballsInRound(shot, gunLb)));
}

/** A section's wound (share of its strength) from `pellets` balls of this shot from a gun of `gunLb`: the gun's round ball's diameter over the section's, by the shot's work. */
function woundBy(cls: ShipClass, sec: string, shot: ShotKind, gunLb: number, pellets: number): number {
  const span = mastSections(cls).find((s) => s.id === sec);
  return span ? MAST_WOUND * (ballDiameter(gunLb) / span.diameter) * SHOT_WORK[shot].mast * roundShare(shot, gunLb, pellets) : 0;
}

/** The data of a ShotStruck event (shot.ts). */
type Struck = { by: string; gun: string; target: string; shot: ShotKind; notional: boolean; speed: number; from: { x: number; y: number }; part: string } & Record<string, unknown>;

/** Rule one strike on a ship. */
export function rule(world: World, v: Vessel, s: Struck): Ruling | null {
  const rng = umpire(world, v), r = rulingsOf(v), cls = v.cls, empty = !!cls.boat && nobodyIn(world, v); // a boat with nobody in her (dry-boat.ts)
  if (!s.notional) r.real = true;
  // The gun that fired it, a ship's or a battery's (batteries.md, model 2); an unknown gun as an 18-pounder.
  const gunLb = gunOf(world, s.by, s.gun)?.shotLb ?? 18;
  const pellets = Number(s.pellets ?? 1);
  const d = strikingDiameter(gunLb, s.shot);
  const multi = s.shot === "grape" || s.shot === "canister";
  const base: Ruling = { t: world.t, by: s.by, kind: "through", men: 0 };
  if (s.part === "hull") {
    const face = String(s.face), u = Number(s.u), z = Number(s.z), side = s.side as GunSide, raking = !!s.raking;
    const { upper, spar } = decks(cls), sc = scantlingsOf(cls);
    const deck: "upper" | "spar" | "low" = z >= spar ? "spar" : z >= upper ? "upper" : "low";
    const thick = face === "stern" ? sc.stern : face === "deck" ? sc.deck : deck === "spar" ? sc.bulwark : face === "bow" ? sc.bow : deck === "upper" ? sc.topside ?? sc.side : sc.side;
    // The angle it strikes at, from square on: as strike.ts measured it against the true face, or else
    // its line from where it was fired against the face's outward normal.
    const normal = face === "bow" ? v.ship.heading : face === "stern" ? v.ship.heading + 180 : v.ship.heading + (side === "starboard" ? 90 : -90);
    const inc = face === "deck" ? 0 : typeof s.inc === "number" ? s.inc : Math.abs(norm180(bearingTo(v.ship, s.from) - normal));
    // Her stern is thin planking and glass: a ball goes in at any slant, and the slant makes it no thicker.
    const stern = face === "stern";
    // Outboard of her side, her sweeps if they are out: a ball may break one on its way (sweeps.md, S5).
    sweepStruck(v, rng, { face, z, multi });
    if (!stern && inc > 90 - GLANCE) { const x = { ...base, kind: "glanced" as const }; r.log.push(x); return x; }
    const pen = penetration(d, s.speed), oak = stern ? thick : thick / Maths.cos((inc * Math.PI) / 180);
    const through = pen >= oak;
    // The share of its penetrating power a ball has left once through the planks: little after a
    // thick side at long range, nearly all after the thin stern.
    const left = through ? 1 - oak / pen : 0;
    // A heated ball in her, lodged or through, may set her on fire (batteries.md, model 6).
    if (s.heated && !s.notional) hotBall(world, v, u, through ? "through" : "lodged");
    if (!through) { const x = { ...base, kind: "lodged" as const }; r.log.push(x); return x; }
    const sw = sweepOf(cls, s);
    const ruling: Ruling = { ...base, raking: raking || face === "stern", sweep: { from: { ...sw.from }, to: { ...sw.to } } };
    if (ruling.raking) ruling.rakedFrom = face === "bow" ? "ahead" : "astern";
    ruling.men = empty ? 0 : putOut(rng, v, r, groupsNear(cls, sw.deck, sw.u0, sw.u1), poisson(rng, meanMen(cls, s, s.shot, pellets)));
    if (v.soldiers) shotAmongSoldiers(world, v, sw.deck === "low" ? "low" : "open", meanMen(cls, s, s.shot, pellets));
    if (world.nerve && ruling.men) ruling.swept = { deck: sw.deck, u0: sw.u0, u1: sw.u1 };
    if (!multi) {
      // Down the sweep: the guns in its way, and the lower masts, which stop it.
      for (const o of inSweep(cls, sw, d)) {
        if (o.kind === "mast") {
          const sec = cls.sections.find((x) => x.mast === o.mast && x.level === 0);
          if (!sec || v.ship.sectionsLost[sec.id]) continue;
          ruling.mast = o.mast;
          const bite = woundBy(cls, sec.id, s.shot, gunLb, pellets) * left;
          Object.assign(ruling, struckBy(v, sec.id, bite));
          if (woundSection(world, v, r, sec.id, bite)) ruling.away = true;
          break;
        }
        if (r.dismounted.includes(o.gun.id) || !rng.chance(DISMOUNT, "umpire.dismount")) continue;
        r.dismounted.push(o.gun.id);
        (ruling.guns ??= []).push(o.gun.id);
        ruling.gun ??= o.gun.id;
        if (rng.chance(STOP_AT_GUN, "umpire.stop")) break;
      }
    }
    if (z < 0) { r.leaks++; ruling.leak = true; }
    if (z < NEAR_WATER) ruling.hole = { z, side, d };
    const aft = u < -cls.hull.lwl * 0.3;
    if (!r.wheel && !multi && (face === "stern" || (deck === "spar" && aft)) && rng.chance(WHEEL, "umpire.wheel")) {
      r.wheel = { tackles: world.t + TACKLES_S, repaired: world.t + WHEEL_S };
      ruling.wheel = true;
    }
    r.log.push(ruling);
    return ruling;
  }
  // Grape and canister over her rail, through her people on deck (T105 item 6): a ball's harm, as through her side,
  // among those near where it crossed. Round shot over the rail is not ruled (an idea only).
  if (s.part === "deck") {
    if (!multi) return null;
    const u = Number(s.u), open: Deck = (cls.armament ?? []).some((g) => g.deck === "quarterdeck" || g.deck === "forecastle") ? "spar" : "upper";
    const ruling: Ruling = { ...base, kind: "deck", men: empty ? 0 : putOut(rng, v, r, groupsNear(cls, open, u - OVER_RAIL_SPAN, u + OVER_RAIL_SPAN), poisson(rng, SPLINTERS.ball * pellets)) };
    if (v.soldiers) shotAmongSoldiers(world, v, "open", SPLINTERS.ball * pellets);
    if (world.nerve && ruling.men) ruling.swept = { deck: open, u0: u - OVER_RAIL_SPAN, u1: u + OVER_RAIL_SPAN };
    r.log.push(ruling);
    return ruling;
  }
  if (s.part === "sail") {
    const id = String(s.sail), spec = cls.sails.find((x) => x.id === id);
    const st = v.ship.sails[id];
    if (!spec || !st) return null;
    if (!r.touched.sails.includes(id)) r.touched.sails.push(id);
    const hole = HOLE_M2[s.shot] * Maths.pow(gunLb / HOLE_GUN_LB, 2 / 3) * roundShare(s.shot, gunLb, pellets);
    st.holes = Math.min(1, (st.holes ?? 0) + hole / planSailArea(spec, { set: true, reef: 0 }));
    const ruling: Ruling = { ...base, kind: "sail", sail: id, men: empty ? 0 : topmenOut(rng, v, r, s, gunLb, pellets) };
    if (st.holes >= RAGS && !st.split) { st.split = true; st.letFly = true; ruling.away = true; }
    r.log.push(ruling);
    return ruling;
  }
  if (s.part === "rigging") {
    // Through a mast's shrouds and stays (raking-fire.md, R4): a brace or sheet of its sails cut, or one of its stays.
    const mast = String(s.mast) as MastId, work = SHOT_WORK[s.shot];
    const ruling: Ruling = { ...base, kind: "rigging", mast, men: empty ? 0 : topmenOut(rng, v, r, s, gunLb, pellets) };
    if (rng.chance(1 - Maths.pow(1 - work.cut, roundShare(s.shot, gunLb, pellets)), "umpire.cut")) {
      if (rng.chance(STAY_SHARE, "umpire.stay")) {
        r.stays ??= [];
        if (!r.stays.some((x) => x.mast === mast)) { r.stays.push({ mast, done: 0, at: world.t }); ruling.stay = mast; }
      } else {
        const groups = [...new Set(cls.sails.filter((x) => x.mast === mast).map((x) => x.trim as TrimGroupId))].filter((g) => !r.cut.some((c) => c.group === g));
        if (groups.length) { const g = groups[Math.floor(rng.next() * groups.length)]!; r.cut.push({ group: g, done: 0 }); ruling.cut = g; }
      }
    }
    delete ruling.mast; // its rigging, not the mast itself
    if (!ruling.cut && !ruling.stay && !ruling.men) return null;
    r.log.push(ruling);
    return ruling;
  }
  if (s.part === "mast") {
    const sec = typeof s.section === "string" ? s.section : sectionAt(cls, String(s.mast), Number(s.z));
    if (!sec || v.ship.sectionsLost[sec]) return null;
    const bite = woundBy(cls, sec, s.shot, gunLb, pellets);
    const ruling: Ruling = { ...base, kind: "mast", mast: String(s.mast), men: empty ? 0 : topmenOut(rng, v, r, s, gunLb, pellets), ...struckBy(v, sec, bite), ...(multi ? { small: true as const } : {}) };
    if (woundSection(world, v, r, sec, bite)) ruling.away = true;
    r.log.push(ruling);
    return ruling;
  }
  return null;
}

/**
 * "I'm making up the crews from the others" (T19; ESTIMATE of the practice): each gun crew too few to work
 * its gun (under half its number) with a gun still mounted is made up to its number, from the men of crews
 * that cannot work a gun and then from the hands to spare (`spare`). Crews with men away in a work party
 * (parties.ts) take no part: the pumps' men are drawn from the after guns to leave them silent. The crews with most men left go
 * first, then the forward ones; a crew that cannot be brought to half gives its men to the others. Null
 * when no crew needs it. `men` is each crew's men after it, `spare` the hands to spare it took, `lent` the men each has from
 * other crews, by crew, and as "spare" those from the hands to spare (T297: each man is in one place).
 */
export function makeUpCrews(v: Vessel, gone: (id: string) => number, spare: number): { men: Record<string, number>; spare: number; silent: string[]; lent: Record<string, Record<string, number>> } | null {
  // A crew with men away in a work party is left as the party left it: the captain's order thinned it.
  const crews = billFor(v.cls).groups.filter((g) => g.kind === "gun-crew" && !menAway(v, g.id));
  const dismounted = new Set(v.rulings?.dismounted ?? []);
  const fights = (g: { guns?: string[] }) => (g.guns ?? []).some((id) => !dismounted.has(id));
  const left = (g: { id: string; men: number }) => Math.max(0, g.men - gone(g.id));
  const half = (g: { men: number }) => Math.ceil(g.men / 2);
  const short = crews.filter((g) => fights(g) && left(g) < half(g));
  if (!short.length) return null;
  const forward = (g: { guns?: string[] }) => Math.max(...(g.guns ?? []).map((id) => v.cls.armament?.find((x) => x.id === id)?.x ?? 0));
  const idle = crews.filter((g) => !fights(g));
  const own = [...short, ...idle].reduce((n, g) => n + left(g), 0);
  let pool = own + Math.max(0, spare), given = 0;
  const men: Record<string, number> = {}, silent: string[] = [];
  for (const g of idle) men[g.id] = 0;
  for (const g of [...short].sort((a, b) => left(b) - left(a) || forward(b) - forward(a))) {
    const n = pool >= half(g) ? Math.min(g.men, pool) : 0;
    men[g.id] = n;
    if (!n) silent.push(g.id);
    pool -= n;
    given += n;
  }
  // Whose they are: the men of the crews that work no gun first, then the hands to spare.
  const lenders = [...idle, ...short.filter((g) => silent.includes(g.id))].map((g) => ({ id: g.id, men: left(g) }));
  const lent: Record<string, Record<string, number>> = {};
  for (const g of short) {
    let want = men[g.id]! - left(g);
    if (silent.includes(g.id) || want <= 0) continue;
    const from: Record<string, number> = (lent[g.id] = {});
    for (const l of lenders) {
      const n = Math.min(want, l.men);
      if (n > 0) { from[l.id] = n; l.men -= n; want -= n; }
    }
    if (want > 0) from.spare = want;
  }
  return { men, spare: Math.max(0, given - own), silent: crews.filter((g) => silent.includes(g.id)).map((g) => g.id), lent };
}

/**
 * Gun crews fallen silent for want of men, none to make them up (T19): the first lieutenant says which,
 * and what would free men, when more fall silent than he last said. Fewer, and that is the new mark.
 */
function noteSilent(world: World, v: Vessel): void {
  const r = v.rulings!, silent = v.guns?.silent ?? [], told = r.silentTold ?? [];
  if (silent.length <= told.length) { if (silent.length < told.length) r.silentTold = silent; return; }
  r.silentTold = silent;
  const pumps = partyOf(v, "pumps"), other = (v.parties ?? []).filter((p) => p.id !== "pumps" && p.id !== GUN_CREWS && p.id !== MADE_UP && p.id !== RAID_HANDS);
  const sum = (from: Record<string, number>) => Object.values(from).reduce((n, x) => n + x, 0);
  const free = { pumps: pumps ? sum(pumps.from) : 0, other: other.reduce((n, p) => n + sum(p.from), 0) };
  (r.found ??= []).push({ what: "crews", by: "first-lieutenant", after: SEEN_S, due: world.t + SEEN_S, crews: silent, free });
}

/** The men lent to each crew with those from the hands to spare named by where they came from: `from`, in that order. */
function lentFrom(lent: Record<string, Record<string, number>>, from: Record<string, number>): Record<string, Record<string, number>> {
  const left = Object.entries(from).map(([id, men]) => ({ id, men }));
  return Object.fromEntries(Object.entries(lent).map(([crew, { spare = 0, ...crews }]) => {
    const all: Record<string, number> = { ...crews };
    for (const l of left) {
      const n = Math.min(spare, l.men);
      if (n > 0) { all[l.id] = n; l.men -= n; spare -= n; }
    }
    return [crew, all];
  }));
}

/**
 * The sail trimmers past the hands to spare who may be sent to the guns (T82), those there already among them: never more
 * than are left at the braces when the `surplus` hands to spare have gone.
 */
function trimmersToGuns(v: Vessel, surplus: number): number {
  const all = billFor(v.cls).groups.find((g) => g.id === "sail-trimmers")?.men ?? 0, party = partyOf(v, GUN_CREWS)?.from ?? {};
  const there = party["sail-trimmers"] ?? 0;
  const most = Math.floor(all * TRIMMERS_TO_GUNS) - Math.floor(all * SURPLUS_SHARE) - (v.rulings?.out["sail-trimmers"] ?? 0) - (menAway(v, "sail-trimmers") - there);
  return Math.max(0, Math.min(most, atHome(v, "sail-trimmers") + there + (party.surplus ?? 0) - surplus));
}

/** Bring the ship into line with her rulings: the groups' numbers, her hands, her rigging, her steering. */
export function enforce(world: World, v: Vessel): void {
  const r = v.rulings;
  if (!r && !v.parties && !v.nerve && !v.disguise && !v.soldiers) return;
  const bill = billFor(v.cls);
  // Men out of action, and men away in a work party (parties.ts): both gone from their station.
  const gone = (id: string) => (r?.out[id] ?? 0) + menAway(v, id);
  if (v.cls.armament?.length) {
    const st = ensureGuns(v);
    for (const id of r?.dismounted ?? []) {
      const s = st.state[id];
      if (s) s.dismounted = true;
    }
    // The crews thinned by parties made up from the idlers and the hands to spare (T138).
    if (v.parties) makeUpGuns(world, v);
    // At quarters the first lieutenant makes up the crews too few to work their guns (T19), the idlers first (T138).
    const party = partyOf(v, GUN_CREWS);
    const idlers = idlersLeft(v) + (party?.from.idlers ?? 0);
    const surplus = surplusLeft(v) + (party?.from.surplus ?? 0);
    // With the captain's leave (T82), the marines and the sail trimmers past the hands to spare too: those not struck or
    // in another party.
    const marines = st.hands?.marines ? atHome(v, "marines") + (party?.from.marines ?? 0) : 0;
    const trimmers = st.hands?.trimmers ? trimmersToGuns(v, surplus) : 0;
    const spare = idlers + surplus + marines + trimmers;
    const made = atQuarters(world, v) ? makeUpCrews(v, gone, spare) : null;
    // The party holds the hands at the guns: the idlers go first (T138), then the hands to spare, then the marines, then the
    // sail trimmers. Those struck there are gone from it (`strikeMan`), and from what is left to draw.
    const drawn = made?.spare ?? 0;
    const fromIdlers = Math.min(drawn, idlers), fromSurplus = Math.min(drawn - fromIdlers, surplus);
    const fromMarines = Math.min(drawn - fromIdlers - fromSurplus, marines);
    const fromTrimmers = Math.min(drawn - fromIdlers - fromSurplus - fromMarines, trimmers);
    if (drawn || party) setGunCrewsDraft(world, v, fromSurplus, { idlers: fromIdlers, marines: fromMarines, "sail-trimmers": fromTrimmers });
    if (made) st.lent = lentFrom(made.lent, { idlers: fromIdlers, surplus: fromSurplus, marines: fromMarines, "sail-trimmers": fromTrimmers }); else delete st.lent;
    if (made) st.madeUp = made.men; else delete st.madeUp;
    if (made?.silent.length) st.silent = made.silent; else delete st.silent;
    for (const g of bill.groups) if (g.kind === "gun-crew") {
      const men = made?.men[g.id] ?? Math.max(0, g.men - gone(g.id));
      if (men !== g.men) (st.men ??= {})[g.id] = men;
      else if (st.men) delete st.men[g.id];
    }
  }
  // The sail trimmers gone below as they break (K2) are gone from the braces too.
  const trimmers = bill.groups.find((g) => g.id === "sail-trimmers")?.men ?? 0;
  const outT = v.nerve ? trimmers - (trimmers - gone("sail-trimmers")) * nerveWork(v.nerve, "sail-trimmers") : gone("sail-trimmers");
  // Flagging trimmers work the braces slower, as flagging gunners serve the guns (the coordinator's default, 2026-12-19).
  // The people below for a disguise (T120): a dozen hands work her sails.
  // The hands to spare struck thin nothing (SURPLUS_SHARE) while there are still as many left as her sails need (T297).
  const spareOut = r?.out.surplus ?? 0, needed = trimmers - Math.floor(trimmers * SURPLUS_SHARE);
  const left = spareOut ? Math.min((trimmers - outT) / trimmers, Math.max(0, trimmers - outT - spareOut) / needed) : (trimmers - outT) / trimmers;
  const share = (trimmers > 0 ? left * nerveSkill(v.nerve, "sail-trimmers") : 1) * (v.disguise?.below ? BELOW_HANDS : 1) * (v.soldiers ? roomToWork(v) : 1);
  if (share < 1) v.ship.crew.hands = Math.max(0.1, share);
  else delete v.ship.crew.hands;
  if (!r) return;
  const fouled = Object.fromEntries(r.cut.map((c) => [c.group, true])) as Partial<Record<TrimGroupId, boolean>>;
  if (r.cut.length) v.ship.fouled = fouled; else delete v.ship.fouled;
  // A stay cut: the mast unstayed until a preventer is set up in its place, then held by the preventer until the stay is knotted.
  const unstayed = (r.stays ?? []).filter((x) => x.up === undefined || world.t + 1e-9 < x.up);
  const preventer = (r.stays ?? []).filter((x) => !unstayed.includes(x));
  if (unstayed.length) v.ship.unstayed = Object.fromEntries(unstayed.map((x) => [x.mast, true])); else delete v.ship.unstayed;
  if (preventer.length) v.ship.preventer = Object.fromEntries(preventer.map((x) => [x.mast, true])); else delete v.ship.preventer;
  if (r.wheel && world.t < r.wheel.repaired) v.ship.steering = world.t >= r.wheel.tackles ? TACKLES_RATE : NO_WHEEL_RATE;
  else delete v.ship.steering;
}

/** The repairs in hand: the boatswain's mates knot the cut braces and sheets one by one; the wheel is mended. */
function repair(world: World, v: Vessel): boolean {
  const r = v.rulings!;
  let changed = false;
  const windKn = toKnots(world.wind.meanSpeed);
  // A piece begun short-handed is done sooner when the men come back: never later than the whole of it at
  // today's pace (T65: a stay begun with the trimmers away bending sails stood at ten times its time).
  const by = (kind: RigWork, from = world.t) => from + rigWorkSeconds(v, kind, windKn, rigFactor(v));
  const first = r.cut[0];
  if (first) {
    if (!first.done) first.done = by("brace");
    else if (world.t >= first.done) { r.cut.shift(); changed = true; }
    else first.done = Math.min(first.done, by("brace"));
  }
  // A preventer clapped on in place of each stay cut; then the stays knotted one by one, each after its preventer.
  for (const x of r.stays ?? []) {
    if (x.up === undefined && x.at !== undefined) x.up = x.at + rigWorkSeconds(v, "preventer", windKn, rigFactor(v));
    else if (x.up !== undefined && world.t < x.up) x.up = Math.min(x.up, by("preventer"));
  }
  const stay = r.stays?.[0];
  if (stay) {
    if (!stay.done) stay.done = by("stay", Math.max(world.t, stay.up ?? world.t));
    else if (world.t >= stay.done) { r.stays!.shift(); changed = true; }
    else stay.done = Math.min(stay.done, by("stay", Math.max(world.t, stay.up ?? world.t)));
  }
  if (r.wheel) {
    if (world.t >= r.wheel.repaired) { delete r.wheel; changed = true; }
    else if (Math.abs(world.t - r.wheel.tackles) < 0.25) changed = true;
  }
  return changed;
}

/** The trim groups worked by braces. */
export const BRACED: ReadonlySet<TrimGroupId> = new Set(["fore", "main", "mizzen"]);

/** Whether she is ruled beaten now. */
export function beatenWhy(v: Vessel): NonNullable<Rulings["beaten"]>["why"] | null {
  const r = v.rulings!;
  if (totalOut(r) >= BEATEN_MEN * v.cls.complement) return "men";
  // Disabled by the water in her (real damage only: nothing else fills her).
  if (v.ship.water && wellFeet(v) >= DISABLED_FEET) return "water";
  const perSide = (v.cls.armament ?? []).filter((g) => g.side === "starboard").length;
  const bySide = (side: GunSide) => r.dismounted.filter((id) => v.cls.armament?.find((g) => g.id === id)?.side === side).length;
  if (perSide && Math.max(bySide("starboard"), bySide("larboard")) >= BEATEN_GUNS * perSide) return "guns";
  // Braces are the square-rigged masts' (the head sheets and the spanker's are not): two sets of them, and the wheel.
  if (r.wheel && new Set(r.cut.map((c) => c.group).filter((g) => BRACED.has(g))).size >= 2) return "unmanageable";
  return null;
}

/** The strikes of one step ruled, and the repairs: the umpires' reports, each told to whoever it is for. */
export function stepRulings(world: World, struck: readonly GameEvent[]): { ours: GameEvent[]; aboard: Map<string, GameEvent[]> } {
  const out = { ours: [] as GameEvent[], aboard: new Map<string, GameEvent[]>() };
  const tell = (id: string, e: GameEvent) => {
    if (id === world.ships[0]!.id) out.ours.push(e);
    else { const list = out.aboard.get(id) ?? []; list.push(e); out.aboard.set(id, list); }
  };
  // Men drawn to work or sent back since the last step: at their new places before the shot is ruled (T297).
  for (const id of new Set(struck.filter((e) => e.type === "ShotStruck").map((e) => e.data?.target))) {
    const v = world.ships.find((x) => x.id === id);
    if (v?.parties || v?.guns?.lent) enforce(world, v);
  }
  const byShip = new Map<Vessel, Ruling[]>();
  for (const e of struck) {
    if (e.type !== "ShotStruck") continue;
    const v = world.ships.find((x) => x.id === e.data?.target);
    if (!v) continue;
    const ruling = rule(world, v, e.data as unknown as Struck);
    // The strike as it is drawn takes the ruling's mark: a hole, or a scar where the ball glanced off (T163).
    if (ruling && e.data?.part === "hull") {
      const fx = world.gunnery?.effects.find((x) => x.kind === "strike" && x.part === "hull" && !x.mark && x.flight === e.data!.flight && Math.abs(x.t - e.t) < 1e-6);
      if (fx) fx.mark = ruling.kind === "glanced" ? "scar" : "hole";
    }
    if (ruling) { const list = byShip.get(v) ?? []; list.push(ruling); byShip.set(v, list); }
  }
  for (const v of world.ships) {
    const r = v.rulings;
    if (!r) { if (v.parties || v.nerve || v.disguise) enforce(world, v); continue; }
    const fresh = byShip.get(v) ?? [];
    repair(world, v);
    enforce(world, v);
    // A raking shot that struck men: a shock to the guns at the end it came in at (K2; nerve off, nothing).
    const raked = v.nerve ? fresh.find((x) => x.raking && x.men > 0) : undefined;
    if (raked) rakedShock(world, v, raked.rakedFrom ?? "astern");
    // A gun dismounted with men struck about it: a shock to its crew.
    if (v.nerve) { const struck = fresh.filter((x) => x.gun && x.men > 0).flatMap((x) => x.guns ?? [x.gun!]); if (struck.length) gunStruckShock(world, v, struck); }
    // Real damage: no umpire; each harm is told by the officer whose matter it is, when he would know it (damage.ts).
    if (world.damage === "real") {
      if (fresh.length) noteFindings(world, v, fresh);
      // The captain among the men struck on his deck (--nerve; wounded.ts).
      const down = world.nerve && fresh.length ? strikeCaptain(world, v, fresh.filter((x) => x.swept).map((x) => ({ ...x.swept!, men: x.men, by: x.by }))) : null;
      if (down) tell(v.id, down);
      noteSilent(world, v);
      for (const e of tellFindings(world, v)) tell(v.id, e);
      for (const e of stepWater(world, v, DT)) tell(v.id, e);
      for (const e of lookAtHer(world, v)) tell(world.ships[0]!.id, e); // what our deck sees of her (step 5)
    }
    // The umpire gathers a broadside's rulings, whose balls strike over some seconds, and reports them together.
    else if (fresh.length) (r.unsaid ??= []).push(...fresh);
    // Real damage: our ship is never ruled beaten; striking is the captain's, and not an order the game reads.
    // Real damage: our ship is never ruled beaten; any other strikes by her captain's decision (strike.ts).
    const why = r.beaten ? null : world.damage !== "real" ? beatenWhy(v) : v === world.ships[0] ? null : strikesWhy(world, v);
    if (r.unsaid?.length && (world.t - r.unsaid[0]!.t >= REPORT_S - 1e-9 || why)) {
      const e = rulingsEvent(world, v, r.unsaid);
      const firers = new Set(r.unsaid.map((x) => x.by));
      r.unsaid = [];
      tell(v.id, e); // aboard her, her umpire's report
      for (const f of firers) if (f !== v.id) tell(f, e); // and the firing ship's umpire's view of it
    }
    if (!r.beaten) {
      if (why) {
        r.beaten = { t: world.t, why };
        const e: GameEvent = { t: world.t, type: "RuledBeaten", significance: 3, data: { on: v.id, name: v.ship.name, why } };
        tell(v.id, e);
        for (const other of world.ships) if (other !== v && !other.cls.boat) tell(other.id, e);
      }
    }
  }
  return out;
}

/** One step's rulings on a ship, summed, as her umpire reports them. */
function rulingsEvent(world: World, v: Vessel, fresh: Ruling[]): GameEvent {
  const through = fresh.filter((x) => x.kind === "through").length, lodged = fresh.filter((x) => x.kind === "lodged").length;
  const glanced = fresh.filter((x) => x.kind === "glanced").length, swept = fresh.filter((x) => x.kind === "deck").length;
  const men = fresh.reduce((n, x) => n + x.men, 0);
  const guns = fresh.flatMap((x) => x.guns ?? (x.gun ? [x.gun] : []));
  const away = fresh.filter((x) => x.kind === "sail" && x.away).map((x) => x.sail!);
  const holed = fresh.filter((x) => x.kind === "sail" && !x.away).length;
  const cut = fresh.filter((x) => x.cut).map((x) => x.cut!);
  const stays = fresh.filter((x) => x.stay).map((x) => x.stay!);
  const masts = fresh.filter((x) => x.mast).map((x) => ({ mast: x.mast!, away: !!x.away }));
  const wheel = fresh.some((x) => x.wheel), leaks = fresh.filter((x) => x.leak).length, raking = fresh.some((x) => x.raking && x.kind === "through");
  const rakedFrom = fresh.find((x) => x.raking && x.kind === "through")?.rakedFrom ?? null;
  const ours = v === world.ships[0];
  const heavy = men >= 4 || guns.length > 0 || wheel || masts.some((m) => m.away);
  const significance = ours ? (heavy ? 2 : 1) : 1;
  return {
    t: world.t, type: "Ruled", significance,
    data: { on: v.id, name: v.ship.name, ours, through, lodged, glanced, swept, men, guns, away, holed, cut, stays, masts, wheel, leaks, raking, rakedFrom, heavy, by: [...new Set(fresh.map((x) => x.by))] },
  };
}

/** "Beat the retreat": every ruling lifted, the men marked with red lead come up again, the rig as it was. */
export function liftRulings(world: World, v: Vessel): boolean {
  const r = v.rulings;
  if (!r || r.real) return false;
  for (const id of r.touched.sails) {
    const s = v.ship.sails[id];
    if (!s) continue;
    delete s.holes;
    s.split = false;
    s.lost = false;
    delete s.letFly;
  }
  // A spar shot away, or wounded and carried away after in the wind, comes back with all above it on its mast.
  for (const id of r.touched.sections) {
    const sec = v.cls.sections.find((x) => x.id === id);
    if (!sec) continue;
    const above = v.cls.sections.filter((x) => x.mast === sec.mast && x.level >= sec.level).map((x) => x.id);
    for (const a of above) delete v.ship.sectionsLost[a];
    for (const sail of v.cls.sails) {
      const st = v.ship.sails[sail.id];
      if (above.includes(sail.section) && st?.lost) { st.lost = false; st.split = false; delete st.holes; delete st.letFly; }
    }
  }
  delete v.ship.wounded;
  delete v.ship.fouled;
  delete v.ship.unstayed;
  delete v.ship.steering;
  delete v.ship.crew.hands;
  if (v.guns) {
    for (const s of Object.values(v.guns.state)) if (!s.overboard) delete s.dismounted; // a gun over the side stays gone
    if (v.guns.men) for (const id of [...Object.keys(r.out), ...Object.keys(v.guns.madeUp ?? {})]) delete v.guns.men[id];
    delete v.guns.madeUp;
    delete v.guns.lent;
    delete v.guns.silent;
  }
  delete v.rulings;
  void world;
  return true;
}

/** Men out of action in all, for the reports. */
export const menOut = (v: Vessel): number => (v.rulings ? totalOut(v.rulings) : 0);

/** Guns ruled dismounted aboard her. */
export const gunsOut = (v: Vessel): number => v.rulings?.dismounted.length ?? 0;

/** A ship has spent her powder: none left to issue, none in her guns or being loaded, none of her shot in flight. */
function spent(world: World, v: Vessel): boolean {
  const st = v.guns;
  if (!st?.powder || st.powder.left > 0) return false;
  if (Object.values(st.state).some((s) => s.loaded || s.busy?.load)) return false;
  return !(world.gunnery?.flights.some((f) => f.by === v.id) ?? false);
}

/** What the judges of the sham fight see in a step (exercise.ts, `EngageSeen`): the range, the rulings, the powder. */
export function engageSeen(world: World, enemy: string): EngageSeen | null {
  const me = world.ships[0]!, her = world.ships.find((v) => v.id === enemy);
  if (!her) return null;
  const p = me.guns?.powder;
  return {
    range: Maths.hypot(me.ship.x - her.ship.x, me.ship.y - her.ship.y),
    enemyAt: { x: her.ship.x, y: her.ship.y },
    herBeaten: !!her.rulings?.beaten,
    usBeaten: !!me.rulings?.beaten,
    spent: spent(world, me) && spent(world, her),
    menOut: menOut(me), gunsOut: gunsOut(me), herMen: menOut(her), herGuns: gunsOut(her),
    powderUsed: p ? p.issued - p.left : 0,
  };
}
