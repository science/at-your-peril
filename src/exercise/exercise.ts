/**
 * A sea trial in progress: a course to sail (src/exercise/course.ts) or a station to keep, the
 * penalties for touching marks, and the par (the master's own time). The world steps it after
 * the ship; it works from her track and contacts, so it judges the player and the master alike.
 */
import * as Maths from "../core/maths.ts";
import { lineCrossing, type Hand } from "../core/marks.ts";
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

/**
 * The great guns at a mark (docs/design/gunnery.md, model 7; D6): Broke's cask, `target`. Her firing
 * station is `range` metres from it, on the bearing `off` degrees from where the wind blows from (as
 * the cask looks), where hove to she has it on her lee beam. Shot fired from nearer than `minRange`
 * (m) is not counted.
 */
export interface Mark { target: string; range: number; off: number; minRange: number }

/** What the judges see of our guns at the mark in a step (the world gathers it from the step's events). */
export interface GunnerySeen {
  target: string;
  /** Shot fired at the target in this step: each by its range from the gun (m). */
  fired: number[];
  /** What our shot struck of the target in this step: each by its flight, with the range it was fired from (m). */
  struck: { flight: number; part: string; range: number }[];
  /** Our shot judged close enough to be called effective in this step (the-mark-scored.md, K1), with the range it was fired from (m). */
  effective: { flight: number; range: number }[];
  /**
   * Our shot still flying, the cartridges left (null if none were issued), our guns holding a charge
   * or being loaded that are still to be fired, and those whose charge the captain has given up (the
   * powder gone, he has ceased fire, secured the guns or beaten the retreat).
   */
  inFlight: number;
  powderLeft: number | null;
  loaded: number;
  kept: number;
  /** The shot the orders allow at the mark, four rounds for every gun of one broadside (null if no powder was issued). */
  allowed?: number | null;
  /** Each shot in `fired`, by its flight's number; and the numbers of our shot still flying. */
  flights?: number[];
  flying?: number[];
}

export interface MarkProgress {
  /** The first gun has been fired at the mark: the clock runs from then. */
  started: boolean;
  startT: number | null;
  finished: boolean;
  finishT: number | null;
  penalties: number;
  /** Shot fired at the mark, and of them those fired from too near to be counted; shot that struck it from far enough, each counted once; those through the canvas, and into the cask. */
  fired: number;
  near: number;
  hits: number;
  canvas: number;
  cask: number;
  /** The flights that have struck it, and through which part. */
  struck: { flight: number; part: string }[];
  /** Rounds left in the guns at the end, given up by the captain once the powder was gone. */
  kept: number;
  /** Shot fired from far enough, close enough to be called effective: through a frigate's outline set on the mark (the-mark-scored.md, K1). */
  effective: number;
  /** The flight number of the allowance's last shot, once it is fired: no later shot is counted. */
  lastFlight?: number;
}

/**
 * The sham fight (docs/design/gunnery.md, model 7; D11): `enemy`, a ship's id, lies hove to beyond
 * the `start` line and fills and comes on as she crosses it. The ships are not to close within
 * `foul` (m), half a cable: a closer approach is a foul, and costs as a hard blow does.
 */
export interface Engage {
  enemy: string;
  start: [string, string];
  foul: number;
  /** Where she lies waiting, placed on this sea, and who she is: she is put back there each time the exercise is begun. */
  berth?: Berth;
}

/** The enemy's berth for a sham fight: where she lies hove to, her heading, her name and her captain's temperament. */
export interface Berth { x: number; y: number; heading: number; name: string; temperament: "eager" | "careful" }

/** What the judges see of the fight in a step (the world gathers it from the rulings and the guns). */
export interface EngageSeen {
  /** Between the two ships (m), and where she lies. */
  range: number;
  enemyAt: Pt;
  herBeaten: boolean;
  usBeaten: boolean;
  /** Both ships have spent their powder: none left, none in the guns, nothing in flight. */
  spent: boolean;
  /** Ruled out of action aboard us, and aboard her; and the cartridges we have used. */
  menOut: number;
  gunsOut: number;
  herMen: number;
  herGuns: number;
  powderUsed: number;
}

export interface EngageProgress {
  started: boolean;
  startT: number | null;
  finished: boolean;
  finishT: number | null;
  penalties: number;
  /** Closer approaches than the half cable, each counted once, and whether she is inside it now. */
  fouls: number;
  inside: boolean;
  /** The last that was seen of the losses on both sides and the powder used. */
  menOut: number;
  gunsOut: number;
  herMen: number;
  herGuns: number;
  powderUsed: number;
}

/**
 * The pilotage trial (the-coast.md, CS12; Decided here 16): into a berth among the rocks on a falling tide. The berth is a
 * place in the captain's orders, not a buoy: it can be named in an order out of sight, as working up's rendezvous can.
 */
export interface Pilotage {
  berth: { id: string; name: string; aliases: string[]; x: number; y: number };
  /** Brought up within this of the berth (m), she has finished. */
  within: number;
}

export interface PilotageProgress {
  started: boolean;
  startT: number | null;
  finished: boolean;
  finishT: number | null;
  penalties: number;
  /** The times she took the ground. */
  groundings: number;
  /** Brought up where she would take the ground at the coming low water. */
  dryAtLow: boolean;
}

/** What the world sees of her for the pilotage trial, each step (orders/world.ts). */
export interface PilotageSeen {
  /** Brought up to an anchor. */
  moored: boolean;
  /** She took the ground this step (a touch included). */
  grounded: boolean;
  bilged: boolean;
  /** Brought up, she would take the ground in her swinging circle at the coming low water (worked out only when moored). */
  dryAtLow: boolean;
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
  /** The edition for players has the trials in another order on its menu: the written orders give this one no number among them. */
  unnumbered?: true;
  /** The time allowed has run out (reported once). */
  expired: boolean;
  /** How it went, once she has finished (or given it up). */
  result: TaskResult | null;
}
export type Exercise =
  | ExerciseBase & { kind: "course"; course: Course; progress: CourseProgress }
  | ExerciseBase & { kind: "station"; station: Station; progress: StationProgress }
  | ExerciseBase & { kind: "board"; boarding: Boarding; progress: BoardingProgress }
  | ExerciseBase & { kind: "lead"; leading: Leading; progress: LeadingProgress }
  | ExerciseBase & { kind: "mark"; mark: Mark; progress: MarkProgress; /** The master and gunner's hits, when worked out. */ parHits: number | null }
  | ExerciseBase & { kind: "engage"; engage: Engage; progress: EngageProgress; /** The losses and powder of the master and first lieutenant's own fight, when worked out. */ parEngage: { menOut: number; powderUsed: number } | null }
  | ExerciseBase & { kind: "pilotage"; pilotage: Pilotage; progress: PilotageProgress };

export type ExerciseEvent = CourseEvent | ({ t: number } & (
  | { type: "PenaltyTaken"; object: string; seconds: number }
  | { type: "TimeExpired"; limit: number }
  | { type: "StationTaken" }
  | { type: "StationLost" }
  /** The ship has come against the quarry: gentle up to 0.5 knot, firm to 1.5, hard beyond (relative speed). */
  | { type: "Struck"; object: string; speedKn: number; how: "gentle" | "firm" | "hard" }
  /** Following the boat: the clock has started (the hands are hoisting her out). */
  | { type: "LeadBegun" }
  /** At the mark: the first gun has been fired at it, and the clock runs. */
  | { type: "FiringBegun" }
  /** The ship has run foul of her own boat while she was away. */
  | { type: "BoatFouled"; object: string; speedKn: number }
  /** The sham fight: she has closed within half a cable of the enemy. */
  | { type: "Fouled"; object: string; range: number }
  /** The exercise can no longer be performed. */
  | { type: "ExerciseFailed"; why: "boat stove" | "ruled beaten" | "powder spent" | "bilged" }
));

/** Relative speeds (knots) that part a gentle touch from a firm one, and a firm one from a hard blow (docs/references/hulk-drift-and-boarding.md). */
export const GENTLE_KN = 0.5, HARD_KN = 1.5;

/**
 * A contact with a vessel begun this step: its closing speed (kn), and whether she was meant to be close
 * (laid aboard, kept station on, our boat recalled: `meantVessels` in orders/world.ts).
 */
export interface Blow { object: string; speedKn: number; meant?: boolean }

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

/**
 * Par at the mark (the-mark-scored.md, K3): hits on the canvas or the cask, the 90th percentile of the
 * master and gunner's own way over many days and dice. One number for the trial, the same every day;
 * `test/exercise/mark-par.test.ts` fails if the master's runs have moved from it. It was 4 until shot that skips came to
 * keep its way (2027-01-01): over 392 of his runs he made 4 or more in 19 of the hundred and 5 or more in 7, and now
 * makes 5 or more in 18 and 6 or more in 8.
 */
export const MARK_PAR_HITS = 5;

export function markExercise(trial: string, title: string, mark: Mark, parSail = "topsails"): Exercise {
  return {
    trial, title, par: null, parSail, limit: null, expired: false, result: null, kind: "mark", mark, parHits: MARK_PAR_HITS,
    progress: { started: false, startT: null, finished: false, finishT: null, penalties: 0, fired: 0, near: 0, hits: 0, canvas: 0, cask: 0, struck: [], kept: 0, effective: 0 },
  };
}

export function engageExercise(trial: string, title: string, engage: Engage, parSail = "topsails"): Exercise {
  return {
    trial, title, par: null, parSail, limit: null, expired: false, result: null, kind: "engage", engage, parEngage: null,
    progress: { started: false, startT: null, finished: false, finishT: null, penalties: 0, fouls: 0, inside: false, menOut: 0, gunsOut: 0, herMen: 0, herGuns: 0, powderUsed: 0 },
  };
}

/** The pilotage trial: its clock runs from `startT`, the game's start. */
export function pilotageExercise(trial: string, title: string, pilotage: Pilotage, startT: number, parSail = "topsails"): Exercise {
  return {
    trial, title, par: null, parSail, limit: null, expired: false, result: null, kind: "pilotage", pilotage,
    progress: { started: true, startT, finished: false, finishT: null, penalties: 0, groundings: 0, dryAtLow: false },
  };
}

const far = (a: Pt, b: Pt) => Maths.hypot(a.x - b.x, a.y - b.y);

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
  if (ex.kind === "mark") return [ex.mark.target];
  if (ex.kind === "engage") return [...ex.engage.start];
  if (ex.kind === "pilotage") return [];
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
  if (ex.kind === "lead" || ex.kind === "mark" || ex.kind === "pilotage") return false; // it begins with an order, the first gun or the game, not at a line
  if (ex.kind === "engage") { const [a, b] = ex.engage.start.map((id) => pos(objects, id)) as [Pt, Pt]; return lineCrossing(a, b, p0, p1) !== 0; } // either way: she lies beyond it, wherever she is now
  if (!ex.station.start) return false;
  const [a, b] = ex.station.start.map((id) => pos(objects, id)) as [Pt, Pt];
  return crossesLineToward(a, b, pos(objects, ex.station.object), p0, p1);
}

/** One step: her track from p0 to p1, her speed through the water, and the objects she began touching. */
export function stepExercise(ex: Exercise, objects: readonly SeaObject[], p0: Pt, p1: Pt, speed: number, dt: number, t: number, touched: string[], blows: readonly Blow[] = [], boat: BoatSeen | null = null, guns: GunnerySeen | null = null, engage: EngageSeen | null = null, pilot: PilotageSeen | null = null): ExerciseEvent[] {
  const events = ex.kind === "pilotage" ? judgePilotage(ex, p1, t, pilot) : judge(ex, objects, p0, p1, speed, dt, t, touched, blows, boat, guns, engage);
  const p = ex.progress;
  for (const e of events) if (e.type === "ExerciseFailed") ex.result = unfinishedResult(ex, e.why);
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

/**
 * The pilotage trial, each step: a grounding is a penalty; bilged, the trial is lost; brought up within the berth she
 * has finished, with one more penalty if she would take the ground there at low water.
 */
function judgePilotage(ex: Exercise & { kind: "pilotage" }, at: Pt, t: number, seen: PilotageSeen | null): ExerciseEvent[] {
  const p = ex.progress, events: ExerciseEvent[] = [];
  if (!seen || p.finished || ex.result) return events;
  if (seen.grounded) {
    p.groundings++;
    p.penalties += PENALTY_PER_TOUCH;
    events.push({ t, type: "PenaltyTaken", object: "the ground", seconds: PENALTY_PER_TOUCH });
  }
  if (seen.bilged) return [...events, { t, type: "ExerciseFailed", why: "bilged" }];
  const berth = ex.pilotage.berth;
  if (!seen.moored || far(at, berth) > ex.pilotage.within) return events;
  if (seen.dryAtLow) {
    p.dryAtLow = true;
    p.penalties += PENALTY_PER_TOUCH;
    events.push({ t, type: "PenaltyTaken", object: "low water", seconds: PENALTY_PER_TOUCH });
  }
  p.finished = true;
  p.finishT = t;
  return [...events, { t, type: "Finished", elapsed: t - p.startT!, penalties: p.penalties, total: t - p.startT! + p.penalties }];
}

function judge(ex: Exercise, objects: readonly SeaObject[], p0: Pt, p1: Pt, speed: number, dt: number, t: number, touched: string[], blows: readonly Blow[], boat: BoatSeen | null, guns: GunnerySeen | null, engage: EngageSeen | null): ExerciseEvent[] {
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
  if (ex.kind === "mark") return [...events, ...judgeMark(ex.mark, ex.progress, t, guns)];
  if (ex.kind === "engage") return [...events, ...judgeEngage(ex, objects, p0, p1, t, engage)];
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

  if (ex.kind === "pilotage") return events; // judged by judgePilotage
  const s = ex.station, sp = ex.progress;
  if (sp.finished) return events;
  const o = objects.find((x) => x.id === s.object)!;
  const off = Maths.hypot(p1.x - o.x, p1.y - o.y);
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

/**
 * At the mark, one step: the clock from the first gun fired at it; each shot fired from far enough that
 * strikes the canvas or the cask, counted once; finished when every cartridge issued is fired, or the
 * rounds left in the guns are given up once the powder is gone, and the last shot fired has fallen.
 * Only the allowance counts, four rounds for every gun of one broadside: both sides' guns hold a charge,
 * and firing both would give more (the user's UAT, 2026-12-10). It ends at the fall of the allowance's last.
 */
function judgeMark(m: Mark, p: MarkProgress, t: number, guns: GunnerySeen | null): ExerciseEvent[] {
  const events: ExerciseEvent[] = [];
  if (!guns || guns.target !== m.target || p.finished) return events;
  if (!p.started && guns.fired.length > 0) {
    p.started = true;
    p.startT = t;
    events.push({ t, type: "FiringBegun" });
  }
  if (!p.started) return events;
  guns.fired.forEach((r, i) => {
    if (p.lastFlight !== undefined) return; // the allowance is fired
    p.fired++;
    if (r < m.minRange) p.near++;
    const flight = guns.flights?.[i];
    if (guns.allowed && p.fired >= guns.allowed && flight !== undefined) p.lastFlight = flight;
  });
  const counted = (flight: number) => p.lastFlight === undefined || flight <= p.lastFlight;
  p.effective += guns.effective.filter((e) => e.range >= m.minRange && counted(e.flight)).length;
  for (const s of guns.struck) {
    if (s.range < m.minRange || !counted(s.flight) || p.struck.some((x) => x.flight === s.flight && x.part === s.part)) continue;
    if (!p.struck.some((x) => x.flight === s.flight)) p.hits++;
    p.struck.push({ flight: s.flight, part: s.part });
    if (s.part === "canvas") p.canvas++;
    else if (s.part === "cask") p.cask++;
  }
  const allowanceDone = p.lastFlight !== undefined && !(guns.flying ?? []).some((f) => f <= p.lastFlight!);
  if (allowanceDone || (guns.powderLeft === 0 && guns.loaded === 0 && guns.inFlight === 0)) {
    p.finished = true;
    p.finishT = t;
    p.kept = allowanceDone ? 0 : guns.kept; // the allowance all fired, what the guns hold is the ship's own
    const elapsed = t - p.startT!;
    events.push({ t, type: "Finished", elapsed, penalties: p.penalties, total: elapsed + p.penalties });
  }
  return events;
}

/** The sham fight, one step: the start, fouls, and the end when either ship is ruled beaten or the powder is all spent. */
function judgeEngage(ex: Exercise & { kind: "engage" }, objects: readonly SeaObject[], p0: Pt, p1: Pt, t: number, seen: EngageSeen | null): ExerciseEvent[] {
  const events: ExerciseEvent[] = [], p = ex.progress, g = ex.engage;
  if (!seen || p.finished || ex.result) return events;
  if (!p.started) {
    if (!crossesExerciseStart(ex, objects, p0, p1)) return events;
    p.started = true;
    p.startT = t;
    events.push({ t, type: "StartCrossed" });
  }
  Object.assign(p, { menOut: seen.menOut, gunsOut: seen.gunsOut, herMen: seen.herMen, herGuns: seen.herGuns, powderUsed: seen.powderUsed });
  // A foul: within half a cable. Counted once until she has drawn off to half as far again.
  if (seen.range < g.foul && !p.inside) {
    p.inside = true;
    p.fouls++;
    p.penalties += PENALTY_PER_TOUCH;
    events.push({ t, type: "Fouled", object: g.enemy, range: seen.range }, { t, type: "PenaltyTaken", object: g.enemy, seconds: PENALTY_PER_TOUCH });
  } else if (seen.range > g.foul * 1.5) p.inside = false;
  if (seen.herBeaten) {
    p.finished = true;
    p.finishT = t;
    const elapsed = t - p.startT!;
    events.push({ t, type: "Finished", elapsed, penalties: p.penalties, total: elapsed + p.penalties });
  } else if (seen.usBeaten) events.push({ t, type: "ExerciseFailed", why: "ruled beaten" });
  else if (seen.spent) events.push({ t, type: "ExerciseFailed", why: "powder spent" });
  return events;
}

/** Following the boat, one step: the clock, her wake and the ship's station on it, her turns and signals, blows, and the finish. */
function judgeLead(l: Leading, p: LeadingProgress, ship: Pt, dt: number, t: number, blows: readonly Blow[], boat: BoatSeen | null): ExerciseEvent[] {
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
  // Running foul of her while she is away: on her boat rope alongside she is meant to touch, and once
  // recalled she is meant to be close, so that only a hard blow is a fouling (recalling-the-boat.md, R6).
  for (const b of blows) {
    if (b.object !== l.boat || !boat.at) continue;
    if (b.meant && b.speedKn <= HARD_KN) continue;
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
const pos = (objects: readonly (Pt & { id: string })[], id: string): Pt => {
  const o = objects.find((x) => x.id === id)!;
  return { x: o.x, y: o.y };
};

/**
 * The master's route for what is left of a course: the start line if not yet crossed, each leg, the
 * finish. `ship` is where she is: the sham fight's start line is crossed away from her, toward the
 * enemy (its ends lie on the line, so they cannot say which side that is).
 */
export function routeFor(ex: Exercise, objects: readonly SeaObject[], windDir: number, ship?: Pt): RouteLeg[] {
  /** Cross the line between `ends` to the side away from `from` (or, with toward, to its side). */
  const line = (ends: [string, string], from: Pt, toward = false, start = false): RouteLeg => {
    const a = pos(objects, ends[0]), b = pos(objects, ends[1]);
    const s = sideOf(a, b, from) || 1;
    return { kind: "line", a, b, toward: (toward ? s : -s) as -1 | 1, ...(start ? { start: true as const } : {}) };
  };
  if (ex.kind === "board") {
    const b = ex.boarding;
    return b && !ex.progress.started ? [line(b.start, pos(objects, b.buoy), true)] : [];
  }
  if (ex.kind === "lead") return []; // the boat is followed, not a course of marks
  if (ex.kind === "engage") return ex.progress.started ? [] : [line(ex.engage.start, ship ?? pos(objects, ex.engage.start[0]))]; // across the line; then she is fought, not sailed to
  if (ex.kind === "mark") return [...markApproach(ex.mark, objects, windDir, ship), markStation(ex.mark, objects, windDir)];
  if (ex.kind === "station") {
    const st = ex.station;
    const start = st.start && !ex.progress.started ? [line(st.start, pos(objects, st.object), true)] : [];
    return [...start, stationLeg(st, objects, windDir)];
  }
  // The pilotage trial's way to the berth is the master's among the shoals (orders.ts routeLegs); here, straight to it.
  if (ex.kind === "pilotage") return [{ kind: "reach", point: { x: ex.pilotage.berth.x, y: ex.pilotage.berth.y }, arrival: CABLE }];
  const c = ex.course, p = ex.progress;
  const legs: RouteLeg[] = [];
  if (!p.started) legs.push(line(c.start, waypoint(c, objects, 0), true, true));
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

/** Her firing station at the mark: hove to there, she has the cask on her lee beam at the mark's range. */
export function markStation(m: Mark, objects: readonly SeaObject[], windDir: number): RouteLeg {
  const o = pos(objects, m.target), r = ((windDir + m.off) * Math.PI) / 180;
  return { kind: "heave-to", point: { x: o.x + m.range * Maths.sin(r), y: o.y + m.range * Maths.cos(r) }, within: m.range / 6 };
}

/** How far back along her line of approach (m) the master comes onto it, and how near that line she may be to come straight down it. */
export const MARK_APPROACH = 400, MARK_ON_LINE = 120;

/**
 * The firing station serves on one tack only: hove to on the other, the mark lies on her quarter, where
 * no gun bears. So the master comes down to it on a reach with the wind on the side the station wants
 * (the trial starts on that reach): first to a point `MARK_APPROACH` back along it, unless she is
 * already on that line short of the station (the-mark-scored.md, K5).
 */
export function markApproach(m: Mark, objects: readonly SeaObject[], windDir: number, ship?: Pt): RouteLeg[] {
  const station = (markStation(m, objects, windDir) as Extract<RouteLeg, { kind: "heave-to" }>).point;
  const heading = ((windDir + (m.off < 0 ? 90 : -90)) * Math.PI) / 180; // the reach she comes down on
  const ux = Maths.sin(heading), uy = Maths.cos(heading);
  if (ship) {
    const dx = station.x - ship.x, dy = station.y - ship.y;
    const ahead = dx * ux + dy * uy, off = Math.abs(dx * uy - dy * ux);
    if (ahead > 0 && off <= MARK_ON_LINE) return [];
  }
  return [{ kind: "reach", point: { x: station.x - MARK_APPROACH * ux, y: station.y - MARK_APPROACH * uy }, arrival: MARK_ON_LINE }];
}

/** Heave to a little to windward of the station, so she drifts down onto it. */
export function stationLeg(s: Station, objects: readonly (Pt & { id: string })[], windDir: number): RouteLeg {
  const o = pos(objects, s.object);
  const r = (windDir * Math.PI) / 180;
  return { kind: "heave-to", point: { x: o.x + s.upwind * Maths.sin(r), y: o.y + s.upwind * Maths.cos(r) }, within: s.within / 3 };
}

/** The next thing to sail for, for reports: a mark and its side, a gate, or the finish. */
export function nextTarget(ex: Exercise): { object: string; side: Hand | null; what: "start" | "mark" | "gate" | "finish" | "station" | "vessel" } | null {
  if (ex.progress.finished) return null;
  if (ex.kind === "station") return { object: ex.station.object, side: null, what: "station" };
  if (ex.kind === "lead") return null; // the boat is a vessel, and is named by the reports of her
  if (ex.kind === "mark") return { object: ex.mark.target, side: null, what: "station" };
  if (ex.kind === "engage") return ex.progress.started ? null : { object: ex.engage.start[0], side: null, what: "start" };
  if (ex.kind === "board") return ex.progress.started ? { object: ex.boarding.vessel, side: null, what: "vessel" } : { object: ex.boarding.start[0], side: null, what: "start" };
  if (ex.kind === "pilotage") return null; // the berth is a place, not a mark
  const c = ex.course, p = ex.progress;
  if (!p.started) return { object: c.start[0], side: null, what: "start" };
  const leg = c.legs[p.leg];
  if (!leg) return { object: c.finish[0], side: null, what: "finish" };
  return leg.kind === "mark" ? { object: leg.mark, side: leg.side, what: "mark" } : { object: leg.ends[0], side: null, what: "gate" };
}

export { mid as midpoint };
