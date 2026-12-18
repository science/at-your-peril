/**
 * Patrols and the warship in the week (docs/design/the-week.md, model 5; WK6): craft keeping each district by its
 * attention, the corvette out of Saint-Malo when the coast is roused, and a frigate after her; what a day left to
 * the officers meets of them.
 */
import { describe, expect, it } from "vitest";
import { createWeek, type Week } from "../../src/exercise/week.ts";
import { reportDay } from "../../src/exercise/week-day.ts";
import { CORVETTE_AT, FRIGATE_AT, patrolsFor, rousedAbove, stepWarship } from "../../src/exercise/week-patrols.ts";
import { REST } from "../../src/exercise/week-attention.ts";

function westerly(seed = 1): Week {
  const w = createWeek(seed);
  w.weather = w.weather.map(() => ({ from: 270, force: 4 }));
  return w;
}

describe("the patrols", () => {
  it("keep each district by its attention: none at the ordinary watch, up to three craft where it is roused", () => {
    expect(patrolsFor(REST)).toEqual([]);
    expect(patrolsFor(0.35)).toEqual(["chasse-maree"]);
    expect(patrolsFor(0.55)).toEqual(["chasse-maree", "lugger"]);
    expect(patrolsFor(0.9)).toEqual(["chasse-maree", "lugger", "gun-brig"]);
  });

  it("are set each morning from the attention", () => {
    const w = westerly();
    w.attention["saint-quay"] = 0.9;
    reportDay(w, { kind: "offing" });
    expect(w.patrols["saint-quay"]!.length).toBeGreaterThan(0);
    expect(w.patrols.brehat).toEqual([]);
  });

  it("make a raid left to the officers fail more often, and the report names the craft off the battery", () => {
    let alone = 0, guarded = 0, named = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const a = westerly(seed);
      if (reportDay(a, { kind: "raid", district: "saint-brieuc", battery: "roselier" }).outcome === "destroyed") alone++;
      const b = westerly(seed);
      b.patrols["saint-brieuc"] = ["chasse-maree", "lugger", "gun-brig"];
      const r = reportDay(b, { kind: "raid", district: "saint-brieuc", battery: "roselier" });
      if (r.outcome === "destroyed") guarded++;
      if (/gun-brig/.test(r.words)) named++;
    }
    expect(guarded).toBeLessThan(alone);
    expect(named).toBe(200);
  });
});

describe("the warship", () => {
  it("measures the coast roused as the attention above the ordinary watch, summed over the districts", () => {
    const w = westerly();
    expect(rousedAbove(w.attention)).toBe(0);
    w.attention.erquy = REST + 0.5;
    expect(rousedAbove(w.attention)).toBeCloseTo(0.5);
  });

  it("the corvette sails from Saint-Malo the morning after the coast passes 1.5, to search where the noise was last", () => {
    const w = westerly();
    w.attention.brehat = REST + CORVETTE_AT - 0.1;
    stepWarship(w, "brehat");
    expect(w.corvette).toBeUndefined();
    w.attention.brehat = REST + CORVETTE_AT + 0.1;
    stepWarship(w, "brehat");
    expect(w.corvette).toEqual({ from: w.day + 1, searching: "brehat" });
  });

  it("a frigate is ordered round from Brest past 2.5, and comes two days later", () => {
    const w = westerly();
    for (const d of ["brehat", "saint-quay", "saint-brieuc"] as const) w.attention[d] = REST + (FRIGATE_AT + 0.3) / 3;
    stepWarship(w, "saint-quay");
    expect(w.frigate).toEqual({ from: w.day + 2 });
  });

  it("met on a day left to the officers, they keep away from her, as the orders say, and nothing is done there", () => {
    const w = westerly();
    w.corvette = { from: 1, searching: "saint-brieuc" };
    const r = reportDay(w, { kind: "raid", district: "saint-brieuc", battery: "roselier" });
    expect(r.outcome).toBe("avoided");
    expect(r.words).toMatch(/corvette/);
    expect(w.targets.roselier).toBe("standing");
    expect(w.wounded + w.killed).toBe(0);
  });
});
