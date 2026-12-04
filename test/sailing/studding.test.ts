/**
 * Studding sails: set outboard of the yards, they draw only with the wind abaft the beam (on
 * the weather side alone with the wind abeam or on the quarter, on both sides running), and
 * they load the spars without making them any stronger.
 */
import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { sectionStrengths } from "../../src/sailing/rig-loads.ts";
import { studdingDraw } from "../../src/sailing/step.ts";
import { measureSteady } from "../../src/trials/sea-trials.ts";
import { env, frigate, run } from "./support.ts";

const steady = (preset: string, twa: number, windKn: number) =>
  measureSteady(APOLLO, { preset, twa, windKn, seconds: 600 });
const gain = (twa: number, windKn: number) => steady("all sail", twa, windKn).speedKn - steady("all plain sail", twa, windKn).speedKn;

describe("where studding sails draw", () => {
  it("not at all forward of the beam, on one side abeam and on the quarter, on both running", () => {
    expect(studdingDraw(60)).toBe(0);
    expect(studdingDraw(-75)).toBe(0);
    expect(studdingDraw(100)).toBe(0.5);
    expect(studdingDraw(-120)).toBe(0.5);
    expect(studdingDraw(160)).toBe(1);
    expect(studdingDraw(-180)).toBe(1);
  });
  it("rises steadily between", () => {
    for (let a = 70; a < 180; a += 5) expect(studdingDraw(a + 5)).toBeGreaterThanOrEqual(studdingDraw(a));
  });
});

describe("speed under all sail", () => {
  // Some 40% more canvas running, but the wind over the deck falls as she gathers way, so the
  // speed grows far less than the canvas. (The studding-sail areas are estimates.)
  it("makes her half a knot faster or more running before a moderate breeze", () => {
    expect(gain(180, 13)).toBeGreaterThan(0.5);
  });
  it("helps with the wind on the quarter, but less than running", () => {
    const quarter = gain(135, 13);
    expect(quarter).toBeGreaterThan(0.2);
    expect(quarter).toBeLessThan(gain(180, 13));
  });
  it("does nothing close-hauled", () => {
    expect(Math.abs(gain(67.5, 13))).toBeLessThan(0.05);
  });
});

describe("studding sails and the spars", () => {
  it("do not make the spars any stronger", () => {
    const without = { ...APOLLO, sails: APOLLO.sails.filter((s) => !s.studding) };
    expect(sectionStrengths(APOLLO)).toEqual(sectionStrengths(without));
  });
  it("load them: more stress than all plain sail with the wind on the quarter", () => {
    expect(steady("all sail", 135, 19).maxStress).toBeGreaterThan(steady("all plain sail", 135, 19).maxStress * 1.15);
  });
});

describe("blanketing, running dead before the wind", () => {
  // Wind from the north, heading south: the after sails take the wind from those forward.
  const tel = run(frigate("all sail", 180, 7), env(0, 13), 60, { holdHeading: true });
  const perArea = (id: string) => Math.hypot(tel.sailForces[id]!.x, tel.sailForces[id]!.y) / APOLLO.sails.find((s) => s.id === id)!.area;
  it("the main's studding sails, reaching further out, take the wind from the fore's", () => {
    expect(perArea("fore-topmast-studding")).toBeLessThan(perArea("main-topmast-studding") * 0.8);
  });
  it("but they stand outboard of the plain sail, which takes less of it", () => {
    expect(perArea("fore-topmast-studding")).toBeGreaterThan(perArea("fore-topsail") * 1.2);
  });
  it("and nothing abaft the main's studding sails takes theirs", () => {
    expect(perArea("main-topmast-studding")).toBeGreaterThan(perArea("main-topsail"));
  });
});
