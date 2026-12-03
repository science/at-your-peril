import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { rigCheck, carryAwayRate } from "../../src/sailing/rig-loads.ts";
import { createShip } from "../../src/ship/ship.ts";
import { measureSteady } from "../../src/trials/sea-trials.ts";

const maxStress = (preset: string, windKn: number, twa = 67.5) =>
  measureSteady(APOLLO, { preset, twa, windKn, seconds: 400 }).maxStress;

// Beaufort's 1806 scale defined forces 5–9 by the canvas a well-conditioned man-of-war could
// just carry "in chase, full and by": 5 royals; 6 single-reefed topsails and topgallants;
// 7 double-reefed topsails and jib; 8 treble-reefed topsails; 9 close-reefed topsails and
// courses. So each force's canvas holds at the top of that force and is overpressed at the
// top of the next. Close-hauled throughout.
const BEAUFORT_TOP_KN = { 5: 21, 6: 27, 7: 33, 8: 40, 9: 47 } as const;
const CAN_CARRY: [string, keyof typeof BEAUFORT_TOP_KN][] = [
  ["all plain sail", 5],
  ["reefed topsails and topgallants", 6],
  ["double-reefed topsails", 7],
  ["courses and close-reefed topsails", 9],
];

describe("spar stress", () => {
  it("plain sail in a fresh breeze is well within the spars' strength", () => {
    expect(maxStress("plain sail", 19)).toBeLessThan(0.8);
  });
  for (const [preset, force] of CAN_CARRY) {
    it(`${preset} can be carried full and by at the top of force ${force}`, () => {
      expect(maxStress(preset, BEAUFORT_TOP_KN[force])).toBeLessThanOrEqual(1);
    });
  }
  for (const [preset, force] of CAN_CARRY.slice(0, 3)) {
    it(`${preset} is overpressed at the top of force ${force + 1}`, () => {
      expect(maxStress(preset, BEAUFORT_TOP_KN[(force + 1) as keyof typeof BEAUFORT_TOP_KN])).toBeGreaterThan(1);
    });
  }
});

describe("carrying away", () => {
  it("never happens below the limit", () => {
    expect(carryAwayRate(0.95)).toBe(0);
  });
  it("happens sooner the harder she is pressed", () => {
    expect(carryAwayRate(1.3)).toBeGreaterThan(carryAwayRate(1.1) * 5);
    expect(1 / carryAwayRate(1.1)).toBeGreaterThan(300); // minutes of grace when slightly over
    expect(1 / carryAwayRate(1.5)).toBeLessThan(60);
  });
  it("takes the overloaded section (and everything above) when it goes, deterministically", () => {
    const go = (seed: number) => {
      const ship = createShip(APOLLO, { name: "t", preset: "all plain sail" });
      const rng = new Rng(seed);
      const stress = { "fore-topgallant": 1.5, "main-topgallant": 0.5 };
      for (let t = 0; t < 600; t += 0.5) {
        const lost = rigCheck(ship, APOLLO, stress, 0.5, rng);
        if (lost.length) return { t, lost };
      }
      return undefined;
    };
    const a = go(3);
    expect(a).toBeDefined();
    expect(a!.lost[0]!.section).toBe("fore-topgallant");
    expect(a!.lost[0]!.sails).toEqual(expect.arrayContaining(["fore-topgallant", "fore-royal"]));
    expect(go(3)).toEqual(a);
  });
});
