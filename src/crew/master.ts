/**
 * The sailing master: turns the captain's intent into the crew's work. Keeps the helm, the
 * sail-handling queue and any manoeuvre in hand, and can work a ship to windward on its own.
 *
 * Beating to a mark: sail full and by; tack when the mark can be fetched on the other tack
 * (the lay line, using the made-good angle from the ship's polar), or when she has stood too
 * far across the wind from the mark (a lane either side of the wind's line through it). Once
 * the mark can be fetched on the present tack, steer for it.
 */
import * as Maths from "../core/maths.ts";
import { norm180 } from "../core/angles.ts";
import { stepAlongside, type AlongsideTask } from "./alongside.ts";
import { arrivedBy, routine, standsBack, stationDrawnOff, stepStation, type StationTask } from "./station.ts";
import { stepHerUp } from "./her-up.ts";
import { stepMatchCourse, type CourseTask } from "./match-course.ts";
import { createKeeper, keepSpeed, release, type KeepLimits, type SpeedKeeper } from "./speed-keeper.ts";
import { createWatch, stepWatch, type Watch } from "./watch.ts";
import type { Rng } from "../core/rng.ts";
import { NAUTICAL_MILE, CABLE, KNOT, toKnots } from "../core/units.ts";
import type { Env } from "../sailing/step.ts";
import { TRIM_GROUPS, type ShipClass, type ShipState } from "../ship/types.ts";
import type { CrewEvent, ManoeuvreKind } from "./events.ts";
import { closestToWind, createHelm, desiredHeading, setHelmOrder, steer, type HelmOrder, type HelmState } from "./helmsman.ts";
import { stepUnderWay, UNDER_COMMAND, type UnderWayTask } from "./under-way.ts";
import { goAbout, startBoxOff, startHeaveTo, startTack, startWear, stepManoeuvre, type ManoeuvreState } from "./manoeuvres.ts";
import { stepRoute, windward, type RouteTask } from "./pilot.ts";
import type { Bending } from "./bending.ts";
import { createSailHandling, orderSailPlan, orderSailWork, presetTarget, sailCategory, sailsInHand, stepSailHandling, type SailHandling } from "./sail-handling.ts";
import { heldIn, type BalanceState } from "./balance.ts";

/** What the master knows of his ship's sailing to windward (from her polar). */
export interface Weatherliness {
  /** Best true-wind angle to steer close-hauled (degrees). */
  closeHauledTwa: number;
  /** The angle she actually makes good close-hauled, counting leeway (degrees). */
  madeGoodTwa: number;
  /** While the master keeps her fuller than she could lie, for the sail she is under: what it is without (orders/fuller.ts). */
  fuller?: Weatherliness;
}

export interface BeatTask {
  kind: "beat";
  mark: { x: number; y: number };
  /** Close enough (m). */
  arrival: number;
  /** How far either side of the wind's line through the mark she may stand (m). */
  lane: number;
}

export interface CrewState {
  helm: HelmState;
  sails: SailHandling;
  manoeuvre: ManoeuvreState | null;
  task: BeatTask | AlongsideTask | null;
  /** A route of legs being followed (sea trials: marks, lines, gates). */
  route: RouteTask | null;
  /** Keeping station on a vessel, matching her speed, closing or separating (crew/station.ts). */
  station: StationTask | null;
  /** Steering a vessel's course, "match course with the hoy" (crew/match-course.ts): a helm order of the master's. */
  herCourse: CourseTask | null;
  /** Holding a speed of our own through the water, "make four knots": the master works the sails for it (crew/speed-keeper.ts). */
  speed: SpeedTask | null;
  /**
   * Giving way to a boat of ours (T41, src/orders/give-way.ts): the heading he steers in place of his station's, the
   * vessel's or his own course until she is passed; the sails are worked as before. `order`: the captain's own
   * course or wind, under no station, chase or route, which he steers again once she is past (T52).
   */
  giveWay?: { vessel: string; heading: number; from: number; side: 1 | -1; order?: HelmOrder };
  /** The watch on vessels: a reckoning of every vessel in sight, kept up all the time (crew/watch.ts). */
  watch: Watch;
  weatherliness: Weatherliness;
  /** A boat's crew (her class's `boat`): they tack and wear her as a boat. Left out for a ship. */
  boat?: boolean;
  /** She has sternway and the helm is held amidships for it (said once, when it is put there). */
  helmAmidships?: boolean;
  /** Moved by her sweeps alone, no sail set (set by orders/sweeps.ts, T271): she goes where she is pointed, and nothing is beaten to or gone about for. */
  rowed?: boolean;
  /** Riding to an anchor (set by orders/anchors.ts each step): she surges back on her cable, and that is no sternway to report. */
  moored?: boolean;
  /** The stream he allows for in the courses he lays, one he has found out for himself (m/s; orders/tide-set.ts, T224); none, he steers straight. */
  allowFor?: { east: number; north: number };
  /** Getting her under way, "get her under way" (crew/under-way.ts): the master has the ship until she is under command. */
  underWay: UnderWayTask | null;
  /** The helm order to take up once the manoeuvre in hand is done: an order on the other tack, gone about for (ticket T1). */
  then?: HelmOrder;
  /** His watch on her balance once she is damaged aloft (crew/balance.ts); made the first time it is needed. */
  balance?: BalanceState;
  /** Spare sails being bent and the sailmaker's work (crew/bending.ts); made the first time a sail is shifted. */
  bending?: Bending;
}

/**
 * With this much sternway (knots) the helm is put amidships and kept there until she has headway
 * again (the user, 2026-12-08; Boyd, 1860: in sternway with the rudder over "much strain is
 * brought on the braces and pintles", so "it is usual to secure the helm amidships":
 * docs/references/sail-handling.md, section 7). Below it the helmsman shifts his helm, as he
 * does to box her off. A manoeuvre has the helm to itself: going about and box-hauling use her
 * sternway, and hove to her helm is a-lee.
 */
export const HELM_AMIDSHIPS_KN = 0.5;

/** A speed of our own to hold (kn), his keeper, and the sail he may carry for it (the world refreshes it). */
export interface SpeedTask {
  kn: number;
  keeper: SpeedKeeper;
  limits: KeepLimits;
  /**
   * The captain is to be told when she comes to it (T222): the way she has to go (`down`: losing way), and how long she
   * has been near the speed and as good as at it (s). Absent when she was there already, and once he has been told.
   */
  tell?: { down: boolean; near: number; at: number };
}
/** Asked a speed this far (kn) or more from what she has, he will tell when she is at it. */
const WORTH_TELLING_KN = 0.75;
/** She is at the speed when she has been within `NEAR_KN` of it for `NEAR_FOR` seconds, or within `AT_KN` for `AT_FOR`. */
const NEAR_KN = 0.5, NEAR_FOR = 60, AT_KN = 0.25, AT_FOR = 10;

/** He is to tell the captain when she comes to the speed, if it is far enough off to take her some time. */
export function tellSpeed(crew: CrewState, ship: ShipState): void {
  const task = crew.speed, off = task ? toKnots(ship.u) - task.kn : 0;
  if (task && Math.abs(off) >= WORTH_TELLING_KN) task.tell = { down: off > 0, near: 0, at: 0 };
}

/** Whether she has come to the speed he was to tell of: said once. */
function speedMade(task: SpeedTask, ship: ShipState, dt: number): CrewEvent[] {
  const tell = task.tell;
  if (!tell) return [];
  const off = Math.abs(toKnots(ship.u) - task.kn);
  tell.near = off <= NEAR_KN ? tell.near + dt : 0;
  tell.at = off <= AT_KN ? tell.at + dt : 0;
  if (tell.near < NEAR_FOR && tell.at < AT_FOR) return [];
  delete task.tell;
  return [{ type: "SpeedMade", kn: task.kn, down: tell.down }];
}

/** Hold a speed of our own: the helm is left as it is. `keeper`: the sail work of the speed order before, which goes on. */
export function holdSpeed(crew: CrewState, kn: number, limits: KeepLimits, keeper: SpeedKeeper | null = null): void {
  crew.speed = { kn, keeper: keeper ?? createKeeper(), limits };
}

/** His holding of a speed ends: every sail he spilled for it is filled. */
export function endSpeed(crew: CrewState, ship: ShipState): void {
  if (crew.speed) release(ship, crew.speed.keeper);
  crew.speed = null;
}

export function createCrew(weatherliness: Weatherliness, order: HelmOrder, opts: { boat?: boolean } = {}): CrewState {
  return {
    helm: createHelm(order), sails: createSailHandling(), manoeuvre: null, task: null, route: null, station: null, herCourse: null, speed: null, underWay: null, watch: createWatch(), weatherliness,
    ...(opts.boat ? { boat: true } : {}),
  };
}

/** Steer as ordered (cancels any manoeuvre or task). */
export function orderHelm(crew: CrewState, order: HelmOrder): void {
  crew.manoeuvre = null;
  crew.task = null;
  crew.route = null;
  crew.herCourse = null;
  crew.underWay = null;
  delete crew.then;
  setHelmOrder(crew.helm, order);
}

/**
 * Steer as ordered; and if the order needs the other tack and the helm would get there by turning her
 * head up through the wind, the master goes about for it first (ticket T1: sailing large, "full and by
 * on the other tack" luffed her up until she was taken aback). Sailing large he wears her, the shorter
 * turn and the safe one; otherwise he tacks if he judges she will stay, and wears her if not (a light
 * air, too little way). The order's helm takes over once she is round. Reached across the stern, the
 * helm wears her as it always has. Returns the manoeuvre begun, or null.
 */
export function orderHelmRound(crew: CrewState, ship: ShipState, env: Env, order: HelmOrder, cls?: ShipClass): ManoeuvreState | null {
  orderHelm(crew, order);
  // No wind: no going about; the helm's course is steered by her sweeps, if she has them out.
  if (closestToWind(1, env) === 0) return null;
  const close = crew.weatherliness.closeHauledTwa;
  const now = norm180(env.wind.dir - ship.heading);
  const want = norm180(env.wind.dir - desiredHeading(order, env, ship.heading));
  if (Math.sign(now) === Math.sign(want) || Math.abs(want) < close - (ship.u > UNDER_COMMAND ? HEADED : 1) || Math.abs(now) + Math.abs(want) > 180 + EITHER_WAY) return null;
  // Sailing large, or bound to: wear her, and come to on the course's wind rather than close-hauled.
  const m = Math.abs(now) >= LARGE || Math.abs(want) >= LARGE ? startWear(ship, env, close, crew.boat) : goAbout(ship, crew.helm, cls, env, close, crew.boat);
  if (m.kind === "wear") m.targetTwa = Math.sign(want) * Math.min(COME_TO_MOST, Math.max(close, Math.abs(want)));
  crew.manoeuvre = m;
  crew.then = order;
  return m;
}
/**
 * As near the opposite course as this (degrees), the turn is as long one way as the other, and a yaw at the wheel decided it: put about to stand back
 * the way she came, she luffed, was taken aback and fell into irons (the pickup played on the page, 2026-12-30). He wears her. ESTIMATE.
 */
const EITHER_WAY = 4;
/**
 * A puff may head her by this much (degrees) in the moment that he is given a close-hauled course on the other tack: it is that course still, and he goes about for it. Left to
 * the helm for one that she could not lie, she was taken aback and fell into irons ("stand out to sea", the cable slipped, 2027-01-02). Not without way on her: in irons, or going astern, nothing is done for him that he has not ordered (laying-aback.md). ESTIMATE.
 */
const HEADED = 12;
/** The wind this far aft (degrees off her head) or more, she is sailing large: wearing is the shorter turn. */
const LARGE = 90;
/** A wear comes to once the wind is forward of this (manoeuvres.ts, "gybe"): further off, the order's helm finishes it. */
const COME_TO_MOST = 140;

/** Make a named plan; a sail he holds in for balance (crew/balance.ts) is left as he has it. */
export function makeSail(crew: CrewState, ship: ShipState, cls: ShipClass, preset: string, windKn: number, keep: readonly string[] = []): void {
  const held = heldIn(crew.balance);
  if (!held.size && !keep.length) return orderSailPlan(crew.sails, ship, cls, preset, windKn);
  const target = presetTarget(cls, preset);
  for (const [id, step] of held) {
    const aim = target[id];
    if (!aim) continue;
    if (step.kind === "set") { target[id] = { stage: "set", reef: aim.reef }; continue; }
    if (aim.stage !== "set") continue;
    target[id] = step.kind === "hand" ? { stage: "furled", reef: aim.reef } : step.kind === "brail" ? { stage: "gear", reef: aim.reef } : { stage: "set", reef: Math.max(aim.reef, step.reef!) };
  }
  // Sails the captain ordered singly (T160) are left as they are, or as they are going.
  if (keep.length) {
    const now = sailsInHand(crew.sails, ship, cls);
    for (const id of keep) if (now[id] && target[id]) target[id] = now[id]!;
  }
  orderSailWork(crew.sails, ship, cls, target, windKn, preset);
}

export function orderManoeuvre(crew: CrewState, ship: ShipState, env: Env, kind: ManoeuvreKind, atOnce = false): void {
  const close = crew.weatherliness.closeHauledTwa;
  delete crew.then;
  // Hove to, he keeps no speed (T218): left in force, its end filled the sails of a ship lying to.
  if (kind === "heave-to") endSpeed(crew, ship);
  crew.manoeuvre = kind === "tack" ? startTack(ship, env, close, crew.boat)
    : kind === "wear" ? startWear(ship, env, close, crew.boat)
    : startHeaveTo(ship, env, close, atOnce);
}

export function beatTo(crew: CrewState, mark: { x: number; y: number }, opts: { arrival?: number; lane?: number } = {}): void {
  crew.route = null;
  crew.task = { kind: "beat", mark, arrival: opts.arrival ?? 2 * CABLE, lane: opts.lane ?? NAUTICAL_MILE };
}

/** The main topsail, which is backed to lie to, is still being set by the hands. */
function mainComing(h: SailHandling, ship: ShipState, cls?: ShipClass): boolean {
  if (!h.plan || !cls) return false;
  return cls.sails.some((s) => {
    const now = ship.sails[s.id];
    return s.kind === "square" && s.trim === "main" && sailCategory(s, cls) === "topsail" && h.plan![s.id]?.stage === "set" && !!now && now.stage !== "set" && !now.lost && !now.split;
  });
}

/** With less way than this (m/s) on the ground, it holds her. */
const HELD_FAST = 0.1;

/** One step of the crew's work, before the ship is stepped. */
export function stepCrew(crew: CrewState, ship: ShipState, env: Env, dt: number, rng: Rng, cls?: ShipClass): CrewEvent[] {
  const events: CrewEvent[] = stepSailHandling(crew.sails, ship, dt);
  // The watch goes on whatever else is in hand: a sighting of every vessel in sight, and of any an order is about.
  stepWatch(crew.watch, ship, dt, [crew.station?.target, crew.herCourse?.target]);
  // Held fast on the ground she neither tacks nor wears, and there is nothing to con her by: he goes on with it when she floats. He called the hands about on the sand, and
  // then reported her in irons every half hour till the morning tide (a newcomer's play, 2026-12-28). A boat is rowed off.
  const fast = !!ship.aground && !crew.boat && Maths.hypot(ship.u, ship.v) < HELD_FAST;
  if (fast && crew.manoeuvre && crew.manoeuvre.kind !== "heave-to") crew.manoeuvre = null;
  if (crew.manoeuvre) {
    events.push(...stepManoeuvre(crew.manoeuvre, ship, crew.helm, env, dt, cls, crew.manoeuvre.kind === "heave-to" && mainComing(crew.sails, ship, cls)));
    if (crew.manoeuvre.done && crew.manoeuvre.kind !== "heave-to") crew.manoeuvre = null;
  }
  if (crew.then && !crew.manoeuvre) { setHelmOrder(crew.helm, crew.then); delete crew.then; }
  // Getting her under way, he starts and watches the manoeuvres that get her out (under-way.md, U2).
  if (crew.underWay && !fast) events.push(...stepUnderWay(crew, crew.underWay, ship, env, dt));
  // Tacking or wearing, the braces are in hand: the sailing model does not count the masts weaker from ahead (ShipState.inStays).
  const working = !!crew.manoeuvre && crew.manoeuvre.kind !== "heave-to";
  if (working) ship.inStays = true;
  else if (ship.inStays) delete ship.inStays;
  if (fast) { /* nothing to be conned */ }
  else if (crew.route) events.push(...stepRoute(crew, crew.route, ship, env, !crew.manoeuvre, cls));
  else if (crew.task?.kind === "beat" && !crew.manoeuvre) events.push(...stepBeat(crew, crew.task, ship, env, cls));
  else if (crew.task?.kind === "alongside" && !crew.manoeuvre) events.push(...(crew.task.herUp && cls ? stepHerUp(crew, crew.task, ship, cls, env, dt) : stepAlongside(crew, crew.task, ship, env, dt, cls)));
  // Hove to by a vessel making a little way, she has drawn off: he fills away and closes her again (T141).
  if (crew.station && cls && crew.manoeuvre?.kind === "heave-to" && crew.manoeuvre.done && stationDrawnOff(crew.station, ship, crew.watch.t)) {
    crew.manoeuvre = null;
    for (const g of TRIM_GROUPS) ship.trim[g].mode = "auto";
    events.push(...standsBack(crew.station, crew.watch.t));
  }
  // Hove to by her short of it, she has carried her way to his station (T177).
  if (crew.station && crew.manoeuvre?.kind === "heave-to") events.push(...arrivedBy(crew.station, ship));
  if (crew.station && cls && !crew.manoeuvre) {
    events.push(...(crew.station.herUp ? stepHerUp(crew, crew.station, ship, cls, env, dt) : stepStation(crew, crew.station, ship, cls, env, dt)));
    // On station by a vessel lying still: every spilled sail filled, then heave to by her.
    if (crew.station.lieTo) {
      crew.station.lieTo = false;
      release(ship, crew.station.keeper);
      orderManoeuvre(crew, ship, env, "heave-to");
    }
  }
  if (crew.herCourse && !crew.manoeuvre) events.push(...stepMatchCourse(crew, crew.herCourse, ship, env));
  // On the ground she makes no speed at all, and more sail is not the cure for it: he goes on with it when she floats (a newcomer's play, 2026-12-27).
  if (crew.speed && cls && !crew.manoeuvre && !ship.aground) events.push(...keepSpeed(crew.speed.keeper, crew, ship, cls, env, crew.speed.kn * KNOT, dt, crew.speed.limits), ...speedMade(crew.speed, ship, dt));
  if (crew.giveWay && !crew.manoeuvre) {
    const h = crew.helm.order;
    if (h.kind !== "course" || h.heading !== crew.giveWay.heading) setHelmOrder(crew.helm, { kind: "course", heading: crew.giveWay.heading });
  }
  steer(crew.helm, ship, env, dt, rng);
  if (!crew.boat && !crew.manoeuvre && !crew.moored && (ship.u < -HELM_AMIDSHIPS_KN * KNOT || (crew.helmAmidships && ship.u < 0))) {
    ship.rudderCmd = 0;
    if (!crew.helmAmidships) events.push({ type: "HelmAmidships" });
    crew.helmAmidships = true;
    // With the work his (a route, or a beat to a mark), the master boxes her off: left so she lies
    // head to wind going astern, and at a knot or two the helm will not throw her round. Further
    // off the wind than close-hauled her sails will fill of themselves. Keeping a station he cons
    // her as well: a French captain fights by keeping station on the sloop, and left in irons she
    // lay there a quarter of an hour (the user's UAT, 2026-12-10).
    const close = crew.weatherliness.closeHauledTwa;
    if ((crew.route || crew.task?.kind === "beat" || crew.station?.conned) && Math.abs(norm180(env.wind.dir - ship.heading)) < close) crew.manoeuvre = startBoxOff(ship, env, close);
  } else crew.helmAmidships = false;
  return routine(crew.station, events);
}

function stepBeat(crew: CrewState, task: BeatTask, ship: ShipState, env: Env, cls?: ShipClass): CrewEvent[] {
  if (Maths.hypot(task.mark.x - ship.x, task.mark.y - ship.y) < task.arrival) {
    crew.task = null;
    setHelmOrder(crew.helm, { kind: "course", heading: ship.heading });
    return [{ type: "MarkReached" }];
  }
  windward(crew, ship, env, task.mark, task.lane, cls);
  return [];
}
