/**
 * The normal way and the smart way (docs/design/the-smart-way.md). Par is the master's own time
 * sailing a trial the normal way. A trial that has a smart way is sailed by it here too, from the
 * same start in the same wind, and it must beat par by a clear margin at every seed tried: then
 * the level has a way for the player to outdo the master. A trial with no smart way yet is listed
 * with the idea it is owed, so that none is forgotten.
 */
import { describe, expect, it } from "vitest";
import { computePar } from "../../src/exercise/par.ts";
import { createTrial, MARK_ALLOWED, TRIALS } from "../../src/exercise/trials.ts";
import { pilotageTrial } from "../../src/cli/pilotage-level.ts";
import { MARK_PAR_HITS } from "../../src/exercise/exercise.ts";
import { MARK_PASS } from "../../src/exercise/result.ts";
import { CANDIDATE_WAYS, normalWay, sailBy, SMART_WAYS, type Way } from "../../src/exercise/ways.ts";
import { seedsOf } from "../../scripts/ways.ts";

/** Seeds each smart way is proved at. The long trials at one seed, for the suite's time. */
const SEEDS: Record<string, number[]> = { pilotage: [1, 2, 3], "out-and-back": [1, 2], "out-and-back-tide": [1], "bring-to": [1], triangle: [1], "great-guns": [1, 2, 3, 4], boat: [1, 2] };

const isWay = (x: Way | { owed: string }): x is Way => "begin" in x;

describe("every trial has a smart way, or names the idea it is owed", () => {
  it("lists every trial, and no trial that does not exist", () => {
    // The sea trials off Plymouth, and the pilotage trial on its own coast (the-coast.md, CS12).
    expect(Object.keys(SMART_WAYS).sort()).toEqual([...Object.keys(TRIALS), "pilotage"].sort());
  });
  for (const [trial, way] of Object.entries(SMART_WAYS)) {
    it(`${trial}: ${isWay(way) ? `the smart way is "${way.name}"` : "none yet, and the idea owed is written down"}`, () => {
      if (isWay(way)) {
        expect(way.idea.length).toBeGreaterThan(20);
        expect(SEEDS[trial]?.length, "seeds to prove it at").toBeGreaterThan(0);
      } else expect(way.owed.length).toBeGreaterThan(20);
    });
  }
});

describe("the candidates: ways tried that do not yet beat par", () => {
  it("each is for a trial that exists and has no smart way yet", () => {
    for (const trial of Object.keys(CANDIDATE_WAYS)) {
      expect(Object.keys(TRIALS), trial).toContain(trial);
      expect(isWay(SMART_WAYS[trial]!), `${trial}: a way that beats par belongs in SMART_WAYS`).toBe(false);
    }
  });
  it("the hoy by the intercept finishes the trial, touching her no more than par does", () => {
    const w = createTrial("hoy", 1, { par: false });
    const par = computePar(w), smart = sailBy(w, CANDIDATE_WAYS.hoy!);
    expect(smart.time).not.toBeNull();
    expect(smart.touches).toBeLessThanOrEqual(par.touches);
  });
  it("the report reads its seeds as a list or a range", () => {
    expect(seedsOf("1-3")).toEqual([1, 2, 3]);
    expect(seedsOf("1,4,6-7")).toEqual([1, 4, 6, 7]);
  });
});

describe("par is the normal way", () => {
  it("the master's own run by the normal way is par, to the half second", () => {
    const w = createTrial("out-and-back", 1, { par: false });
    expect(sailBy(w, normalWay(w.exercise!)).time).toBe(computePar(w).time);
  });
});

describe("the smart way beats par", () => {
  for (const [trial, way] of Object.entries(SMART_WAYS)) {
    if (!isWay(way) || trial === "great-guns") continue; // judged on hits, below
    for (const seed of SEEDS[trial] ?? []) {
      it(`${trial}, seed ${seed}: "${way.name}" is a minute or more inside par, with no more touches`, () => {
        const w = trial === "pilotage" ? pilotageTrial(seed, { par: false }) : createTrial(trial, seed, { par: false });
        const par = computePar(w), smart = sailBy(w, way);
        expect(par.time, "par").not.toBeNull();
        expect(smart.time, "the smart way finishes").not.toBeNull();
        expect(par.time! - smart.time!).toBeGreaterThanOrEqual(60);
        expect(smart.touches).toBeLessThanOrEqual(par.touches);
      });
    }
  }
});

/**
 * At the mark par is hits on the cask, not time (the-mark-scored.md, K3, K5): the smart way, holding
 * fire until within 400 yards and coming again, must reach par far more often than the master's way,
 * pass every time, and finish inside the time allowed.
 */
describe("the smart way at the mark beats par on the cask", () => {
  it(`"${(SMART_WAYS["great-guns"] as Way).name}": more hits than the master's way, par reached far more often, inside the time allowed`, () => {
    const way = SMART_WAYS["great-guns"] as Way;
    const runs = { normal: [] as number[], smart: [] as number[] };
    for (const seed of SEEDS["great-guns"]!) {
      const w = createTrial("great-guns", seed, { par: false });
      for (const again of [0, 1]) {
        const normal = sailBy(w, normalWay(w.exercise!), again), smart = sailBy(w, way, again);
        expect(smart.time, `seed ${seed}, again ${again}: the smart way finishes`).not.toBeNull();
        expect(smart.time!).toBeLessThanOrEqual(MARK_ALLOWED);
        expect(smart.effective!).toBeGreaterThanOrEqual(MARK_PASS);
        runs.normal.push(normal.hits ?? 0);
        runs.smart.push(smart.hits!);
      }
    }
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const reach = (xs: number[]) => xs.filter((h) => h >= MARK_PAR_HITS).length;
    expect(mean(runs.smart)).toBeGreaterThanOrEqual(mean(runs.normal) + 1);
    expect(reach(runs.smart)).toBeGreaterThanOrEqual(reach(runs.normal) + 3);
  });
});
