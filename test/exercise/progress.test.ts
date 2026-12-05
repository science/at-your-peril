/** Saved progress in working up: what has been accomplished, the best of each, and the days. */
import { describe, expect, it } from "vitest";
import { accomplishedTasks, migrateProgress, newProgress, progressAfter, PROGRESS_VERSION } from "../../src/exercise/progress.ts";
import type { TaskResult } from "../../src/exercise/result.ts";

const result = (trial: string, over: Partial<TaskResult> = {}): TaskResult => ({
  trial, title: trial, accomplished: true, grade: "creditable", reason: null, elapsed: 3000, penalties: 0, total: 3000,
  touches: 0, par: 2800, limit: 5400, splits: [], ...over,
});
const failed = (trial: string) => result(trial, { accomplished: false, grade: null, reason: "abandoned", elapsed: null, total: null });

describe("progress", () => {
  it("starts with nothing done, day 0", () => {
    expect(newProgress("Apollo")).toEqual({ version: PROGRESS_VERSION, ship: "Apollo", day: 0, tasks: {}, letters: [], complete: false });
  });

  it("a day's results are folded in: accomplished with its best, or only attempted; attempts counted", () => {
    const p = progressAfter(newProgress("Apollo"), 1, 45, [failed("narrows"), result("narrows"), failed("triangle")]);
    expect(p.day).toBe(1);
    expect(p.tasks["narrows"]).toEqual({ accomplished: true, grade: "creditable", total: 3000, wind: 45, day: 1, attempts: 2, lastDay: 1 });
    expect(p.tasks["triangle"]).toEqual({ accomplished: false, grade: null, total: null, wind: null, day: null, attempts: 1, lastDay: 1 });
    expect(accomplishedTasks(p)).toEqual(["narrows"]);
  });

  it("keeps the best: a better grade, or the same grade in less time; never loses an accomplishment", () => {
    const day1 = progressAfter(newProgress("Apollo"), 1, 45, [result("narrows", { grade: "creditable", total: 3000 })]);
    const worse = progressAfter(day1, 2, 90, [result("narrows", { grade: "satisfactory", total: 2500 }), failed("narrows")]);
    expect(worse.tasks["narrows"]).toMatchObject({ accomplished: true, grade: "creditable", total: 3000, day: 1, attempts: 3, lastDay: 2 });
    const quicker = progressAfter(day1, 2, 90, [result("narrows", { grade: "creditable", total: 2900 })]);
    expect(quicker.tasks["narrows"]).toMatchObject({ grade: "creditable", total: 2900, wind: 90, day: 2 });
    const better = progressAfter(day1, 2, 90, [result("narrows", { grade: "highly creditable", total: 3100 })]);
    expect(better.tasks["narrows"]).toMatchObject({ grade: "highly creditable", total: 3100 });
  });

  it("is the same however often the day so far is folded in (saved after each result)", () => {
    const base = newProgress("Apollo");
    const today = [result("narrows"), failed("triangle")];
    expect(progressAfter(base, 1, 45, today)).toEqual(progressAfter(base, 1, 45, today));
    expect(base).toEqual(newProgress("Apollo")); // the start of the day is untouched
  });

  it("reads a save of this version, and refuses what is not a save or is from a newer game", () => {
    const p = progressAfter(newProgress("Apollo"), 1, 45, [result("narrows")]);
    expect(migrateProgress(JSON.parse(JSON.stringify(p)))).toEqual(p);
    expect(() => migrateProgress({ hello: 1 })).toThrow(/not a working-up save/);
    expect(() => migrateProgress({ ...p, version: PROGRESS_VERSION + 1 })).toThrow(/newer/);
  });
});
