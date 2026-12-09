/**
 * Following the ship's boat, judged (docs/design/the-boat-ahead.md, model 7): the clock runs from
 * "hoist out the cutter" until she is stowed again; the ship's time out of her station astern of
 * the boat is added to it, second for second; running foul of the boat costs as a buoy touched
 * does, and is counted. The judge works from what is seen of the boat each step.
 */
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { inStation, leadingExercise, PENALTY_PER_TOUCH, STATION, stepExercise, type Blow, type BoatHappening, type BoatSeen, type Exercise } from "../../src/exercise/exercise.ts";
import { gradeFor } from "../../src/exercise/result.ts";

type Lead = Exercise & { kind: "lead" };
const DT = 0.5;
const fresh = () => leadingExercise("boat", "Follow the cutter", { boat: "first-cutter", mark: "boat", within: 3 * CABLE }) as Lead;

/** One step of the judge: the ship at `ship`, and the boat as seen. */
function step(ex: Lead, t: number, ship: { x: number; y: number }, boat: Partial<BoatSeen> & { happened?: BoatHappening[] }, blows: Blow[] = []) {
  const seen: BoatSeen = { id: "first-cutter", happened: [], at: null, leading: false, leg: 0, signals: [], ...boat };
  return stepExercise(ex, [], ship, ship, 0, DT, t, [], blows, seen);
}

/**
 * The boat leads due north at 2 m/s from the origin for `seconds`. The ship lies at the origin until
 * the boat is `astern` metres ahead, then follows that far behind her, `aside` metres off her wake.
 * Returns the time it ended.
 */
function lead(ex: Lead, t0: number, seconds: number, astern: number, aside = 0): number {
  let t = t0;
  for (let i = 0; i < seconds / DT; i++) {
    t += DT;
    const y = (t - t0) * 2;
    step(ex, t, { x: aside, y: Math.max(1, y - astern) }, { at: { x: 0, y }, leading: true }); // her wake begins at (0, 1)
  }
  return t;
}

describe("following the boat: the clock", () => {
  it("starts when the hands begin to hoist her out, and not before", () => {
    const ex = fresh();
    expect(step(ex, 10, { x: 0, y: 0 }, {})).toEqual([]);
    expect(ex.progress.started).toBe(false);
    const ev = step(ex, 20, { x: 0, y: 0 }, { happened: ["hoisting-out"] });
    expect(ev).toEqual([{ t: 20, type: "LeadBegun" }]);
    expect(ex.progress).toMatchObject({ started: true, startT: 20 });
    // The later stages of hoisting out do not start it again.
    expect(step(ex, 30, { x: 0, y: 0 }, { happened: ["hoisting-out"] })).toEqual([]);
    expect(ex.progress.startT).toBe(20);
  });

  it("stops when she is stowed again: finished, with the times of hoisting out and in", () => {
    const ex = fresh();
    step(ex, 100, { x: 0, y: 0 }, { happened: ["hoisting-out"] });
    step(ex, 580, { x: 0, y: 0 }, { happened: ["manned"] });
    step(ex, 640, { x: 0, y: 0 }, { happened: ["away"] });
    step(ex, 2000, { x: 0, y: 0 }, { happened: ["hoisting-in"] });
    const ev = step(ex, 2270, { x: 0, y: 0 }, { happened: ["stowed"] });
    expect(ev).toEqual([{ t: 2270, type: "Finished", elapsed: 2170, penalties: 0, total: 2170, withinLimit: true }]);
    expect(ex.progress).toMatchObject({ finished: true, finishT: 2270, outT: 580, awayT: 640, inT: 2000 });
    expect(ex.result).toMatchObject({ accomplished: true, elapsed: 2170, total: 2170, touches: 0, lead: { out: 480, in: 270 } });
  });

  it("a boat hoisted out and in before the exercise is laid is none of its business", () => {
    const ex = fresh();
    expect(step(ex, 50, { x: 0, y: 0 }, { happened: ["stowed"] })).toEqual([]);
    expect(ex.progress.finished).toBe(false);
  });

  it("she is stove: the exercise cannot be performed", () => {
    const ex = fresh();
    step(ex, 100, { x: 0, y: 0 }, { happened: ["hoisting-out"] });
    const ev = step(ex, 300, { x: 0, y: 0 }, { happened: ["stove"] });
    expect(ev).toEqual([{ t: 300, type: "ExerciseFailed", why: "boat stove" }]);
    expect(ex.result).toMatchObject({ accomplished: false, grade: null, reason: "boat stove", total: null });
    expect(step(ex, 400, { x: 0, y: 0 }, { happened: ["stowed"] })).toEqual([]);
  });
});

describe("following the boat: the station astern of her", () => {
  it("is 1.5 to 2.5 cables behind her along her wake, and within 1.25 cables of it", () => {
    expect(STATION).toEqual({ min: 1.5 * CABLE, max: 2.5 * CABLE, width: 1.25 * CABLE });
    const wake = Array.from({ length: 101 }, (_, i) => ({ x: 0, y: i * 10 })); // a kilometre due north
    const boat = { x: 0, y: 1000 };
    expect(inStation(wake, boat, { x: 0, y: 1000 - 2 * CABLE })).toBe(true);
    expect(inStation(wake, boat, { x: 1.1 * CABLE, y: 1000 - 2 * CABLE })).toBe(true); // three points on her quarter
    expect(inStation(wake, boat, { x: 1.5 * CABLE, y: 1000 - 2 * CABLE })).toBe(false); // too far off her wake
    expect(inStation(wake, boat, { x: 0, y: 1000 - 1 * CABLE })).toBe(false); // too close
    expect(inStation(wake, boat, { x: 0, y: 1000 - 4 * CABLE })).toBe(false); // too far astern
  });

  it("follows her wake round a turn: the ship still on the old leg is in station, the ship that cut the corner is not", () => {
    // North for 600 m, then east for 200 m: the boat is at (200, 600).
    const wake = [...Array.from({ length: 61 }, (_, i) => ({ x: 0, y: i * 10 })), ...Array.from({ length: 20 }, (_, i) => ({ x: (i + 1) * 10, y: 600 }))];
    const boat = { x: 200, y: 600 };
    expect(inStation(wake, boat, { x: 0, y: 430 })).toBe(true); // 370 m behind her by the wake
    expect(inStation(wake, boat, { x: 0, y: 150 })).toBe(false); // in the wake, but 650 m behind
    expect(inStation(wake, boat, { x: -150, y: 250 })).toBe(false);
    // Turning when she turned instead of where she turned puts the ship out on the inside of the corner.
    expect(inStation([...wake, ...Array.from({ length: 80 }, (_, i) => ({ x: 210 + i * 10, y: 600 }))], { x: 1000, y: 600 }, { x: 630, y: 230 })).toBe(false);
  });

  it("time out of station while she leads is added to her time, second for second", () => {
    const ex = fresh();
    step(ex, 0.5, { x: 0, y: 0 }, { happened: ["hoisting-out"] });
    step(ex, 1, { x: 0, y: 0 }, { happened: ["away"] });
    // In station two cables astern for five minutes: nothing is added once there is a station to keep.
    let t = lead(ex, 1, 300, 2 * CABLE);
    const p = ex.progress;
    // Until she has drawn 1.5 cables ahead there is no station to keep (139 s at 2 m/s): those seconds are not counted.
    expect(p.led).toBeCloseTo(300 - (1.5 * CABLE) / 2, 0);
    expect(p.offStation).toBe(0);
    expect(p.onStation).toBe(true);
    // Then a minute five cables astern: sixty seconds out of station, and sixty added.
    for (let i = 0; i < 120; i++) { t += DT; const y = 600 + (t - 301) * 2; step(ex, t, { x: 0, y: y - 5 * CABLE }, { at: { x: 0, y }, leading: true }); }
    expect(p.offStation).toBeCloseTo(60, 5);
    expect(p.penalties).toBeCloseTo(60, 5);
    expect(p.onStation).toBe(false);
    expect(p.touches).toBe(0);
    // Lying to at the end of her course she leads no longer: nothing more is counted.
    for (let i = 0; i < 120; i++) { t += DT; step(ex, t, { x: 0, y: 0 }, { at: { x: 0, y: 720 }, leading: false }); }
    expect(p.offStation).toBeCloseTo(60, 5);
    step(ex, t + 600, { x: 0, y: 0 }, { happened: ["stowed"] });
    expect(ex.result).toMatchObject({ penalties: 60, touches: 0, lead: { offStation: 60 } });
    expect(ex.result!.total).toBeCloseTo(ex.result!.elapsed! + 60, 5);
  });

  it("notes where she turned and how near the ship came to each point", () => {
    const ex = fresh();
    step(ex, 0.5, { x: 0, y: 0 }, { happened: ["hoisting-out", "away"] });
    lead(ex, 1, 300, 2 * CABLE);
    // She turns at (0, 600), leg 0 to leg 1, and stands east; the ship comes on up the old leg to the point.
    step(ex, 301.5, { x: 0, y: 232 }, { at: { x: 0, y: 600 }, leading: true, leg: 1 });
    expect(ex.progress.turns).toEqual([{ x: 0, y: 600, nearest: expect.closeTo(368, 0) }]);
    step(ex, 400, { x: 20, y: 590 }, { at: { x: 200, y: 600 }, leading: true, leg: 1 });
    expect(ex.progress.turns[0]!.nearest).toBeCloseTo(Math.hypot(20, 10), 5);
    step(ex, 3000, { x: 0, y: 0 }, { happened: ["stowed"] });
    expect(ex.result!.lead).toMatchObject({ turns: 1, followed: 1 });
  });
});

describe("following the boat: her signals and blows", () => {
  it("keeps when each of her signals flew and when it was answered", () => {
    const ex = fresh();
    step(ex, 0.5, { x: 0, y: 0 }, { happened: ["hoisting-out", "away"] });
    step(ex, 100, { x: 0, y: 0 }, { at: { x: 0, y: 50 }, leading: true, signals: [{ serial: 1, up: 80, answered: null }] });
    step(ex, 130, { x: 0, y: 0 }, { at: { x: 0, y: 60 }, leading: true, signals: [{ serial: 1, up: 80, answered: 120 }, { serial: 2, up: 125, answered: null }] });
    // Stowed, she is no longer seen: what was last seen of her signals stands.
    step(ex, 3000, { x: 0, y: 0 }, { happened: ["stowed"] });
    expect(ex.result!.lead).toMatchObject({ signals: 2, answered: 1, answerMean: 40 });
  });

  it("running foul of the boat while she is away costs fifteen minutes and is counted; touching her alongside is nothing", () => {
    const ex = fresh();
    step(ex, 0.5, { x: 0, y: 0 }, { happened: ["hoisting-out"] });
    expect(step(ex, 1, { x: 0, y: 0 }, {}, [{ object: "first-cutter", speedKn: 0.2 }])).toEqual([]); // on her boat rope
    const ev = step(ex, 2, { x: 0, y: 0 }, { at: { x: 5, y: 5 }, leading: true }, [{ object: "first-cutter", speedKn: 3 }]);
    expect(ev).toEqual([
      { t: 2, type: "BoatFouled", object: "first-cutter", speedKn: 3 },
      { t: 2, type: "PenaltyTaken", object: "first-cutter", seconds: PENALTY_PER_TOUCH },
    ]);
    expect(ex.progress).toMatchObject({ blows: 1, touches: 1, penalties: PENALTY_PER_TOUCH });
    step(ex, 2000, { x: 0, y: 0 }, { happened: ["stowed"] });
    expect(ex.result).toMatchObject({ touches: 1, lead: { blows: 1 } });
    // With a touch she cannot be highly creditable, whatever her time.
    expect(gradeFor(1000, ex.result!.touches, 5000, null)).toBe("creditable");
  });

  it("recalled, she is meant to be close: a gentle or firm touch costs nothing, a hard blow still does (recalling-the-boat.md, R6)", () => {
    const ex = fresh();
    step(ex, 0.5, { x: 0, y: 0 }, { happened: ["hoisting-out", "away"] });
    expect(step(ex, 1, { x: 0, y: 0 }, { at: { x: 5, y: 5 } }, [{ object: "first-cutter", speedKn: 1.0, meant: true }])).toEqual([]);
    expect(ex.progress).toMatchObject({ blows: 0, touches: 0, penalties: 0 });
    const ev = step(ex, 2, { x: 0, y: 0 }, { at: { x: 5, y: 5 } }, [{ object: "first-cutter", speedKn: 3, meant: true }]);
    expect(ev.map((e) => e.type)).toEqual(["BoatFouled", "PenaltyTaken"]);
  });

  it("touching the mark boat she lies by costs as any mark does", () => {
    const ex = fresh();
    step(ex, 0.5, { x: 0, y: 0 }, { happened: ["hoisting-out"] });
    const ev = stepExercise(ex, [], { x: 0, y: 0 }, { x: 0, y: 0 }, 0, DT, 5, ["boat"], [], { id: "first-cutter", happened: [], at: null, leading: false, leg: 0, signals: [] });
    expect(ev).toEqual([{ t: 5, type: "PenaltyTaken", object: "boat", seconds: PENALTY_PER_TOUCH }]);
    expect(ex.progress).toMatchObject({ touches: 1, penalties: PENALTY_PER_TOUCH });
  });
});
