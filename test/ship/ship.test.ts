import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { validateClass } from "../../src/ship/validate.ts";
import {
  applyPreset, carryAway, createShip, effectiveSailArea, presetNames, resolvePreset, setSailArea,
} from "../../src/ship/ship.ts";

describe("ship class data", () => {
  it("the Apollo class validates", () => {
    expect(validateClass(APOLLO)).toEqual([]);
  });
  it("validation catches a sail on a missing spar and a bad preset", () => {
    const bad = {
      ...APOLLO,
      sails: [...APOLLO.sails, { ...APOLLO.sails[0]!, id: "ghost", section: "nowhere" }],
      presets: { ...APOLLO.presets, broken: [{ sail: "no-such-sail" }] },
    };
    const errors = validateClass(bad);
    expect(errors.some((e: string) => e.includes("ghost"))).toBe(true);
    expect(errors.some((e: string) => e.includes("no-such-sail"))).toBe(true);
  });
  it("has historical dimensions (Apollo, 1798: gundeck 145 ft, beam 38 ft 4 in)", () => {
    expect(APOLLO.historical.gundeckFt).toBe(145);
    expect(APOLLO.hull.beam).toBeCloseTo(11.68, 2);
  });
});

describe("sail plans", () => {
  it("offers the standard presets", () => {
    expect(presetNames(APOLLO)).toEqual(expect.arrayContaining([
      "bare poles", "storm staysails", "close-reefed topsails", "courses and close-reefed topsails",
      "double-reefed topsails", "reefed topsails", "topsails", "plain sail", "all plain sail",
    ]));
  });
  it("resolves a preset to individual sails, furling everything else", () => {
    const plan = resolvePreset(APOLLO, "topsails");
    expect(plan["main-topsail"]).toEqual({ set: true, reef: 0 });
    expect(plan["main-course"]).toEqual({ set: false, reef: 0 });
  });
  it("sail area grows from bare poles to all plain sail, and reefs reduce it", () => {
    const ship = createShip(APOLLO, { name: "Test" });
    const area = (preset: string) => { applyPreset(ship, APOLLO, preset); return setSailArea(ship, APOLLO); };
    expect(area("bare poles")).toBe(0);
    const reefed = area("reefed topsails"), full = area("plain sail"), all = area("all plain sail");
    expect(reefed).toBeLessThan(full);
    expect(full).toBeLessThan(all);
    expect(full).toBeGreaterThan(1400);
    expect(full).toBeLessThan(2200);
  });
  it("effective area accounts for reefs", () => {
    const sail = APOLLO.sails.find((s) => s.id === "main-topsail")!;
    expect(effectiveSailArea(sail, { set: true, reef: 2, lost: false })).toBeCloseTo(sail.area * sail.reefFactors[2]!, 6);
    expect(effectiveSailArea(sail, { set: false, reef: 0, lost: false })).toBe(0);
  });
});

describe("carrying away", () => {
  it("losing a topmast takes the topgallant mast and their sails with it", () => {
    const ship = createShip(APOLLO, { name: "Test" });
    applyPreset(ship, APOLLO, "all plain sail");
    const lost = carryAway(ship, APOLLO, "fore-top");
    expect(lost).toEqual(expect.arrayContaining(["fore-top", "fore-topgallant"]));
    expect(ship.sails["fore-topsail"]!.lost).toBe(true);
    expect(ship.sails["fore-topgallant"]!.lost).toBe(true);
    expect(ship.sails["fore-course"]!.lost).toBe(false);
    applyPreset(ship, APOLLO, "plain sail");
    expect(ship.sails["fore-topsail"]!.set).toBe(false);
  });
});
