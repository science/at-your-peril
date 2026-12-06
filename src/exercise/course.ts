/**
 * A sea-trials course: a start line, legs that each end at a mark (left to larboard or
 * starboard) or a gate (a pair of buoys to pass between), and a finish line. Progress is judged
 * from her track alone (midships), step by step, so it works the same however she is sailed.
 * The geometry of rounding is in src/core/marks.ts.
 */
import { lineCrossing, rayCrossing, roundingRay, type Hand } from "../core/marks.ts";
import { sideOf, type Pt } from "../core/shapes.ts";
import type { SeaObject } from "../objects/objects.ts";

export type Leg =
  | { kind: "mark"; mark: string; side: Hand }
  | { kind: "gate"; ends: [string, string] };

export interface Course {
  /** Object ids at each end of the start and finish lines. */
  start: [string, string];
  legs: Leg[];
  finish: [string, string];
  /** How far off the marks the master rounds them (m). */
  clearance: number;
}

export interface CourseProgress {
  started: boolean;
  startT: number | null;
  /** The leg being sailed: legs.length once every mark and gate is done. */
  leg: number;
  /** Rounding-ray crossings for the current mark: rounded at +1. */
  net: number;
  /** Elapsed time (s) at the end of each leg. */
  splits: { leg: number; elapsed: number }[];
  finished: boolean;
  finishT: number | null;
  /** Seconds added for touching marks. */
  penalties: number;
  /** The mark that was still to round when she last crossed the finish too soon. */
  missed?: string;
}

export type CourseEvent = { t: number } & (
  | { type: "StartCrossed" }
  | { type: "MarkRounded"; mark: string; leg: number; elapsed: number }
  | { type: "WrongSide"; mark: string; side: Hand }
  | { type: "GatePassed"; ends: [string, string]; leg: number; elapsed: number }
  | { type: "Finished"; elapsed: number; penalties: number; total: number; /** Set by the trial: finished inside the time allowed. */ withinLimit?: boolean }
  | { type: "FinishEarly"; next: string }
);

export function createProgress(): CourseProgress {
  return { started: false, startT: null, leg: 0, net: 0, splits: [], finished: false, finishT: null, penalties: 0 };
}

function at(objects: readonly SeaObject[], id: string): Pt {
  const o = objects.find((x) => x.id === id);
  if (!o) throw new Error(`the course names "${id}", which is not in the sea`);
  return { x: o.x, y: o.y };
}

const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/** Where leg i ends: a mark, or a gate's middle; −1 is the start line and legs.length the finish line. */
export function waypoint(course: Course, objects: readonly SeaObject[], i: number): Pt {
  if (i < 0) return mid(at(objects, course.start[0]), at(objects, course.start[1]));
  if (i >= course.legs.length) return mid(at(objects, course.finish[0]), at(objects, course.finish[1]));
  const leg = course.legs[i]!;
  return leg.kind === "mark" ? at(objects, leg.mark) : mid(at(objects, leg.ends[0]), at(objects, leg.ends[1]));
}

/** The rounding ray's bearing for mark leg i. */
export function legRay(course: Course, objects: readonly SeaObject[], i: number): number {
  const leg = course.legs[i];
  if (leg?.kind !== "mark") throw new Error(`leg ${i} is not a mark`);
  return roundingRay(at(objects, leg.mark), waypoint(course, objects, i - 1), waypoint(course, objects, i + 1), leg.side);
}

/** The side of a line (a→b) she must cross to, given a point on the side she comes from. */
const awayFrom = (a: Pt, b: Pt, from: Pt) => -sideOf(a, b, from) as -1 | 1;

/** Whether her track p0 → p1 crosses the line a→b toward the side `toward` lies on. */
export function crossesLineToward(a: Pt, b: Pt, toward: Pt, p0: Pt, p1: Pt): boolean {
  return lineCrossing(a, b, p0, p1) === -awayFrom(a, b, toward);
}

/** Whether her track p0 → p1 crosses the start line the right way, toward the first leg. */
export function crossesStart(course: Course, objects: readonly SeaObject[], p0: Pt, p1: Pt): boolean {
  return crossesLineToward(at(objects, course.start[0]), at(objects, course.start[1]), waypoint(course, objects, 0), p0, p1);
}

/** One step of her track, p0 → p1, at time t. Updates `p` and returns what happened. */
export function stepCourse(course: Course, objects: readonly SeaObject[], p: CourseProgress, p0: Pt, p1: Pt, t: number): CourseEvent[] {
  if (p.finished) return [];
  const [s0, s1] = [at(objects, course.start[0]), at(objects, course.start[1])];
  if (!p.started) {
    if (crossesStart(course, objects, p0, p1)) {
      p.started = true;
      p.startT = t;
      return [{ t, type: "StartCrossed" }];
    }
    return [];
  }
  const events: CourseEvent[] = [];
  const elapsed = t - p.startT!;
  const leg = course.legs[p.leg];
  if (leg?.kind === "mark") {
    const c = rayCrossing(at(objects, leg.mark), legRay(course, objects, p.leg), leg.side, p0, p1);
    if (c === -1) events.push({ t, type: "WrongSide", mark: leg.mark, side: leg.side });
    p.net += c;
    if (p.net >= 1) {
      events.push({ t, type: "MarkRounded", mark: leg.mark, leg: p.leg, elapsed });
      p.splits.push({ leg: p.leg, elapsed });
      p.leg++;
      delete p.missed;
      p.net = 0;
    }
  } else if (leg?.kind === "gate") {
    const [g0, g1] = [at(objects, leg.ends[0]), at(objects, leg.ends[1])];
    if (lineCrossing(g0, g1, p0, p1) === awayFrom(g0, g1, waypoint(course, objects, p.leg - 1))) {
      events.push({ t, type: "GatePassed", ends: leg.ends, leg: p.leg, elapsed });
      p.splits.push({ leg: p.leg, elapsed });
      p.leg++;
      delete p.missed;
    }
  }
  const [f0, f1] = [at(objects, course.finish[0]), at(objects, course.finish[1])];
  if (lineCrossing(f0, f1, p0, p1) === awayFrom(f0, f1, waypoint(course, objects, course.legs.length - 1))) {
    if (p.leg >= course.legs.length) {
      p.finished = true;
      p.finishT = t;
      events.push({ t, type: "Finished", elapsed, penalties: p.penalties, total: elapsed + p.penalties });
    } else {
      const next = course.legs[p.leg]!;
      p.missed = next.kind === "mark" ? next.mark : next.ends[0];
      events.push({ t, type: "FinishEarly", next: p.missed });
    }
  }
  return events;
}
