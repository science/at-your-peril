import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { validateClass } from "../../src/ship/validate.ts";
import {
  applyPreset, carryAway, createShip, effectiveSailArea, isSet, presetNames, resolvePreset, setSailArea,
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
  it("validation catches a sail ladder that names no plan, or does not take in sail at every step", () => {
    expect(validateClass({ ...APOLLO, sailLadder: ["plain sail", "no such plan"] })).toContain('sail ladder names unknown plan "no such plan"');
    expect(validateClass({ ...APOLLO, sailLadder: ["topsails", "plain sail"] })).toContain('sail ladder: "plain sail" carries no less canvas than "topsails"');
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
    expect(effectiveSailArea(sail, { stage: "set", reef: 2, lost: false, split: false })).toBeCloseTo(sail.area * sail.reefFactors[2]!, 6);
    expect(effectiveSailArea(sail, { stage: "furled", reef: 0, lost: false, split: false })).toBe(0);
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
    expect(isSet(ship.sails["fore-topsail"]!)).toBe(false);
  });
});

describe("studding sails", () => {
  // Steel (1794) rigs every rate with studding sails: lower studding sails from the fore yard,
  // topmast and topgallant studding sails on the fore and main. None on the mizzen.
  const studding = APOLLO.sails.filter((s) => s.studding);
  it("the Apollo class carries them on the fore and main, never the mizzen", () => {
    expect(studding.map((s) => s.id).sort()).toEqual([
      "fore-lower-studding", "fore-topgallant-studding", "fore-topmast-studding",
      "main-topgallant-studding", "main-topmast-studding",
    ]);
    expect(studding.every((s) => s.kind === "square" && s.mast !== "mizzen")).toBe(true);
  });
  it("all sail is all plain sail with every studding sail besides", () => {
    const all = resolvePreset(APOLLO, "all sail"), plain = resolvePreset(APOLLO, "all plain sail");
    for (const s of APOLLO.sails) expect(all[s.id]!.set, s.id).toBe(s.studding ? true : plain[s.id]!.set);
  });
  it("no other sail plan sets them", () => {
    for (const name of presetNames(APOLLO).filter((p) => p !== "all sail")) {
      const plan = resolvePreset(APOLLO, name);
      expect(studding.some((s) => plan[s.id]!.set), name).toBe(false);
    }
  });
});
