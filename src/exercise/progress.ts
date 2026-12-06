/**
 * Saved progress in working up (docs/design/working-up.md): which exercises have been
 * accomplished, the best result of each, the letters received, and how many days have been
 * sailed. Plain data, so it can be written as JSON; the file itself is kept by src/cli/saves.ts.
 *
 * A day's progress is always worked out afresh from the progress the day began with and all of
 * the day's results so far, so saving after every result gives the same file as saving once at
 * the end of the day.
 */
import { betterGrade, type Grade, type TaskResult } from "./result.ts";

/** Raised whenever the shape changes; `migrateProgress` brings older saves up to it. */
export const PROGRESS_VERSION = 1;

export interface TaskRecord {
  accomplished: boolean;
  /** The best accomplished result: its grade, its time (penalties included), the wind and the day. */
  grade: Grade | null;
  total: number | null;
  wind: number | null;
  day: number | null;
  /** Every attempt, accomplished or not. */
  attempts: number;
  lastDay: number;
}

export interface Letter {
  day: number;
  from: "the Port Admiral" | "the Admiralty";
  paragraphs: string[];
}

export interface Progress {
  version: number;
  ship: string;
  /** Days sailed (the last day that left anything to save); the next session is day + 1. */
  day: number;
  tasks: Record<string, TaskRecord>;
  letters: Letter[];
  /** The Admiralty has ordered her to join the fleet: working up is complete. */
  complete: boolean;
}

export function newProgress(ship: string): Progress {
  return { version: PROGRESS_VERSION, ship, day: 0, tasks: {}, letters: [], complete: false };
}

/** Whether result r beats the record's best: a better grade, or the same grade in less time. */
function beats(r: TaskResult, rec: TaskRecord): boolean {
  if (!rec.accomplished) return true;
  if (r.grade !== rec.grade) return betterGrade(r.grade, rec.grade) === r.grade;
  return r.total! < rec.total!;
}

/**
 * The progress at the end of `day` (in a wind from `wind`), from that at its start, the day's
 * results and the letters written at its close. The Admiralty's letter marks working up complete,
 * and nothing after unmarks it. A day with no results and no letters leaves the progress as it was.
 */
export function progressAfter(start: Progress, day: number, wind: number, results: readonly TaskResult[], letters: readonly Letter[] = []): Progress {
  const p = structuredClone(start);
  if (!results.length && !letters.length) return p;
  p.letters.push(...structuredClone(letters));
  if (letters.some((l) => l.from === "the Admiralty")) p.complete = true;
  p.day = Math.max(p.day, day);
  for (const r of results) {
    const rec = p.tasks[r.trial] ??= { accomplished: false, grade: null, total: null, wind: null, day: null, attempts: 0, lastDay: day };
    rec.attempts++;
    rec.lastDay = day;
    if (r.accomplished && beats(r, rec)) Object.assign(rec, { accomplished: true, grade: r.grade, total: r.total, wind, day });
  }
  return p;
}

/** The exercises accomplished so far, in the order first saved. */
export function accomplishedTasks(p: Progress): string[] {
  return Object.entries(p.tasks).filter(([, t]) => t.accomplished).map(([id]) => id);
}

/** A save read from disk, brought up to this version; throws if it is not one, or is newer than the game. */
export function migrateProgress(raw: unknown): Progress {
  const o = raw as Partial<Progress> | null;
  if (!o || typeof o !== "object" || typeof o.version !== "number" || typeof o.tasks !== "object") {
    throw new Error("This is not a working-up save.");
  }
  if (o.version > PROGRESS_VERSION) throw new Error(`This save is from a newer game (version ${o.version}; this game reads up to ${PROGRESS_VERSION}).`);
  // Version 1 is the first: nothing to bring up yet. Each later version adds a step here, with a test.
  return o as Progress;
}
