/**
 * The last rounds at the mark (the user's UAT, 2026-12-09). The day's last cartridge goes into a gun
 * as it is loaded, so when the gunner reports the powder gone each gun that has fired still holds a
 * round. The user ceased fire at that report, and the trial could never end: it waited for those
 * rounds to be fired. Now the gunner says they are in the guns, and the trial ends when the captain
 * gives them up (ceases fire, secures the guns or beats the retreat), saying how many were left.
 */
import { describe, expect, it } from "vitest";
import { markExercise, stepExercise, type GunnerySeen } from "../../src/exercise/exercise.ts";
import { createObject } from "../../src/objects/objects.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { finishedResult } from "../../src/exercise/result.ts";
import { ceaseFiring, gunnerySeen, runOutAndFire } from "../../src/orders/firing.ts";
import { gunsOf, secureGuns } from "../../src/orders/guns.ts";
import { beatRetreat, beatToQuarters, CLEAR_FOR_ACTION } from "../../src/orders/quarters.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { frigateAtSea, sail } from "../orders/support.ts";

/** At quarters, the day's powder all served out, each starboard gun fired and loaded again with the last of it, firing as they bear. */
function lastRounds(): World {
  const w = frigateAtSea({ preset: "topsails", windKn: 10, speedKn: 4 });
  beatToQuarters(w);
  sail(w, CLEAR_FOR_ACTION + 1);
  const st = gunsOf(ours(w));
  st.target = "cask";
  st.powder = { blank: false, issued: 66, left: 0, told: "out" };
  for (const [id, s] of Object.entries(st.state)) if (id.includes("starboard")) s.fired = true;
  st.fire = "as-they-bear";
  return w;
}

describe("the last rounds in the guns", () => {
  it("are still to be fired while the guns fire as they bear", () => {
    expect(gunnerySeen(lastRounds(), [], "cask")).toMatchObject({ powderLeft: 0, loaded: 22, kept: 0 });
  });

  it("are given up when the captain ceases fire, and counted again if he orders fire once more", () => {
    const w = lastRounds();
    expect(ceaseFiring(w)).toEqual({ ok: true });
    expect(gunnerySeen(w, [], "cask")).toMatchObject({ loaded: 0, kept: 22 });
    runOutAndFire(w, "starboard", "as-they-bear");
    expect(gunnerySeen(w, [], "cask")).toMatchObject({ loaded: 22, kept: 0 });
  });

  it("are given up when the guns are secured, or the retreat is beaten", () => {
    const secured = lastRounds();
    secureGuns(secured);
    expect(gunnerySeen(secured, [], "cask")).toMatchObject({ loaded: 0, kept: 22 });
    const retreat = lastRounds();
    expect(beatRetreat(retreat)).toEqual({ ok: true });
    expect(gunnerySeen(retreat, [], "cask")).toMatchObject({ loaded: 0, kept: 22 });
  });

  it("are not given up by a cease fire while there is powder still to serve", () => {
    const w = lastRounds();
    gunsOf(ours(w)).powder!.left = 10;
    ceaseFiring(w);
    expect(gunnerySeen(w, [], "cask")).toMatchObject({ loaded: 22, kept: 0 });
  });

  it("are named in the gunner's report that the powder is gone", () => {
    const w = lastRounds();
    gunsOf(ours(w)).powder!.told = null;
    const out = sail(w, 0.5).find((e) => e.type === "PowderOut")!;
    expect(out.data).toMatchObject({ inGuns: 22 });
    expect(describeEvent(out, w)).toBe("First lieutenant: That's the last of the powder served out, sir: twenty-two guns have a round in them still.");
    expect(describeEvent({ ...out, data: { issued: 66, blank: false, inGuns: 0 } }, w)).toBe("First lieutenant: The powder's all gone, sir: the gunner has no more filled cartridges.");
  });
});

describe("the trial at the mark, the last rounds given up", () => {
  const cask = createObject("cask", { id: "cask", name: "the cask", x: 0, y: 0 });
  const here = { x: 0, y: 600 };
  const seen = (o: Partial<GunnerySeen> = {}): GunnerySeen => ({ target: "cask", fired: [], struck: [], effective: [], inFlight: 0, powderLeft: 66, loaded: 0, kept: 0, ...o });

  it("finishes once the last shot fired has fallen, and keeps the count of rounds left in the guns", () => {
    const ex = markExercise("great-guns", "The great guns at a mark", { target: "cask", range: 410, off: -30, minRange: 274 });
    const step = (t: number, g: GunnerySeen) => stepExercise(ex, [cask], here, here, 0, 0.5, t, [], [], null, g);
    step(20, seen({ fired: [500], inFlight: 1, loaded: 21 }));
    expect(step(300, seen({ powderLeft: 0, loaded: 22 }))).toEqual([]); // the last rounds still to be fired
    expect(step(301, seen({ powderLeft: 0, kept: 22, inFlight: 1 }))).toEqual([]); // given up, a shot still flying
    expect(step(302, seen({ powderLeft: 0, kept: 22 }))).toEqual([expect.objectContaining({ type: "Finished", elapsed: 282 })]);
    expect(ex.kind === "mark" && ex.progress.kept).toBe(22);
  });

  it("may be highly creditable with rounds left in the guns: the time does not grade, so leaving them unfired gains nothing (the user's UAT, 2026-12-10)", () => {
    const run = (hits: number, kept: number) => {
      const ex = markExercise("great-guns", "The great guns at a mark", { target: "cask", range: 410, off: -30, minRange: 274 });
      if (ex.kind !== "mark") throw new Error("not a mark");
      Object.assign(ex, { par: 300, parHits: 4, limit: 1800 });
      Object.assign(ex.progress, { started: true, startT: 0, finished: true, finishT: 200, fired: 66, hits, kept, effective: 30 });
      return finishedResult(ex);
    };
    expect(run(4, 0)).toMatchObject({ accomplished: true, grade: "highly creditable" });
    expect(run(4, 22)).toMatchObject({ accomplished: true, grade: "highly creditable" });
    expect(run(2, 22)).toMatchObject({ accomplished: true, grade: "creditable" });
    expect(run(1, 22)).toMatchObject({ accomplished: true, grade: "satisfactory" });
  });

  it("says in the first lieutenant's report how many rounds were left in the guns", () => {
    const w = createTrial("great-guns", 1, { par: false });
    const ex = w.exercise!;
    if (ex.kind !== "mark") throw new Error("not a mark");
    Object.assign(ex.progress, { started: true, startT: 0, finished: true, finishT: 300, fired: 66, hits: 1, canvas: 1, kept: 22 });
    const text = describeEvent({ t: 300, type: "Finished", significance: 3, data: { elapsed: 300, penalties: 0, total: 300 } }, w)!;
    expect(text).toMatch(/^First lieutenant: The last shot's fallen, sir: 66 rounds in 5 minutes, and 22 left in the guns;/);
  });
});
