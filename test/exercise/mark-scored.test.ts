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
import { gunnerySeen, runOutAndFire } from "../../src/orders/firing.ts";
import { beatToQuarters, CLEAR_FOR_ACTION } from "../../src/orders/quarters.ts";
import { ours, stepWorld, type GameEvent } from "../../src/orders/world.ts";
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
    expect([MARK_PASS, MARK_CREDITABLE_HITS, MARK_PAR_HITS]).toEqual([22, 2, 5]);
    expect(run({ effective: 21, hits: 5 })).toMatchObject({ accomplished: false, grade: null, reason: "too few hits" });
    expect(run({ effective: 22, hits: 0 })).toMatchObject({ accomplished: true, grade: "satisfactory" });
    expect(run({ effective: 30, hits: 1 })).toMatchObject({ accomplished: true, grade: "satisfactory" });
    expect(run({ effective: 30, hits: 2 })).toMatchObject({ accomplished: true, grade: "creditable" });
    expect(run({ effective: 30, hits: 4 })).toMatchObject({ accomplished: true, grade: "creditable" });
    expect(run({ effective: 30, hits: 5 })).toMatchObject({ accomplished: true, grade: "highly creditable" });
  });

  it("do not weigh the time, only the time allowed: a second approach costs nothing but the allowance", () => {
    expect(run({ effective: 40, hits: 5, seconds: 2400 })).toMatchObject({ accomplished: true, grade: "highly creditable" });
    expect(run({ effective: 40, hits: 5, seconds: MARK_ALLOWED + 1 })).toMatchObject({ accomplished: false, reason: "outside the time" });
  });

  it("may be highly creditable with rounds left in the guns: unfired, they gain nothing when the time does not grade", () => {
    expect(run({ effective: 40, hits: 5, kept: 22 })).toMatchObject({ accomplished: true, grade: "highly creditable" });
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
    expect(text).toBe("First lieutenant: The last shot's fallen, sir: 88 rounds in 6 minutes 40 seconds, inside the 1½ hours allowed; 41 close enough to be called effective; 2 on the mark, 1 through the canvas and 1 in the cask.");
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

/**
 * Four broadsides and no more (the user's UAT, 2026-12-10): both sides' guns hold a fresh charge as she
 * clears for action, so firing both sides gave 110 rounds at the cask against one side's 88. Only the
 * first 88 shot fired at it count, the allowance the orders name, and the exercise ends at the fall of
 * the last of them.
 */
describe("the allowance of shot at the mark", () => {
  it("counts only the shot within the allowance: the struck and the effective of later shot are not counted", () => {
    const ex = mark();
    const step = (t: number, g: Partial<GunnerySeen>) => stepExercise(ex, [cask], here, here, 0, 0.5, t, [], [], null, seen({ allowed: 4, ...g }));
    step(10, { fired: [400, 400, 400], flights: [1, 2, 3], flying: [1, 2, 3], loaded: 30 });
    step(11, { fired: [400, 400, 400], flights: [4, 5, 6], flying: [1, 2, 3, 4, 5, 6], loaded: 30 });
    step(12, {
      struck: [{ flight: 4, part: "cask", range: 400 }, { flight: 5, part: "cask", range: 400 }],
      effective: [{ flight: 4, range: 400 }, { flight: 6, range: 400 }],
      flying: [1, 2, 3, 5, 6], loaded: 30,
    });
    if (ex.kind !== "mark") throw new Error("not a mark");
    expect(ex.progress).toMatchObject({ fired: 4, hits: 1, cask: 1, effective: 1, finished: false });
  });

  it("ends at the fall of the allowance's last shot, though guns are loaded, shot is flying and powder is left", () => {
    const ex = mark();
    const step = (t: number, g: Partial<GunnerySeen>) => stepExercise(ex, [cask], here, here, 0, 0.5, t, [], [], null, seen({ allowed: 4, ...g }));
    step(10, { fired: [400, 400, 400, 400, 400], flights: [1, 2, 3, 4, 5], flying: [1, 2, 3, 4, 5], loaded: 30 });
    expect(step(12, { flying: [4, 5], loaded: 30 })).toEqual([]);
    expect(step(13, { flying: [5], loaded: 30, kept: 3 })).toEqual([expect.objectContaining({ type: "Finished", elapsed: 3 })]);
    if (ex.kind !== "mark") throw new Error("not a mark");
    expect(ex.progress).toMatchObject({ fired: 4, kept: 0 });
  });

  it("is gathered from the guns: four rounds for every gun of one broadside, each shot by its number, those still flying", () => {
    const w = createTrial("great-guns", 1, { par: false });
    const c = w.objects.find((o) => o.kind === "cask")!;
    const shot = (flight: number, target = c.id) => ({ target, range: 400, flight });
    const fired: GameEvent = { t: 0, type: "ShotsFired", significance: 0, data: { side: "starboard", shots: [shot(7), shot(8), shot(9, "elsewhere")] } };
    const g = gunnerySeen(w, [fired], c.id);
    expect(g.allowed).toBe(88);
    expect(g.fired).toEqual([400, 400]);
    expect(g.flights).toEqual([7, 8]);
    expect(g.flying).toEqual([]);
  });

  it("gives each shot fired its flight's number", () => {
    const w = createTrial("great-guns", 1, { par: false });
    w.officers.enabled = false;
    beatToQuarters(w);
    for (let i = 0; i < 2 * (CLEAR_FOR_ACTION + 1); i++) stepWorld(w);
    const me = ours(w), c = w.objects.find((o) => o.kind === "cask")!;
    c.x = me.ship.x + 350 * Math.sin(((me.ship.heading + 90) * Math.PI) / 180);
    c.y = me.ship.y + 350 * Math.cos(((me.ship.heading + 90) * Math.PI) / 180);
    runOutAndFire(w, "starboard", "as-they-bear");
    const shots: { flight?: number }[] = [];
    for (let i = 0; i < 2 * 180 && !shots.length; i++) for (const e of stepWorld(w)) if (e.type === "ShotsFired") shots.push(...(e.data!.shots as { flight?: number }[]));
    expect(shots.length).toBeGreaterThan(0);
    expect(shots.map((x) => x.flight)).toEqual(shots.map((_, i) => i + 1));
    expect(gunnerySeen(w, [], c.id).flying?.length).toBe(shots.length);
  });
});
