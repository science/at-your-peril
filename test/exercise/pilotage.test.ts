/**
 * The pilotage trial's judging (the-coast.md, CS12; Decided here 16): from the start, until she is brought up within two
 * cables of the berth. Each grounding is a penalty as a touched mark is; bilged, the trial is lost; brought up where she
 * would take the ground at the coming low water, one more penalty, and the result says so.
 */
import { describe, expect, it } from "vitest";
import { pilotageExercise, stepExercise, type PilotageSeen } from "../../src/exercise/exercise.ts";
import { PENALTY_PER_TOUCH } from "../../src/exercise/result.ts";
import { CABLE } from "../../src/core/units.ts";

const BERTH = { id: "erquy-roads", name: "Erquy roads", aliases: ["the roads"], x: 1000, y: -2000 };
const seen = (over: Partial<PilotageSeen> = {}): PilotageSeen => ({ moored: false, grounded: false, bilged: false, dryAtLow: false, ...over });
const fresh = () => pilotageExercise("pilotage", "Into Erquy", { berth: BERTH, within: 2 * CABLE }, 0);
const step = (ex: ReturnType<typeof fresh>, at: { x: number; y: number }, t: number, s: PilotageSeen) =>
  stepExercise(ex, [], at, at, 0, 0.5, t, [], [], null, null, null, s);

describe("the pilotage trial's judging (CS12)", () => {
  it("runs from the start and finishes when she is brought up within two cables of the berth", () => {
    const ex = fresh();
    expect(ex.progress.started).toBe(true);
    expect(step(ex, { x: 1000, y: -1000 }, 600, seen({ moored: true }))).toEqual([]); // five cables off
    const done = step(ex, { x: 1100, y: -2200 }, 1800, seen({ moored: true }));
    expect(done.map((e) => e.type)).toEqual(["Finished"]);
    expect(ex.result).toMatchObject({ accomplished: true, elapsed: 1800, total: 1800, penalties: 0 });
  });

  it("counts each grounding a penalty, once for each time she takes the ground", () => {
    const ex = fresh();
    expect(step(ex, { x: 0, y: 0 }, 100, seen({ grounded: true }))).toEqual([{ t: 100, type: "PenaltyTaken", object: "the ground", seconds: PENALTY_PER_TOUCH }]);
    step(ex, { x: 1000, y: -2000 }, 1800, seen({ moored: true }));
    expect(ex.result).toMatchObject({ accomplished: true, penalties: PENALTY_PER_TOUCH, touches: 1, total: 1800 + PENALTY_PER_TOUCH });
  });

  it("brought up where she would take the ground at low water: one more penalty, and the result says so", () => {
    const ex = fresh();
    const events = step(ex, { x: 1000, y: -2000 }, 1800, seen({ moored: true, dryAtLow: true }));
    expect(events.map((e) => e.type)).toEqual(["PenaltyTaken", "Finished"]);
    expect(events[0]).toMatchObject({ object: "low water" });
    expect(ex.result).toMatchObject({ accomplished: true, penalties: PENALTY_PER_TOUCH, dryAtLow: true });
  });

  it("is lost if she bilges", () => {
    const ex = fresh();
    expect(step(ex, { x: 0, y: 0 }, 300, seen({ grounded: true, bilged: true })).map((e) => e.type)).toEqual(["PenaltyTaken", "ExerciseFailed"]);
    expect(ex.result).toMatchObject({ accomplished: false, reason: "bilged" });
  });
});
