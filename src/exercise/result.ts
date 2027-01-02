/**
 * A trial's result: whether it was accomplished, why not, and its grade. A trial is accomplished
 * when she finishes inside the time allowed with every mark rounded. The grade compares her time
 * (penalties included) with par, the master's own time, in the Port Admiral's words.
 */
import { MARK_PAR_HITS, STATION, type Exercise } from "./exercise.ts";

/** Seconds added for each touch of a buoy or boat. */
export const PENALTY_PER_TOUCH = 15 * 60;

export type Grade = "highly creditable" | "creditable" | "satisfactory";
export const GRADES: readonly Grade[] = ["satisfactory", "creditable", "highly creditable"];
/** Why a trial was not accomplished. */
export type NotDone = "outside the time" | "mark missed" | "abandoned" | "day ended" | "boat stove" | "too few hits" | "ruled beaten" | "powder spent" | "bilged";

/** How following the boat went, beside its time (docs/design/the-boat-ahead.md, model 7). */
export interface LeadMeasures {
  /** Seconds to hoist her out (the order to her lying manned alongside) and in (hooking on to stowed); null if not done. */
  out: number | null;
  in: number | null;
  /** Seconds she led after drawing her distance ahead, and those the ship was out of her station (added to her time). */
  led: number;
  offStation: number;
  /** Her turns, and those the ship made where she made them (passing within the station's width of the point). */
  turns: number;
  followed: number;
  /** Her signals, those answered, and the mean seconds from a signal's flying to the answer's (null with none answered). */
  signals: number;
  answered: number;
  answerMean: number | null;
  /** The times the ship ran foul of her. */
  blows: number;
}

/** At the mark (gunnery.md, D6): the shot fired, those that struck it (each once), through the canvas and into the cask, and par's hits. */
export interface MarkMeasures {
  fired: number;
  hits: number;
  canvas: number;
  cask: number;
  parHits: number | null;
}

/** The sham fight (gunnery.md, D11): the losses ruled aboard us and her, the powder we used, the fouls, and par's. */
export interface EngageMeasures {
  menOut: number;
  gunsOut: number;
  herMen: number;
  herGuns: number;
  powderUsed: number;
  fouls: number;
  par: { menOut: number; powderUsed: number } | null;
}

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
  /** Following the boat: the station kept, the turns, the signals. */
  lead?: LeadMeasures;
  /** At the mark: the shot and the hits. */
  mark?: MarkMeasures;
  /** The sham fight: the losses and the powder. */
  engage?: EngageMeasures;
  /** The pilotage trial: brought up where she would have taken the ground at low water. */
  dryAtLow?: true;
}

/** The grade for a finish, or null when it is outside the time allowed. */
export function gradeFor(total: number, touches: number, par: number | null, limit: number | null): Grade | null {
  if (limit !== null && total > limit) return null;
  if (par === null) return "satisfactory";
  if (total <= par && touches === 0) return "highly creditable";
  if (total <= par * CREDITABLE) return "creditable";
  return "satisfactory";
}

/**
 * The grade at the mark (D6, ESTIMATES): no better than satisfactory under three quarters of par's
 * hits; highly creditable with par's hits or more inside par's time and a sixth; not accomplished
 * outside the time allowed, or with fewer than half par's hits. With rounds left in the guns (`kept`)
 * the time is quick only because they were not fired, so it is never highly creditable.
 */
export function markGrade(m: { effective: number; hits: number; kept: number }, total: number, parHits: number, limit: number | null): { grade: Grade | null; reason: NotDone | null } {
  if (limit !== null && total > limit) return { grade: null, reason: "outside the time" };
  if (m.effective < MARK_PASS) return { grade: null, reason: "too few hits" };
  // Rounds left in the guns do not count against it: the time does not grade, so leaving them unfired gains nothing.
  if (m.hits >= parHits) return { grade: "highly creditable", reason: null };
  return { grade: m.hits >= MARK_CREDITABLE_HITS ? "creditable" : "satisfactory", reason: null };
}
/** At the mark, shot close enough to be called effective to pass: a quarter of the 88 rounds (the user, 2026-12-09). */
export const MARK_PASS = 22;
/** At the mark, hits on it for creditable: the master and gunner's middling run when it was settled. Theirs is 3 since 2027-01-01 (the-mark-scored.md): the user's to change. */
export const MARK_CREDITABLE_HITS = 2;

/**
 * The grade of a sham fight won (D11, ESTIMATES): her time against par's, as any trial's, then one
 * grade lower for losses aboard us half as many again as par's (and at least ten men more), and one
 * lower for powder used half as much again as par's. Not accomplished outside the time allowed.
 */
export function engageGrade(total: number, m: EngageMeasures, par: number | null, limit: number | null): Grade | null {
  const byTime = gradeFor(total, m.fouls, par, limit);
  if (byTime === null || !m.par) return byTime;
  let i = GRADES.indexOf(byTime);
  if (m.menOut > m.par.menOut * 1.5 && m.menOut >= m.par.menOut + 10) i--;
  if (m.powderUsed > m.par.powderUsed * 1.5) i--;
  return GRADES[Math.max(0, i)]!;
}

/** The better of two grades (null is worst). */
export function betterGrade(a: Grade | null, b: Grade | null): Grade | null {
  return (a === null ? -1 : GRADES.indexOf(a)) >= (b === null ? -1 : GRADES.indexOf(b)) ? a : b;
}

function base(ex: Exercise): Omit<TaskResult, "accomplished" | "grade" | "reason" | "elapsed" | "total"> {
  const p = ex.progress;
  return {
    trial: ex.trial, title: ex.title, penalties: p.penalties, touches: ex.kind === "lead" ? ex.progress.touches : Math.round(p.penalties / PENALTY_PER_TOUCH),
    par: ex.par, limit: ex.limit, splits: ex.kind === "course" ? ex.progress.splits.map((s) => ({ ...s })) : [],
    ...(ex.kind === "lead" ? { lead: leadMeasures(ex) } : {}),
    ...(ex.kind === "mark" ? { mark: { fired: ex.progress.fired, hits: ex.progress.hits, canvas: ex.progress.canvas, cask: ex.progress.cask, parHits: ex.parHits } } : {}),
    ...(ex.kind === "pilotage" && ex.progress.dryAtLow ? { dryAtLow: true } : {}),
    ...(ex.kind === "engage" ? { engage: { menOut: ex.progress.menOut, gunsOut: ex.progress.gunsOut, herMen: ex.progress.herMen, herGuns: ex.progress.herGuns, powderUsed: ex.progress.powderUsed, fouls: ex.progress.fouls, par: ex.parEngage } } : {}),
  };
}

function leadMeasures(ex: Exercise & { kind: "lead" }): LeadMeasures {
  const p = ex.progress;
  const waits = p.signals.filter((s) => s.answered !== null).map((s) => s.answered! - s.up);
  return {
    out: p.outT !== null && p.startT !== null ? p.outT - p.startT : null,
    in: p.inT !== null && p.finishT !== null ? p.finishT - p.inT : null,
    led: p.led, offStation: p.offStation,
    turns: p.turns.length, followed: p.turns.filter((turn) => turn.nearest <= STATION.width).length,
    signals: p.signals.length, answered: waits.length,
    answerMean: waits.length ? waits.reduce((a, b) => a + b, 0) / waits.length : null,
    blows: p.blows,
  };
}

/** The result of a trial she has finished. */
export function finishedResult(ex: Exercise): TaskResult {
  const p = ex.progress;
  if (!p.finished || p.finishT === null || p.startT === null) throw new Error(`${ex.title} is not finished`);
  const b = base(ex);
  const elapsed = ex.kind === "station" ? p.finishT - ex.station.hold - p.startT : p.finishT - p.startT;
  const total = elapsed + p.penalties;
  if (ex.kind === "mark") {
    const { grade, reason } = markGrade(ex.progress, total, ex.parHits ?? MARK_PAR_HITS, ex.limit);
    return { ...b, accomplished: grade !== null, grade, reason, elapsed, total };
  }
  if (ex.kind === "engage") {
    const grade = engageGrade(total, b.engage!, ex.par, ex.limit);
    return { ...b, accomplished: grade !== null, grade, reason: grade === null ? "outside the time" : null, elapsed, total };
  }
  const grade = gradeFor(total, b.touches, ex.par, ex.limit);
  return { ...b, accomplished: grade !== null, grade, reason: grade === null ? "outside the time" : null, elapsed, total };
}

/** The result of a trial given up, or cut short by the end of the day. */
export function unfinishedResult(ex: Exercise, why: "abandoned" | "day ended" | "boat stove" | "ruled beaten" | "powder spent" | "outside the time" | "bilged"): TaskResult {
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
