/**
 * A trial's result: whether it was accomplished, why not, and its grade. A trial is accomplished
 * when she finishes inside the time allowed with every mark rounded. The grade compares her time
 * (penalties included) with par, the master's own time, in the Port Admiral's words.
 */
import type { Exercise } from "./exercise.ts";

/** Seconds added for each touch of a buoy or boat. */
export const PENALTY_PER_TOUCH = 15 * 60;

export type Grade = "highly creditable" | "creditable" | "satisfactory";
export const GRADES: readonly Grade[] = ["satisfactory", "creditable", "highly creditable"];
/** Why a trial was not accomplished. */
export type NotDone = "outside the time" | "mark missed" | "abandoned" | "day ended";

/** Creditable is within this much of par. */
export const CREDITABLE = 1.15;

export interface TaskResult {
  trial: string;
  title: string;
  accomplished: boolean;
  grade: Grade | null;
  reason: NotDone | null;
  /** Seconds from the start to the finish, and with penalties added; null if she never finished. */
  elapsed: number | null;
  penalties: number;
  total: number | null;
  touches: number;
  par: number | null;
  limit: number | null;
  splits: { leg: number; elapsed: number }[];
  /** The mark still to round when she crossed the finish too soon. */
  missed?: string;
}

/** The grade for a finish, or null when it is outside the time allowed. */
export function gradeFor(total: number, touches: number, par: number | null, limit: number | null): Grade | null {
  if (limit !== null && total > limit) return null;
  if (par === null) return "satisfactory";
  if (total <= par && touches === 0) return "highly creditable";
  if (total <= par * CREDITABLE) return "creditable";
  return "satisfactory";
}

/** The better of two grades (null is worst). */
export function betterGrade(a: Grade | null, b: Grade | null): Grade | null {
  return (a === null ? -1 : GRADES.indexOf(a)) >= (b === null ? -1 : GRADES.indexOf(b)) ? a : b;
}

function base(ex: Exercise): Omit<TaskResult, "accomplished" | "grade" | "reason" | "elapsed" | "total"> {
  const p = ex.progress;
  return {
    trial: ex.trial, title: ex.title, penalties: p.penalties, touches: Math.round(p.penalties / PENALTY_PER_TOUCH),
    par: ex.par, limit: ex.limit, splits: ex.kind === "course" ? ex.progress.splits.map((s) => ({ ...s })) : [],
  };
}

/** The result of a trial she has finished. */
export function finishedResult(ex: Exercise): TaskResult {
  const p = ex.progress;
  if (!p.finished || p.finishT === null || p.startT === null) throw new Error(`${ex.title} is not finished`);
  const b = base(ex);
  const elapsed = ex.kind === "station" ? p.finishT - ex.station.hold - p.startT : p.finishT - p.startT;
  const total = elapsed + p.penalties;
  const grade = gradeFor(total, b.touches, ex.par, ex.limit);
  return { ...b, accomplished: grade !== null, grade, reason: grade === null ? "outside the time" : null, elapsed, total };
}

/** The result of a trial given up, or cut short by the end of the day. */
export function unfinishedResult(ex: Exercise, why: "abandoned" | "day ended"): TaskResult {
  const missed = ex.kind === "course" ? ex.progress.missed : undefined;
  return {
    ...base(ex), accomplished: false, grade: null, reason: missed ? "mark missed" : why, elapsed: null, total: null,
    ...(missed ? { missed } : {}),
  };
}

/** The best accomplished result among these: the better grade, then the shorter time; null if none. */
export function bestResult(results: readonly TaskResult[]): TaskResult | null {
  let best: TaskResult | null = null;
  for (const r of results) {
    if (!r.accomplished) continue;
    if (!best || (r.grade !== best.grade ? betterGrade(r.grade, best.grade) === r.grade : r.total! < best.total!)) best = r;
  }
  return best;
}
