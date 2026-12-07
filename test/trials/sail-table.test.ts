import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { BEAUFORT } from "../../src/weather/beaufort.ts";
import { classFingerprint, measurePlan, tabledPlan } from "../../src/trials/sail-table.ts";
import { SAIL_TABLES } from "../../src/trials/sail-tables/index.ts";

// If these fail after a change to the ship class or the sailing model: npx tsx src/trials/sail-table.ts
describe("the master's sail table", () => {
  const table = SAIL_TABLES[APOLLO.id]!;

  it("is current for the Apollo class as she is now", () => {
    expect(table).toBeDefined();
    expect(table.fingerprint).toBe(classFingerprint(APOLLO));
    expect(table.presets).toEqual(Object.keys(APOLLO.presets));
  });

  // A few cells across the table, compared with live trials: a change to the sailing model shows here.
  const samples: [string, number, number][] = [
    ["all sail", 4, 180],
    ["all plain sail", 5, 90],
    ["reefed topsails", 7, 61.875],
    ["courses and close-reefed topsails", 9, 135],
  ];
  for (const [preset, force, twa] of samples) {
    it(`agrees with a live trial: ${preset}, force ${force}, ${twa}° off the wind`, () => {
      const [speed, stress] = tabledPlan(APOLLO, preset, force, twa)!;
      const [liveSpeed, liveStress] = measurePlan(APOLLO, preset, twa, BEAUFORT[force]!.maxKn);
      expect(speed).toBeCloseTo(liveSpeed, 2);
      expect(stress).toBeCloseTo(liveStress, 2);
    });
  }

  it("is not made stale by the sail ladder, which plays no part in her sailing", () => {
    expect(classFingerprint({ ...APOLLO, sailLadder: ["bare poles"] })).toBe(classFingerprint(APOLLO));
  });

  it("is not made stale by the boats she carries, which play no part in her sailing", () => {
    expect(classFingerprint({ ...APOLLO, boats: [] })).toBe(classFingerprint(APOLLO));
    const { boats: _, ...without } = APOLLO;
    expect(classFingerprint(without)).toBe(classFingerprint(APOLLO));
  });

  it("is not made stale by her guns, which play no part in her sailing (gunnery.md, D2)", () => {
    expect(classFingerprint({ ...APOLLO, armament: [] })).toBe(classFingerprint(APOLLO));
    const { armament: _, ...without } = APOLLO;
    expect(classFingerprint(without)).toBe(classFingerprint(APOLLO));
  });

  it("is ignored for a class that has changed since it was made", () => {
    const changed = { ...APOLLO, presets: { ...APOLLO.presets, "new plan": [] } };
    expect(tabledPlan(changed, "all sail", 4, 180)).toBeNull();
  });
});
