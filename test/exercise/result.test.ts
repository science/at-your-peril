/** A trial's result: accomplished or not, why not, and the grade the Port Admiral will give it. */
import { describe, expect, it } from "vitest";
import { finishedResult, gradeFor, unfinishedResult } from "../../src/exercise/result.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { PENALTY_PER_TOUCH } from "../../src/exercise/exercise.ts";

const PAR = 3000, LIMIT = 5400;

describe("grades", () => {
  it("highly creditable at or inside par with no touches", () => {
    expect(gradeFor(PAR, 0, PAR, LIMIT)).toBe("highly creditable");
    expect(gradeFor(PAR - 200, 0, PAR, LIMIT)).toBe("highly creditable");
  });

  it("creditable within 15% of par, or inside par with a touch", () => {
    expect(gradeFor(PAR + 1, 0, PAR, LIMIT)).toBe("creditable");
    expect(gradeFor(PAR * 1.15, 0, PAR, LIMIT)).toBe("creditable");
    expect(gradeFor(PAR - 10, 1, PAR, LIMIT)).toBe("creditable");
  });

  it("satisfactory inside the time allowed", () => {
    expect(gradeFor(PAR * 1.15 + 1, 0, PAR, LIMIT)).toBe("satisfactory");
    expect(gradeFor(LIMIT, 2, PAR, LIMIT)).toBe("satisfactory");
  });

  it("no grade outside the time allowed: not accomplished", () => {
    expect(gradeFor(LIMIT + 1, 0, PAR, LIMIT)).toBeNull();
  });

  it("with no par worked out, any finish inside the time is satisfactory", () => {
    expect(gradeFor(100, 0, null, LIMIT)).toBe("satisfactory");
    expect(gradeFor(100, 0, null, null)).toBe("satisfactory");
  });
});

/** Windward and leeward with a par and a time allowed, as if just started at t = 0. */
function started() {
  const w = createTrial("windward-leeward", 1, { par: false });
  const ex = w.exercise!;
  ex.par = PAR;
  ex.limit = LIMIT;
  ex.progress.started = true;
  ex.progress.startT = 0;
  return ex;
}

describe("results", () => {
  it("a finish inside the time allowed is accomplished and graded", () => {
    const ex = started();
    Object.assign(ex.progress, { leg: 3, finished: true, finishT: 3300, penalties: 0, splits: [{ leg: 0, elapsed: 300 }] });
    expect(finishedResult(ex)).toEqual({
      trial: "windward-leeward", title: "Windward and leeward", accomplished: true, grade: "creditable", reason: null,
      elapsed: 3300, penalties: 0, total: 3300, touches: 0, par: PAR, limit: LIMIT, splits: [{ leg: 0, elapsed: 300 }],
    });
  });

  it("a finish outside the time allowed is not accomplished", () => {
    const ex = started();
    Object.assign(ex.progress, { leg: 3, finished: true, finishT: 5000, penalties: 2 * PENALTY_PER_TOUCH });
    expect(finishedResult(ex)).toMatchObject({ accomplished: false, grade: null, reason: "outside the time", total: 5000 + 1800, touches: 2 });
  });

  it("an abandoned trial, or one the day ended, is not accomplished", () => {
    const ex = started();
    expect(unfinishedResult(ex, "abandoned")).toMatchObject({ accomplished: false, grade: null, reason: "abandoned", elapsed: null, total: null });
    expect(unfinishedResult(ex, "day ended").reason).toBe("day ended");
  });

  it("a finish crossed with a mark still to round, then abandoned, is a mark missed", () => {
    const ex = started();
    if (ex.kind !== "course") throw new Error("a course");
    ex.progress.missed = "1";
    expect(unfinishedResult(ex, "abandoned")).toMatchObject({ reason: "mark missed", missed: "1" });
  });
});
