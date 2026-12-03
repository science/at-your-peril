/**
 * The sailing master: turns the captain's intent into the crew's work. Keeps the helm, the
 * sail-handling queue and any manoeuvre in hand, and can work a ship to windward on its own.
 *
 * Beating to a mark: sail full and by; tack when the mark can be fetched on the other tack
 * (the lay line, using the made-good angle from the ship's polar), or when she has stood too
 * far across the wind from the mark (a lane either side of the wind's line through it). Once
 * the mark can be fetched on the present tack, steer for it.
 */
import { norm180, toDeg } from "../core/angles.ts";
import type { Rng } from "../core/rng.ts";
import { NAUTICAL_MILE, CABLE } from "../core/units.ts";
import type { Env } from "../sailing/step.ts";
import type { ShipClass, ShipState } from "../ship/types.ts";
import type { CrewEvent, ManoeuvreKind } from "./events.ts";
import { createHelm, setHelmOrder, steer, type HelmOrder, type HelmState } from "./helmsman.ts";
import { startHeaveTo, startTack, startWear, stepManoeuvre, type ManoeuvreState } from "./manoeuvres.ts";
import { createSailHandling, orderSailPlan, stepSailHandling, type SailHandling } from "./sail-handling.ts";

/** What the master knows of his ship's sailing to windward (from her polar). */
export interface Weatherliness {
  /** Best true-wind angle to steer close-hauled (degrees). */
  closeHauledTwa: number;
  /** The angle she actually makes good close-hauled, counting leeway (degrees). */
  madeGoodTwa: number;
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
  task: BeatTask | null;
  weatherliness: Weatherliness;
}

export function createCrew(weatherliness: Weatherliness, order: HelmOrder): CrewState {
  return { helm: createHelm(order), sails: createSailHandling(), manoeuvre: null, task: null, weatherliness };
}

/** Steer as ordered (cancels any manoeuvre or task). */
export function orderHelm(crew: CrewState, order: HelmOrder): void {
  crew.manoeuvre = null;
  crew.task = null;
  setHelmOrder(crew.helm, order);
}

export function makeSail(crew: CrewState, ship: ShipState, cls: ShipClass, preset: string, windKn: number): void {
  orderSailPlan(crew.sails, ship, cls, preset, windKn);
}

export function orderManoeuvre(crew: CrewState, ship: ShipState, env: Env, kind: ManoeuvreKind): void {
  const close = crew.weatherliness.closeHauledTwa;
  crew.manoeuvre = kind === "tack" ? startTack(ship, env, close)
    : kind === "wear" ? startWear(ship, env, close)
    : startHeaveTo(ship, env, close);
}

export function beatTo(crew: CrewState, mark: { x: number; y: number }, opts: { arrival?: number; lane?: number } = {}): void {
  crew.task = { kind: "beat", mark, arrival: opts.arrival ?? 2 * CABLE, lane: opts.lane ?? NAUTICAL_MILE };
}

/** One step of the crew's work, before the ship is stepped. */
export function stepCrew(crew: CrewState, ship: ShipState, env: Env, dt: number, rng: Rng): CrewEvent[] {
  const events: CrewEvent[] = stepSailHandling(crew.sails, ship, dt);
  if (crew.manoeuvre) {
    events.push(...stepManoeuvre(crew.manoeuvre, ship, crew.helm, env, dt));
    if (crew.manoeuvre.done && crew.manoeuvre.kind !== "heave-to") crew.manoeuvre = null;
  }
  if (crew.task && !crew.manoeuvre) events.push(...stepBeat(crew, crew.task, ship, env));
  steer(crew.helm, ship, env, dt, rng);
  return events;
}

function stepBeat(crew: CrewState, task: BeatTask, ship: ShipState, env: Env): CrewEvent[] {
  const dx = task.mark.x - ship.x, dy = task.mark.y - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < task.arrival) {
    crew.task = null;
    setHelmOrder(crew.helm, { kind: "course", heading: ship.heading });
    return [{ type: "MarkReached" }];
  }
  const { closeHauledTwa, madeGoodTwa } = crew.weatherliness;
  const bearing = toDeg(Math.atan2(dx, dy));
  const markTwa = norm180(env.wind.dir - bearing); // + = mark lies on the starboard-tack side
  const side = norm180(env.wind.dir - ship.heading) >= 0 ? 1 : -1;
  const fetchOn = Math.abs(markTwa) >= madeGoodTwa ? Math.sign(markTwa) : 0;

  if (fetchOn === side) {
    // She can fetch it on this tack (the mark is at least her made-good angle off the wind).
    keep(crew, { kind: "course", heading: bearing });
    return [];
  }
  const standingAway = markTwa * side < 0;
  const outOfLane = standingAway && dist * Math.sin(Math.abs(markTwa) * Math.PI / 180) > task.lane;
  if (fetchOn === -side || outOfLane) {
    crew.manoeuvre = startTack(ship, env, closeHauledTwa);
    return [];
  }
  keep(crew, { kind: "wind", twa: side * closeHauledTwa });
  return [];
}

/** Change the helm order only if it differs (so the helmsman's integral is not reset each step). */
function keep(crew: CrewState, order: HelmOrder): void {
  const o = crew.helm.order;
  const same = o.kind === order.kind && (
    (o.kind === "wind" && order.kind === "wind" && o.twa === order.twa) ||
    (o.kind === "course" && order.kind === "course" && Math.abs(norm180(o.heading - order.heading)) < 2));
  if (!same) setHelmOrder(crew.helm, order);
}
