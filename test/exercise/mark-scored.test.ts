/**
 * The mark scored (docs/design/the-mark-scored.md, the user's direction 2026-12-09): the trial is
 * passed by shot close enough to be called effective, through a frigate's outline set on the cask;
 * creditable with the master's middling hits on the mark, highly creditable with par's hits on it.
 * Par on the cask is one number for the trial; the time no longer grades, only the time allowed.
 */
import { describe, expect, it } from "vitest";
import { createObject } from "../../src/objects/objects.ts";
import { markExercise, MARK_PAR_HITS, stepExercise, type GunnerySeen } from "../../src/exercise/exercise.ts";
import { finishedResult, MARK_CREDITABLE_HITS, MARK_PASS } from "../../src/exercise/result.ts";
import { createTrial, MARK_ALLOWED } from "../../src/exercise/trials.ts";
import { gunnerySeen } from "../../src/orders/firing.ts";
import { ours, type GameEvent } from "../../src/orders/world.ts";
import { describeEvent, statusLine } from "../../src/present/text.ts";
import { perceive } from "../../src/present/view.ts";
import { trialOrders } from "../../src/exercise/orders.ts";
import { notDoneWords } from "../../src/cli/session.ts";

const cask = createObject("cask", { id: "cask", name: "the cask", x: 0, y: 0 });
const here = { x: 0, y: 600 };
const seen = (o: Partial<GunnerySeen> = {}): GunnerySeen => ({ target: "cask", fired: [], struck: [], effective: [], inFlight: 0, powderLeft: 66, loaded: 0, kept: 0, ...o });
const mark = () => markExercise("great-guns", "The great guns at a mark", { target: "cask", range: 503, off: -30, minRange: 274 });

describe("shot close enough to be called effective, as the judges count it", () => {
  it("counts each effective ball fired from 300 yards or more, once", () => {
    const ex = mark();
    const step = (t: number, g: GunnerySeen) => stepExercise(ex, [cask], here, here, 0, 0.5, t, [], [], null, g);
    step(10, seen({ fired: [400, 400, 250] }));
    step(12, seen({ effective: [{ flight: 1, range: 400 }, { flight: 2, range: 400 }, { flight: 3, range: 250 }] }));
    expect(ex.kind === "mark" && ex.progress.effective).toBe(2);
  });

  it("are gathered from the step's events: our own shot at the target, with the range it was fired from", () => {
    const w = createTrial("great-guns", 1, { par: false });
    const c = w.objects.find((o) => o.kind === "cask")!;
    const e = (by: string, target: string, flight: number): GameEvent => ({ t: 0, type: "ShotEffective", significance: 0, data: { by, target, flight, from: { x: c.x + 300, y: c.y + 400 } } });
    const g = gunnerySeen(w, [e(ours(w).id, c.id, 1), e("circe", c.id, 2), e(ours(w).id, "elsewhere", 3)], c.id);
    expect(g.effective).toEqual([{ flight: 1, range: 500 }]);
  });
});

describe("the grades at the mark", () => {
  const run = (o: { effective: number; hits: number; seconds?: number; kept?: number }) => {
    const ex = mark();
    if (ex.kind !== "mark") throw new Error("not a mark");
    Object.assign(ex, { par: 300, limit: MARK_ALLOWED });
    Object.assign(ex.progress, { started: true, startT: 0, finished: true, finishT: o.seconds ?? 400, fired: 88, hits: o.hits, effective: o.effective, kept: o.kept ?? 0 });
    return finishedResult(ex);
  };

  it("are the user's: a quarter of the rounds effective to pass; the master's middling hits on the mark creditable; par's highly creditable", () => {
    expect([MARK_PASS, MARK_CREDITABLE_HITS, MARK_PAR_HITS]).toEqual([22, 2, 4]);
    expect(run({ effective: 21, hits: 5 })).toMatchObject({ accomplished: false, grade: null, reason: "too few hits" });
    expect(run({ effective: 22, hits: 0 })).toMatchObject({ accomplished: true, grade: "satisfactory" });
    expect(run({ effective: 30, hits: 1 })).toMatchObject({ accomplished: true, grade: "satisfactory" });
    expect(run({ effective: 30, hits: 2 })).toMatchObject({ accomplished: true, grade: "creditable" });
    expect(run({ effective: 30, hits: 4 })).toMatchObject({ accomplished: true, grade: "highly creditable" });
  });

  it("do not weigh the time, only the time allowed: a second approach costs nothing but the allowance", () => {
    expect(run({ effective: 40, hits: 4, seconds: 2400 })).toMatchObject({ accomplished: true, grade: "highly creditable" });
    expect(run({ effective: 40, hits: 4, seconds: MARK_ALLOWED + 1 })).toMatchObject({ accomplished: false, reason: "outside the time" });
  });

  it("may be highly creditable with rounds left in the guns: unfired, they gain nothing when the time does not grade", () => {
    expect(run({ effective: 40, hits: 4, kept: 22 })).toMatchObject({ accomplished: true, grade: "highly creditable" });
  });
});

describe("par at the mark", () => {
  it("is par's hits on the cask, the same every day; the time allowed is the trial's own", () => {
    for (const seed of [1, 2]) {
      const w = createTrial("great-guns", seed);
      const ex = w.exercise!;
      if (ex.kind !== "mark") throw new Error("not a mark");
      expect(ex.parHits).toBe(MARK_PAR_HITS);
      expect(ex.limit).toBe(MARK_ALLOWED);
      expect(ex.par).not.toBeNull();
    }
  });
});

describe("the words at the mark", () => {
  const trial = () => {
    const w = createTrial("great-guns", 1, { par: false });
    const ex = w.exercise!;
    if (ex.kind !== "mark") throw new Error("not a mark");
    Object.assign(ex, { par: 380, limit: MARK_ALLOWED });
    return { w, ex };
  };

  it("the first lieutenant's tally: the shot close enough to be called effective, then those on the mark; par not disclosed", () => {
    const { w, ex } = trial();
    Object.assign(ex.progress, { started: true, startT: 0, finished: true, finishT: 400, fired: 88, hits: 2, canvas: 1, cask: 1, effective: 41 });
    const text = describeEvent({ t: 400, type: "Finished", significance: 3, data: { elapsed: 400, penalties: 0, total: 400 } }, w);
    expect(text).toBe("The last shot's fallen, sir: 88 rounds in 6 minutes 40 seconds, inside the 1½ hours allowed; 41 close enough to be called effective; 2 on the mark, 1 through the canvas and 1 in the cask.");
  });

  it("the Port Admiral's orders say what is counted, and how many close enough are wanted", () => {
    const { w } = trial();
    const text = trialOrders(w).join("\n");
    expect(text).toContain("Every shot that would have struck the hull of a frigate lying where the cask lies, broadside to you, is close enough to be called effective; a quarter of your rounds so will pass the exercise.");
    expect(text).toContain("Every shot through the canvas or into the cask will be counted to your credit besides, as Captain Broke's people cut theirs to pieces; but none fired from nearer than 300 yards.");
  });

  it("status gives the tally so far, the shot close enough among it", () => {
    const { w, ex } = trial();
    Object.assign(ex.progress, { started: true, startT: 0, fired: 44, hits: 2, effective: 23 });
    expect(statusLine(perceive(w))).toContain("the mark: 44 fired, 23 effective, 2 on it");
  });

  it("not accomplished, the reason is in the same words", () => {
    expect(notDoneWords("too few hits")).toBe("too few shot close enough to be called effective");
  });
});
