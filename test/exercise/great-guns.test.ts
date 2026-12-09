/**
 * The great guns at a mark (docs/design/gunnery.md, model 7; D6): Broke's beef cask with its square
 * of canvas, three round shot for each gun of one broadside. Timed from the first gun fired at the cask
 * to the fall of the last shot, scored by the shot that struck the canvas or the cask.
 */
import { describe, expect, it } from "vitest";
import { createObject } from "../../src/objects/objects.ts";
import { markExercise, stepExercise, type GunnerySeen } from "../../src/exercise/exercise.ts";
import { finishedResult } from "../../src/exercise/result.ts";
import { allowedFor, createTrial } from "../../src/exercise/trials.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { gunsOf } from "../../src/orders/guns.ts";
import { relativeBearing } from "../../src/core/relative.ts";
import { stepWorld, ours } from "../../src/orders/world.ts";

describe("the great-guns trial", () => {
  it("lays out the cask a mile and a half off, its canvas toward her firing station; the powder issued, the cask named as the target", () => {
    const w = createTrial("great-guns", 1, { par: false });
    const ex = w.exercise!, me = ours(w);
    expect(ex.kind).toBe("mark");
    const mark = w.objects.find((o) => o.kind === "cask")!;
    expect(Math.hypot(me.ship.x - mark.x, me.ship.y - mark.y) / 1852).toBeCloseTo(1.5, 1);
    expect(gunsOf(me)).toMatchObject({ target: mark.id, powder: { issued: 66, left: 66, blank: false } });
  });

  it("is brought to at her firing station by 'bring to by the cask': the cask on her lee beam, some 550 yards off", () => {
    const w = createTrial("great-guns", 1, { par: false });
    const mark = w.objects.find((o) => o.kind === "cask")!;
    issueOrder(w, { kind: "bring-to", target: mark.id, name: mark.name });
    const hove = () => ours(w).crew.manoeuvre?.kind === "heave-to" && ours(w).crew.manoeuvre?.phase === "hove to";
    for (let i = 0; i < 3600 && (ours(w).order || !hove()); i++) stepWorld(w);
    expect(hove()).toBe(true);
    const me = ours(w).ship;
    expect(Math.hypot(me.x - mark.x, me.y - mark.y)).toBeGreaterThan(420);
    expect(Math.hypot(me.x - mark.x, me.y - mark.y)).toBeLessThan(590);
    expect(Math.abs(relativeBearing(me, mark) - 90)).toBeLessThan(25); // in the arc of her starboard guns, her lee side
  });

  it("has a par: the master and gunner's own run brings her to, fires every round and hits the mark", () => {
    const w = createTrial("great-guns", 1);
    const ex = w.exercise!;
    if (ex.kind !== "mark") throw new Error("not a mark");
    expect(ex.par).not.toBeNull();
    expect(ex.par!).toBeGreaterThan(120);
    expect(ex.par!).toBeLessThan(900);
    expect(ex.parHits!).toBeGreaterThan(0);
    expect(ex.limit).toBe(allowedFor(ex.par));
    expect(ex.progress.started).toBe(false); // the player's game is untouched
  });
});

const cask = createObject("cask", { id: "cask", name: "the cask", x: 0, y: 0 });
const here = { x: 0, y: 600 };
const seen = (o: Partial<GunnerySeen> = {}): GunnerySeen => ({ target: "cask", fired: [], struck: [], inFlight: 0, powderLeft: 66, loaded: 0, kept: 0, ...o });
const at = (n: number, range = 350) => Array.from({ length: n }, () => range);
const step = (ex: ReturnType<typeof markExercise>, t: number, g: GunnerySeen) => stepExercise(ex, [cask], here, here, 0, 0.5, t, [], [], null, g);

describe("the great guns at a mark", () => {
  it("starts its clock at the first gun fired at the mark, not before", () => {
    const ex = markExercise("great-guns", "The great guns at a mark", { target: "cask", range: 410, off: -30, minRange: 274 });
    expect(step(ex, 10, seen({ loaded: 22 }))).toEqual([]);
    expect(ex.progress.started).toBe(false);
    const events = step(ex, 20, seen({ fired: at(1), inFlight: 1, powderLeft: 44, loaded: 21 }));
    expect(events).toEqual([{ t: 20, type: "FiringBegun" }]);
    expect(ex.progress).toMatchObject({ started: true, startT: 20, fired: 1 });
  });

  it("counts each shot that strikes the canvas or the cask once, and each of the two apart", () => {
    const ex = markExercise("great-guns", "The great guns at a mark", { target: "cask", range: 410, off: -30, minRange: 274 });
    step(ex, 20, seen({ fired: at(3), inFlight: 3, loaded: 19 }));
    step(ex, 20.5, seen({ struck: [{ flight: 1, part: "canvas", range: 350 }, { flight: 1, part: "cask", range: 350 }, { flight: 2, part: "cask", range: 350 }], inFlight: 1, loaded: 19 }));
    expect(ex.progress).toMatchObject({ hits: 2, canvas: 1, cask: 2 });
  });

  it("does not count shot fired from nearer than 300 yards, though it is fired", () => {
    const ex = markExercise("great-guns", "The great guns at a mark", { target: "cask", range: 410, off: -30, minRange: 274 });
    step(ex, 20, seen({ fired: [...at(2), ...at(1, 200)], inFlight: 3, loaded: 19 }));
    step(ex, 20.5, seen({ struck: [{ flight: 1, part: "canvas", range: 350 }, { flight: 3, part: "canvas", range: 200 }], loaded: 19 }));
    expect(ex.progress).toMatchObject({ fired: 3, near: 1, hits: 1, canvas: 1 });
  });

  it("finishes when every cartridge is fired and the last shot has fallen, timed from the first gun", () => {
    const ex = markExercise("great-guns", "The great guns at a mark", { target: "cask", range: 410, off: -30, minRange: 274 });
    step(ex, 20, seen({ fired: at(1), inFlight: 1, loaded: 21 }));
    step(ex, 21, seen({ struck: [{ flight: 1, part: "canvas", range: 350 }], loaded: 21 }));
    expect(step(ex, 300, seen({ fired: at(1), powderLeft: 0, loaded: 0, inFlight: 1 }))).toEqual([]); // the last shot still flying
    const events = step(ex, 301, seen({ powderLeft: 0, loaded: 0 }));
    expect(events).toEqual([expect.objectContaining({ type: "Finished", elapsed: 281, total: 281, penalties: 0 })]);
    expect(ex.result).toMatchObject({ accomplished: true, mark: { fired: 2, hits: 1, canvas: 1, cask: 0 } });
  });

  it("grades the hits against the master and gunner's, and the time against theirs", () => {
    const run = (hits: number, seconds: number) => {
      const ex = markExercise("great-guns", "The great guns at a mark", { target: "cask", range: 410, off: -30, minRange: 274 });
      if (ex.kind !== "mark") throw new Error("not a mark");
      ex.par = 300;
      ex.parHits = 8;
      ex.limit = 1800;
      Object.assign(ex.progress, { started: true, startT: 0, finished: true, finishT: seconds, fired: 66, hits });
      return finishedResult(ex);
    };
    expect(run(8, 340)).toMatchObject({ accomplished: true, grade: "highly creditable" });
    expect(run(9, 400)).toMatchObject({ accomplished: true, grade: "creditable" }); // more than a sixth over par's time
    expect(run(6, 300)).toMatchObject({ accomplished: true, grade: "creditable" });
    expect(run(5, 300)).toMatchObject({ accomplished: true, grade: "satisfactory" });
    expect(run(3, 300)).toMatchObject({ accomplished: false, grade: null, reason: "too few hits" });
    expect(run(8, 1900)).toMatchObject({ accomplished: false, reason: "outside the time" });
  });
});
