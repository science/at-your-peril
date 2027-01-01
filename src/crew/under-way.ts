/**
 * "Get her under way" (docs/design/under-way.md, U1 and U2): the master has the ship until she is
 * under command, which is way enough on her to answer her helm, on a course she can lie. He works
 * her there with the pieces the manoeuvres already have: in irons he boxes her off onto the tack he
 * chooses, and box-hauls her if that makes no progress; on the wrong tack he fills on it and wears;
 * otherwise he fills every sail and steers for her course. He gives up after ten minutes and says so.
 */
import { norm180, toDeg } from "../core/angles.ts";
import { KNOT } from "../core/units.ts";
import type { Env } from "../sailing/step.ts";
import type { ShipState, TrimGroupId } from "../ship/types.ts";
import type { CrewEvent } from "./events.ts";
import { setHelmOrder, type HelmOrder } from "./helmsman.ts";
import { startBoxHaul, startBoxOff, startTack, startWear } from "./manoeuvres.ts";
import type { CrewState } from "./master.ts";

/** The tack she is to end on: +1 with the wind on her starboard side, −1 on her larboard. */
export type Tack = 1 | -1;

export interface UnderWayTask {
  tack: Tack;
  /** The course to leave her on (degrees), or null: close-hauled on `tack`. */
  heading: number | null;
  /** Seconds since the order. */
  t: number;
  /** Seconds she has been under command, unbroken. */
  heldFor: number;
  /** What he is doing now: filling and steering for her course, boxing her off, box-hauling her, or wearing her onto her tack. */
  doing: "fill" | "box off" | "box-haul" | "wear" | "tack" | "steady";
  /** Boxing her off: the furthest off the wind she has been (degrees), and how long she has not bettered it (s). */
  best: number;
  stuck: number;
  /** Box-hauled once already: not again. */
  boxHauled: boolean;
  /**
   * Onto the other tack by tacking, not wearing: filled on the tack she lies on, and put about once she has way
   * enough (J6: a wear from hove to bore her down onto the reef to leeward, which a tack would not).
   */
  about?: boolean;
  /** She had no canvas to drive her, and he set the topsails first. */
  /** The plan he made as he began, if he made one: "topsails" with no square sail drawing, or the sail she will bear to claw off a danger. */
  madeSail?: string;
  /** Easing her by the helm she carries (U5): how long she has carried much weather helm, and how long little (s). */
  muchFor?: number;
  easyFor?: number;
}

/** Headway that makes her under command (m/s): a knot and a half, on her course. */
export const UNDER_COMMAND = 1.5 * KNOT;
const ON_COURSE = 10; // degrees off her course, at most
/** She is under command on this course: way on her, and her head where it was ordered. */
export const answersHelm = (ship: ShipState, heading: number): boolean => ship.u >= UNDER_COMMAND && Math.abs(norm180(ship.heading - heading)) < ON_COURSE;
const HELD = 30; // s under command before he gives her back
export const GIVE_UP = 600; // s: not under command by then, he says so and gives her back
const IRONS_INSIDE = 5; // degrees inside the close-hauled angle: in irons, or nearly
const DEAD_AHEAD = 20; // degrees: the wind this near ahead, she may be boxed off onto either tack
const NO_PROGRESS = 120; // s boxing her off without falling further off: box-haul her
const PROGRESS = 2; // degrees further off the wind that count as progress
const HEADWAY = 0.5; // m/s (a knot): with this much headway, inside the close-hauled angle she is pinching, not in irons,
const WIND_AHEAD = 30; // unless the wind is this near ahead (degrees)
const WEAR_WAY = 1; // m/s (two knots): way enough to wear her onto her tack
const TACK_WAY = 1.5; // m/s (three knots): way enough to carry her through the wind (ESTIMATE)
const ABOUT_WAIT = 180; // s filled to go about with no tacking way, before he box-hauls her round instead (ESTIMATE)
const ALL: TrimGroupId[] = ["fore", "main", "mizzen", "head", "stay", "spanker"];

export function startUnderWay(tack: Tack, heading: number | null, about = false): UnderWayTask {
  return { tack, heading, t: 0, heldFor: 0, doing: "steady", best: 0, stuck: 0, boxHauled: false, ...(about ? { about } : {}) };
}

/**
 * The tack and course to get her under way onto (under-way.md, U1, the user's answer 2): the tack
 * named; else the course given; else the captain's last course, if she can lie it; otherwise the tack
 * her head is falling toward, close-hauled.
 */
export function chooseCourse(ship: ShipState, helm: HelmOrder, env: Env, close: number, named?: "larboard" | "starboard", heading?: number): { tack: Tack; heading: number | null } {
  const side = (h: number): Tack => (norm180(env.wind.dir - h) >= 0 ? 1 : -1);
  if (named) return { tack: named === "starboard" ? 1 : -1, heading: heading ?? null };
  if (heading !== undefined) return { tack: side(heading), heading };
  if (helm.kind === "course" && Math.abs(norm180(env.wind.dir - helm.heading)) >= close) return { tack: side(helm.heading), heading: helm.heading };
  // A course a shift of the wind has put just inside what she can lie: still the tack it was given for (T218: standing back
  // off a shoal on the larboard tack she missed stays, and was boxed off onto the starboard, back onto it).
  if (helm.kind === "course" && Math.abs(norm180(env.wind.dir - helm.heading)) >= close - SHIFTED) return { tack: side(helm.heading), heading: null };
  // Where her head will be in ten seconds, at the rate it is turning.
  return { tack: side(ship.heading + toDeg(ship.r) * FALLING_AHEAD), heading: null };
}
const FALLING_AHEAD = 10; // s
const SHIFTED = 11.25; // degrees: a point

/**
 * In irons, or nearly: her head inside the close-hauled angle with no headway, or the wind near dead
 * ahead. Pinching with headway on her is not in irons: the helm, and the after sails eased, bring her
 * off (U5). The one rule for the master's work, his offer and a course ordered as she lies (U1 to U3).
 */
export function inIrons(ship: ShipState, env: Env, close: number): boolean {
  const off = Math.abs(norm180(env.wind.dir - ship.heading));
  return off < close - IRONS_INSIDE && (ship.u < HEADWAY || off < WIND_AHEAD);
}

/** The side the wind is on: +1 on her starboard side. */
export const sideOf = (ship: ShipState, env: Env): Tack => (norm180(env.wind.dir - ship.heading) >= 0 ? 1 : -1);

/** The course he means her to lie: the course given, if she can lie it; otherwise close-hauled on her tack. */
export function aimOf(task: UnderWayTask, env: Env, close: number): HelmOrder {
  if (task.heading !== null && Math.abs(norm180(env.wind.dir - task.heading)) >= close) return { kind: "course", heading: task.heading };
  return { kind: "wind", twa: tackOf(task, env) * close };
}

/** The tack she is to end on: that of the course given, as the wind now stands, else the one chosen. */
function tackOf(task: UnderWayTask, env: Env): Tack {
  return task.heading === null ? task.tack : norm180(env.wind.dir - task.heading) >= 0 ? 1 : -1;
}

/**
 * One step of his work. Returns "UnderCommand" when she has been under command long enough, or
 * "UnderWayFailed" when he gives up; either way the task is over (crew.underWay is cleared).
 */
export function stepUnderWay(crew: CrewState, task: UnderWayTask, ship: ShipState, env: Env, dt: number): CrewEvent[] {
  task.t += dt;
  const close = crew.weatherliness.closeHauledTwa;
  const twa = norm180(env.wind.dir - ship.heading);
  const lies: Tack = twa >= 0 ? 1 : -1;
  const aim = aimOf(task, env, close);
  const tack = tackOf(task, env);
  const m = crew.manoeuvre;
  const working = !!m && !m.done && m.kind !== "heave-to";
  const err = aim.kind === "course" ? norm180(aim.heading - ship.heading) : aim.kind === "wind" ? norm180(twa - aim.twa) : 0;
  // Under command: on her course with headway, and not carrying the helm hard over to hold her there.
  const balanced = -ship.rudder * lies < MUCH_WEATHER_HELM;
  task.heldFor = !working && Math.abs(err) < ON_COURSE && ship.u >= UNDER_COMMAND && balanced ? task.heldFor + dt : 0;
  if (task.heldFor >= HELD) {
    crew.underWay = null;
    return [{ type: "UnderCommand" }];
  }
  if (task.t >= GIVE_UP) {
    crew.underWay = null;
    crew.manoeuvre = null;
    for (const g of ALL) ship.trim[g].mode = "auto";
    setHelmOrder(crew.helm, { kind: "course", heading: Math.round((ship.heading + 360) % 360) });
    return [{ type: "UnderWayFailed" }];
  }
  if (working) {
    // Boxing her off: if she falls no further off the wind for two minutes, box-haul her (once).
    if (m.phase === "box off" && !task.boxHauled) {
      const off = Math.abs(twa);
      if (off > task.best + PROGRESS) { task.best = off; task.stuck = 0; } else task.stuck += dt;
      if (task.stuck >= NO_PROGRESS) {
        task.boxHauled = true;
        task.doing = "box-haul";
        crew.manoeuvre = startBoxHaul(ship, env, close);
      }
    }
    return [];
  }
  // Hove to, or a manoeuvre over: he takes it from here.
  if (m) crew.manoeuvre = null;
  const next = planOf(task, ship, env, close);
  if (next.first === "box off") {
    crew.manoeuvre = startBoxOff(ship, env, close, next.onto);
    task.doing = "box off";
    task.best = Math.abs(twa);
    task.stuck = 0;
  } else if (next.first === "wear" && task.about && ship.u < TACK_WAY && task.t >= ABOUT_WAIT && !task.boxHauled) {
    // Filled to gather way for a tack, she has not got it: rather than sail on toward what she stands off from, he
    // box-hauls her round, with a sternboard (J7 4's measure, the landing at seed 7: ten minutes full and by ashore).
    task.boxHauled = true;
    task.doing = "box-haul";
    crew.manoeuvre = startBoxHaul(ship, env, close);
  } else if (next.first === "wear" && task.about && ship.u >= TACK_WAY) {
    crew.manoeuvre = startTack(ship, env, close);
    task.doing = "tack";
  } else if (next.first === "wear" && !task.about && ship.u >= WEAR_WAY) {
    crew.manoeuvre = startWear(ship, env, close);
    task.doing = "wear";
  } else {
    // Filled and sailed: on her course, or (on the other tack, with too little way to wear) full and by on the tack she lies on.
    fill(task, ship);
    steerFor(crew, next.first === "wear" ? { kind: "wind", twa: lies * close } : aim);
    easeHer(task, ship, lies, dt);
  }
  return [];
}

/** Weather helm (degrees of rudder) that is too much to hold: the after sails are lifted to ease her (U5). */
export const MUCH_WEATHER_HELM = 18;
const EASED_HELM = 6; // degrees: little enough that the after sails may draw again
const MUCH_FOR = 10; // s carrying that much before the spanker is brailed up
const MIZZEN_AFTER = 30; // s more, still carrying it, before the mizzen topsail is lifted as well
const EASY_FOR = 60; // s with little helm before they are filled again, the mizzen topsail first
const LEE_HASTE = 4; // with lee helm, that many times as soon

/**
 * With her canvas forward gone, or hard pressed, she gripes up into the wind and the helm hard a-weather
 * will not hold her (out-of-irons.md, the last section): the spanker is brailed up while she carries
 * much weather helm, the mizzen topsail lifted after it if that is not enough, and both filled again
 * when the helm comes back (under-way.md, U5). `lies`: the side the wind is on.
 */
function easeHer(task: UnderWayTask, ship: ShipState, lies: Tack, dt: number): void {
  const weather = -ship.rudder * lies; // + when the helm turns her away from the wind
  task.muchFor = weather > MUCH_WEATHER_HELM ? (task.muchFor ?? 0) + dt : 0;
  // Little helm, he waits a minute before filling one of them; lee helm (she is falling off), a quarter of that.
  task.easyFor = weather < -EASED_HELM ? (task.easyFor ?? 0) + LEE_HASTE * dt : weather < EASED_HELM ? (task.easyFor ?? 0) + dt : 0;
  const spanker = ship.trim.spanker, mizzen = ship.trim.mizzen;
  if (task.muchFor >= MUCH_FOR && spanker.mode !== "luff") { spanker.mode = "luff"; task.muchFor = 0; }
  else if (task.muchFor >= MIZZEN_AFTER && spanker.mode === "luff" && mizzen.mode !== "luff") { mizzen.mode = "luff"; task.muchFor = 0; }
  if (task.easyFor >= EASY_FOR) {
    if (mizzen.mode === "luff") mizzen.mode = "auto";
    else if (spanker.mode === "luff") spanker.mode = "auto";
    task.easyFor = 0;
  }
}

/** What he will do first, and the tack it puts her on: the reply to the order says it (present/text.ts). */
export interface UnderWayPlan {
  /** "box off": in irons, or nearly; "wear": on the other tack, filled first if need be; "fill": filled and sailed on her course. */
  first: "box off" | "wear" | "fill";
  /** The tack she is boxed off onto, or ends on. */
  onto: Tack;
  /** The course he means her to lie in the end. */
  aim: HelmOrder;
}

export function planOf(task: UnderWayTask, ship: ShipState, env: Env, close: number): UnderWayPlan {
  const twa = norm180(env.wind.dir - ship.heading);
  const lies: Tack = twa >= 0 ? 1 : -1;
  const tack = tackOf(task, env), aim = aimOf(task, env, close);
  // In irons, or nearly: boxed off onto her tack if the wind is on that side or near dead ahead, else onto the side it is on.
  if (inIrons(ship, env, close)) return { first: "box off", onto: lies === tack || Math.abs(twa) < DEAD_AHEAD ? tack : lies, aim };
  if (lies !== tack) return { first: "wear", onto: tack, aim };
  return { first: "fill", onto: tack, aim };
}

/** Every yard trimmed to draw, once, as he begins to sail her. */
function fill(task: UnderWayTask, ship: ShipState): void {
  if (task.doing === "fill") return;
  task.doing = "fill";
  for (const g of ALL) ship.trim[g].mode = "auto";
}

function steerFor(crew: CrewState, order: HelmOrder): void {
  const now = crew.helm.order;
  const same = now.kind === order.kind && (now.kind === "course" ? order.kind === "course" && now.heading === order.heading : now.kind === "wind" && order.kind === "wind" && now.twa === order.twa);
  if (!same) setHelmOrder(crew.helm, order);
}
