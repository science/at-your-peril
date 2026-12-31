/**
 * The helmsman (quartermaster at the wheel): keeps the ship on a compass course, or keeps the
 * wind at a set angle ("full and by"), or holds the helm at an angle when ordered.
 * A PID controller on heading, with the rudder shifted when she gathers sternway, and a
 * wandering error that grows with the sea and shrinks with training.
 */
import * as Maths from "../core/maths.ts";
import { BECALMED } from "../weather/beaufort.ts";
import { norm180, toDeg } from "../core/angles.ts";
import type { Rng } from "../core/rng.ts";
import type { Env } from "../sailing/step.ts";
import type { ShipState } from "../ship/types.ts";

export type HelmOrder =
  /**
   * Steer a compass course (degrees true). `ordered`: the course the captain ordered; `off` while the master steers
   * another because cut braces hold her off it (full-and-by.ts, T128), and `held` names the masts he has said do it.
   */
  | { kind: "course"; heading: number; ordered?: number; off?: true; held?: string[] }
  /**
   * Keep the true wind at this signed angle: + = wind on the starboard side (starboard tack). `full`: "full and by", as
   * close as she lies with her square sails full; with braces cut the master holds her further off (full-and-by.ts,
   * T128), and `held` names the masts whose cut braces do it.
   */
  | { kind: "wind"; twa: number; full?: true; held?: string[] }
  /** Hold the helm at a rudder angle (+ turns to starboard going ahead). */
  | { kind: "rudder"; angle: number }
  /** Keep her turning at this rate (degrees/second, + to starboard): "put the helm up" to wear. */
  | { kind: "turn"; rate: number };

export interface HelmState {
  order: HelmOrder;
  /** Integral of heading error (degree-seconds). */
  integral: number;
  /** The helmsman's current error in judging the heading (degrees), an OU process. */
  wander: number;
  /** The helm he holds (degrees of rudder, as called going ahead), eased toward what the moment calls for (the dampener); set too by a rudder or turn order, so a course given after one is eased from the helm she has. */
  held?: number;
  /** Her swing as he feels it (degrees/second): her yaw rate, smoothed over about a second. */
  swing?: number;
}

const KP = 3; // degrees of rudder per degree of heading error
const KD = 40; // degrees of rudder per degree/second of yaw rate
const KI = 0.03; // degrees of rudder per degree-second
const INTEGRAL_LIMIT = 15; // degrees of rudder the integral term may contribute
const INTEGRATE_WITHIN = 10; // only integrate when this close to the course (degrees)
const WANDER_TAU = 20; // s
const KP_TURN = 20; // degrees of rudder per degree/second of turn-rate error
const KI_TURN = 4; // degrees of rudder per degree of accumulated turn-rate error
/**
 * The helm's dampener (the user, 2026-12-11): a call for helm within this many degrees of what he holds he eases
 * toward over HELM_EASE seconds, not answering every yaw the sea gives her head; a call beyond it he answers at once.
 * ESTIMATES.
 */
export const HELM_BAND = 12;
const HELM_EASE = 2;
/**
 * He answers her swing as he feels it over about this long (s), not each instant: a boat answers her helm within a
 * step, and a helm set against each instant's swing flips from one side to the other every step.
 */
const SWING_FELT = 0.5;

export function createHelm(order: HelmOrder): HelmState {
  return { order, integral: 0, wander: 0 };
}

/** Change the helm order. The integral is reset; the helmsman's wander carries on. */
export function setHelmOrder(helm: HelmState, order: HelmOrder): void {
  helm.order = order;
  helm.integral = 0;
}

/**
 * The closest she lies to the wind (degrees): close-hauled, or nothing with the true wind under a knot, where there is
 * no wind's eye to keep out of and she is moved by her sweeps or not at all (sweeps.md).
 */
export function closestToWind(closeHauledTwa: number, env: Pick<Env, "wind">): number {
  return env.wind.speed < BECALMED ? 0 : closeHauledTwa;
}

/** The heading an order calls for, given the wind (for a rudder order: the current heading). */
export function desiredHeading(order: HelmOrder, env: Env, heading: number): number {
  switch (order.kind) {
    case "course": return order.heading;
    case "wind": return env.wind.dir - order.twa;
    case "rudder":
    case "turn": return heading;
  }
}

/** Standard deviation of the helmsman's wander (degrees). */
export function wanderSd(waveHeight: number, training: number): number {
  return (0.3 + 0.6 * waveHeight) * (1.5 - training);
}

/** Set `ship.rudderCmd` for this step. */
export function steer(helm: HelmState, ship: ShipState, env: Env, dt: number, rng: Rng): void {
  const sd = wanderSd(env.waveHeight, ship.crew.training);
  const a = Maths.exp(-dt / WANDER_TAU);
  helm.wander = helm.wander * a + sd * Math.sqrt(1 - a * a) * rng.normal();

  const r = toDeg(ship.r);
  helm.swing = helm.swing === undefined ? r : helm.swing + (r - helm.swing) * (1 - Maths.exp(-dt / SWING_FELT));
  const astern = ship.u < -0.1;
  const order = helm.order;
  if (order.kind === "rudder") {
    ship.rudderCmd = order.angle;
    helm.held = astern ? -order.angle : order.angle; // the helm he holds, as he would call it going ahead
    return;
  }
  if (order.kind === "turn") {
    const rateError = order.rate - r;
    helm.integral = Math.max(-35 / KI_TURN, Math.min(35 / KI_TURN, helm.integral + rateError * dt));
    const turnCmd = KP_TURN * rateError + KI_TURN * helm.integral;
    helm.held = turnCmd;
    ship.rudderCmd = astern ? -turnCmd : turnCmd;
    return;
  }
  const error = norm180(desiredHeading(order, env, ship.heading) - ship.heading) + helm.wander;
  if (Math.abs(error) < INTEGRATE_WITHIN) {
    helm.integral = Math.max(-INTEGRAL_LIMIT / KI, Math.min(INTEGRAL_LIMIT / KI, helm.integral + error * dt));
  }
  const cmd = ease(helm, KP * error + KI * helm.integral - KD * helm.swing, dt);
  // Going astern the rudder works the other way: shift the helm.
  ship.rudderCmd = astern ? -cmd : cmd;
}

/** The dampener: within the band of the helm he holds he eases toward the call; beyond it he takes it at once. */
export function ease(helm: HelmState, call: number, dt: number): number {
  const held = helm.held;
  helm.held = held === undefined || Math.abs(call - held) > HELM_BAND ? call : held + (call - held) * (1 - Maths.exp(-dt / HELM_EASE));
  return helm.held;
}
