/**
 * The world for milestone 1: one ship, her crew, the wind and the sea, one seeded RNG and the
 * clock. `stepWorld` advances it by one fixed step and returns what happened.
 *
 * Event detectors (after each step) and order completion live here; issuing orders lives in
 * orders.ts.
 */
import { norm180, POINT } from "../core/angles.ts";
import { Rng } from "../core/rng.ts";
import { knots, toKnots } from "../core/units.ts";
import { apparentWind } from "../sailing/apparent.ts";
import { rigCheck } from "../sailing/rig-loads.ts";
import { trimToWind } from "../sailing/trim.ts";
import { stepShip, type Env, type Telemetry } from "../sailing/step.ts";
import { NO_CURRENT, type Current } from "../sea/effects.ts";
import { createShip } from "../ship/ship.ts";
import type { ShipClass, ShipState } from "../ship/types.ts";
import { beaufortForce, probableWaveHeight } from "../weather/beaufort.ts";
import { createSea, stepSea, type SeaState } from "../weather/sea-state.ts";
import { createWind, currentWind, stepWind, type WindState } from "../weather/wind.ts";
import type { CrewEvent } from "../crew/events.ts";
import { createCrew, stepCrew, type CrewState, type Weatherliness } from "../crew/master.ts";
import type { GameEvent, Order } from "./types.ts";

export type { GameEvent, Order } from "./types.ts";

export const DT = 0.5; // s, the fixed simulation step

export interface World {
  t: number;
  cls: ShipClass;
  ship: ShipState;
  crew: CrewState;
  wind: WindState;
  sea: SeaState;
  current: Current;
  rng: Rng;
  /** The helm/manoeuvre order in force, and the sail order in force. */
  order: Order | null;
  sailOrder: Order | null;
  nextOrderId: number;
  /** Last telemetry, for presentation. */
  tel: Telemetry | null;
  watch: Watch;
}

/** What the officer of the watch last reported, so changes can be noticed. */
interface Watch {
  windDir: number;
  windForce: number;
  overpressed: Record<string, boolean>;
  abackFor: number;
  steadyFor: number;
}

export interface WorldSetup {
  cls: ShipClass;
  name: string;
  preset: string;
  heading: number;
  speedKn: number;
  wind: { from: number; kn: number };
  seed: number;
  /** Sea height (m); defaults to the fully developed sea for the wind. */
  waveHeight?: number;
  /** How close she lies; estimated from her polar if not given. */
  weatherliness: Weatherliness;
}

export function createWorld(setup: WorldSetup): World {
  const ship = createShip(setup.cls, { name: setup.name, preset: setup.preset, heading: setup.heading, speed: knots(setup.speedKn) });
  const wind = createWind({ dirFrom: setup.wind.from, speed: knots(setup.wind.kn) });
  trimToWind(ship, setup.cls, apparentWind(ship, currentWind(wind), NO_CURRENT).awa);
  return {
    t: 0,
    cls: setup.cls,
    ship,
    crew: createCrew(setup.weatherliness, { kind: "course", heading: setup.heading }),
    wind,
    sea: createSea(setup.waveHeight ?? probableWaveHeight(setup.wind.kn)),
    current: NO_CURRENT,
    rng: new Rng(setup.seed),
    order: null,
    sailOrder: null,
    nextOrderId: 1,
    tel: null,
    watch: {
      windDir: setup.wind.from, windForce: beaufortForce(setup.wind.kn),
      overpressed: {}, abackFor: 0, steadyFor: 0,
    },
  };
}

export function envOf(world: World): Env {
  return { wind: currentWind(world.wind), waveHeight: world.sea.waveHeight, current: world.current };
}

export function stepWorld(world: World): GameEvent[] {
  stepWind(world.wind, world.t, DT, world.rng);
  stepSea(world.sea, toKnots(world.wind.meanSpeed), DT);
  const env = envOf(world);
  const crewEvents = stepCrew(world.crew, world.ship, env, DT, world.rng);
  const tel = stepShip(world.ship, world.cls, env, DT, world.rng);
  world.tel = tel;
  world.t += DT;
  const t = world.t;

  const events: GameEvent[] = crewEvents.map((e) => fromCrew(t, e));
  for (const lost of rigCheck(world.ship, world.cls, tel.sectionStress, DT, world.rng)) {
    events.push({ t, type: "SparCarriedAway", significance: 3, data: { section: lost.section, sections: lost.sections, sails: lost.sails } });
  }
  events.push(...watchFor(world, tel));
  events.push(...updateOrders(world, crewEvents, tel));
  return events;
}

const CREW_SIGNIFICANCE: Record<CrewEvent["type"], GameEvent["significance"]> = {
  SailHandled: 0, SailPlanSet: 1, ManoeuvrePhase: 0, ManoeuvreCompleted: 1, MissedStays: 2, MarkReached: 1,
};

function fromCrew(t: number, e: CrewEvent): GameEvent {
  const { type, ...data } = e;
  return { t, type, significance: CREW_SIGNIFICANCE[type], data };
}

/** The officer of the watch: changes in wind, strain aloft, sails aback. */
function watchFor(world: World, tel: Telemetry): GameEvent[] {
  const t = world.t, w = world.watch, events: GameEvent[] = [];
  const windDir = world.wind.meanDir + world.wind.veer; // ignoring gusts' flicker
  const shift = norm180(windDir - w.windDir);
  if (Math.abs(shift) >= POINT) {
    events.push({ t, type: "WindShift", significance: Math.abs(shift) >= 2 * POINT ? 2 : 1, data: { from: w.windDir, to: windDir, veered: shift > 0 } });
    w.windDir = windDir;
  }
  const force = beaufortForce(toKnots(world.wind.meanSpeed));
  if (force !== w.windForce) {
    events.push({ t, type: force > w.windForce ? "WindRising" : "WindFalling", significance: 2, data: { from: w.windForce, force } });
    w.windForce = force;
  }
  for (const [section, stress] of Object.entries(tel.sectionStress)) {
    if (stress > 1 && !w.overpressed[section]) {
      w.overpressed[section] = true;
      events.push({ t, type: "Overpressed", significance: 2, data: { section, stress } });
    } else if (stress < OVERPRESSED_REARM) w.overpressed[section] = false;
  }
  const manoeuvring = world.crew.manoeuvre !== null;
  w.abackFor = !manoeuvring && tel.drive < 0 ? w.abackFor + DT : 0;
  if (w.abackFor === TAKEN_ABACK_AFTER) events.push({ t, type: "TakenAback", significance: 3 });
  return events;
}

const TAKEN_ABACK_AFTER = 5; // s of negative drive outside a manoeuvre
const OVERPRESSED_REARM = 0.8; // report a section overpressed again only after it eases this far
const STEADY_FOR = 20; // s on course before a course order counts as done

function updateOrders(world: World, crewEvents: CrewEvent[], tel: Telemetry): GameEvent[] {
  const events: GameEvent[] = [];
  const t = world.t;
  const complete = (o: Order) => {
    o.status = "completed";
    events.push({ t, type: "OrderCompleted", significance: 2, data: { orderId: o.id, kind: o.spec.kind } });
  };
  const sail = world.sailOrder;
  if (sail && crewEvents.some((e) => e.type === "SailPlanSet")) {
    complete(sail);
    world.sailOrder = null;
  }
  const o = world.order;
  if (!o) return events;
  const spec = o.spec;
  let done = false;
  switch (spec.kind) {
    case "tack":
    case "wear":
    case "heave-to":
      done = crewEvents.some((e) => e.type === "ManoeuvreCompleted");
      break;
    case "beat-to":
      done = crewEvents.some((e) => e.type === "MarkReached");
      break;
    case "steer":
    case "full-and-by": {
      const helm = world.crew.helm.order;
      const error = helm.kind === "course" ? norm180(helm.heading - world.ship.heading)
        : helm.kind === "wind" ? norm180(tel.twa - helm.twa) : 99;
      const steady = Math.abs(error) < 4 && Math.abs(tel.yawRateDegS) < 0.3;
      world.watch.steadyFor = steady ? world.watch.steadyFor + DT : 0;
      done = world.watch.steadyFor >= STEADY_FOR;
      break;
    }
    case "make-sail":
      break;
  }
  if (done) {
    complete(o);
    world.order = null;
  }
  return events;
}
