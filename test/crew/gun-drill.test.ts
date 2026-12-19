/**
 * The gun drill's pace (docs/design/gunnery.md, model 2; D3): how long a crew takes over a round, by
 * the kind of gun, the crew's training at the guns and how many of its men are at their stations.
 */
import { describe, expect, it } from "vitest";
import { crewPace, drillPace, gunnerySkill, reloadCycle, LOAD_S, POINT_S, RUN_OUT_S } from "../../src/crew/gun-drill.ts";
import { GUN_KINDS } from "../../src/ship/guns.ts";
import { AVERAGE_CREW } from "../../src/ship/types.ts";

const LONG_18 = GUN_KINDS["long-18"]!;

describe("the gun drill", () => {
  it("takes a round of a long 18-pounder in about two minutes for an average crew: load, run out, point", () => {
    expect(LOAD_S + RUN_OUT_S + POINT_S).toBe(120);
    expect(reloadCycle(LONG_18, 0.5)).toBeCloseTo(120, 6);
  });

  it("matches Collingwood's standard for a well-drilled crew: three broadsides in five minutes", () => {
    expect(reloadCycle(LONG_18, 0.75)).toBeCloseTo(100, 0);
  });

  it("matches the Dreadnought's crack crews: three broadsides in three and a half minutes", () => {
    expect(reloadCycle(LONG_18, 1)).toBeCloseTo(70, 0);
  });

  it("is slower for a new ship's company, and never quicker as skill falls", () => {
    expect(reloadCycle(LONG_18, 0)).toBeGreaterThan(140);
    for (let s = 0; s < 1; s += 0.05) expect(drillPace(s + 0.05)).toBeLessThanOrEqual(drillPace(s));
    expect(drillPace(0.5)).toBe(1);
  });

  it("serves a lighter gun quicker than a heavier one, and a carronade quickest", () => {
    const t = (id: string) => reloadCycle(GUN_KINDS[id]!, 0.5);
    expect(t("long-12")).toBeLessThan(t("long-18"));
    expect(t("long-9")).toBeLessThan(t("long-12"));
    expect(t("carronade-32")).toBeLessThan(t("long-9"));
  });

  // T97 (the user, 2026-12-18): quick service was the carronade's chief merit (Douglas; Carron 1779, "twice in three
  // minutes"; the Bonne-Citoyenne's 129 broadsides to the Furieuse's 70).
  it("serves a 32-pounder carronade in 0.6 of a long 18-pounder's time, a third quicker than a long 6; the 24 quicker still", () => {
    const t = (id: string) => reloadCycle(GUN_KINDS[id]!, 0.5);
    expect(t("carronade-32")).toBeCloseTo(72, 6);
    expect(t("long-6") / t("carronade-32")).toBeGreaterThanOrEqual(1.3);
    expect(t("french-long-6") / t("carronade-32")).toBeGreaterThanOrEqual(1.3);
    expect(t("carronade-24")).toBeLessThan(t("carronade-32"));
  });

  it("takes the crew's skill at the guns from its training, unless it has its own", () => {
    expect(gunnerySkill(AVERAGE_CREW)).toBe(0.5);
    expect(gunnerySkill({ ...AVERAGE_CREW, training: 0.8 })).toBe(0.8);
    expect(gunnerySkill({ ...AVERAGE_CREW, training: 0.8, gunnery: 0.3 })).toBe(0.3);
  });

  it("works a gun slower with men missing, and not at all with fewer than half its crew", () => {
    expect(crewPace(10, 10)).toBe(1);
    expect(crewPace(8, 10)).toBeCloseTo(1.25, 6);
    expect(crewPace(5, 10)).toBe(2);
    expect(crewPace(4, 10)).toBeNull();
    expect(crewPace(2, 4)).toBe(2);
    expect(crewPace(1, 4)).toBeNull();
  });
});
