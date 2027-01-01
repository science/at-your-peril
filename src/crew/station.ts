/**
 * Keeping station on a vessel (docs/design/keeping-station.md, sections 1 and 2): the master
 * matches her speed while the captain steers, or he cons the ship to a station on her, closing on
 * her or separating from her at a rate.
 *
 * - **Match:** he holds her distance ahead or astern of us, measured along our own heading, at what
 *   it was when he was told. Her speed along our heading, plus a correction for the drift. The
 *   helm stays the captain's.
 * - **Station:** a point fixed in her frame (so far on her bow, so far off), or a distance astern
 *   on her track, so the frigate turns where she turned. He steers for the ground velocity that
 *   brings us there: hers, plus the point's own motion, plus a correction toward it.
 * - **Close and separate:** a station on the line from her to us, sliding in or out along it at
 *   the rate given until the distance given, and kept there.
 *
 * He works only from the watch's reckoning of her (`watch.ts`, `estimate.ts`): while the watch has
 * no figure for her yet (a vessel only just in sight) he leaves the helm and the sail as they are.
 * Her speed is held by the speed keeper.
 */
import * as Maths from "../core/maths.ts";
import { closestToWind } from "./helmsman.ts";
import { norm180, norm360, POINT, toDeg } from "../core/angles.ts";
import { CABLE, KNOT, toKnots } from "../core/units.ts";
import type { Env } from "../sailing/step.ts";
import type { ShipClass, ShipState } from "../ship/types.ts";
import { steerCourse } from "./alongside.ts";
import type { CrewEvent } from "./events.ts";
import type { HerUp } from "./her-up.ts";
import { goAbout, heaveToCarry } from "./manoeuvres.ts";
import type { CrewState } from "./master.ts";
import { createKeeper, keepSpeed, nearlyUp, release, type KeepLimits, type SpeedKeeper } from "./speed-keeper.ts";
import { reckonedPlace, reckoningOf } from "./watch.ts";
import { windward } from "./pilot.ts";
import { bearingTo, windwardOf } from "../core/relative.ts";

export type StationMode = "match" | "station" | "close" | "separate";
/**
 * Where the station lies: `astern` metres on her track; or on `bearing` from her bow (degrees, +
 * to her starboard: 90 her starboard beam, 135 her starboard quarter) `range` metres off.
 */
export type StationAt = { astern: number } | { bearing: number; range: number };

export interface StationOrder {
  mode: StationMode;
  vessel: string;
  at?: StationAt;
  /** Closing or separating: the rate (kn; none given, the best he can, easing near the end) and the distance to stop at (m). */
  rateKn?: number;
  until?: number;
  /** Matching her speed with so much over (kn; under, less than 0): he holds no distance, and the frigate gains on her or drops back at that rate. */
  gainKn?: number;
  /**
   * Closing on an armed enemy: he ends on her quarter, out of her broadside's arc, and not on her beam (the
   * user, 2026-12-11: "When in combat, he should steer to the quarter if possible, and avoid getting raked").
   * `reach`: how far her guns carry (m). Within it, and in her broadside's arc, he does not go about: his bow
   * would point at her through the turn, and she would rake him.
   */
  quarter?: { reach: number };
  /** Closing for the captain: with his station well astern of us and her gaining, he lets her come (Q6). Not for another ship's master, nor a coded captain's close. */
  letsHerCome?: boolean;
  /**
   * Separating for the captain with no distance named (ticket T8, the user 2026-12-11): he opens until her flags
   * could no longer be read by glass in the weather of the moment, and there `until` is set (orders/world.ts).
   */
  toSignals?: true;
  /** Taking the weather gauge: the station is directly to windward of her, worked again from the wind each step (orders/world.ts). */
  weather?: true;
  /** Engaging her (ticket T6): the close's end reached, he keeps her on our beam (orders/world.ts). */
  engage?: true;
  /**
   * A station astern conned by the officer of the watch, who follows her motions: he is this late (s) with
   * the helm. He steers for where the station would be had it gone on as it went that long ago, so on a
   * straight course he is where the master would be, and at her turning point he stands on past it.
   */
  late?: number;
  /**
   * A coded captain's station (docs/review/vigilante-fight-analysis.md, item 3): with less way than this (kn), and
   * further than HOLD_ON_BEYOND from her, the keeper does not go about at once but stands on her own tack to gather
   * way, for HOLD_ON_MOST at the most each time; then he goes about.
   */
  tackWayKn?: number;
}

/** Standing on for way before going about (`tackWayKn`): not within this of her (m), and no longer than this (s). ESTIMATES. */
export const HOLD_ON_BEYOND = 1.5 * CABLE, HOLD_ON_MOST = 300;
/** Keeping station on an open boat, he carries sail for her speed and this much more (kn), and spills the rest (T135, ESTIMATE). */
export const BOAT_IN_HAND_KN = 2;
/**
 * And keeps at least this way (kn), sheering off her wake and back rather than slowing further, as in action (T80):
 * overrunning her station he had slowed to two knots, and there could not turn after her (T135, ESTIMATE).
 */
export const BOAT_STEERAGE_KN = 3;

/** The vessel as she is (the world refreshes it each step; he sees her only by his sightings). */
export interface StationTarget { id: string; x: number; y: number; heading: number; east: number; north: number; halfBeam: number; lyingTo?: boolean; boat?: true }

export interface StationTask extends StationOrder {
  /** She is coming up from astern of us, and he lets her come (her-up.ts). */
  herUp?: HerUp;
  /** And has said so, of this order. */
  herUpTold?: true;
  /** And it is over, for this order: she has been up with us. */
  herUpOver?: true;
  /** Lost to sight (in fog), and said so: he keeps station on where she would be by her last course and speed. */
  lostTold?: boolean;
  target: StationTarget;
  limits: KeepLimits;
  keeper: SpeedKeeper;
  /** Conned by the master (all but matching her speed). */
  conned: boolean;
  /**
   * Closing, the captain has given a sail order: the sail is his, and the master steers for her under it, neither
   * making, shortening nor spilling sail (overnight question 9; the user, 2026-12-11).
   */
  captains?: boolean;
  /** Beating up to a station far to windward (MM2). */
  beating?: boolean;
  /** Closing or separating: the line from her to us in her frame (unit, ahead and to starboard), and the station's distance along it now (m). */
  line?: { ahead: number; starboard: number };
  range?: number;
  /**
   * Closing: the line swings as the range closes, from the bearing she had of us (`from`, degrees in the line's
   * frame, + to starboard) to the close's end (`to`: her beam, or her quarter for an armed enemy), over the distance
   * from `range0` to the end. `byHead`: the line is on the true bearing, and `to` is degrees from her head.
   */
  swing?: { from: number; to: number; range0: number; byHead?: true };
  /** Which frame the line was taken in: her course (making headway), or the true bearing (lying still or going astern). */
  frame?: "course" | "bearing";
  /** For a late hand: where the station astern was and how it moved, moment by moment, as far back as he is late. */
  wake?: { t: number; x: number; y: number; east: number; north: number }[];
  /** He has given the captain her figure for this order (or had given it lately: `watch.ts`, `Reckoning.said`). */
  judged: boolean;
  /** Standing on for way before going about (`tackWayKn`): how long he has stood on since he last went about (s). */
  heldOn?: number;
  reported: boolean;
  /** Conning: he is nearly up with the station, and chooses the sail for holding her speed there, not for getting there. */
  near?: boolean;
  /** Letting her come: when he last looked whether the range was coming down, and the range then (T186). */
  letLook?: { t: number; range: number };
  /** He has given up letting her come: her way toward us then (m/s). */
  letGaveUp?: number;
  /** He is letting her come up with us, his station astern of us (Q6), and the unit line from her to us. */
  letting?: boolean;
  toUs?: { x: number; y: number };
  /** Letting her come: he held the weather gauge when he began, and so lies slow rather than turning toward her. */
  gauge?: boolean;
  /** On station by a vessel lying still: he will heave to there (the crew starts it, crew/master.ts). */
  lieTo?: boolean;
  /**
   * She makes so little way that he lies by her as by one lying still (T141): taken under `STILL_KN` of her way, left
   * over `STILL_OUT_KN`, so that he does not hunt between the two at the boundary. Keeping a station on a vessel under
   * sail, by `slowestHeld` (T177).
   */
  lyingBy?: boolean;
  /** Hove to by her, she drew off and he filled away to close her again (crew/master.ts): back there, he heaves to again unsaid. */
  refilled?: boolean;
  /** He has said that he heaves to by her and lets her draw ahead (T177): once for the order. */
  hoveSaid?: boolean;
  /** When he last hove to by her (s), and (T191) by a ship lying to, that he has said he dropped away from her, and that he has to be often at it. */
  layTo?: number;
  dropped?: { often?: true };
  /** How often our own master has filled away to go back to his station by a ship lying still or nearly (T193): after the first the work is not cried. */
  goings?: number;
  /** She has lowered her sails and lies to: he has seen it (and will say once more where we lie by her). */
  lying?: boolean;
  /** For the god view: the station point he steers for (null when matching her speed) and the speed through the water he wants (m/s). */
  view: { point: { x: number; y: number } | null; want: number };
  /**
   * Turning away from a rake, at the captain's yes to his offer (ticket T20): he steers this heading, the sail as it
   * is, until `until` (s), or till she is round if it is a rake he turns from, and then takes up the station again. `judged`: he has seen whether she has the way to turn.
   */
  dodge?: { heading: number; began: number; until: number; /** The vessel whose rake it turns her from (orders/dodge.ts). */ rake?: string; judged?: true };
}

/** Moving the station toward her, the most it runs ahead of the frigate (m). */
const LEAD = CABLE;
const K_CONN = 1 / 90, MAX_CONN_KN = 2;
const MIN_WAY_KN = 1; // along her course, the least way he keeps when dropping back
const MOST_OFF = 60; // deg: the most he turns off her course to reach the station
const SHEER_OFF = 80; // deg: in action, the most he sheers off her course to keep his way and not overrun her (T80)
const BEST_KN = 4, EASE_KN = 0.5, EASE_OVER = 3 * CABLE; // closing with no rate: up to 4 knots, easing to half a knot at the end
const CROSS_ASTERN = 60; // m: passing from one side of her to the other, he goes this far under her stern
/** The close's end, degrees from her bow: abeam of a friend or a mark boat; on an enemy's quarter, abaft her broadside's arc (BEAM_ARC 45 off the beam) with a margin. */
const BEAM_END = 90, QUARTER_END = 160;
const SWING_OVER = 10 * CABLE; // the swing to the close's end is made over its last ten cables
const SWING_OVER_STILL = 3 * CABLE; // and over its last three by a vessel with no headway: she is going nowhere, and her head may go round
const SWING_KN = 3; // the most the close's station goes round her, across the line (kn)
const HER_ARC = 45; // deg either side of her beam that her broadside bears (BEAM_ARC in orders/tactics.ts, a layer above)
/** On station, he is at her speed when within this of it (kn); by a vessel making a little way, whose own yawing is more than half a knot of it, the second (T177). */
const AT_HER_SPEED_KN = 0.5, AT_HER_SPEED_SLOW_KN = 1;
const LIE_TO_KN = 2; // the most way on her when she heaves to by a vessel lying still

/** How long the figure he gave the captain for a vessel stands (s), unless it has changed: a new order within it does not have him say it again. */
export const SAID_STANDS = 120;
const SAID_KN = 0.25, SAID_DEG = 11.25; // changed by a quarter knot or a point, he says it again

/** Whether the master told the captain this figure for her lately: then he does not say it again. */
export function toldLately(said: { t: number; speedKn: number; course: number } | null, now: number, speedKn: number, course: number): boolean {
  if (!said || now - said.t > SAID_STANDS) return false;
  if (Math.abs(said.speedKn - speedKn) > SAID_KN) return false;
  return speedKn < 0.75 || Math.abs(norm180(said.course - course)) < SAID_DEG;
}

/**
 * Keep station on a vessel. His reckoning of her is the watch's: he has it already if she has been
 * in sight a while. `keeper`: the sail work of the speed order before, which goes on.
 */
export function keepStation(crew: CrewState, order: StationOrder, target: StationTarget, limits: KeepLimits, keeper: SpeedKeeper | null = null): StationTask {
  const conned = order.mode !== "match";
  if (conned) { crew.task = null; crew.route = null; crew.herCourse = null; }
  const task: StationTask = { ...order, target, limits, keeper: keeper ?? createKeeper(), conned, judged: false, reported: false, view: { point: null, want: 0 } };
  task.keeper.steering = conned;
  crew.station = task;
  return task;
}

/**
 * The close's end, degrees from her bow in the line's frame (the user, 2026-12-11): an armed enemy's quarter on the side
 * we are (`from`, where the line starts), unless we are abaft it already; any other vessel's beam. Always on the same
 * side as the start, so the line never swings more than half round her.
 */
function closeEnd(from: number, quarter: boolean): number {
  const side = from >= 0 ? 1 : -1;
  return quarter ? (Math.abs(from) >= QUARTER_END ? from : side * QUARTER_END) : side * BEAM_END;
}

/** Under this way (kn) she comes round slowly, and he fills her sails to turn. */
const TURNS_WELL_KN = 4;

/** How long (s) he holds the turn away from a rake before he takes up the station again: the minute the offer spoke of. */
export const DODGE_S = 60;
/** With little way on her she is not round in the minute: he holds the turn from a rake till she is, this long at most (s, ESTIMATE), and round is this near it (deg). */
export const ROUND_MOST_S = 240;
const ROUND_WITHIN = 2 * POINT;
/** Whether she has yet to come round to the turn from a rake begun at `began`. */
export const comingRound = (ship: ShipState, heading: number, began: number, now: number): boolean => now - began < ROUND_MOST_S && Math.abs(norm180(ship.heading - heading)) > ROUND_WITHIN;

/**
 * The captain's yes to his offer to turn away from a rake, while he cons a station (ticket T20): a step within the
 * station, not the end of it. False if he cons none, and the turn is then the captain's helm.
 */
export function dodgeWithin(crew: CrewState, heading: number, now: number, seconds = DODGE_S, rake?: string): boolean {
  const task = crew.station;
  if (!task?.conned) return false;
  task.dodge = { heading, began: now, until: now + seconds, ...(rake !== undefined ? { rake } : {}) };
  return true;
}

/** His work is done or ended: every sail he spilled is filled, unless another speed order takes the sail work on (`keep`). */
export function endStation(crew: CrewState, ship: ShipState, keep = false): void {
  if (crew.station && !keep) release(ship, crew.station.keeper);
  crew.station = null;
}

/** One step of keeping station. */
export function stepStation(crew: CrewState, task: StationTask, ship: ShipState, cls: ShipClass, env: Env, dt: number): CrewEvent[] {
  const watch = crew.watch, reck = reckoningOf(watch, task.vessel), est = reck.est, now = watch.t;
  // Turning away from a rake (ticket T20): the heading he was told, the sail as it is; then the station again. With
  // little way on her he fills what he had spilled or eased for the station: she turns by the way she has (T222).
  if (task.dodge?.rake !== undefined && now >= task.dodge.until - 1 && comingRound(ship, task.dodge.heading, task.dodge.began, now)) task.dodge.until = now + 1;
  if (task.dodge && now < task.dodge.until) {
    if (!task.dodge.judged) {
      task.dodge.judged = true;
      if (ship.u < TURNS_WELL_KN * KNOT) release(ship, task.keeper);
    }
    steerCourse(crew, task.dodge.heading, env);
    task.view = { point: null, want: ship.u };
    return [];
  }
  delete task.dodge;
  if (!est.ready) return [];
  const events: CrewEvent[] = [];
  if (!task.judged) {
    task.judged = true;
    const speedKn = Math.round(toKnots(est.speed!) * 4) / 4, course = Math.round(est.course!);
    if (!toldLately(reck.said, now, speedKn, course)) {
      reck.said = { t: now, speedKn, course };
      events.push({ type: "VesselJudged", speedKn, course });
    }
  }
  // Where he reckons she is now, her way, and her frame (her course; her heading if she lies still).
  const her = reckonedPlace(reck, now);
  const v = { x: est.east!, y: est.north! };
  // A ship lying to under bare poles drifts, and has no course: her beam is where her head puts it, not her drift (T191).
  const drifts = !!task.target.lyingTo && !task.target.boat;
  const course = est.speed! > 0.5 * KNOT && !drifts ? est.course! : task.target.heading;
  const C = (course * Math.PI) / 180, f = { x: Maths.sin(C), y: Maths.cos(C) }, s = { x: Maths.cos(C), y: -Maths.sin(C) };
  const offset = { ahead: (ship.x - her.x) * f.x + (ship.y - her.y) * f.y, starboard: (ship.x - her.x) * s.x + (ship.y - her.y) * s.y };
  const range = Maths.hypot(offset.ahead, offset.starboard);
  task.toUs = range > 1 ? { x: (ship.x - her.x) / range, y: (ship.y - her.y) / range } : { x: 0, y: 0 };
  const H = (ship.heading * Math.PI) / 180, h = { x: Maths.sin(H), y: Maths.cos(H) };

  if (!task.conned) {
    // Matching (the-con.md, K1; the user, 2026-12-07): her speed through the water as the watch has it, whatever we
    // steer, with so much over or under if he was told an amount. No distance is held and no place on her is kept:
    // her course is another order, and a station on her another again.
    const herWay = Maths.hypot(v.x - env.current.east, v.y - env.current.north);
    const want = herWay + (task.gainKn ?? 0) * KNOT;
    task.view = { point: null, want: Math.max(0, want) };
    events.push(...keepSpeed(task.keeper, crew, ship, cls, env, Math.max(0, want), dt, task.limits));
    return events;
  }


  // The station point (in the world) and its own velocity over the ground.
  let point: { x: number; y: number }, base = { ...v };
  let swung = { x: 0, y: 0 }; // the part of the station's velocity that is its swing round her
  let distance = 0; // the station's distance from her, for the tolerance
  let crossing = false; // his station on her other side: the point is one under her stern, on the way to it (T177)
  let toEnd = 0; // closing: how far our ship is from the end of the close
  let lf = f, ls = s; // closing or separating: the frame the line is held in (ahead and to starboard)
  if (task.mode === "close" || task.mode === "separate") {
    const until = task.until ?? (task.mode === "close" ? CABLE : Infinity);
    // The line is held in her frame of her course while she makes headway. Lying still or going astern she has no
    // course to hold it by, and her head may go round (the user's UAT, 2026-12-18: the Vigilante in irons, drifting
    // stern first, her head paying off through half the compass): the line is held on the true bearing, and only the
    // close's end goes with her head, her guns going with it.
    const herHead = task.target.heading;
    const headway = est.speed! > 0.5 * KNOT && Math.abs(norm180(est.course! - herHead)) < 90;
    const frame = headway ? "course" : "bearing";
    const L = ((frame === "course" ? est.course! : 0) * Math.PI) / 180;
    lf = { x: Maths.sin(L), y: Maths.cos(L) }; ls = { x: Maths.cos(L), y: -Maths.sin(L) };
    const lo = { ahead: (ship.x - her.x) * lf.x + (ship.y - her.y) * lf.y, starboard: (ship.x - her.x) * ls.x + (ship.y - her.y) * ls.y };
    // The close's end, from where the line starts: in her course's frame; or on the true bearing, held as degrees from her head.
    const swingFrom = (from: number) => (frame === "course"
      ? { from, to: closeEnd(from, !!task.quarter) }
      : { from, to: closeEnd(norm180(from - herHead), !!task.quarter), byHead: true as const });
    // When the frame changes (she gets under way, or loses her way) a line fixed in the old frame would swing round
    // her: he takes the line of bearing afresh, as she now lies, and the close's end with it.
    // (Only the line: the station's distance along it goes on from where it was.)
    if (task.frame !== undefined && task.frame !== frame && task.line && range > 1) {
      task.line = { ahead: lo.ahead / range, starboard: lo.starboard / range };
      if (task.swing) task.swing = { ...swingFrom(toDeg(Maths.atan2(task.line.starboard, task.line.ahead))), range0: task.range! };
    }
    task.frame = frame;
    if (!task.line) {
      task.line = range > 1 ? { ahead: lo.ahead / range, starboard: lo.starboard / range } : { ahead: -1, starboard: 0 };
      task.range = range;
      if (task.mode === "close") task.swing = { ...swingFrom(toDeg(Maths.atan2(task.line.starboard, task.line.ahead))), range0: range };
    }
    // Far off, before the swing begins, the line is the one we lie on now (T189). He steers for where she will be, on one
    // course: with the line of bearing he began on to work back to, 200 m off it at three miles swung his head 60 degrees
    // and he ran past it, and when she turned the line went round with her.
    if (task.swing && range > 1 && range > until + (task.swing.byHead ? SWING_OVER_STILL : SWING_OVER)) {
      task.line = { ahead: lo.ahead / range, starboard: lo.starboard / range };
      task.swing = { ...swingFrom(toDeg(Maths.atan2(task.line.starboard, task.line.ahead))), range0: range };
    }
    // The line swung by how far the close has come, and how fast it swings for each metre closed (rad/m).
    let swingRate = 0;
    if (task.swing) {
      // The swing is made over the last SWING_OVER of the close: far off, he closes her straight. Its end held by her
      // head moves as her head goes round, but the line follows it only so far as the swing is made: the short way.
      const { from, range0 } = task.swing, start = Math.min(range0, until + (task.swing.byHead ? SWING_OVER_STILL : SWING_OVER)), span = start - until;
      const to = task.swing.byHead ? from + norm180(herHead + task.swing.to - from) : task.swing.to;
      const done = span > 1 ? Math.max(0, Math.min(1, (start - task.range!) / span)) : 1;
      const b = ((from + (to - from) * done) * Math.PI) / 180;
      task.line = { ahead: Maths.cos(b), starboard: Maths.sin(b) };
      swingRate = span > 1 && done < 1 && task.range! <= start ? (((to - from) * Math.PI) / 180) / span : 0;
    }
    const sign = task.mode === "close" ? -1 : 1;
    // No rate given: the best he can, easing to half a knot over the last cables.
    const rateKn = task.rateKn ?? EASE_KN + (BEST_KN - EASE_KN) * Math.min(1, Math.abs(range - until) / EASE_OVER);
    // The line swinging round her carries the station across it as it closes: it closes no faster than lets it go round her at SWING_KN.
    const across = Math.abs(task.range! * swingRate) * rateKn;
    const closeKn = across > SWING_KN ? rateKn * (SWING_KN / across) : rateKn;
    let step = closeKn * KNOT * dt;
    // The frigate further along than her station (already closer, or already further off): it comes to her, no further than the end.
    if (sign * (range - task.range!) > 0) task.range = sign < 0 ? Math.max(range, until) : Math.min(range, until);
    else if (Math.abs(task.range! - range) > LEAD) step = 0; // fallen behind her station: wait for her
    const left = Math.abs(task.range! - until);
    const moving = left > 1e-6 && step > 0;
    task.range = moving ? task.range! + sign * Math.min(step, left) : task.range!;
    distance = task.range!;
    toEnd = sign < 0 ? Math.max(0, range - until) : 0;
    const l = task.line;
    point = { x: her.x + (lf.x * l.ahead + ls.x * l.starboard) * task.range!, y: her.y + (lf.y * l.ahead + ls.y * l.starboard) * task.range! };
    // The rate is asked while the station has further to go, also while it waits for a ship fallen behind it: she
    // is then to make her best, not ease to the correction toward it (the-first-command.md, S6 step 2).
    if (left > 1e-6) {
      const w = sign * closeKn * KNOT;
      // The line swinging carries the station round her too: across the line, at the range times its turn for the distance closed.
      const t = moving ? closeKn * KNOT * task.range! * swingRate : 0, n = { ahead: -l.starboard, starboard: l.ahead };
      swung = { x: (lf.x * n.ahead + ls.x * n.starboard) * t, y: (lf.y * n.ahead + ls.y * n.starboard) * t };
      // Waiting for a ship fallen behind her station, the rate is asked from where she is toward her: on a swung line
      // that may be another way altogether (from her quarter, forward along her course; and our ship on her bow).
      const r = moving || range < 1 || !task.swing ? l : { ahead: lo.ahead / range, starboard: lo.starboard / range };
      base = { x: v.x + (lf.x * r.ahead + ls.x * r.starboard) * w + swung.x, y: v.y + (lf.y * r.ahead + ls.y * r.starboard) * w + swung.y };
    }
  } else if (task.at && "astern" in task.at) {
    distance = task.at.astern;
    const p = astern(reck.track, her, f, task.at.astern);
    point = p.point;
    const sp = est.speed!;
    base = { x: p.dir.x * sp, y: p.dir.y * sp };
    if (task.late) {
      const wake = (task.wake ??= []);
      wake.push({ t: now, x: point.x, y: point.y, east: base.x, north: base.y });
      while (wake.length > 1 && wake[1]!.t <= now - task.late) wake.shift();
      const then = wake[0]!, since = now - then.t;
      point = { x: then.x + then.east * since, y: then.y + then.north * since };
      base = { x: then.east, y: then.north };
    }
  } else {
    const at = task.at && "bearing" in task.at ? task.at : { bearing: 180, range: CABLE };
    distance = at.range;
    const b = (at.bearing * Math.PI) / 180;
    const ahead = Maths.cos(b) * at.range, starboard = Maths.sin(b) * at.range;
    point = { x: her.x + f.x * ahead + s.x * starboard, y: her.y + f.y * ahead + s.y * starboard };
    // From the other side of her, he goes under her stern first.
    const clear = task.target.halfBeam + 30;
    if (Math.sign(offset.starboard) !== Math.sign(starboard) && offset.ahead > -CROSS_ASTERN + 10 && Math.abs(starboard) > clear) {
      crossing = letsHerDraw(task);
      point = { x: her.x - f.x * CROSS_ASTERN + s.x * Math.sign(offset.starboard || 1) * clear * 0.5, y: her.y - f.y * CROSS_ASTERN + s.y * Math.sign(offset.starboard || 1) * clear * 0.5 };
    }
  }
  const e = { x: point.x - ship.x, y: point.y - ship.y };
  // His station well to windward: he beats up to it under all her sail, going about as a master does
  // (the-merchant-masters.md, MM2), and keeps station by the helm once near it or once it is off the wind.
  // Closing an enemy, inside her guns' reach and her broadside's arc: no going about, which would show her our bow.
  const inArc = !!task.quarter && range < task.quarter.reach && Math.abs(Math.abs(toDeg(Maths.atan2(offset.starboard, offset.ahead))) - 90) <= HER_ARC;
  // (Nor does he beat up to it while he lies slow for her, holding the gauge: she is coming to him.)
  if (!inArc && !(task.letting && task.gauge) && closestToWind(1, env) > 0 && beatingUp(task, ship, env, crew.weatherliness.closeHauledTwa, point, est.speed!)) {
    if (!task.beating) { task.beating = true; release(ship, task.keeper); }
    windward(crew, ship, env, point, BEAT_LANE, cls);
    task.view = { point: { ...point }, want: 0 };
    return events;
  }
  if (task.beating) { task.beating = false; task.keeper.took = false; }
  // Closing on her he may carry sail to gain four knots on her. Nearly up with the station (by the rate he gains on it)
  // the sail is for her speed, taken in before he arrives. A station kept is never far enough off to want more than hers.
  const toGo = Maths.hypot(e.x, e.y), gv = { x: ship.u * h.x + env.current.east, y: ship.u * h.y + env.current.north };
  const gaining = toGo > 1 ? ((gv.x - base.x) * e.x + (gv.y - base.y) * e.y) / toGo : 0;
  // Nearly up with the end of the close, not with the station sliding just ahead of her (S6 step 2).
  const near = task.mode === "close" && nearlyUp(!!task.near, Math.max(toGo, toEnd), gaining);
  if (near && !task.near) task.keeper.took = false; // he looks at the sail again, for the speed he will hold
  task.near = near;
  // Following an open boat he keeps sail in hand: she freshens her way by a knot or two when she bears away, faster than
  // the hands can make sail, so he carries sail for that and spills what he does not want (T135: under topsails for
  // her three and a half knots, he fell two and a half cables astern of her while all plain sail went up).
  const inHand = task.target.boat && !task.target.lyingTo ? est.speed! + BOAT_IN_HAND_KN * KNOT : 0;
  const holding = (through: number) => Math.max(near ? Math.min(through, est.speed!) : through, inHand);
  // His steerage way kept, too: the least speed he holds, as in action (T80).
  const limits = inHand > 0 ? { ...task.limits, leastKn: Math.max(task.limits.leastKn ?? 0, BOAT_STEERAGE_KN) } : task.limits;
  const corr = { x: e.x * K_CONN, y: e.y * K_CONN }, cm = Maths.hypot(corr.x, corr.y), cap = MAX_CONN_KN * KNOT;
  if (cm > cap) { corr.x *= cap / cm; corr.y *= cap / cm; }
  const want = { x: base.x + corr.x, y: base.y + corr.y };
  if (task.mode === "close" && task.line) {
    // Closing: never faster toward her than the rate, eased by how far the frigate herself is from the end.
    const until = task.until ?? CABLE, l = task.line;
    const towardHer = { x: -(lf.x * l.ahead + ls.x * l.starboard), y: -(lf.y * l.ahead + ls.y * l.starboard) };
    const cap = Math.min(task.rateKn ?? BEST_KN, EASE_KN + (BEST_KN - EASE_KN) * Math.min(1, Math.max(0, range - until) / EASE_OVER)) * KNOT;
    const c = (want.x - v.x) * towardHer.x + (want.y - v.y) * towardHer.y;
    if (c > cap) { want.x -= (c - cap) * towardHer.x; want.y -= (c - cap) * towardHer.y; }
  }
  // She has lowered her sails: he sees it at once, long before his sightings show her way gone. Whatever she
  // still drifts, she is a vessel lying still to him, and where we lie by her is to be said afresh.
  const lying = !!task.target.lyingTo;
  if (lying !== !!task.lying) {
    task.lying = lying;
    if (lying) task.reported = false;
  }
  // A vessel lying still: no course of hers to keep way along; he steers for the station.
  // A vessel making little way (a ship hove to, forereaching): he lies by her as by one lying still, and fills away to
  // close her again when she has drawn off (T141; crew/master.ts). With hysteresis, so that he does not hunt.
  const slowest = Math.max(Maths.hypot(base.x, base.y), est.speed!);
  // Keeping a station on a vessel under sail, under a knot: he cannot hold his own ship so slow by spilling (T177).
  const sailing = letsHerDraw(task);
  task.lyingBy = slowest <= (sailing ? slowestHeld(task.limits.windKn) + (task.lyingBy ? SLOWEST_BAND_KN : 0) : task.lyingBy ? STILL_OUT_KN : STILL_KN) * KNOT;
  const still = lying || task.lyingBy;
  if (still) {
    if (lying) { want.x = corr.x; want.y = corr.y; }
    const heading = offHerBow(inArc, norm360(toDeg(Maths.atan2(want.x, want.y))), ship, her, env, closestToWind(crew.weatherliness.closeHauledTwa, env));
    if (steerStation(crew, ship, env, heading, cls, inArc, dt)) return events;
    const off = Math.abs(norm180(heading - ship.heading));
    // By a ship lying to (T191), going to his station or back to it, he keeps way enough to turn, and to work to windward.
    const back = lying && sailing;
    // Turning toward it, he keeps steerage way; on it, as slow as the sail allows.
    // (More for our own master: at a knot, most of his canvas spilled, she lay dead (T177), or would not answer her helm and stood on for ever (T191).)
    const u = off > 45 ? (back ? BACK_KN : sailing ? TURNING_KN : MIN_WAY_KN) * KNOT : Math.max(0, (want.x * h.x + want.y * h.y) - (env.current.east * h.x + env.current.north * h.y));
    task.view = { point: { ...point }, want: u };
    if (!task.captains) events.push(...keepSpeed(task.keeper, crew, ship, cls, env, u, dt, task.limits, holding(u)).filter((x) => !(x.type === "SpeedBeyond" && (x.why === "overrun" || x.why === "handy"))));
    // There, he heaves to and lies by her: a ship cannot lie still under sail any other way.
    // Following a vessel that lowers her sails ahead of us, he heaves to at once, whatever way is on: it is
    // the quickest way to stop her, and the vessel lies in our path.
    // Still short of his station with way on, he heaves to when the way she will carry brings her there.
    const short = Maths.hypot(point.x - ship.x, point.y - ship.y);
    // Back with her after filling away to close her (she had drawn off): he heaves to again, and says nothing of it.
    const again = !!task.refilled && task.reported;
    if (again) task.reported = false;
    // So too by a vessel making a little way, steering for his station (T177): waiting until he was there and under two
    // knots, he ran past it at the slowest his spilling would hold her, and was half an hour working back.
    const carries = lying || (sailing && off <= 45);
    const on = crossing ? [] : onStation(task, carries ? Math.max(0, short - heaveToCarry(ship, env) * (lying && !back ? 1 : ROUNDING)) : short, distance, range, carries ? 0 : Math.abs(ship.u), true);
    // His station abreast of him or astern, by her course, he does not turn round for it: he heaves to and lets her draw ahead.
    const passed = !crossing && sailing && !lying && short < PASSED_WITHIN && e.x * f.x + e.y * f.y < 0;
    if (on.length || passed) { task.lieTo = true; task.layTo = now; }
    if ((on.length || passed) && sailing && !lying) {
      if (!task.hoveSaid) {
        task.hoveSaid = true;
        if (est.speed! >= DRAWS_KN * KNOT) events.push({ type: "HeavesToBy" }); // (hove to herself, she will not draw ahead)
      }
      // Way still on, or short of it: "on station" is said when she lies there (`arrivedBy`).
      if (!again && (short >= tolerated(distance) || Math.abs(ship.u) >= LIE_TO_KN * KNOT)) { task.reported = false; return events; }
    }
    if (again) {
      task.reported = true;
      if (on.length) { task.refilled = false; return events; }
    }
    return [...events, ...on.map((x) => (lying && x.type === "OnStation" && !task.dropped ? { ...x, lying: true } : x))];
  }
  // Never turn round to drop back: some way along her course, and no more than MOST_OFF off it.
  // (Measured from the station's way less its swing round her: going round her is never a reason to turn round.)
  const way = { x: base.x - swung.x, y: base.y - swung.y };
  // Closing for the captain, she abaft our beam and coming on: he lets her come (the user, 2026-12-11). Holding the
  // weather gauge he keeps her course and slows; without it he turns toward her.
  const was = !!task.letting, lets = lettingHerCome(task, h, v, range, now);
  // The weather gauge as it was when he began: lying slow he sags to leeward, and does not change his mind for it.
  if (lets && !was) task.gauge = windwardOf(ship, her, env.wind.dir) > 0;
  const gauge = !!task.gauge;
  // Lying slow for her he keeps her own course: the close's way, with its push toward her, points astern of us.
  const bm = Maths.hypot(way.x, way.y), bu = lets && gauge ? f : bm > 0.3 * KNOT ? { x: way.x / bm, y: way.y / bm } : f;
  const bn = { x: bu.y, y: -bu.x };
  let along = want.x * bu.x + want.y * bu.y, across = want.x * bn.x + want.y * bn.y;
  along = lets && gauge ? SLOW_KN * KNOT : Math.max(along, MIN_WAY_KN * KNOT);
  // Lying slow for her, he holds his place across her track by the error itself: the station is far astern, and the
  // correction toward it is nearly all along her course.
  if (lets && gauge) across = clamp((e.x * bn.x + e.y * bn.y) * K_CONN, MAX_CONN_KN * KNOT);
  // In action he keeps her way (T80): wanting less along her course than that, he sheers off it rather than slow, out
  // from her unless the station lies the other way, and back again, no more than SHEER_OFF.
  const least = (limits.leastKn ?? 0) * KNOT, sheer = least > 0 && !lets && Maths.hypot(along, across) < least;
  if (sheer) {
    const side = Math.abs(across) > 0.2 * KNOT ? Math.sign(across) : Math.sign(offset.starboard * (bn.x * s.x + bn.y * s.y)) || 1;
    across = side * Math.sqrt(least * least - along * along);
  }
  const most = Maths.tan(((sheer ? SHEER_OFF : MOST_OFF) * Math.PI) / 180) * Math.max(along, MIN_WAY_KN * KNOT);
  across = Math.max(-most, Math.min(most, across));
  // (Toward her: closing, the station waits by our ship, and it is she who is coming.)
  const kept = lets && !gauge ? { x: -task.toUs!.x * (est.speed! + MAX_CONN_KN * KNOT), y: -task.toUs!.y * (est.speed! + MAX_CONN_KN * KNOT) }
    : { x: bu.x * along + bn.x * across, y: bu.y * along + bn.y * across };
  // Far from the station of a vessel making little way, he steers for it as for one lying still (T141), blended with
  // her course by her way and his distance from it, so that there is no edge to hunt across.
  const slow = Math.max(0, Math.min(1, (SLOW_TO_KN * KNOT - est.speed!) / ((SLOW_TO_KN - STILL_OUT_KN) * KNOT)));
  const far = Math.max(0, Math.min(1, (toGo - FAR_FROM) / (FAR_TO - FAR_FROM)));
  const a = task.mode === "station" && !lets && !inArc ? slow * far : 0;
  const go = a > 0 ? { x: kept.x * (1 - a) + want.x * a, y: kept.y * (1 - a) + want.y * a } : kept;
  const heading = offHerBow(inArc, norm360(toDeg(Maths.atan2(go.x, go.y))), ship, her, env, closestToWind(crew.weatherliness.closeHauledTwa, env));
  if (steerStation(crew, ship, env, heading, cls, inArc, dt)) return events;
  const speed = lets && gauge ? MIN_WAY_KN * KNOT : Maths.hypot(go.x, go.y); // lying slow for her: steerage way, no more
  const off = Math.abs(norm180(heading - ship.heading));
  const through = off > 45 || lets ? speed : go.x * h.x + go.y * h.y;
  const u = through - (env.current.east * h.x + env.current.north * h.y);
  task.view = { point: { ...point }, want: Math.max(0, u) };
  for (const x of task.captains ? [] : keepSpeed(task.keeper, crew, ship, cls, env, Math.max(0, u), dt, limits, holding(Math.max(0, u)))) {
    if (x.type === "SpeedBeyond" && x.why === "heels" && task.rateKn === undefined && task.mode === "close") continue; // closing as best he can: no remark
    events.push(x);
  }
  const rel = Maths.hypot(ship.u * h.x - v.x + env.current.east, ship.u * h.y - v.y + env.current.north);
  return crossing ? events : [...events, ...onStation(task, Maths.hypot(e.x, e.y), distance, range, rel, false, bySlow(task, est.speed!) ? AT_HER_SPEED_SLOW_KN : AT_HER_SPEED_KN)];
}

/**
 * Steer for the station's course, never through the wind by the helm (ticket T1, at the station): a
 * course on the other tack that the helm would reach with her head through the wind is held off on her
 * own tack while it lies in the wind's eye, and gone about for once it lies outside it. Returns true if
 * he has begun to go about (the station waits for the manoeuvre).
 */
function steerStation(crew: CrewState, ship: ShipState, env: Env, heading: number, cls: ShipClass, standOn = false, dt = 0): boolean {
  const close = closestToWind(crew.weatherliness.closeHauledTwa, env);
  if (close === 0) { steerCourse(crew, heading, env); return false; }
  const now = norm180(env.wind.dir - ship.heading), want = norm180(env.wind.dir - heading);
  // The helm steers for no closer than close-hauled (steerCourse): reached across her stern from there, it wears her as always.
  if (Math.sign(now) === Math.sign(want) || Math.abs(now) + Math.max(close, Math.abs(want)) > 180) {
    steerCourse(crew, heading, env);
    return false;
  }
  // In the wind's eye, or (`standOn`) where going about would show an enemy our bow: close-hauled on her own tack.
  if (Math.abs(want) < close || standOn || standingOnForWay(crew.station, ship, dt)) {
    steerCourse(crew, norm360(env.wind.dir - Math.sign(now) * close), env);
    return false;
  }
  if (crew.station) delete crew.station.heldOn;
  crew.manoeuvre = goAbout(ship, crew.helm, cls, env, close, crew.boat);
  return true;
}

/**
 * A coded captain's keeper, wanting to go about with too little way on her and far from her (`tackWayKn`): he stands on
 * her own tack to gather way, HOLD_ON_MOST at the most, counting the time.
 */
export function standingOnForWay(task: StationTask | null, ship: ShipState, dt: number): boolean {
  if (!task?.tackWayKn || Maths.hypot(ship.u, ship.v) >= task.tackWayKn * KNOT) return false;
  if (Maths.hypot(task.target.x - ship.x, task.target.y - ship.y) <= HOLD_ON_BEYOND) return false;
  if ((task.heldOn ?? 0) >= HOLD_ON_MOST) return false;
  task.heldOn = (task.heldOn ?? 0) + dt;
  return true;
}

/** He lets her come while the close's end is this far off or more, and leaves off within the nearer (m). */
const LET_FROM = 3 * CABLE, LET_UNTIL = 1.5 * CABLE;
/** She gains on us at least this (m/s) for him to let her come. */
const GAINS = 0.5 * KNOT;
/** Letting her come he looks after so long (s) whether the range has come down by as much as GAINS would bring it (T186, ESTIMATE). */
const LET_LOOKS = 300;
/** Letting her come with the weather gauge, his way along her course (kn): little, and his place to windward kept by steering up toward his station. */
const SLOW_KN = 0.3;
/** Her way (kn) under which he lies by her as by a vessel lying still, and over which he leaves off (T141). */
const STILL_KN = 0.7, STILL_OUT_KN = 0.9;
/**
 * The same for a station kept on a vessel under sail (T177, measured): under a knot the slowest step of the master's
 * ladder is too fast for her in force 3 and 4, his ship runs past, and he heaves to and lets her draw ahead. At a knot
 * and a quarter he holds his station under sail. Over force 4 the least he can hold her to rises with the wind, and so
 * does the way she makes hove to: a quarter of a knot for each knot of wind (measured in force 5 and 6).
 */
const slowestHeld = (windKn: number): number => 1 + 0.25 * Math.max(0, windKn - 14);
const SLOWEST_BAND_KN = 0.2;
/** Her way (kn) at which he says he will let her draw ahead. */
const DRAWS_KN = 0.3;
/**
 * His station abreast of him or astern, he heaves to for her to draw ahead when it is no further off than this (m), and
 * lies so while it is within the second (ESTIMATES).
 */
const PASSED_WITHIN = 1.5 * CABLE, LET_HER_DRAW = 3 * CABLE;
/** Turning for his station by such a vessel, the way he asks for (kn). */
const TURNING_KN = 2;
/**
 * Turning for his station by a ship lying to, the way he keeps (kn; T191, measured): at a knot he sagged to leeward faster
 * than he gained; and at two, his canvas spilled, she would not always bear away, and stood on for ever.
 */
const BACK_KN = 3;
/** Heaving to by such a vessel from off the wind she rounds up as she loses her way: how much of the carry is toward the station (measured, T177). */
const ROUNDING = 0.5;
/**
 * Far from the station of a vessel making little way, he steers for it as for one lying still, not along her course
 * (T141: a merchant three miles off the gun-brig forereaching half a knot sailed away from her): the two are blended,
 * wholly the station's own bearing over `FAR_TO` from it and at her way of `STILL_OUT_KN`, wholly her course within
 * `FAR_FROM` or at `SLOW_TO_KN` and over.
 */
const FAR_FROM = 2 * CABLE, FAR_TO = 6 * CABLE, SLOW_TO_KN = 2;
/** Hove to by a vessel making a little way, he fills away to close her again when his station has drawn ahead of him this far (m). */
export const DRAWN_OFF = CABLE / 2;

/**
 * Hove to on station by a vessel making a little way, she has drawn off (T141): his station, where it lies now by her
 * head (astern of her, or on its bearing from her bow), is more than `DRAWN_OFF` from us. By a ship lying to he drops away himself
 * (T191): our own master looks for that too (`droppedOff`). By a boat, or for a close or a separation, never.
 */
export function stationDrawnOff(task: StationTask, ship: { x: number; y: number }, now: number): boolean {
  const her = task.target;
  // (Not a boat: lying by her he waits for her, and a boat recalled pulls to him.)
  if (her.boat || (!her.lyingTo && Maths.hypot(her.east, her.north) < 0.1 * KNOT)) return false;
  const off = offStation(task, ship);
  if (off === null) return false;
  if (her.lyingTo) return letsHerDraw(task) && off.dist > droppedOff(task) * (now - (task.layTo ?? 0) < LIES_FOR ? 2 : 1);
  // Only once his station has drawn ahead of him along her course (T177): before that he would have to turn round for it.
  return letsHerDraw(task) ? off.ahead > DRAWN_OFF || off.dist > LET_HER_DRAW : off.dist > DRAWN_OFF;
}

/**
 * Hove to by a ship lying to, he fills and stands back when he is this far from his station (m; T191, ESTIMATE): half its
 * distance from her, so that a prize yawing 30 degrees as she lies does not set him moving, and a cable at least.
 */
const droppedOff = (task: StationTask) => Math.max(CABLE, (!task.at ? 0 : "range" in task.at ? task.at.range : task.at.astern) / 2);
/** Hove to again he lies so at least this long (s), unless he drops twice as far: it is not worth the hands' work sooner (ESTIMATE). */
const LIES_FOR = 600;
/** Having dropped so far within this of heaving to (s), he tells the captain that he cannot keep his station lying to (ESTIMATE). */
const OFTEN = LIES_FOR;

/**
 * He fills away to go back to his station (`stationDrawnOff`). By a ship lying to he says so the first time, and says when he
 * is on station again; by one making a little way he fills unsaid, the work cried. After that he makes one report each time,
 * and the work is not cried (T193; `routine`); once, by a ship lying to, that he is often at it.
 */
export function standsBack(task: StationTask, now: number): CrewEvent[] {
  const again: CrewEvent[] = (task.goings ?? 0) > 0 ? [{ type: "DroppedAway", again: true }] : [];
  if (letsHerDraw(task)) task.goings = (task.goings ?? 0) + 1;
  if (!task.target.lyingTo) { task.refilled = true; return again; }
  if (!task.dropped) { task.dropped = {}; task.reported = false; return [{ type: "DroppedAway" }]; }
  task.refilled = true;
  if (task.dropped.often || now - (task.layTo ?? now) >= OFTEN) return again;
  task.dropped.often = true;
  return [{ type: "DroppedAway", often: true }];
}

/** Going back again and again to his station by a ship lying to or making a little way, the cries of the work and its being done are marked not to be told. */
export function routine(task: StationTask | null, events: CrewEvent[]): CrewEvent[] {
  if (!task || (task.goings ?? 0) < 2 || !(task.target.lyingTo || Maths.hypot(task.target.east, task.target.north) < SLOW_TO_KN * KNOT)) return events;
  return events.map((e) => (e.type === "ManoeuvrePhase" || e.type === "ManoeuvreCompleted" ? { ...e, quiet: true } : e));
}

/** Hove to short of his station with way still on (T177), she has come to lie on it: said once, as any station is. */
export function arrivedBy(task: StationTask, ship: ShipState): CrewEvent[] {
  if (task.reported || !task.hoveSaid || !task.at) return [];
  const off = offStation(task, ship);
  // Hove to she cannot be put nearer it by the sail: within half its distance from her, and half a cable at most.
  if (off === null || off.dist >= Math.min(DRAWN_OFF, ("range" in task.at ? task.at.range : task.at.astern) / 2)) return [];
  task.reported = true;
  return [{ type: "OnStation", mode: task.mode, range: Math.round(Maths.hypot(task.target.x - ship.x, task.target.y - ship.y)) }];
}

/** How far (m) the ship lies from her station by the vessel's head as it lies now, and how much of that is ahead along her course; null for a close or a separation. */
function offStation(task: StationTask, ship: { x: number; y: number }): { dist: number; ahead: number } | null {
  const her = task.target;
  if (task.mode !== "station" || !task.at) return null;
  const hd = (her.heading * Math.PI) / 180;
  const b = "astern" in task.at ? Math.PI : (task.at.bearing * Math.PI) / 180, r = "astern" in task.at ? task.at.astern : task.at.range;
  const p = { x: her.x + Maths.sin(hd + b) * r, y: her.y + Maths.cos(hd + b) * r };
  const dx = p.x - ship.x, dy = p.y - ship.y;
  return { dist: Maths.hypot(dx, dy), ahead: dx * Maths.sin(hd) + dy * Maths.cos(hd) };
}

/** How near his station (m) he is on it: within a quarter of its distance from her, and 25 m at least. */
function tolerated(distance: number): number { return Math.max(25, distance / 4); }

/**
 * Whether, closing for the captain, he lets her come up with us (Q6, the user's answer, 2026-12-11): she lies abaft
 * our beam (`h` our heading), the close's end is still far (`range` from her), and she gains on us (her ground
 * velocity `v` along the line from her to us). With hysteresis, kept on the task.
 *
 * He watches whether it brings them together (T186). If the range has not come down in LET_LOOKS he gives it up and goes to her,
 * and waits for her again only if she makes half a knot more toward us than she did then. Beside a brig making three knots a
 * mile off, and himself keeping no less than that in action, he had kept her company for an hour, ordered to close her.
 */
function lettingHerCome(task: StationTask, h: { x: number; y: number }, v: { x: number; y: number }, range: number, now: number): boolean {
  if (task.mode !== "close" || !task.letsHerCome) return (task.letting = false);
  // Closing, the station waits near our ship: it is she who lies abaft our beam, and the close's end that is far.
  const abaft = task.toUs!.x * h.x + task.toUs!.y * h.y > 0;
  const far = range - (task.until ?? CABLE);
  // Her own way toward us, along the line from her to us: she is coming on, whatever we make.
  const gains = range > 1 ? v.x * task.toUs!.x + v.y * task.toUs!.y : 0;
  const was = !!task.letting;
  // Begun with her abaft our beam; once begun it goes on, turned toward her, until she is near or no longer gains.
  let lets = (abaft || was) && gains > (task.letGaveUp ?? 0) + GAINS && far > (was ? LET_UNTIL : LET_FROM);
  if (lets && !was) task.letLook = { t: now, range };
  if (lets && now - task.letLook!.t >= LET_LOOKS) {
    if (task.letLook!.range - range < GAINS * LET_LOOKS) { task.letGaveUp = gains; lets = false; }
    else task.letLook = { t: now, range };
  }
  return (task.letting = lets);
}

/** In an enemy's broadside arc he keeps her at least this far off his bow and stern (deg): beyond her raking arc (RAKE_ARC 30, orders/tactics.ts). */
const OFF_BOW = 40;

/**
 * Closing an enemy, in her broadside's arc (`inArc`): a heading that would point his bow or stern within OFF_BOW of
 * her is borne away from her to OFF_BOW, on whichever side lies nearer and does not take him into the wind's eye.
 */
function offHerBow(inArc: boolean, heading: number, ship: ShipState, her: { x: number; y: number }, env: Env, close: number): number {
  if (!inArc) return heading;
  const toHer = bearingTo(ship, her);
  for (const end of [toHer, norm360(toHer + 180)]) {
    const off = norm180(heading - end);
    if (Math.abs(off) >= OFF_BOW) continue;
    const sides = [end + OFF_BOW, end - OFF_BOW].map(norm360).filter((h) => Math.abs(norm180(env.wind.dir - h)) >= close);
    sides.sort((a, b) => Math.abs(norm180(a - heading)) - Math.abs(norm180(b - heading)));
    return sides[0] ?? heading;
  }
  return heading;
}

/** Beating up to his station: begun this far from it, and kept on until this near (m). */
const BEAT_FROM = 3 * CABLE, BEAT_UNTIL = 1.5 * CABLE;
/** The same, by a vessel making a little way (T141, T177). */
const BEAT_FROM_BY = CABLE, BEAT_UNTIL_BY = 0.5 * CABLE;
/** How far either side of the wind's line through the station he stands before going about (m). */
const BEAT_LANE = 3 * CABLE;
/** The station this near the wind's eye from her, or nearer (degrees beyond close-hauled), is to windward. */
const TO_WINDWARD = 5;

/**
 * Whether he may heave to by a vessel slower than his own ship can be held, and let her draw ahead (T177): keeping a
 * station, not on a boat, and not beside an armed enemy, where he must keep way on to steer and turn (T80). Our own
 * master's alone (`stationLimits`, orders/judgement.ts).
 */
function letsHerDraw(task: StationTask): boolean {
  return task.mode === "station" && !task.target.boat && !!task.limits.letsDraw;
}

/** Whether he keeps his station by a vessel making a little way: one he lies by, or any under two knots he may let draw ahead. */
function bySlow(task: StationTask, herWay: number): boolean {
  return !task.target.lyingTo && (!!task.lyingBy || (letsHerDraw(task) && herWay < SLOW_TO_KN * KNOT));
}

/** Whether his station lies far enough to windward that he must beat up to it (with hysteresis). */
function beatingUp(task: StationTask, ship: ShipState, env: Env, close: number, point: { x: number; y: number }, herWay: number): boolean {
  if (task.mode !== "station" && task.mode !== "close") return false;
  const dist = Maths.hypot(point.x - ship.x, point.y - ship.y);
  // Lying by a vessel making a little way, nearer: she draws his station on as he sags to leeward of it, and slow
  // as he goes to lie by her he would never point up to it (T141).
  // So too by any vessel under two knots (T177): close-hauled on her tack at the least he can hold his ship to, he drew
  // ahead of her and further from his station for half an hour, till it lay three cables off.
  const by = bySlow(task, herWay);
  if (dist < (task.beating ? (by ? BEAT_UNTIL_BY : BEAT_UNTIL) : (by ? BEAT_FROM_BY : BEAT_FROM))) return false;
  return Math.abs(norm180(env.wind.dir - bearingTo(ship, point))) < close + TO_WINDWARD;
}

/**
 * On station, said once: within a quarter of the distance (at least 25 m) of the station, at her
 * speed (`rel`, m/s, against her). Closing or separating, only once the station has reached its
 * end. By a vessel lying still the frigate cannot lie still with her: there, the range alone, once
 * she is slow enough to heave to without carrying her way far past it.
 */
function onStation(task: StationTask, off: number, distance: number, range: number, rel: number, still: boolean, atHerSpeedKn = AT_HER_SPEED_KN): CrewEvent[] {
  if (task.reported) return [];
  const until = task.until ?? (task.mode === "close" ? CABLE : Infinity);
  const ends = task.mode === "close" || task.mode === "separate";
  if (ends && Math.abs(task.range! - until) >= 1) return [];
  const tolerance = tolerated(distance);
  const there = still ? (ends ? Math.abs(range - until) < tolerance : off < tolerance) && rel < LIE_TO_KN * KNOT : off < tolerance && rel < atHerSpeedKn * KNOT;
  if (!there) return [];
  task.reported = true;
  return [{ type: "OnStation", mode: task.mode, range: Math.round(range) }];
}

/** The point `distance` astern of her along her track (newest first), and the track's direction there. */
function astern(track: { x: number; y: number }[], her: { x: number; y: number }, f: { x: number; y: number }, distance: number) {
  let left = distance, from = her;
  for (let i = track.length - 1; i >= 0; i--) {
    const p = track[i]!, d = Maths.hypot(from.x - p.x, from.y - p.y);
    if (d >= left && d > 1e-6) {
      const u = { x: (from.x - p.x) / d, y: (from.y - p.y) / d };
      return { point: { x: from.x - u.x * left, y: from.y - u.y * left }, dir: u };
    }
    left -= d;
    from = p;
  }
  // The track is too short: straight astern of where it begins, along her course.
  return { point: { x: from.x - f.x * left, y: from.y - f.y * left }, dir: f };
}

function clamp(v: number, most: number): number {
  return Math.max(-most, Math.min(most, v));
}
