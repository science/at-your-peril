import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { evaluate } from "../../src/trials/calibrate.ts";
import { bestUpwind, measurePolar, measureSteady } from "../../src/trials/sea-trials.ts";

describe("Apollo-class calibration against the historical frigate figures", () => {
  const ev = evaluate(APOLLO);
  for (const { target, measured } of ev.rows) {
    it(`${target.label}: ${target.metric} ${target.value} ± ${target.tolerance}`, () => {
      expect(Math.abs(measured - target.value)).toBeLessThanOrEqual(target.tolerance);
    });
  }

  it("cannot make ground to windward closer than about six points plus leeway", () => {
    const rows = measurePolar(APOLLO, { windKn: 19, preset: "plain sail", twas: [56.25, 61.875, 67.5, 73.125, 78.75, 84.375, 90] });
    const best = bestUpwind(rows);
    expect(best.madeGoodAngle).toBeGreaterThanOrEqual(67.5);
    expect(best.madeGoodAngle).toBeLessThanOrEqual(85);
  });

  it("has a top speed in a strong breeze of no more than about 14 knots", () => {
    const r = measureSteady(APOLLO, { preset: "reefed topsails", twa: 135, windKn: 27 });
    expect(r.speedKn).toBeGreaterThan(10);
    expect(r.speedKn).toBeLessThan(14.5);
  });
});
