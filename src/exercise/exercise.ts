/**
 * A sea trial in progress: a course to sail (src/exercise/course.ts) or a station to keep, the
 * penalties for touching marks, and the par (the master's own time). The world steps it after
 * the ship; it works from her track and contacts, so it judges the player and the master alike.
 */
import type { Hand } from "../core/marks.ts";
import { sideOf, type Pt } from "../core/shapes.ts";
import type { RouteLeg } from "../crew/pilot.ts";
import type { SeaObject } from "../objects/objects.ts";
import { createProgress, crossesLineToward, crossesStart, legRay, stepCourse, waypoint, type Course, type CourseEvent, type CourseProgress } from "./course.ts";
import { finishedResult, PENALTY_PER_TOUCH, type TaskResult } from "./result.ts";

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
  | ExerciseBase & { kind: "station"; station: Station; progress: StationProgress };

export type ExerciseEvent = CourseEvent | ({ t: number } & (
  | { type: "PenaltyTaken"; object: string; seconds: number }
  | { type: "TimeExpired"; limit: number }
  | { type: "StationTaken" }
  | { type: "StationLost" }
));

export function courseExercise(trial: string, title: string, course: Course, parSail = "plain sail"): Exercise {
  return { trial, title, par: null, parSail, limit: null, expired: false, result: null, kind: "course", course, progress: createProgress() };
}

export function stationExercise(trial: string, title: string, station: Station, parSail = "plain sail"): Exercise {
  return { trial, title, par: null, parSail, limit: null, expired: false, result: null, kind: "station", station, progress: { started: !station.start, startT: station.start ? null : 0, heldFor: 0, finished: false, finishT: null, penalties: 0 } };
}

/** The objects a trial is about: touching any of them costs a penalty. */
export function exerciseObjects(ex: Exercise): string[] {
  if (ex.kind === "station") return [ex.station.object, ...(ex.station.start ?? [])];
  const c = ex.course;
  return [...c.start, ...c.finish, ...c.legs.flatMap((l) => (l.kind === "mark" ? [l.mark] : l.ends))];
}

/** Whether her track p0 → p1 crosses the exercise's start line the right way (never, for one without a line). */
export function crossesExerciseStart(ex: Exercise, objects: readonly SeaObject[], p0: Pt, p1: Pt): boolean {
  if (ex.kind === "course") return crossesStart(ex.course, objects, p0, p1);
  if (!ex.station.start) return false;
  const [a, b] = ex.station.start.map((id) => pos(objects, id)) as [Pt, Pt];
  return crossesLineToward(a, b, pos(objects, ex.station.object), p0, p1);
}

/** One step: her track from p0 to p1, her speed through the water, and the objects she began touching. */
export function stepExercise(ex: Exercise, objects: readonly SeaObject[], p0: Pt, p1: Pt, speed: number, dt: number, t: number, touched: string[]): ExerciseEvent[] {
  const events = judge(ex, objects, p0, p1, speed, dt, t, touched);
  const p = ex.progress;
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

function judge(ex: Exercise, objects: readonly SeaObject[], p0: Pt, p1: Pt, speed: number, dt: number, t: number, touched: string[]): ExerciseEvent[] {
  const events: ExerciseEvent[] = [];
  const p = ex.progress;
  if (p.started && !p.finished) {
    const marks = exerciseObjects(ex);
    for (const id of touched) {
      if (!marks.includes(id)) continue;
      p.penalties += PENALTY_PER_TOUCH;
      events.push({ t, type: "PenaltyTaken", object: id, seconds: PENALTY_PER_TOUCH });
    }
  }
  if (ex.kind === "course") return [...events, ...stepCourse(ex.course, objects, ex.progress, p0, p1, t)];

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
export function nextTarget(ex: Exercise): { object: string; side: Hand | null; what: "start" | "mark" | "gate" | "finish" | "station" } | null {
  if (ex.progress.finished) return null;
  if (ex.kind === "station") return { object: ex.station.object, side: null, what: "station" };
  const c = ex.course, p = ex.progress;
  if (!p.started) return { object: c.start[0], side: null, what: "start" };
  const leg = c.legs[p.leg];
  if (!leg) return { object: c.finish[0], side: null, what: "finish" };
  return leg.kind === "mark" ? { object: leg.mark, side: leg.side, what: "mark" } : { object: leg.ends[0], side: null, what: "gate" };
}

export { mid as midpoint };
