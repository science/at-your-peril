/**
 * The career's seed (J6's UAT, harness: only the landing played at seed 3; the raid, the anchorage and the pickup drew
 * their own, so the run could not be played again whole). The first level begun from a career takes the seed given or
 * drawn, and the career keeps it; every later level's seed is derived from it and the count of levels begun.
 */
import { describe, expect, it } from "vitest";
import { nextCareerSeed, newCareer } from "../../src/exercise/career.ts";

describe("the career's seed", () => {
  it("the first level takes the seed given, and the career keeps it", () => {
    const r = nextCareerSeed(newCareer("Thomas Hale"), () => 3);
    expect(r.seed).toBe(3);
    expect(r.career.seed).toBe(3);
    expect(r.career.days).toBe(1);
  });

  it("later levels are derived from it, each different, and the same for the same career", () => {
    let c = nextCareerSeed(newCareer("Thomas Hale"), () => 3).career;
    const seeds: number[] = [];
    for (let i = 0; i < 4; i++) {
      const r = nextCareerSeed(c, () => { throw new Error("no draw once the career has a seed"); });
      seeds.push(r.seed);
      c = r.career;
    }
    expect(new Set([3, ...seeds]).size).toBe(5);
    expect(seeds.every((s) => Number.isInteger(s) && s >= 1)).toBe(true);
    let again = nextCareerSeed(newCareer("Another"), () => 3).career;
    const second: number[] = [];
    for (let i = 0; i < 4; i++) { const r = nextCareerSeed(again, () => 0); second.push(r.seed); again = r.career; }
    expect(second).toEqual(seeds);
  });
});

describe("the seed of a level the career hands over (src/cli/saves.ts)", () => {
  it("is the career's: the first given, later ones derived and told, and with no career the one given or drawn", async () => {
    const { careerLevelSeed } = await import("../../src/cli/saves.ts");
    let kept: ReturnType<typeof newCareer> | null = newCareer("Thomas Hale");
    const store = { where: "memory", load: () => kept, save: (c: ReturnType<typeof newCareer>) => { kept = c; } };
    expect(careerLevelSeed(store, 3, () => 99)).toEqual({ seed: 3, drawn: false });
    const second = careerLevelSeed(store, null, () => 99);
    expect(second.drawn).toBe(true);
    expect(second.seed).not.toBe(99);
    expect(second.seed).not.toBe(3);
    expect(kept!.days).toBe(2);
    // Named for this level, the seed named, the career's count still advanced.
    expect(careerLevelSeed(store, 7, () => 99)).toEqual({ seed: 7, drawn: false });
    expect(kept!.days).toBe(3);
    expect(careerLevelSeed(null, null, () => 99)).toEqual({ seed: 99, drawn: true });
  });
});
