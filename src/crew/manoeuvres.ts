/**
 * Manoeuvres as state machines that work the helm and the yards, phase by phase, with the
 * period calls as phase names. Whether a tack succeeds is not scripted: it depends on whether
 * the ship carries her way through the wind, which the sailing model decides.
 *
 * Tack: ready about → helm's a-lee (head sheets let fly) → mainsail haul (main and mizzen yards
 *   swing; fore yards held, so they come aback and push the bow round) → let go and haul (fore
 *   yards round, head sheets aft) → steady on the new tack.
 *   If she stops turning short of the wind she has missed stays: back the head yards and
 *   headsails, pay her off on the old tack, and wear instead.
 *   If, through the wind and braced round, she lies near it with sternway, she is boxed off on
 *   the new tack (box off): the head yards aback, the main drawing, the after sails lifting. The
 *   same coming to at the end of a wear, if she flies up into the wind and is taken aback.
 * Wear: up helm (spanker brailed up, mizzen shivered) → gybe as the wind crosses the stern →
 *   come to on the new tack.
 * A boat (a class marked `boat`: fore-and-aft sails, no yards) is tacked and worn more simply:
 * Tack: ready about → helm's a-lee (the fore sheet held, so the fore lug comes aback as she
 *   passes the wind and pushes her bow round; the main lug follows the wind across) → let draw
 *   (the fore sheet let go and hauled aft on the new side) → steady on the new tack.
 * Wear: up helm (both lugs kept drawing, their sheets eased as she bears away) → gybe → come
 *   to. The same phases as a ship's, and several times as fast.
 * She misses stays only when her swing toward the wind stops: with no way left she may still be
 * turning, and once her bow is through the wind the backed fore lug takes her round, often on a
 * short stern-board. Having missed, she pays off and wears, as a ship does.
 * Heave to: haul up the courses, back the main topsail, spanker hauled flat; full and by while
 *   her way comes off, then helm a-lee. Hove to, the head yards are trimmed to hold her about
 *   close-hauled (5–6 points off) and the main yards to hold her still (keepHerQuiet).
 */
import * as Maths from "../core/maths.ts";
import { norm180, toDeg } from "../core/angles.ts";
import { Rng } from "../core/rng.ts";
import { toKnots } from "../core/units.ts";
import { apparentWind } from "../sailing/apparent.ts";
import { handlingModifiers } from "../sailing/modifiers.ts";
import { ABACK_SAFE, abackStress, sailsToTakeIn } from "../sailing/rig-loads.ts";
import { abackBrace, cn } from "../sailing/trim.ts";
import { stepShip, type Env } from "../sailing/step.ts";
import { isSet, presetPlan } from "../ship/ship.ts";
import { createWind, currentWind, stepWind, type WindParams } from "../weather/wind.ts";
import type { ShipClass, ShipState, TrimMode, TrimGroupId } from "../ship/types.ts";
import type { CrewEvent, ManoeuvreKind } from "./events.ts";
import { setHelmOrder, steer, type HelmState } from "./helmsman.ts";
import { COURSE_CLEW_UP, SPILL } from "./sail-handling.ts";

export interface ManoeuvreState {
  kind: ManoeuvreKind;
  phase: string;
  /** +1: began with the wind on the starboard side; −1: on the larboard side. */
  side: 1 | -1;
  /** Signed true-wind angle to settle on at the end. */
  targetTwa: number;
  /** Seconds in the current phase. */
  phaseT: number;
  /** Seconds the ship has failed to turn toward the wind (missed-stays watch). */
  stalledFor: number;
  /** Her speed through the water when the manoeuvre began (m/s). */
  startSpeed: number;
  /** Seconds she has lain steady on her new course without gathering more way. */
  settledFor: number;
  /** Her speed when that began (m/s). */
  plateauU: number;
  /** The opening call has been made. */
  opened: boolean;
  done: boolean;
  /** She is a boat: tacked and worn as a boat is. Left out for a ship. */
  boat?: boolean;
  /** A boat's tack: the furthest the wind has drawn round her bow since the helm went a-lee (degrees). */
  furthest?: number;
  /** The best she has done in this phase toward getting out of irons, and for how long she has not bettered it (s). */
  best?: number;
  stuckFor?: number;
  /** Box-hauling: her sternway at its greatest (m/s, below zero). */
  sternway?: number;
  /** A wear the master chose because he judged she would not stay (goAbout): he says so as it begins. */
  insteadOfTack?: boolean;
  /**
   * A tack mishandled (the-imperfect-captain.md, step 3): the spanker boom not hauled amidships as the helm goes
   * down, but left trimmed for the old tack, where it is taken on its wrong face as her head comes to the wind and
   * pushes her back (Luce, "Tacking"; it held the brig in stays one tack in two in force 4 before it was hauled).
   */
  spankerLeft?: boolean;
  /** Whether her commander's hands have been judged for this tack (the-imperfect-captain.md, step 3): once a tack. */
  handsJudged?: boolean;
  /** Having missed stays and filled, she has been tried in stays once more (a third time is not tried). */
  retried?: boolean;
  /** When in this phase he last judged whether she would stay (s of phaseT). */
  judgedAt?: number;
  /** Wearing: the main topsail lifted as well, the wear having stalled with it full. */
  mainLifted?: boolean;
  /** He has said she has no way on her (T128): once a manoeuvre. */
  noWaySaid?: boolean;
  /** Wearing with no way on her, her head is being cast: the head yards and headsails aback (T128). */
  casting?: boolean;
  /** Begun casting with no way on her: the wear's call ("Hands wear ship! Up helm!") waits till her head is cast (T147, 14). */
  callWaits?: boolean;
  /**
   * Hove to: a sail plan ordered while she lies to whose courses were left hauled up (T80, 4). When she fills away,
   * the plan is set in full.
   */
  sailAfter?: string;
  /**
   * Seconds since she was found in irons: since she missed stays, or since a wear that would not go
   * was first box-hauled. Undefined in an ordinary manoeuvre.
   */
  inIrons?: number;
  /** Boxed off on the new tack ("box off"): the phase she was in, to go back to. */
  boxedFrom?: string;
  /**
   * Heaving to (laying-aback.md, L3). `atOnce`: the yards are backed with everything set, in an
   * emergency or on the captain's word. `haul`: the sails hauled up for it, the courses and whatever
   * would put a mast over its limit aback, and `hauling`, how long they have been coming in (s).
   * `braking`: the mizzen yards aback too and the spanker spilled, while she has way on; `braked`,
   * that is over. `noBrake`: the mizzen topmast would not stand it. `mostAback`: the furthest the main
   * yards may be braced aback for the topmast's sake (degrees from shivering), as judged at `roomAt`.
   */
  atOnce?: boolean;
  haul?: string[];
  hauling?: number;
  braking?: boolean;
  braked?: boolean;
  noBrake?: boolean;
  mostAback?: number;
  /** Hove to, the head yards laid aback with the main to take the last of her way off, coming to an anchor (T141). */
  allAback?: boolean;
  roomAt?: number;
}

const READY_ABOUT = 30; // s for an average crew to reach stations for stays
const HELM_ALEE = 25; // degrees of rudder
const MAINSAIL_HAUL_AT = 15; // apparent wind this close to the bow (degrees, still on the old side)
const LET_GO_AT = 20; // apparent wind this far round on the new side
const BOX_OFF_INSIDE = 35; // degrees off the wind: nearer than this coming to her new course, with sternway, she is boxed off
const BOXED_CLEAR = 5, BOXED_HOLD = 20; // boxed off: this far (degrees) outside that, and falling off no further for this long (s), she is filled
const STALL_RATE = 0.1; // deg/s: turning toward the wind slower than this counts as stalled
const STALL_GRACE = 20; // s into helm's a-lee before the watch starts
const STALL_LIMIT = 12; // s stalled = missed stays
const LOST_WAY = 0.15; // m/s (about ¼ knot): no way left on her
const IN_IRONS_AWA = 5; // degrees: still this far short of the wind when her way is gone
const WEAR_RATE = 2; // deg/s turn while wearing
const SETTLED_TWA = 10; // degrees from the target
const SETTLED_RATE = 0.5; // deg/s
const COME_TO_MOST_S = 180; // s: coming to after a wear, she is as round as she will be after this
const SETTLED_HOLD = 60; // s steady on the new course and no longer gathering way: round
const PLATEAU_GAIN = 0.05; // m/s: more than this and she is still gathering way
const SETTLED_SPEED_FRACTION = 0.4; // she has gathered way again: this fraction of her speed before
// Out of irons (docs/design/out-of-irons.md).
const NO_PROGRESS = 120; // s without bettering her best: paying off, filling or wearing has failed, so box-haul
const PROGRESS_DEG = 2; // degrees further off the wind that count as progress, paying off
const WEAR_PROGRESS_DEG = 10; // and wearing, which turns her at two degrees a second when it goes
const PROGRESS_WAY = 0.05; // m/s more way that counts as progress, filling on the old tack
const FILLED_WAY = 1; // m/s (about 2 knots): way enough on her old tack to try again or wear,
const FILLED_FRACTION = 0.8; // or this share of her speed before the tack, in a light air
const FILLED_HOLD = 60; // s on the old tack gathering no more way: she will not fill
const JUDGE_EVERY = 10; // s between his judgements whether she would stay, filling on the old tack
const HEADWAY = 0.3; // m/s (over half a knot): headway enough to wear with, filled on the old tack
/**
 * Under this way (m/s, about a knot), with the wind forward of the beam, the helm will not turn her: ordered to wear or
 * tack so, she is cast first (T128; ESTIMATE: the brig griped up 32° off the wind at 0.9 kn did not pay off by the helm).
 */
const NO_WAY_TO_TURN = 0.5;
const ABEAM = 90;
const INSIDE = 11.25; // degrees (a point) inside close-hauled: lying so with no way, she is griped up or in irons
const STERNWAY = 0.1; // m/s astern: a sternboard, box-hauling
const BOXED_ROUND = 150; // degrees off the wind: box-hauled round with the wind aft, her sternway or not
const HARD_OVER = 35; // degrees of rudder, box-hauling
const GRIPE_IN = 8, GRIPE_OUT = 2; // degrees inside her course: lift the after sails coming to; fill them again
// A boat's figures: her hands are at their stations, she turns in her own length, and with
// under two tons of her she carries her way through the wind for only a few seconds.
const BOAT_READY_ABOUT = 5; // s
const BOAT_HELM_ALEE = 30; // degrees of rudder
const BOAT_LET_DRAW_AT = 25; // apparent wind this far round on the new side: let the fore lug draw
const BOAT_STALL_GAIN = 1; // degrees: the wind this much further round her bow is a gain
const BOAT_STALL_LIMIT = 10; // s with no gain = missed stays
const BOAT_WEAR_RATE = 14; // deg/s turn while wearing
const BOAT_SETTLED_HOLD = 15; // s steady on the new course and gathering no more way: round
/**
 * A boat's oars (T42; ships-boats.md section 6, ESTIMATE). With little way on her, going about, the bow oar is
 * pulled on one side and the stroke oar backed on the other, and her head comes round where her rudder has no
 * hold: "you can always rotate out of irons" (the user, 2026-12-13). Each man puts some 200 N on his blade about
 * 3 m from her middle. Under this way (m/s, three knots) they help her; they pull her round no faster than
 * BOAT_OAR_RATE, and are boated when she is within BOAT_OAR_NEAR of where she is going.
 */
const BOAT_OAR_MOMENT = 1200; // N·m
const BOAT_OAR_WAY = 1.5; // m/s
const BOAT_OAR_RATE = 12; // deg/s
const BOAT_OAR_NEAR = 10; // degrees
/** A boat coming to her new course is steered round at her wearing rate until she is this near it (degrees), then by the wind. */
const BOAT_COME_TO_NEAR = 20;
const HEAVE_TO_HELM = 10; // degrees of rudder a-lee when hove to
const HOVE_TO_SPEED = 1; // m/s
const HOVE_TO_MOST_TWA = 90; // degrees: hove to, the wind no further aft than the beam
const CLEW_UP_COURSES = COURSE_CLEW_UP; // s: the deck job sail handling uses, spill included
/** The sails hauled up to heave to. */
export const COURSES = ["fore-course", "main-course"];
const HEAD_YARD_GAIN = 1.5; // degrees of fore brace per second, per degree she lies off her mark
const HEAD_YARD_DAMP = 12; // degrees of fore brace per second, per deg/s she is turning
const HEAD_YARD_FULL = 40; // degrees: the fullest the head yards are trimmed hove to, from shivering
const MAIN_YARD_GAIN = 6; // degrees of main brace per second, per m/s of way ahead or astern
const MAIN_YARD_ABACK = 70; // degrees: the furthest the main yards are braced aback, from shivering
const SPANKER_FLAT = 12; // degrees: spanker sheeted hard in (the rig's limit clamps it)

function trim(ship: ShipState, groups: TrimGroupId[], mode: TrimMode): void {
  for (const g of groups) ship.trim[g].mode = mode;
}

const ALL: TrimGroupId[] = ["fore", "main", "mizzen", "head", "stay", "spanker"];

function sideOf(ship: ShipState, env: Env): 1 | -1 {
  return norm180(env.wind.dir - ship.heading) >= 0 ? 1 : -1;
}

function begin(kind: ManoeuvreKind, phase: string, ship: ShipState, env: Env, targetAbs: number, boat = false): ManoeuvreState {
  const side = sideOf(ship, env);
  const targetTwa = kind === "heave-to" ? side * targetAbs : -side * targetAbs;
  return {
    kind, phase, side, targetTwa, phaseT: 0, stalledFor: 0, startSpeed: Math.max(0, ship.u), settledFor: 0, plateauU: 0, opened: false, done: false,
    ...(boat ? { boat: true } : {}),
  };
}

/** Begin a tack. `boat`: she is a boat (her class's `boat`), tacked as a boat is. */
export function startTack(ship: ShipState, env: Env, closeHauledTwa: number, boat = false): ManoeuvreState {
  return begin("tack", "ready about", ship, env, closeHauledTwa, boat);
}

/**
 * The master's own going about, onto close-hauled on the other tack, by the quicker or the surer turn (T46).
 * - The quicker: a tack turns her through the wind, her angle off it and the close-hauled angle beyond; a wear
 *   through the stern, the rest of the circle. Lying further off the wind than `wearsFrom` (180 less close-hauled,
 *   about 120 degrees: on a broad reach or running) the wear is the shorter turn, and she keeps her way through it,
 *   so he wears. (Found in T41: a cutter running for a point to windward was luffed up and tacked with little way.)
 * - The surer: closer to the wind he judges whether she will stay (chanceOfStaying), and if he thinks not he
 *   wears her instead, and says so (`insteadOfTack`, the WearsInstead report as the wear begins). Par is his run,
 *   so it is careful seamanship, not the fastest that might come off. Without her class he cannot judge, and tacks.
 */
export function goAbout(ship: ShipState, helm: HelmState, cls: ShipClass | undefined, env: Env, closeHauledTwa: number, boat = false): ManoeuvreState {
  if (Math.abs(norm180(env.wind.dir - ship.heading)) > wearsFrom(closeHauledTwa)) return startWear(ship, env, closeHauledTwa, boat);
  if (!cls || chanceOfStaying(ship, helm, cls, env, closeHauledTwa, judgeSeed(ship), boat) >= 0.5) return startTack(ship, env, closeHauledTwa, boat);
  return { ...startWear(ship, env, closeHauledTwa, boat), insteadOfTack: true };
}

/**
 * Off the wind further than this (degrees), going onto close-hauled on the other tack is a shorter turn through
 * the stern than through the wind: |twa| + close-hauled against 360 - |twa| - close-hauled.
 */
export const wearsFrom = (closeHauledTwa: number): number => 180 - closeHauledTwa;

/**
 * In irons with sternway and no manoeuvre in hand (taken aback, or griping up into the wind with
 * her head sails gone): she is boxed off onto the tack she lies on, and comes to on it
 * (laying-aback.md, L7). Thrown onto the other tack meanwhile, she is worn round from there.
 * `onto`: the tack to box her off onto, when the master has chosen one (under-way.md, U2): +1 with the
 * wind on her starboard side.
 */
export function startBoxOff(ship: ShipState, env: Env, closeHauledTwa: number, onto: 1 | -1 = sideOf(ship, env)): ManoeuvreState {
  return { ...begin("wear", "box off", ship, env, closeHauledTwa), side: -onto as 1 | -1, targetTwa: onto * closeHauledTwa, boxedFrom: "come to", inIrons: 0 };
}

/**
 * Box-haul her from where she lies (under-way.md, U2: boxing her off has made no progress): every
 * yard aback and a sternboard, then worn round onto the other tack with the wind aft.
 */
export function startBoxHaul(ship: ShipState, env: Env, closeHauledTwa: number): ManoeuvreState {
  return { ...begin("wear", "box-haul", ship, env, closeHauledTwa), inIrons: 0 };
}

/** Begin wearing. `boat`: she is a boat, worn as a boat is. */
export function startWear(ship: ShipState, env: Env, closeHauledTwa: number, boat = false): ManoeuvreState {
  return begin("wear", "up helm", ship, env, closeHauledTwa, boat);
}

/**
 * The way she carries heaving to, as seconds at the speed she had when it was ordered: measured at
 * seed 1 and 2 under topsails and plain sail, close-hauled and with the wind abeam (laying-aback.md,
 * L3). The yards aback stop her by the wind's strength, so it is longer in a light air: about a
 * minute and a half in force 3, a minute in force 4, fifty seconds in force 5.
 */
const CARRY_LEAST = 35, CARRY_LIGHT = 55, CARRY_LIGHT_KN = 8, CARRY_USUAL_KN = 13;
const BRAKE_ABOVE = 1; // m/s (two knots): with more way on than this the mizzen yards are laid aback too
const BRAKE_UNTIL = 0.75; // m/s (a knot and a half): the brake is over, and she is settled with the main topsail
const BRAKE_TWA = 100; // degrees off the wind: further off than this nothing will lie aback, and she rounds to first
const BRAKE_OFF = 4; // degrees off her mark, braking, at which the headsails or the spanker are spilled to bring her back
const ROOM_EVERY = 2; // s between his judgements of how far aback the main topmast will bear

/**
 * How far ahead she will lie when hove to, given now: her way comes off as the after yards are
 * laid aback, sooner the harder it blows. The master heaves to this far short of where he wants
 * her to stop. Without the wind given, as in a moderate breeze.
 */
export function heaveToCarry(ship: ShipState, env?: Env): number {
  const windKn = Math.max(CARRY_LIGHT_KN, env ? toKnots(env.wind.speed) : CARRY_USUAL_KN);
  return Math.max(0, ship.u) * (CARRY_LEAST + CARRY_LIGHT * Maths.pow(CARRY_LIGHT_KN / windKn, 1.5));
}

/** Begin heaving to. `atOnce`: the yards backed with everything set (an emergency, or the captain's word). */
export function startHeaveTo(ship: ShipState, env: Env, closeHauledTwa: number, atOnce = false): ManoeuvreState {
  return { ...begin("heave-to", "haul up the courses", ship, env, closeHauledTwa), ...(atOnce ? { atOnce: true } : {}) };
}

/**
 * One step of the manoeuvre. `cls`, when given, lets the master judge whether she will stay
 * (chanceOfStaying): having missed stays and filled on her old tack, he tries the tack once more
 * only if he judges she will. Without it he wears. `coming`: the sail he backs to lie to is still being made by the hands.
 */
export function stepManoeuvre(m: ManoeuvreState, ship: ShipState, helm: HelmState, env: Env, dt: number, cls?: ShipClass, coming = false): CrewEvent[] {
  const events: CrewEvent[] = [];
  // Done, a manoeuvre is over; but hove to, the crew go on tending the head yards until she fills.
  if (m.done && m.phase !== "hove to") return events;
  // A lug-rigged vessel has no yards to lay aback: she lies to by her fore lug backed (MM2).
  if (m.kind === "heave-to" && !m.boat && cls && !cls.boat && !cls.sails.some((x) => x.kind === "square")) return lugHeaveTo(m, ship, helm, env, dt, events);
  // Heaving to: the sails hauled up for it are spilled, then clewed up into their gear, whatever else is doing.
  if (m.haul?.length && m.hauling !== undefined) {
    m.hauling += dt;
    const pace = handlingModifiers(ship.crew).handling;
    if (m.hauling >= SPILL / pace) for (const id of m.haul) if (ship.sails[id]?.stage === "set") ship.sails[id]!.stage = "flying"; // spilled
    if (m.hauling >= CLEW_UP_COURSES / pace) {
      for (const id of m.haul) if (ship.sails[id]?.stage === "flying") ship.sails[id]!.stage = "gear"; // hauled up, not stowed
      m.hauling = undefined;
    }
  }
  const to = (phase: string) => {
    m.phase = phase;
    m.phaseT = 0;
    m.best = undefined;
    m.stuckFor = 0;
    m.judgedAt = undefined;
    events.push({ type: "ManoeuvrePhase", kind: m.kind, phase });
    enter(m, ship, helm);
  };
  const wear = () => {
    m.kind = "wear";
    to("up helm");
  };
  /**
   * Wearing with no way on her, more than a point inside the closest she lies (T128): the helm will not pay her off,
   * and going astern it works the other way. He says so, once, and casts her head: the helm stays up (the helmsman
   * shifts it while she goes astern), the after sails lifting, and the head yards and headsails are laid aback to
   * throw her bow off until the wind is abaft the beam or she has way on her. (A tack so is questioned before it is
   * begun, will-miss-stays, and missing stays is paid off: out-of-irons.md.)
   */
  // Begun so, she lies more than a point inside the closest she will lie: griped up, or in irons. Hove to, with as
  // little way, she lies at her mark and pays off when the helm goes up.
  const noWay = () => !m.boat && ship.u < NO_WAY_TO_TURN && Math.abs(norm180(env.wind.dir - ship.heading)) < Math.abs(m.targetTwa) - INSIDE;
  const cast = (): void => {
    if (!m.noWaySaid) events.push({ type: "NoWayOn" });
    m.noWaySaid = true;
    m.casting = true;
    trim(ship, ["fore", "head"], "aback");
  };
  if (!m.opened) {
    m.opened = true;
    if (m.insteadOfTack) events.push({ type: "WearsInstead" });
    const casting = m.phase === "up helm" && noWay();
    // With no way on her he says so first, and calls the wear when her head is cast (T147, 14).
    if (!casting) events.push({ type: "ManoeuvrePhase", kind: m.kind, phase: m.phase });
    enter(m, ship, helm);
    if (casting) { cast(); m.callWaits = true; }
  }
  m.phaseT += dt;
  if (m.inIrons !== undefined) m.inIrons += dt;

  const awa = apparentWind(ship, env.wind, env.current).awa;
  const twa = norm180(env.wind.dir - ship.heading);
  const s = m.side;
  const towardWind = toDeg(ship.r) * s; // + when turning into the wind
  const settled = Math.abs(norm180(twa - m.targetTwa)) < SETTLED_TWA && Math.abs(toDeg(ship.r)) < SETTLED_RATE;
  // Light airs and a swell: she may never regain the way she had. Steady on her course and no
  // longer gathering way, she is as round as she will be.
  if (!settled || ship.u > m.plateauU + PLATEAU_GAIN) {
    m.settledFor = 0;
    m.plateauU = ship.u;
  } else m.settledFor += dt;

  const boat = m.boat === true;
  /** How far off the wind she lies on the tack she is to end on (degrees; negative on the other). */
  const offNew = twa * Math.sign(m.targetTwa);
  /**
   * Coming to her new course she lies near the wind with sternway, and her head is not falling off:
   * sharp up she will not fill, and the shifted helm has little force at a knot or two astern
   * (laying-aback.md, L7). She is boxed off on the new tack.
   */
  const inIronsAstern = ship.u < -STERNWAY && Math.abs(twa) < BOX_OFF_INSIDE && toDeg(ship.r) * Math.sign(m.targetTwa) >= 0;
  const boxOff = () => {
    m.boxedFrom = m.phase;
    m.inIrons ??= 0;
    to("box off");
  };
  /**
   * Out of irons, with too little canvas forward to check her, she gripes up inside her course:
   * the after sails lifted until she falls off to it again.
   */
  const gripe = () => {
    if (m.inIrons === undefined) return;
    const inside = Math.abs(m.targetTwa) - offNew; // + when she lies closer to the wind than her course
    if (inside > GRIPE_IN) trim(ship, ["spanker", "mizzen"], "luff");
    else if (inside < GRIPE_OUT) trim(ship, ["spanker", "mizzen"], "auto");
  };
  /**
   * Round, on her new course: the after sails, if they were lifting, are filled. (Left lifting,
   * she carried the helm hard over ever after and made nothing to windward.)
   */
  const round = () => {
    if (!boat && m.inIrons !== undefined) trim(ship, ["spanker", "mizzen"], "auto");
    finish(m, events);
  };
  /** The phase that ends a tack: her sails trimmed for the new tack. */
  const filling = boat ? "let draw" : "let go and haul";
  switch (m.phase) {
    case "ready about":
      if (m.phaseT >= (boat ? BOAT_READY_ABOUT : READY_ABOUT) / handlingModifiers(ship.crew).handling) to("helm's a-lee");
      break;
    case "helm's a-lee":
    case "mainsail haul": {
      if (boat) {
        if (awa * s < -BOAT_LET_DRAW_AT) to(filling);
        else {
          // She has missed stays when she stops gaining on the wind: the wind no further round
          // her bow than it has already been, for some seconds. Her way does not count. A boat
          // with none left may still be swinging, and once her bow is through the wind the
          // backed fore lug takes her round. Nor does her rate of turn at any one moment: lying
          // in irons she yaws to and fro and gains nothing.
          const round = -awa * s; // grows as the wind draws ahead and across her bow
          if (m.furthest === undefined || round > m.furthest + BOAT_STALL_GAIN) {
            m.furthest = round;
            m.stalledFor = 0;
          } else m.stalledFor += dt;
          if (m.stalledFor >= BOAT_STALL_LIMIT) {
            events.push({ type: "MissedStays" });
            to("pay off");
          }
        }
        break;
      }
      // The spanker boom, hauled amidships as the helm went down, has its sheet eased once her head is past
      // the wind: filling on the new side it would hold her head up against paying off (Dana, "Missing
      // Stays": "ease off spanker sheet ... if necessary"). It is hauled out again at "let go and haul".
      if (awa * s < 0 && ship.trim.spanker.mode === "amidships") trim(ship, ["spanker"], "luff");
      if (m.phase === "helm's a-lee" && awa * s < MAINSAIL_HAUL_AT) to("mainsail haul");
      else if (awa * s < -LET_GO_AT) to("let go and haul");
      else if (awa * s > 0 && (m.phase === "mainsail haul" || m.phaseT > STALL_GRACE)) {
        m.stalledFor = towardWind < STALL_RATE ? m.stalledFor + dt : 0;
        // She has lost her way before the wind came ahead (in irons), or stopped turning.
        const lostWay = ship.u < LOST_WAY && awa * s > IN_IRONS_AWA;
        if (m.stalledFor >= STALL_LIMIT || lostWay) {
          events.push({ type: "MissedStays" });
          m.inIrons = 0;
          to("pay off");
        }
      }
      break;
    }
    case "let go and haul":
    case "let draw":
      if (settled && (ship.u > Math.min(1, SETTLED_SPEED_FRACTION * m.startSpeed) || m.settledFor >= (boat ? BOAT_SETTLED_HOLD : SETTLED_HOLD))) round();
      else if (!boat && !inIronsAstern) gripe();
      // Through the wind and braced round, she has come up into it again with sternway (her head sails
      // gone, or hard pressed): sharp up she will not fill, and the shifted helm has little force at a
      // knot or two astern. Box her off on the new tack.
      else if (!boat && inIronsAstern) boxOff();
      break;
    case "box off":
      // Fallen off to her course on the new tack: sharp up and fill, as she was doing. The after
      // sails stay lifting until she is on her course with way on (`gripe`).
      // Or she has fallen off as far as the backed head yards will take her, short of her course: filled
      // there, the fore and main topsails give her headway, and she falls off the rest with it.
      if (offNew > Math.abs(m.targetTwa) || (offNew > BOX_OFF_INSIDE + BOXED_CLEAR && noProgress(m, offNew, PROGRESS_DEG, dt, BOXED_HOLD))) {
        trim(ship, ["fore", "head", "main", "stay"], "auto");
        to(m.boxedFrom ?? "let go and haul");
      }
      // Thrown back onto her old tack. Tacking, she has missed stays after all; wearing, she is worn again.
      else if (offNew < -LET_GO_AT) {
        if (m.kind === "tack") {
          events.push({ type: "MissedStays" });
          m.inIrons ??= 0;
          to("pay off");
        } else to("up helm");
      }
      break;
    case "pay off":
      // She has fallen round onto the new tack after all: trim for it as in a tack. Wearing, she has come round the
      // tacking way, and he says so (T128).
      if (twa * s < -LET_GO_AT) {
        if (m.kind === "wear" && !boat) events.push({ type: "CameRoundTacking" });
        to(filling);
      }
      else if (boat) {
        // A boat, fallen off far enough on the old tack: wear round instead.
        if (twa * s > Math.abs(m.targetTwa) + 10) wear();
      }
      // Lying on her old tack again: "as she fills on her former tack, brace up the after yards,
      // brace round the head yards, sharp up all" (Dana).
      else if (twa * s > Math.abs(m.targetTwa)) to("fill away");
      // She will not pay off, nor fall round onto the new tack: box-haul her (Hutchinson). Either way
      // off the wind is progress.
      else if (noProgress(m, Math.abs(twa), PROGRESS_DEG, dt)) to("box-haul");
      break;
    case "fill away": {
      // Dana: close-hauled on her old tack with headway again, "try it again": once, and only if
      // he judges she will stay. He judges afresh every so often while she gathers way.
      const closeHauled = Math.abs(twa * s - Math.abs(m.targetTwa)) < SETTLED_TWA;
      const filled = ship.u > Math.min(FILLED_WAY, FILLED_FRACTION * m.startSpeed);
      const mayRetry = !m.retried && cls !== undefined;
      if (mayRetry && closeHauled && filled && m.phaseT >= (m.judgedAt ?? -Infinity) + JUDGE_EVERY) {
        m.judgedAt = m.phaseT;
        if (chanceOfStaying(ship, helm, cls, env, Math.abs(m.targetTwa), judgeSeed(ship)) > 0.5) {
          m.retried = true;
          // Tried again, the spanker is seen to: the mistake is not made twice.
          delete m.spankerLeft;
          m.kind = "tack";
          m.startSpeed = ship.u;
          to("helm's a-lee");
          break;
        }
      }
      // Way on her, and no second try: wear her round. Gathering no more way, she wears with what
      // she has; with no headway at all she will not wear either, so box-haul her ("if she will
      // not ware, you must box haul her", Hutchinson).
      if (ship.u > FILLED_WAY && (closeHauled || !mayRetry)) wear();
      else if (noProgress(m, ship.u, PROGRESS_WAY, dt, FILLED_HOLD)) {
        if (ship.u > HEADWAY) wear();
        else to("box-haul");
      }
      break;
    }
    case "box-haul":
      // Aback, she goes astern, and the helm a-lee boxes her stern up to the wind. When her
      // sternway ceases, or the wind is aft, she is worn the rest of the way round.
      m.sternway = Math.min(m.sternway ?? 0, ship.u);
      // The wind aft: the helm hard a-weather, and gybe.
      if (twa * s > BOXED_ROUND) {
        m.kind = "wear";
        to("gybe");
      } else if (m.sternway < -STERNWAY && ship.u >= 0) wear();
      break;
    case "up helm":
      // Cast, her head thrown off: the head yards and headsails drawing again once the wind is abaft the beam or she has way.
      if (m.casting && (twa * s > ABEAM || ship.u > NO_WAY_TO_TURN)) {
        m.casting = false;
        trim(ship, ["fore", "head"], "auto");
        if (m.callWaits) events.push({ type: "ManoeuvrePhase", kind: m.kind, phase: m.phase });
        m.callWaits = false;
      }
      if (Math.abs(awa) > 160) to("gybe");
      // Her head through the wind instead of her stern (T128: going astern, the helm turned her the other way): she is
      // round on the other tack the tacking way. He says so and brings her to on it, not wearing her round the circle.
      else if (!boat && twa * s < -LET_GO_AT && Math.abs(twa) < ABEAM) {
        events.push({ type: "CameRoundTacking" });
        to("let go and haul");
      }
      // Going astern more than a point inside close-hauled: no way on her, and the helm will not pay her off. Cast her head.
      // (Going astern from hove to, at her mark, the shifted helm wears her as it is.)
      else if (!boat && !m.casting && ship.u < -STERNWAY && twa * s < Math.abs(m.targetTwa) - INSIDE) cast();
      else if (!boat && noProgress(m, twa * s, WEAR_PROGRESS_DEG, dt)) {
        // The wear has stalled with the main topsail full: lift it too (Dana, "Wearing", in a
        // good breeze). Stalled again, box-haul her.
        if (m.mainLifted) to("box-haul");
        else {
          m.mainLifted = true;
          m.best = undefined;
          trim(ship, ["main"], "luff");
        }
      }
      break;
    case "gybe":
      if (twa * s < 0 && Math.abs(twa) < 150) to("come to");
      break;
    case "come to":
      if (!boat && inIronsAstern) boxOff();
      else if (settled) round();
      // Three minutes coming to and she will not lie within ten degrees of her new wind (damaged aloft, griping):
      // she is as round as she will be (T28: the status said "wearing: come to" for twenty minutes).
      else if (m.phaseT >= COME_TO_MOST_S) round();
      else if (!boat) gripe();
      break;
    case "haul up the courses": {
      if (!m.haul) {
        // What comes in: the courses, and whatever would put a mast he backs over its limit (Luce:
        // "settle down the top-gallant sails and royals, or clew them up"). She rounds to meanwhile.
        const need = cls ? sailsToTakeIn(cls, ship, env, ["main", "mizzen"]) : { sails: [], over: [] };
        m.haul = [...COURSES.filter((id) => ship.sails[id]?.stage === "set"), ...need.sails];
        m.hauling = 0;
        if (need.over.some((id) => id.startsWith("mizzen"))) m.noBrake = true;
        if (need.sails.length) events.push(m.atOnce ? { type: "BackedAtOnce" } : { type: "TakenInToBack", sails: need.sails });
        setHelmOrder(helm, { kind: "wind", twa: m.targetTwa });
      }
      // The yards are backed when the drive is off what comes in: at once, with nothing to come in or no time to wait.
      if (!m.haul.length || m.atOnce || m.phaseT >= SPILL / handlingModifiers(ship.crew).handling) to("back the main topsail");
      break;
    }
    case "back the main topsail": {
      if (ship.u < HOVE_TO_SPEED && helm.order.kind !== "rudder") setHelmOrder(helm, { kind: "rudder", angle: s * HEAVE_TO_HELM });
      // The brake: with way on and the wind where a yard will lie aback, the mizzen yards aback too.
      const brake = !m.braked && !m.noBrake && Math.abs(twa) < BRAKE_TWA && ship.u > (m.braking ? BRAKE_UNTIL : BRAKE_ABOVE);
      if (m.braking && !brake && ship.u <= BRAKE_UNTIL) m.braked = true;
      if (brake !== !!m.braking) {
        m.braking = brake;
        trim(ship, ["mizzen"], brake ? "aback" : "auto");
        if (!brake) { trim(ship, ["head"], "auto"); ship.trim.spanker.mode = "hold"; ship.trim.spanker.brace = s * SPANKER_FLAT; }
      }
      if (m.braking) {
        // The mizzen topsail aback throws her head up and her rudder loses its hold as the way comes
        // off, so her head is kept by the canvas at her ends: falling off, the headsails are spilled
        // and the spanker hauled flat; coming up inside her mark, the spanker is spilled and the headsails draw.
        const off = s * twa - Math.abs(m.targetTwa); // + when she lies further off the wind than her mark
        if (off > BRAKE_OFF) { trim(ship, ["head"], "luff"); ship.trim.spanker.mode = "hold"; ship.trim.spanker.brace = s * SPANKER_FLAT; }
        else if (off < -BRAKE_OFF || ship.trim.spanker.mode !== "hold" && ship.trim.head.mode !== "luff") { trim(ship, ["head"], "auto"); trim(ship, ["spanker"], "luff"); }
      }
      keepHerQuiet(ship, m, twa, awa, dt, cls, env);
      // Hove to, she lies with the wind forward of her beam: backing the main topsail with the wind aft slows her as
      // much before she has come up (T28: "Hove to, sir." with two knots on and the wind on her quarter). Nor is she hove to
      // while the topsail that he backs is still being set (T273: under a staysail alone, said with a knot and a half on her).
      if (!coming && Math.abs(ship.u) < HOVE_TO_SPEED && m.phaseT > 20 && !m.braking && Math.abs(twa) <= HOVE_TO_MOST_TWA) {
        m.phase = "hove to";
        m.done = true;
        events.push({ type: "ManoeuvreCompleted", kind: m.kind });
      }
      break;
    }
    case "hove to":
      keepHerQuiet(ship, m, twa, awa, dt, cls, env);
      break;
  }
  if (boat && !m.done) {
    // A lug gybes in one swing: as the wind comes across her stern, her sheets are taken across with it. (Eased
    // across at the sheets' rate they lay aback for some seconds and stopped her.)
    if (m.phase === "gybe" && awa * s < 0) for (const g of Object.values(ship.trim)) if (g.brace * s > 0) g.brace = -g.brace;
    if (m.phase === "helm's a-lee") {
      // Past head to wind the main sheet is let fly, so that the main lug does not hold her head up to the wind
      // while the fore lug, held aback, pays it off; it is sheeted again as she lets draw.
      if (awa * s < 0 && ship.trim.spanker.mode !== "luff") trim(ship, ["spanker"], "luff");
      // With sternway on her the helm is shifted, or it turns her back the way she came.
      const angle = (ship.u < -STERNWAY ? -s : s) * BOAT_HELM_ALEE;
      if (helm.order.kind !== "rudder" || helm.order.angle !== angle) setHelmOrder(helm, { kind: "rudder", angle });
    }
    const turn = boatTurn(m, twa);
    if (cls && turn) pullOar(ship, cls, turn, dt);
    if ((m.phase === "let draw" || m.phase === "come to") && turn) comeTo(m, helm, twa);
  }
  return events;
}

/**
 * Which way a boat's head is to go round (+1 to starboard, −1 to larboard), or 0 once she is within BOAT_OAR_NEAR
 * of her new course. Tacking, she goes round through the wind; wearing, away from it until she has gybed.
 */
function boatTurn(m: ManoeuvreState, twa: number): -1 | 0 | 1 {
  const s = m.side, offNew = twa * Math.sign(m.targetTwa);
  switch (m.phase) {
    case "helm's a-lee":
    case "pay off":
      return s;
    case "let draw":
      return offNew < Math.abs(m.targetTwa) - BOAT_OAR_NEAR ? s : 0;
    case "up helm":
    case "gybe":
      return -s as -1 | 1;
    case "come to": {
      const err = norm180(twa - m.targetTwa); // + : her head must go to starboard
      return Math.abs(err) < BOAT_OAR_NEAR ? 0 : err > 0 ? 1 : -1;
    }
  }
  return 0;
}

/** An oar pulls her head round the way it is to go, while she has too little way for her rudder (see BOAT_OAR_MOMENT). */
function pullOar(ship: ShipState, cls: ShipClass, turn: 1 | -1, dt: number): void {
  if (ship.u >= BOAT_OAR_WAY || toDeg(ship.r) * turn >= BOAT_OAR_RATE) return;
  const iz = cls.hull.displacement * cls.hull.yawGyration ** 2;
  ship.r += (turn * BOAT_OAR_MOMENT / iz) * dt * handlingModifiers(ship.crew).handling;
}

/**
 * A boat coming to her new course after a tack or a wear is put round at her wearing rate until she is near it,
 * and only then steered by the wind: the helmsman's steering by the wind eases her up to it as he would a ship.
 */
function comeTo(m: ManoeuvreState, helm: HelmState, twa: number): void {
  const err = norm180(twa - m.targetTwa);
  if (Math.abs(err) > BOAT_COME_TO_NEAR) {
    if (helm.order.kind !== "turn" || Math.sign(helm.order.rate) !== Math.sign(err)) setHelmOrder(helm, { kind: "turn", rate: Math.sign(err) * BOAT_WEAR_RATE });
  } else if (helm.order.kind !== "wind") setHelmOrder(helm, { kind: "wind", twa: m.targetTwa });
}

/** The fore lug sheeted this far to windward of the centreline, hove to (degrees; the rig's limits clamp it). */
const FORE_LUG_BACKED = 15;
/** Off her mark by this much (degrees), hove to under lugs, the fore lug or the mizzen is spilled to bring her back. */
const LUG_OFF = 10;
/** Way (m/s, a quarter knot) either way at which the main lug is filled or let fly, hove to under lugs. */
const LUG_STILL = 0.13;
/** The sails of a lugger's stay group: her main lug and main topsail. */
const STAY_LUGS = /^main-lug/;

/**
 * Hove to under lugs (the-merchant-masters.md, MM2): the fore lug sheeted to windward, the main lug let
 * fly, the mizzen hauled flat and the helm a-lee. The backed fore lug pushes her head off the wind and
 * the mizzen brings it up; between them she lies a few points off it, nearly still, and drifts to
 * leeward. Falling off past her mark, the fore lug is spilled; coming up inside it, the mizzen is.
 * Done once her way is off, and tended after as a square-rigger's head yards are.
 */
function lugHeaveTo(m: ManoeuvreState, ship: ShipState, helm: HelmState, env: Env, dt: number, events: CrewEvent[]): CrewEvent[] {
  const s = m.side;
  const twa = norm180(env.wind.dir - ship.heading);
  m.phaseT += dt;
  if (m.phase !== "hove to" && m.phase !== "back the fore lug") {
    m.phase = "back the fore lug";
    m.phaseT = 0;
    events.push({ type: "ManoeuvrePhase", kind: m.kind, phase: m.phase });
  }
  // The main lug holds her still, as a square-rigger's main yard does: drawing as she gathers sternway, let fly as she forges ahead.
  if (ship.u < -LUG_STILL) trim(ship, ["stay"], "auto");
  else if (ship.u > LUG_STILL || m.phase === "back the fore lug" && ship.trim.stay.mode !== "auto") trim(ship, ["stay"], "luff");
  const off = s * twa - Math.abs(m.targetTwa); // + when she lies further off the wind than her mark
  // No main lug set (the lugger's mainmast sprung): the backed fore lug is all that drives her astern, and is spilled for it.
  const noMain = !Object.entries(ship.sails).some(([id, x]) => x.stage === "set" && ship.trim.stay && STAY_LUGS.test(id));
  if (off > LUG_OFF || noMain && ship.u < -LUG_STILL) trim(ship, ["head"], "luff");
  else { ship.trim.head.mode = "hold"; ship.trim.head.brace = -s * FORE_LUG_BACKED; }
  if (off < -LUG_OFF) trim(ship, ["spanker"], "luff");
  else { ship.trim.spanker.mode = "hold"; ship.trim.spanker.brace = s * SPANKER_FLAT; }
  if (helm.order.kind !== "rudder" || helm.order.angle !== s * HEAVE_TO_HELM) setHelmOrder(helm, { kind: "rudder", angle: s * HEAVE_TO_HELM });
  if (m.phase === "back the fore lug" && Math.abs(ship.u) < HOVE_TO_SPEED && m.phaseT > 20) {
    m.phase = "hove to";
    m.done = true;
    events.push({ type: "ManoeuvreCompleted", kind: m.kind });
  }
  return events;
}

/**
 * Hove to: the main topsail aback holds her nearly still, and the head yards keep her lying as
 * close to the wind as she would sail. She comes up too far: fill the fore topsail, and its push
 * on the bow pays her head off. She falls off: shiver it, and the spanker brings her head up.
 * The yards stay between shivering and full: braced on past shivering the fore topsail comes
 * aback, and with the main topsail aback too that pays her off until the wind is on her quarter.
 */
function keepHerQuiet(ship: ShipState, m: ManoeuvreState, twa: number, awa: number, dt: number, cls?: ShipClass, env?: Env): void {
  // How far aback the main topmast will bear (laying-aback.md, L3): judged every couple of seconds from
  // what it would bear flat aback, and the yards kept that much nearer shivering. The mizzen yards,
  // which are either aback or not, are filled if a gust would put their topmast over its limit.
  if (cls && env && (m.roomAt === undefined || m.phaseT - m.roomAt >= ROOM_EVERY || m.phaseT < m.roomAt)) {
    m.roomAt = m.phaseT;
    const worst = Math.max(0, ...Object.values(abackStress(cls, ship, env, ["main"])));
    m.mostAback = m.atOnce || worst <= 0 ? MAIN_YARD_ABACK : abackAngle(cls, awa, ABACK_SAFE / worst);
    if (m.braking && !m.atOnce && Math.max(0, ...Object.values(abackStress(cls, ship, env, ["mizzen"]))) > 1) m.noBrake = true;
  }
  const mostAback = m.mostAback ?? MAIN_YARD_ABACK;
  const s = m.side;
  const off = s * twa - Math.abs(m.targetTwa); // + when she lies further off the wind than her mark
  const fallingOff = -toDeg(ship.r) * s; // deg/s, + when her head is going away from the wind
  // The yard line along the apparent wind (no angle of attack): on the 0..180 scale, the wind's
  // own angle on the starboard side, and that angle plus 180 on the larboard side.
  const shiver = s > 0 ? awa : awa + 180;
  const [lo, hi] = s > 0 ? [shiver - HEAD_YARD_FULL, shiver] : [shiver, shiver + HEAD_YARD_FULL];
  // The spanker, hauled flat, holds her head up; in a brig it is her boom mainsail, her largest sail,
  // far aft, and flat it holds her head to the wind with sternway (the user's UAT, 2026-12-10). So, as
  // while her way comes off, coming up inside her mark it is spilled, and hauled flat again once she
  // lies at her mark or further off.
  if (!m.braking) {
    if (off < -BRAKE_OFF && ship.trim.spanker.mode === "hold") trim(ship, ["spanker"], "luff");
    // (Spilled, or filled by other work now ended: T218.)
    else if (off >= 0 && ship.trim.spanker.mode !== "hold") { ship.trim.spanker.mode = "hold"; ship.trim.spanker.brace = s * SPANKER_FLAT; }
  }
  ship.trim.fore.mode = "hold";
  const rate = s * (HEAD_YARD_GAIN * off + HEAD_YARD_DAMP * fallingOff);
  ship.trim.fore.brace = Math.min(hi, Math.max(lo, ship.trim.fore.brace + rate * dt));
  // Taking the last of her way off to let go an anchor: the head yards braced aback as the main is, her head kept by
  // the helm and the after sails (anchors.ts, coming to).
  if (m.allAback) ship.trim.fore.brace = s > 0 ? shiver + (m.mostAback ?? MAIN_YARD_ABACK) : shiver - (m.mostAback ?? MAIN_YARD_ABACK);
  // The main yards hold her still: forging ahead, brace them further aback; gathering sternway,
  // ease them toward shivering. (The rig's stops clamp them as the yards are braced.)
  const [mlo, mhi] = s > 0 ? [shiver, shiver + mostAback] : [shiver - mostAback, shiver];
  ship.trim.main.mode = "hold";
  ship.trim.main.brace = Math.min(mhi, Math.max(mlo, ship.trim.main.brace + s * MAIN_YARD_GAIN * ship.u * dt));
}

/**
 * The furthest a square yard may be braced aback (degrees from shivering) for its sail to press no
 * harder than this share of what it does laid flat aback with the wind at this angle (the figure
 * `abackStress` judges by).
 */
function abackAngle(cls: ShipClass, awa: number, share: number): number {
  const flat = Math.abs(cn(cls.rig.cnSquare, awa - abackBrace(cls.rig, "square", awa)));
  let angle = 0;
  for (let a = 2; a <= MAIN_YARD_ABACK; a += 2) {
    if (cn(cls.rig.cnSquare, a) > share * flat) break;
    angle = a;
  }
  return angle;
}

/**
 * Hove to, whether a sail plan means getting under way. Leaving the courses aside (heaving to
 * hauls them up), a plan that sets a sail she does not carry or shakes out a reef is making sail,
 * and so is one whose only change is to set the courses again. A plan that only takes in sail or
 * reefs is the work done hove to, as when she heaves to to reef topsails.
 */
export function makingSail(ship: ShipState, cls: ShipClass, preset: string): boolean {
  const plan = presetPlan(cls, preset);
  let adds = false, takesIn = false;
  for (const spec of cls.sails) {
    const now = ship.sails[spec.id]!, want = plan[spec.id]!;
    if (now.lost || COURSES.includes(spec.id)) continue;
    const set = isSet(now);
    if (want.set && (!set || want.reef < now.reef)) adds = true;
    if (set && (!want.set || want.reef > now.reef)) takesIn = true;
  }
  return adds || (!takesIn && COURSES.some((id) => plan[id]?.set));
}

/**
 * Whether she has failed to better her best at getting out of irons (`progress`, by more than
 * `gain`) for `limit` seconds. The best is kept on the manoeuvre and forgotten at each new phase.
 */
function noProgress(m: ManoeuvreState, progress: number, gain: number, dt: number, limit = NO_PROGRESS): boolean {
  if (m.best === undefined || progress > m.best + gain) {
    m.best = progress;
    m.stuckFor = 0;
    return false;
  }
  m.stuckFor = (m.stuckFor ?? 0) + dt;
  return m.stuckFor >= limit;
}

function finish(m: ManoeuvreState, events: CrewEvent[]): void {
  m.done = true;
  events.push({ type: "ManoeuvreCompleted", kind: m.kind });
}

/** What the crew does on entering a phase. */
function enter(m: ManoeuvreState, ship: ShipState, helm: HelmState): void {
  const s = m.side;
  switch (m.phase) {
    case "ready about":
      break;
    case "helm's a-lee":
      if (m.boat) {
        // The fore sheet is held: as she passes the wind the fore lug comes aback and pushes
        // her bow round. The main lug is left to follow the wind across.
        setHelmOrder(helm, { kind: "rudder", angle: s * BOAT_HELM_ALEE });
        trim(ship, ["head"], "hold");
        break;
      }
      setHelmOrder(helm, { kind: "rudder", angle: s * HELM_ALEE });
      trim(ship, ["head"], "luff");
      // Luce, "Tacking": "Ease down the helm! Haul the spanker boom amidships." Trimmed for the old tack it
      // stands at least the headsails' limit to leeward, and within that of the wind it is taken on its
      // wrong face and pushes her back: in a brig, whose boom mainsail is her largest sail, it held her in
      // stays one tack in two in force 4. Amidships it draws as she comes up and lies edge-on to the wind
      // when she is head to it (the-first-command.md, "Missing stays").
      if (!m.spankerLeft) trim(ship, ["spanker"], "amidships");
      break;
    case "mainsail haul":
      trim(ship, ["main", "mizzen", "stay"], "auto");
      trim(ship, ["fore"], "hold");
      break;
    case "let go and haul":
    case "let draw":
      trim(ship, ALL, "auto");
      setHelmOrder(helm, { kind: "wind", twa: m.targetTwa });
      break;
    case "box off":
      // The head yards and headsails aback to throw her bow off, the after sails lifting so that they
      // do not hold her stern up to the wind, and the main topsail kept drawing to take the sternway off her.
      // (The main aback as well, as she is paid off on her old tack, kept her going astern: filled at
      // her course she came up into the wind again, and so round and round.)
      trim(ship, ["head"], "aback");
      // The head yards braced sharp up as for the other tack (the yard goes to its stop): aback so, they
      // throw her bow toward the tack she is to end on. Squared to a wind dead ahead they throw it neither way.
      ship.trim.fore.mode = "hold";
      ship.trim.fore.brace = m.targetTwa > 0 ? 180 : 0;
      trim(ship, ["main"], "auto");
      trim(ship, ["spanker", "mizzen", "stay"], "luff");
      setHelmOrder(helm, { kind: "wind", twa: Math.sign(m.targetTwa) * (Math.abs(m.targetTwa) + 25) });
      break;
    case "pay off":
      if (m.boat) {
        trim(ship, ["fore", "head"], "aback");
        trim(ship, ["main", "stay"], "auto");
        trim(ship, ["spanker", "mizzen"], "luff");
      } else {
        // Dana: "haul up the mainsail and spanker, square the after yards ... and brace round the
        // head yards so as to box her off". The main topsail squared to a wind ahead is aback.
        trim(ship, ["fore", "head", "main"], "aback");
        trim(ship, ["spanker", "mizzen", "stay"], "luff");
      }
      // Steer to put the wind well on the old side again (the helmsman shifts the helm if she
      // goes astern).
      setHelmOrder(helm, { kind: "wind", twa: s * (Math.abs(m.targetTwa) + 25) });
      break;
    case "fill away":
      // Sharp up all, close-hauled on her old tack.
      trim(ship, ALL, "auto");
      setHelmOrder(helm, { kind: "wind", twa: s * Math.abs(m.targetTwa) });
      break;
    case "box-haul":
      // Hutchinson: "keeping the helm hard a-lee, and haul off all", every yard aback, the mizzen
      // and the after staysails taken in. Going astern, the helm a-lee turns her head from the wind.
      trim(ship, ["fore", "main", "mizzen", "head"], "aback");
      trim(ship, ["spanker", "stay"], "luff");
      setHelmOrder(helm, { kind: "rudder", angle: s * HARD_OVER });
      m.sternway = 0;
      m.inIrons ??= 0;
      break;
    case "up helm":
      m.mainLifted = false;
      trim(ship, ALL, "auto");
      // A ship spills her after sails so that her head pays off. A boat's rudder turns her
      // without that, and her main lug goes on driving her through the turn.
      if (!m.boat) trim(ship, ["spanker", "mizzen"], "luff");
      setHelmOrder(helm, { kind: "turn", rate: -s * (m.boat ? BOAT_WEAR_RATE : WEAR_RATE) });
      break;
    case "gybe":
      trim(ship, ALL, "auto");
      // Dana, "Wearing": "follow the wind with your after yards, keeping the mizzen topsail
      // lifting", the spanker hauled out only as she comes to. A boat's main lug draws throughout.
      // Out of irons only: an ordinary wear keeps them drawing, as she was calibrated.
      if (!m.boat && m.inIrons !== undefined) trim(ship, ["spanker", "mizzen"], "luff");
      // From a box-haul the helm is still a-lee: put it up, as in wearing.
      if (helm.order.kind !== "turn") setHelmOrder(helm, { kind: "turn", rate: -s * (m.boat ? BOAT_WEAR_RATE : WEAR_RATE) });
      break;
    case "come to":
      if (!m.boat && m.inIrons !== undefined) trim(ship, ["spanker", "mizzen"], "auto");
      setHelmOrder(helm, { kind: "wind", twa: m.targetTwa });
      break;
    case "haul up the courses":
      break;
    case "back the main topsail":
      trim(ship, ALL, "auto");
      trim(ship, ["main"], "aback");
      trim(ship, ["stay"], "luff");
      // Spanker hauled flat aft to keep her head up.
      ship.trim.spanker.mode = "hold";
      ship.trim.spanker.brace = s * SPANKER_FLAT;
      // Full and by while her way comes off; the helm goes a-lee once she has almost none (below).
      setHelmOrder(helm, { kind: "wind", twa: m.targetTwa });
      break;
  }
}

/**
 * Will she stay? The master's judgement of a tack before the helm goes down (out-of-irons.md, the
 * user's input: "a good master should tell the captain, 'I think we'll end up in irons if we tack
 * now'").
 *
 * He sails her through the tack in his head: a copy of the ship and her helm, in the wind and sea
 * he is given (the mean wind: he does not know the next gust), with his own random stream for the
 * sea, so the ship's stream is never drawn from. He does it a few times over: the share of tries
 * in which she stayed is his judgement of her chance. Given the wind's character (`opts.wind`: how
 * it gusts and shifts), he allows for gusts and shifts like it in each try, drawn from his own
 * stream: a gust or a header as her head nears the wind is half the tacks missed in a light breeze
 * and a heavy swell (the-first-command.md, "Missing stays"). Without it, the wind holds steady. Every master here is the competent
 * baseline; a lesser one will misjudge it later (ships-company.md).
 */
const JUDGE_DT = 0.5; // s, the world's step

/** A seed for the master's judgement from where she lies, so the ship's own random stream is never drawn from. */
export const judgeSeed = (ship: ShipState): number => (Math.floor(Math.abs(ship.x) * 10) * 31 + Math.floor(Math.abs(ship.y) * 10)) >>> 0;
/** How many times he sails it through, and how long each may take before he calls it hanging in stays (s). */
const SAMPLES = 5, LIMIT = 300;

/** As the master judges it, the chance that she would come round (0 to 1): the share of his tries in which she stayed. */
export function chanceOfStaying(ship: ShipState, helm: HelmState, cls: ShipClass, env: Env, closeHauledTwa: number, seed: number, boat = false,
  opts: { wind?: WindParams; samples?: number } = {}): number {
  const samples = opts.samples ?? SAMPLES;
  let stays = 0;
  for (let k = 0; k < samples; k++) if (staysOnce(ship, helm, cls, env, closeHauledTwa, new Rng(seed + k * 7919), boat, opts.wind)) stays++;
  return stays / samples;
}

/** True if, as the master judges, she would more likely come round than miss stays. */
export function willStay(ship: ShipState, helm: HelmState, cls: ShipClass, env: Env, closeHauledTwa: number, seed: number, boat = false): boolean {
  return chanceOfStaying(ship, helm, cls, env, closeHauledTwa, seed, boat) > 0.5;
}

function staysOnce(ship0: ShipState, helm0: HelmState, cls: ShipClass, env0: Env, closeHauledTwa: number, rng: Rng, boat: boolean, params?: WindParams): boolean {
  const ship = structuredClone(ship0), helm = structuredClone(helm0);
  const wind = params && createWind({ dirFrom: env0.wind.dir, speed: env0.wind.speed }, params);
  let env = env0;
  const m = startTack(ship, env, closeHauledTwa, boat);
  for (let t = 0; t < LIMIT; t += JUDGE_DT) {
    if (wind) { stepWind(wind, t, JUDGE_DT, rng); env = { ...env0, wind: currentWind(wind) }; }
    for (const e of stepManoeuvre(m, ship, helm, env, JUDGE_DT)) {
      if (e.type === "MissedStays") return false;
      // Her head through the wind and the sails trimmed for the new tack: she has stayed.
      if (e.type === "ManoeuvrePhase" && (e.phase === "let go and haul" || e.phase === "let draw")) return true;
      if (e.type === "ManoeuvreCompleted") return true;
    }
    steer(helm, ship, env, JUDGE_DT, rng);
    stepShip(ship, cls, env, JUDGE_DT, rng);
  }
  return false;
}
