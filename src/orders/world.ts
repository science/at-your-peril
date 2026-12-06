/**
 * The world for milestone 1: one ship, her crew, the wind and the sea, one seeded RNG and the
 * clock. `stepWorld` advances it by one fixed step and returns what happened.
 *
 * Event detectors (after each step) and order completion live here; issuing orders lives in
 * orders.ts.
 */
import { slip, stepMotion } from "../objects/motion.ts";
import { holdLashed, stepGrapple, type GrappleState } from "./grapnels.ts";
import { sideToLay, targetOf } from "./orders.ts";
import { norm180, norm360, POINT } from "../core/angles.ts";
import type { LatLon } from "../core/geo.ts";
import { Rng } from "../core/rng.ts";
import { KNOT, NAUTICAL_MILE, knots, toKnots } from "../core/units.ts";
import { apparentWind } from "../sailing/apparent.ts";
import { rigCheck } from "../sailing/rig-loads.ts";
import { canvasCheck } from "../sailing/canvas.ts";
import { bestBrace, trimToWind } from "../sailing/trim.ts";
import { stepShip, type Env, type Telemetry } from "../sailing/step.ts";
import { NO_CURRENT, type Current } from "../sea/effects.ts";
import { createShip } from "../ship/ship.ts";
import type { SeaObject } from "../objects/objects.ts";
import { createContactState, detectContacts, separate, type ContactState } from "../contact/contact.ts";
import { stepExercise, type Boarding, type Exercise, type ExerciseEvent } from "../exercise/exercise.ts";
import { noteFinish, stepBoard, type Board } from "../exercise/board.ts";
import { TRIM_GROUPS, type ShipClass, type ShipState } from "../ship/types.ts";
import { beaufortForce, probableWaveHeight } from "../weather/beaufort.ts";
import { createSea, stepSea, type SeaState } from "../weather/sea-state.ts";
import { createWind, currentWind, stepWind, type WindState } from "../weather/wind.ts";
import type { CrewEvent } from "../crew/events.ts";
import { createCrew, stepCrew, type CrewState, type Weatherliness } from "../crew/master.ts";
import type { GameEvent, Order, OrderSpec } from "./types.ts";
// orders.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import { issueSteps } from "./orders.ts";
import { createOfficers, stepOfficers, type Officers } from "./officers.ts";
import { closestApproaches } from "./reckoning.ts";

export type { GameEvent, Order } from "./types.ts";

export const DT = 0.5; // s, the fixed simulation step

/**
 * Where the world's (0, 0) lies when a scenario does not say: 50°00′N 4°20′W, open water in the
 * Channel some 20 miles south of Plymouth Sound.
 */
export const DEFAULT_ORIGIN: LatLon = { lat: 50, lon: -(4 + 20 / 60) };

export interface World {
  t: number;
  /** The latitude and longitude of the world's (0, 0); positions are metres from here. */
  origin: LatLon;
  /** Buoys, mark boats and other things in the sea that are not ships. */
  objects: SeaObject[];
  /** What the ship's hull is touching now. */
  contacts: ContactState;
  /** The sea trial being sailed, if any. */
  exercise: Exercise | null;
  /** Working up: every trial as a station on one sea, and the day's results (exercise/board.ts). */
  board?: Board;
  /** Grappling and boarding a vessel alongside (orders/grapnels.ts). */
  grapple?: GrappleState | null;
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
  /** The rest of a sequence of orders ("wear, then steer south"), issued when order `after` is done. */
  queue: { after: number; specs: OrderSpec[] } | null;
  nextOrderId: number;
  /** Last telemetry, for presentation. */
  tel: Telemetry | null;
  watch: Watch;
  /** The officers who notice how she is sailing, and speak up (officers.ts). */
  officers: Officers;
  /** Square sails clewed up by "spill the sails" on a run, for "fill the sails" to set again (deck.ts). */
  spilled?: string[];
}

/** What the officer of the watch last reported, so changes can be noticed. */
interface Watch {
  windDir: number;
  windForce: number;
  /** Sections reported overpressed, until eased for a while. */
  overpressed: Record<string, boolean>;
  /** Seconds each reported section has been eased below the re-arm stress. */
  easedFor: Record<string, number>;
  abackFor: number;
  steadyFor: number;
  /** Metres run through the water, by the log, since the helm order in force was given. */
  run: number;
  /** Objects he has cried out about at close quarters, until she is clear of them. */
  closeQuarters: Record<string, true>;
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
  /** Where on the globe the world's (0, 0) lies; DEFAULT_ORIGIN if not given. */
  origin?: LatLon;
  objects?: SeaObject[];
}

/**
 * A deep, independent copy of the world, to run ahead (the visualizer's prediction ghost). The
 * ship class is shared, since nothing changes it; the RNG continues the same stream.
 */
export function cloneWorld(world: World): World {
  const { cls, rng, ...rest } = world;
  return { ...structuredClone(rest), cls, rng: rng.clone() };
}

export function createWorld(setup: WorldSetup): World {
  const ship = createShip(setup.cls, { name: setup.name, preset: setup.preset, heading: setup.heading, speed: knots(setup.speedKn) });
  const wind = createWind({ dirFrom: setup.wind.from, speed: knots(setup.wind.kn) });
  trimToWind(ship, setup.cls, apparentWind(ship, currentWind(wind), NO_CURRENT).awa);
  const world: World = {
    t: 0,
    origin: { ...(setup.origin ?? DEFAULT_ORIGIN) },
    objects: structuredClone(setup.objects ?? []),
    contacts: createContactState(),
    exercise: null,
    cls: setup.cls,
    ship,
    crew: createCrew(setup.weatherliness, { kind: "course", heading: setup.heading }),
    wind,
    sea: createSea(setup.waveHeight ?? probableWaveHeight(setup.wind.kn)),
    current: NO_CURRENT,
    rng: new Rng(setup.seed),
    order: null,
    sailOrder: null,
    queue: null,
    nextOrderId: 1,
    tel: null,
    watch: {
      windDir: setup.wind.from, windForce: beaufortForce(setup.wind.kn),
      overpressed: {}, easedFor: {}, abackFor: 0, steadyFor: 0, run: 0, closeQuarters: {},
    },
    officers: null as unknown as Officers,
  };
  world.officers = createOfficers(world);
  return world;
}

export function envOf(world: World): Env {
  return { wind: currentWind(world.wind), waveHeight: world.sea.waveHeight, current: world.current };
}

export function stepWorld(world: World): GameEvent[] {
  stepWind(world.wind, world.t, DT, world.rng);
  stepSea(world.sea, toKnots(world.wind.meanSpeed), DT);
  const env = envOf(world);
  // Laying her aboard: the master watches the vessel as she goes.
  const task = world.crew.task;
  if (task?.kind === "alongside") {
    const o = world.objects.find((x) => x.id === task.vessel);
    if (o && o.motion?.state !== "lashed") {
      task.target = targetOf(o);
      // Her side, if the captain named none: chosen again while the frigate is still far off her (she may have slipped since).
      const spec = world.order?.spec;
      if (spec?.kind === "lay-aboard" && !spec.side && Math.hypot(o.x - world.ship.x, o.y - world.ship.y) > 400) task.side = sideToLay(o, env.wind.dir);
    }
    else { // lashed alongside, or lost: his work is done, and her sails are filled again
      world.crew.task = null;
      for (const g of TRIM_GROUPS) world.ship.trim[g].mode = "auto";
    }
  }
  const crewEvents = stepCrew(world.crew, world.ship, env, DT, world.rng);
  const prev = { x: world.ship.x, y: world.ship.y, heading: world.ship.heading };
  const tel = stepShip(world.ship, world.cls, env, DT, world.rng);
  world.tel = tel;
  world.t += DT;
  const t = world.t;
  for (const o of world.objects) if (o.motion) stepMotion(o, DT, world.current, world.wind.meanDir);
  holdLashed(world);

  const events: GameEvent[] = crewEvents.map((e) => fromCrew(t, e));
  if (world.objects.length) events.push(...contactEvents(world, prev));
  const started = events.filter((e) => e.type === "ContactStarted");
  const touched = started.map((e) => String(e.data!.object));
  // A vessel pressed by the hull gives way: she is pushed clear, never through.
  for (const o of world.objects) if (o.motion && o.motion.state !== "lashed" && world.contacts.touching[o.id]) separate(world.cls.hull, world.ship, o);
  events.push(...stepGrapple(world));
  const now = { x: world.ship.x, y: world.ship.y };
  // may begin a trial whose start line she crosses now, or end the day at the rendezvous
  if (world.board && stepBoard(world, prev, now, touched)) {
    events.push({ t, type: "DayEnded", significance: 3, data: { how: world.board.ended!.how, letters: world.board.letters.length } });
  }
  if (world.exercise) {
    // How hard a blow is: the closing speed straight into her side, not the hulls sliding past each other.
    const blows = started.map((e) => ({ object: String(e.data!.object), speedKn: Number(e.data!.closingKn ?? e.data!.speedKn) }));
    const judged = stepExercise(world.exercise, world.objects, prev, now, world.ship.u, DT, t, touched, blows);
    for (const e of judged) events.push(fromExercise(e));
    if (world.exercise.kind === "board" && judged.some((e) => e.type === "StartCrossed")) events.push(slipQuarry(world, world.exercise.boarding));
    if (judged.some((e) => e.type === "Finished")) noteFinish(world);
  }
  // Canvas before spars: a sail that splits eases its spar from the next step.
  for (const sail of canvasCheck(world.ship, tel.canvas, DT, world.rng)) {
    events.push({ t, type: "SailSplit", significance: 3, data: { sail } });
  }
  for (const lost of rigCheck(world.ship, world.cls, tel.sectionStress, DT, world.rng)) {
    events.push({ t, type: "SparCarriedAway", significance: 3, data: { section: lost.section, sections: lost.sections, sails: lost.sails } });
  }
  events.push(...watchFor(world, tel));
  events.push(...updateOrders(world, crewEvents, tel));
  events.push(...stepOfficers(world, events, tel, DT));
  return events;
}

/** The ship has crossed the start: the quarry slips her buoy and stands away on her course. */
function slipQuarry(world: World, b: Boarding): GameEvent {
  const o = world.objects.find((x) => x.id === b.vessel)!;
  const course = norm360(world.wind.meanDir + b.offWind);
  slip(o, course, b.speed, b.offWind);
  return { t: world.t, type: "QuarrySlipped", significance: 2, data: { object: o.id, name: o.name, course } };
}

function contactEvents(world: World, prev: { x: number; y: number; heading: number }): GameEvent[] {
  const { ship, cls, t } = world;
  const now = { x: ship.x, y: ship.y, heading: ship.heading };
  const r = detectContacts(world.contacts, cls.hull, prev, now, DT, world.objects);
  return [
    ...r.started.map((c): GameEvent => ({ t, type: "ContactStarted", significance: 2, data: { object: c.object, part: c.part, side: c.side, speedKn: c.speedKn, closingKn: c.closingKn, x: c.at.x, y: c.at.y } })),
    ...r.ended.map((id): GameEvent => ({ t, type: "ContactEnded", significance: 0, data: { object: id } })),
  ];
}

const EXERCISE_SIGNIFICANCE: Record<ExerciseEvent["type"], GameEvent["significance"]> = {
  StartCrossed: 1, MarkRounded: 2, GatePassed: 2, WrongSide: 3, FinishEarly: 2, Finished: 3,
  PenaltyTaken: 1, StationTaken: 1, StationLost: 2, TimeExpired: 3, Struck: 2,
};

function fromExercise(e: ExerciseEvent): GameEvent {
  const { type, t, ...data } = e;
  return { t, type, significance: EXERCISE_SIGNIFICANCE[type], data };
}

const CREW_SIGNIFICANCE: Record<CrewEvent["type"], GameEvent["significance"]> = {
  SailHandled: 0, SailPlanSet: 1, ManoeuvrePhase: 0, ManoeuvreCompleted: 1, MissedStays: 2, MarkReached: 1, Alongside: 2, RouteLegDone: 0, RouteDone: 1,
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
    events.push({ t, type: "WindShift", significance: Math.abs(shift) >= 2 * POINT ? 2 : 1, data: { from: w.windDir, to: windDir, veered: shift > 0, forward: Math.abs(norm180(windDir - world.ship.heading)) < Math.abs(norm180(w.windDir - world.ship.heading)) } });
    w.windDir = windDir;
  }
  const force = beaufortForce(toKnots(world.wind.meanSpeed));
  if (force !== w.windForce) {
    events.push({ t, type: force > w.windForce ? "WindRising" : "WindFalling", significance: 2, data: { from: w.windForce, force } });
    w.windForce = force;
  }
  // In stays the strain aback is momentary and expected: nobody reports it (spars can still go).
  const m = world.crew.manoeuvre;
  const inStays = m !== null && !m.done;
  const complaining: string[] = [];
  for (const [section, stress] of Object.entries(tel.sectionStress)) {
    if (stress > 1 && !w.overpressed[section] && !inStays) {
      w.overpressed[section] = true;
      complaining.push(section);
    }
    w.easedFor[section] = stress < OVERPRESSED_REARM ? (w.easedFor[section] ?? 0) + DT : 0;
    if (w.easedFor[section]! >= OVERPRESSED_REARM_AFTER) w.overpressed[section] = false;
  }
  if (complaining.length) {
    complaining.sort((a, b) => tel.sectionStress[b]! - tel.sectionStress[a]!);
    events.push({ t, type: "Overpressed", significance: 2, data: { sections: complaining, stress: tel.sectionStress[complaining[0]!] } });
  }
  const manoeuvring = world.crew.manoeuvre !== null;
  // A sail set aback or shivering on purpose (by the captain, or the master laying her aboard) is no surprise.
  const onPurpose = Object.values(world.ship.trim).some((tr) => tr.mode !== "auto");
  w.abackFor = !manoeuvring && !onPurpose && tel.drawingDrive < 0 && !bracingRound(world, tel.awa) ? w.abackFor + DT : 0;
  if (w.abackFor === TAKEN_ABACK_AFTER) events.push({ t, type: "TakenAback", significance: 3 });
  if (world.objects.length && Math.round(t / DT) % CLOSE_QUARTERS_EVERY === 0) events.push(...closeQuarters(world));
  return events;
}

/**
 * At close quarters the officer of the watch cries out, whatever anyone has said before: a buoy or
 * boat her course will touch, under a minute off by dead reckoning. The safety floor no officer's
 * character may remove (docs/design/first-lieutenant.md). Once for each object, until she is clear.
 */
function closeQuarters(world: World): GameEvent[] {
  const w = world.watch, t = world.t, events: GameEvent[] = [];
  // The vessel the master is laying her aboard, or that is grappled, is no danger to cry out about: she is meant to be close.
  const meant = new Set([world.crew.task?.kind === "alongside" ? world.crew.task.vessel : "", world.grapple?.target ?? ""]);
  const touching = closestApproaches(world, CLOSE_QUARTERS * 2).filter((a) => a.touches && !meant.has(a.object));
  for (const a of touching) {
    if (a.inSeconds > CLOSE_QUARTERS || w.closeQuarters[a.object]) continue;
    w.closeQuarters[a.object] = true;
    events.push({ t, type: "CloseQuarters", significance: 3, data: { object: a.object, inSeconds: a.inSeconds } });
  }
  for (const id of Object.keys(w.closeQuarters)) if (!touching.some((a) => a.object === id)) delete w.closeQuarters[id];
  return events;
}

/** The crew is still bracing the yards round to a new wind: aback, but on purpose and briefly. */
function bracingRound(world: World, awa: number): boolean {
  return SQUARE_GROUPS.some((g) => {
    const t = world.ship.trim[g];
    return t.mode === "auto" && Math.abs(t.brace - bestBrace(world.cls.rig, "square", awa)) > BRACING_TOLERANCE;
  });
}

const SQUARE_GROUPS = ["fore", "main", "mizzen"] as const;
/**
 * Reports of things going as ordered: sail set, a manoeuvre done, a mark rounded or a gate passed
 * under the master's pilotage, the start crossed, the station taken. Normal auto-pause lets these
 * pass; aggressive auto-pause stops for them as for anything else.
 */
const ROUTINE_EVENTS = new Set(["SailPlanSet", "ManoeuvreCompleted", "MarkRounded", "GatePassed", "StartCrossed", "StationTaken", "SailShifted"]);
/**
 * Orders that end in a settled state the ship simply keeps: sail set, a course steadied on, a tack
 * or wear done, hove to. Orders with an objective (a mark, a distance, the course) end in a decision,
 * so their completion is never routine.
 */
const ROUTINE_ORDERS = new Set(["make-sail", "handle-sail", "tack", "wear", "heave-to", "full-and-by", "steer"]);

/** Whether an event only reports that things went as ordered (for normal auto-pause). */
export function isRoutine(e: GameEvent): boolean {
  if (ROUTINE_EVENTS.has(e.type)) return true;
  if (e.type !== "OrderCompleted") return false;
  return ROUTINE_ORDERS.has(e.data?.kind as string) && e.data?.distanceNm === undefined;
}

const BRACING_TOLERANCE = 15; // degrees of yard still to swing
const TAKEN_ABACK_AFTER = 5; // s of negative drive outside a manoeuvre
const OVERPRESSED_REARM = 0.8; // report a section overpressed again only after it eases this far
const OVERPRESSED_REARM_AFTER = 120; // s eased before it can be reported again
const STEADY_FOR = 20; // s on course before a course order counts as done
const CLOSE_QUARTERS = 45; // s: her course touches something this soon (midships passing it)
const CLOSE_QUARTERS_EVERY = 4; // steps: he looks every 2 s

function updateOrders(world: World, crewEvents: CrewEvent[], tel: Telemetry): GameEvent[] {
  const events: GameEvent[] = [];
  const t = world.t;
  let released = false;
  const complete = (o: Order) => {
    o.status = "completed";
    const data: Record<string, unknown> = { orderId: o.id, kind: o.spec.kind };
    if (o.spec.kind === "steer" && o.spec.distanceNm !== undefined) data.distanceNm = o.spec.distanceNm;
    if (o.spec.kind === "handle-sail") { data.work = o.spec.work; data.name = o.spec.name; data.sails = o.spec.sails; }
    // In a sequence, the next order follows at once: a step, not a call for orders.
    if (world.queue?.after === o.id) {
      released = true;
      events.push({ t, type: "OrderStepDone", significance: 0, data: { ...data, next: world.queue.specs[0]!.kind, then: world.queue.specs[0] } });
    } else events.push({ t, type: "OrderCompleted", significance: 2, data });
  };
  const next = () => {
    if (!released || !world.queue) return events;
    const specs = world.queue.specs;
    world.queue = null;
    issueSteps(world, specs);
    return events;
  };
  const sail = world.sailOrder;
  // A standing order ("all she can carry") is never done: the master goes on shifting sail under it.
  if (sail && (sail.spec.kind === "make-sail" || sail.spec.kind === "handle-sail") && crewEvents.some((e) => e.type === "SailPlanSet")) {
    complete(sail);
    world.sailOrder = null;
  }
  const o = world.order;
  if (!o) return next();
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
    case "sail-course":
    case "round":
    case "make-for":
    case "bring-to":
      done = crewEvents.some((e) => e.type === "RouteDone");
      break;
    case "lay-aboard":
      done = crewEvents.some((e) => e.type === "Alongside");
      break;
    case "steer":
      if (spec.distanceNm !== undefined) {
        world.watch.run += Math.max(0, tel.speedKn) * KNOT * DT;
        done = world.watch.run >= spec.distanceNm * NAUTICAL_MILE;
        break;
      }
    // falls through: a plain course order is done once she is steady on it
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
    case "carry-sail":
    case "handle-sail":
      break;
  }
  if (done) {
    complete(o);
    world.order = null;
  }
  return next();
}
