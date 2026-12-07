/**
 * A sea trial in progress: a course to sail (src/exercise/course.ts) or a station to keep, the
 * penalties for touching marks, and the par (the master's own time). The world steps it after
 * the ship; it works from her track and contacts, so it judges the player and the master alike.
 */
import type { Hand } from "../core/marks.ts";
import { sideOf, type Pt } from "../core/shapes.ts";
import type { RouteLeg } from "../crew/pilot.ts";
import type { SeaObject } from "../objects/objects.ts";
import { CABLE } from "../core/units.ts";
import { createProgress, crossesLineToward, crossesStart, legRay, stepCourse, waypoint, type Course, type CourseEvent, type CourseProgress } from "./course.ts";
import { finishedResult, PENALTY_PER_TOUCH, unfinishedResult, type TaskResult } from "./result.ts";

export { PENALTY_PER_TOUCH };

/**
 * Keep station by an object: within `within` (m), with less than `maxSpeed` (m/s) through the
 * water, for `hold` seconds. With a `start` line (its two ends' ids), the clock starts as she
 * crosses it toward the object, as a course's does; without one, at once.
 */
export interface Station { object: string; within: number; hold: number; maxSpeed: number; upwind: number; start?: [string, string] }

export interface StationProgress {
  started: boolean;
  startT: number | null;
  /** Seconds she has kept station without a break. */
  heldFor: number;
  finished: boolean;
  finishT: number | null;
  penalties: number;
}

/**
 * Chase a vessel, lay her aboard and board her (docs/design/the-hoy.md). She lies moored to
 * `buoy` until the ship crosses the start line toward it; then she slips and stands away
 * `offWind` degrees off the wind (+ to the right of where it comes from) at `speed` (m/s).
 */
export interface Boarding { vessel: string; buoy: string; start: [string, string]; offWind: number; speed: number }

export interface BoardingProgress {
  started: boolean;
  startT: number | null;
  finished: boolean;
  finishT: number | null;
  penalties: number;
  /** Lashed alongside (fast), and taken by the boarders. */
  fast: boolean;
  taken: boolean;
}

/**
 * Follow the ship's boat (docs/design/the-boat-ahead.md, model 7): hoist her out, send her away,
 * follow her round a course her officer has been given, recall her and hoist her in. The clock
 * runs from the order to hoist her out until she is stowed again. `mark` is the boat the ship lies
 * by to begin; on the working-up board, hoisting her out within `within` of it begins the exercise.
 */
export interface Leading { boat: string; mark: string; within: number }

/**
 * The ship's station while the boat leads (m): `min` to `max` behind her measured along her wake,
 * and within `width` of it. The width takes in a station three points on her quarter at two
 * cables, where the signal midshipman may ask to lie so as to read her flags.
 */
export const STATION = { min: 1.5 * CABLE, max: 2.5 * CABLE, width: 1.25 * CABLE };
/** The station the captain is ordered to keep, and the master takes on his own run: two cables astern (m). */
export const LEAD_ASTERN = 2 * CABLE;
/** The boat's wake is kept as a point each time she has run this far (m). */
const WAKE_STEP = 10;

export type BoatHappening = "hoisting-out" | "manned" | "away" | "hoisting-in" | "stowed" | "stove";

/** What the judges see of the ship's boat in a step (the world gathers it: orders/boat-seen.ts). */
export interface BoatSeen {
  id: string;
  /** What has happened to her in this step. */
  happened: BoatHappening[];
  /** Where she is, while she is away from the ship and free of her boat rope; null otherwise. */
  at: Pt | null;
  /** She is under way on her course, to be followed. */
  leading: boolean;
  /** The legs of her course she has done: it rises by one as she turns. */
  leg: number;
  /** Her signals so far: when each flew, and when the ship's answer to it did. */
  signals: { serial: number; up: number; answered: number | null }[];
}

export interface LeadingProgress {
  started: boolean;
  startT: number | null;
  finished: boolean;
  finishT: number | null;
  /** Seconds added: fifteen minutes for each touch, and every second out of station while she leads. */
  penalties: number;
  /** Marks touched, and the boat run foul of. */
  touches: number;
  /** She was stove: the exercise cannot be performed. */
  lost: boolean;
  /** When she was manned alongside, when she cast off, and when the hands began to hoist her in (s). */
  outT: number | null;
  awayT: number | null;
  inT: number | null;
  /** Her wake while she leads, and how far she has run along it (m). */
  wake: Pt[];
  run: number;
  /** She has drawn the station's least distance ahead of the ship: from then there is a station to keep. */
  drawn: boolean;
  /** Seconds she has led since then, and those the ship was out of her station. */
  led: number;
  offStation: number;
  /** Whether the ship is in her station now (false when there is none to keep). */
  onStation: boolean;
  /** The legs she had done when last seen, where she turned, and how near the ship has come to each point (m). */
  leg: number;
  turns: { x: number; y: number; nearest: number }[];
  signals: { serial: number; up: number; answered: number | null }[];
  /** The times the ship ran foul of her while she was away. */
  blows: number;
}

interface ExerciseBase {
  trial: string;
  title: string;
  /** The master's time for the trial (s, penalties included), when it has been worked out. */
  par: number | null;
  /** The sail plan the master sails it under. */
  parSail: string;
  /** The time allowed (s, penalties included), or null for none. */
  limit: number | null;
  /** The time allowed has run out (reported once). */
  expired: boolean;
  /** How it went, once she has finished (or given it up). */
  result: TaskResult | null;
}
export type Exercise =
  | ExerciseBase & { kind: "course"; course: Course; progress: CourseProgress }
  | ExerciseBase & { kind: "station"; station: Station; progress: StationProgress }
  | ExerciseBase & { kind: "board"; boarding: Boarding; progress: BoardingProgress }
  | ExerciseBase & { kind: "lead"; leading: Leading; progress: LeadingProgress };

export type ExerciseEvent = CourseEvent | ({ t: number } & (
  | { type: "PenaltyTaken"; object: string; seconds: number }
  | { type: "TimeExpired"; limit: number }
  | { type: "StationTaken" }
  | { type: "StationLost" }
  /** The ship has come against the quarry: gentle up to 0.5 knot, firm to 1.5, hard beyond (relative speed). */
  | { type: "Struck"; object: string; speedKn: number; how: "gentle" | "firm" | "hard" }
  /** Following the boat: the clock has started (the hands are hoisting her out). */
  | { type: "LeadBegun" }
  /** The ship has run foul of her own boat while she was away. */
  | { type: "BoatFouled"; object: string; speedKn: number }
  /** The exercise can no longer be performed. */
  | { type: "ExerciseFailed"; why: "boat stove" }
));

/** Relative speeds (knots) that part a gentle touch from a firm one, and a firm one from a hard blow (docs/references/hulk-drift-and-boarding.md). */
export const GENTLE_KN = 0.5, HARD_KN = 1.5;

export function courseExercise(trial: string, title: string, course: Course, parSail = "plain sail"): Exercise {
  return { trial, title, par: null, parSail, limit: null, expired: false, result: null, kind: "course", course, progress: createProgress() };
}

export function stationExercise(trial: string, title: string, station: Station, parSail = "plain sail"): Exercise {
  return { trial, title, par: null, parSail, limit: null, expired: false, result: null, kind: "station", station, progress: { started: !station.start, startT: station.start ? null : 0, heldFor: 0, finished: false, finishT: null, penalties: 0 } };
}

export function boardingExercise(trial: string, title: string, boarding: Boarding, parSail = "topsails"): Exercise {
  return { trial, title, par: null, parSail, limit: null, expired: false, result: null, kind: "board", boarding, progress: { started: false, startT: null, finished: false, finishT: null, penalties: 0, fast: false, taken: false } };
}

export function leadingExercise(trial: string, title: string, leading: Leading, parSail = "plain sail"): Exercise {
  return {
    trial, title, par: null, parSail, limit: null, expired: false, result: null, kind: "lead", leading,
    progress: {
      started: false, startT: null, finished: false, finishT: null, penalties: 0, touches: 0, lost: false, outT: null, awayT: null, inT: null,
      wake: [], run: 0, drawn: false, led: 0, offStation: 0, onStation: false, leg: 0, turns: [], signals: [], blows: 0,
    },
  };
}

const far = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Whether a ship at `ship` is in her station astern of the boat at `boat`, whose wake is `wake`
 * (oldest first). The ship is placed against the wake by the point of it nearest her; she is in
 * station when that point lies between the station's least and greatest distance behind the boat,
 * measured along the wake, and she is within the station's width of it. So the station follows the
 * boat round a turn: a ship that turns where the boat turned stays in it, and one that cuts the
 * corner leaves it.
 */
export function inStation(wake: readonly Pt[], boat: Pt, ship: Pt): boolean {
  let behind = 0, ahead = boat, nearest = far(ship, boat), nearestBehind = 0;
  for (let i = wake.length - 1; i >= 0 && behind <= STATION.max + STATION.width; i--) {
    behind += far(ahead, wake[i]!);
    ahead = wake[i]!;
    const d = far(ship, ahead);
    if (d < nearest) { nearest = d; nearestBehind = behind; }
  }
  return nearest <= STATION.width && nearestBehind >= STATION.min && nearestBehind <= STATION.max;
}

/** The objects a trial is about: touching any of them costs a penalty. The quarry is judged by how hard she is struck instead. */
export function exerciseObjects(ex: Exercise): string[] {
  if (ex.kind === "station") return [ex.station.object, ...(ex.station.start ?? [])];
  if (ex.kind === "board") return [ex.boarding.buoy, ...ex.boarding.start];
  if (ex.kind === "lead") return [ex.leading.mark];
  const c = ex.course;
  return [...c.start, ...c.finish, ...c.legs.flatMap((l) => (l.kind === "mark" ? [l.mark] : l.ends))];
}

/** Whether her track p0 → p1 crosses the exercise's start line the right way (never, for one without a line). */
export function crossesExerciseStart(ex: Exercise, objects: readonly SeaObject[], p0: Pt, p1: Pt): boolean {
  if (ex.kind === "course") return crossesStart(ex.course, objects, p0, p1);
  if (ex.kind === "board") {
    const [a, b] = ex.boarding.start.map((id) => pos(objects, id)) as [Pt, Pt];
    return crossesLineToward(a, b, pos(objects, ex.boarding.buoy), p0, p1);
  }
  if (ex.kind === "lead") return false; // it begins with an order, not at a line
  if (!ex.station.start) return false;
  const [a, b] = ex.station.start.map((id) => pos(objects, id)) as [Pt, Pt];
  return crossesLineToward(a, b, pos(objects, ex.station.object), p0, p1);
}

/** One step: her track from p0 to p1, her speed through the water, and the objects she began touching. */
export function stepExercise(ex: Exercise, objects: readonly SeaObject[], p0: Pt, p1: Pt, speed: number, dt: number, t: number, touched: string[], blows: readonly { object: string; speedKn: number }[] = [], boat: BoatSeen | null = null): ExerciseEvent[] {
  const events = judge(ex, objects, p0, p1, speed, dt, t, touched, blows, boat);
  const p = ex.progress;
  if (events.some((e) => e.type === "ExerciseFailed")) ex.result = unfinishedResult(ex, "boat stove");
  // The time allowed, penalties included: a warning once when it runs out; a finish is marked inside or outside it.
  for (const e of events) {
    if (e.type !== "Finished") continue;
    e.withinLimit = ex.limit === null || e.total <= ex.limit;
    ex.result = finishedResult(ex);
  }
  if (ex.limit !== null && p.started && !p.finished && !ex.expired && t - p.startT! + p.penalties > ex.limit) {
    ex.expired = true;
    events.push({ t, type: "TimeExpired", limit: ex.limit });
  }
  return events;
}

function judge(ex: Exercise, objects: readonly SeaObject[], p0: Pt, p1: Pt, speed: number, dt: number, t: number, touched: string[], blows: readonly { object: string; speedKn: number }[], boat: BoatSeen | null): ExerciseEvent[] {
  const events: ExerciseEvent[] = [];
  const p = ex.progress;
  if (p.started && !p.finished && !(ex.kind === "lead" && ex.progress.lost)) {
    const marks = exerciseObjects(ex);
    for (const id of touched) {
      if (!marks.includes(id)) continue;
      p.penalties += PENALTY_PER_TOUCH;
      if (ex.kind === "lead") ex.progress.touches++;
      events.push({ t, type: "PenaltyTaken", object: id, seconds: PENALTY_PER_TOUCH });
    }
  }
  if (ex.kind === "course") return [...events, ...stepCourse(ex.course, objects, ex.progress, p0, p1, t)];
  if (ex.kind === "lead") return [...events, ...judgeLead(ex.leading, ex.progress, p1, dt, t, blows, boat)];
  if (ex.kind === "board") {
    const bp = ex.progress;
    // Coming against the quarry: a hard blow costs as a buoy touched does.
    for (const b of blows) {
      if (b.object !== ex.boarding.vessel || !bp.started || bp.finished) continue;
      const how = b.speedKn <= GENTLE_KN ? "gentle" : b.speedKn <= HARD_KN ? "firm" : "hard";
      events.push({ t, type: "Struck", object: b.object, speedKn: b.speedKn, how });
      if (how === "hard") {
        bp.penalties += PENALTY_PER_TOUCH;
        events.push({ t, type: "PenaltyTaken", object: b.object, seconds: PENALTY_PER_TOUCH });
      }
    }
    // Taken by the boarders (orders/grapnels.ts): finished, timed from the start line.
    if (bp.started && bp.taken && !bp.finished) {
      bp.finished = true;
      bp.finishT = t;
      const elapsed = t - bp.startT!;
      events.push({ t, type: "Finished", elapsed, penalties: bp.penalties, total: elapsed + bp.penalties });
    }
    if (!bp.started && crossesExerciseStart(ex, objects, p0, p1)) {
      bp.started = true;
      bp.startT = t;
      events.push({ t, type: "StartCrossed" });
    }
    return events;
  }

  const s = ex.station, sp = ex.progress;
  if (sp.finished) return events;
  const o = objects.find((x) => x.id === s.object)!;
  const off = Math.hypot(p1.x - o.x, p1.y - o.y);
  if (!sp.started) {
    if (!crossesExerciseStart(ex, objects, p0, p1)) return events;
    sp.started = true;
    sp.startT = t;
    events.push({ t, type: "StartCrossed" });
  }
  const keeping = off <= s.within && Math.abs(speed) < s.maxSpeed;
  if (keeping) {
    if (sp.heldFor === 0) events.push({ t, type: "StationTaken" });
    sp.heldFor += dt;
    if (sp.heldFor >= s.hold) {
      sp.finished = true;
      sp.finishT = t;
      const elapsed = t - s.hold - sp.startT!; // the time it took her to take up her station
      events.push({ t, type: "Finished", elapsed, penalties: sp.penalties, total: elapsed + sp.penalties });
    }
  } else if (sp.heldFor > 0) {
    sp.heldFor = 0;
    events.push({ t, type: "StationLost" });
  }
  return events;
}

/** Following the boat, one step: the clock, her wake and the ship's station on it, her turns and signals, blows, and the finish. */
function judgeLead(l: Leading, p: LeadingProgress, ship: Pt, dt: number, t: number, blows: readonly { object: string; speedKn: number }[], boat: BoatSeen | null): ExerciseEvent[] {
  const events: ExerciseEvent[] = [];
  if (!boat || boat.id !== l.boat || p.finished || p.lost) return events;
  const did = (h: BoatHappening) => boat.happened.includes(h);
  if (!p.started) {
    if (!did("hoisting-out")) return events;
    p.started = true;
    p.startT = t;
    events.push({ t, type: "LeadBegun" });
  }
  if (did("stove")) {
    p.lost = true;
    p.onStation = false;
    return [...events, { t, type: "ExerciseFailed", why: "boat stove" }];
  }
  if (did("manned") && p.outT === null) p.outT = t;
  if (did("away") && p.awayT === null) p.awayT = t;
  if (did("hoisting-in") && p.inT === null) p.inT = t;
  if (boat.signals.length) p.signals = boat.signals.map((s) => ({ ...s }));
  // Running foul of her while she is away: on her boat rope alongside she is meant to touch.
  for (const b of blows) {
    if (b.object !== l.boat || !boat.at) continue;
    p.blows++;
    p.touches++;
    p.penalties += PENALTY_PER_TOUCH;
    events.push({ t, type: "BoatFouled", object: b.object, speedKn: b.speedKn }, { t, type: "PenaltyTaken", object: b.object, seconds: PENALTY_PER_TOUCH });
  }
  p.onStation = false;
  if (boat.at && boat.leading) {
    const last = p.wake[p.wake.length - 1];
    if (!last) p.wake.push({ ...boat.at });
    else if (far(last, boat.at) >= WAKE_STEP) {
      p.run += far(last, boat.at);
      p.wake.push({ ...boat.at });
    }
    if (boat.leg > p.leg) p.turns.push({ ...boat.at, nearest: far(ship, boat.at) });
    // There is a station to keep once she has drawn its least distance ahead of the ship.
    if (!p.drawn && far(ship, boat.at) >= STATION.min) p.drawn = true;
    if (p.drawn) {
      p.led += dt;
      p.onStation = inStation(p.wake, boat.at, ship);
      if (!p.onStation) {
        p.offStation += dt;
        p.penalties += dt;
      }
    }
  }
  if (boat.at) p.leg = boat.leg;
  for (const turn of p.turns) turn.nearest = Math.min(turn.nearest, far(ship, turn));
  if (did("stowed")) {
    p.finished = true;
    p.finishT = t;
    const elapsed = t - p.startT!;
    events.push({ t, type: "Finished", elapsed, penalties: p.penalties, total: elapsed + p.penalties });
  }
  return events;
}

const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const pos = (objects: readonly SeaObject[], id: string): Pt => {
  const o = objects.find((x) => x.id === id)!;
  return { x: o.x, y: o.y };
};

/** The master's route for what is left of a course: the start line if not yet crossed, each leg, the finish. */
export function routeFor(ex: Exercise, objects: readonly SeaObject[], windDir: number): RouteLeg[] {
  /** Cross the line between `ends` to the side away from `from` (or, with toward, to its side). */
  const line = (ends: [string, string], from: Pt, toward = false): RouteLeg => {
    const a = pos(objects, ends[0]), b = pos(objects, ends[1]);
    const s = sideOf(a, b, from) || 1;
    return { kind: "line", a, b, toward: (toward ? s : -s) as -1 | 1 };
  };
  if (ex.kind === "board") {
    const b = ex.boarding;
    return b && !ex.progress.started ? [line(b.start, pos(objects, b.buoy), true)] : [];
  }
  if (ex.kind === "lead") return []; // the boat is followed, not a course of marks
  if (ex.kind === "station") {
    const st = ex.station;
    const start = st.start && !ex.progress.started ? [line(st.start, pos(objects, st.object), true)] : [];
    return [...start, stationLeg(st, objects, windDir)];
  }
  const c = ex.course, p = ex.progress;
  const legs: RouteLeg[] = [];
  if (!p.started) legs.push(line(c.start, waypoint(c, objects, 0), true));
  for (let i = p.leg; i < c.legs.length; i++) {
    const leg = c.legs[i]!;
    if (leg.kind === "mark") {
      legs.push({ kind: "round", mark: pos(objects, leg.mark), side: leg.side, ray: legRay(c, objects, i), clearance: c.clearance, net: i === p.leg ? p.net : 0 });
    }
    else legs.push(line(leg.ends, waypoint(c, objects, i - 1)));
  }
  legs.push(line(c.finish, waypoint(c, objects, c.legs.length - 1)));
  return legs;
}

/** Heave to a little to windward of the station, so she drifts down onto it. */
export function stationLeg(s: Station, objects: readonly SeaObject[], windDir: number): RouteLeg {
  const o = pos(objects, s.object);
  const r = (windDir * Math.PI) / 180;
  return { kind: "heave-to", point: { x: o.x + s.upwind * Math.sin(r), y: o.y + s.upwind * Math.cos(r) }, within: s.within / 3 };
}

/** The next thing to sail for, for reports: a mark and its side, a gate, or the finish. */
export function nextTarget(ex: Exercise): { object: string; side: Hand | null; what: "start" | "mark" | "gate" | "finish" | "station" | "vessel" } | null {
  if (ex.progress.finished) return null;
  if (ex.kind === "station") return { object: ex.station.object, side: null, what: "station" };
  if (ex.kind === "lead") return null; // the boat is a vessel, and is named by the reports of her
  if (ex.kind === "board") return ex.progress.started ? { object: ex.boarding.vessel, side: null, what: "vessel" } : { object: ex.boarding.start[0], side: null, what: "start" };
  const c = ex.course, p = ex.progress;
  if (!p.started) return { object: c.start[0], side: null, what: "start" };
  const leg = c.legs[p.leg];
  if (!leg) return { object: c.finish[0], side: null, what: "finish" };
  return leg.kind === "mark" ? { object: leg.mark, side: leg.side, what: "mark" } : { object: leg.ends[0], side: null, what: "gate" };
}

export { mid as midpoint };
