import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { THAMES } from "../../src/ship/classes/thames.ts";
import { CALIBRATIONS, evaluate } from "../../src/trials/calibrate.ts";
import { bestUpwind, measurePolar, measureSteady } from "../../src/trials/sea-trials.ts";
import { THAMES_TARGETS } from "../../src/trials/targets.ts";

describe("the Thames class's calibration: the frigate's figures scaled by Froude's law (gunnery.md, D7)", () => {
  const spec = CALIBRATIONS.thames!;
  const ev = evaluate(THAMES, THAMES_TARGETS, spec.startKn);
  for (const { target, measured } of ev.rows) {
    it(`${target.label}: ${target.metric} ${target.value} ± ${target.tolerance}`, () => {
      expect(Math.abs(measured - target.value)).toBeLessThanOrEqual(target.tolerance);
    });
  }

  it("is calibrated as the Thames, with her own targets", () => {
    expect(spec.cls).toBe(THAMES);
    expect(spec.targets).toBe(THAMES_TARGETS);
  });

  it("is a little slower than the Apollo on a reach and a run, with the same canvas set", () => {
    for (const [twa, preset] of [[90, "plain sail"], [135, "all plain sail"]] as const) {
      const her = measureSteady(THAMES, { preset, twa, windKn: 19 }).speedKn;
      const apollo = measureSteady(APOLLO, { preset, twa, windKn: 19 }).speedKn;
      expect(her).toBeLessThan(apollo);
      expect(her).toBeGreaterThan(apollo * 0.85);
    }
  });

  it("is no closer-winded than the Apollo", () => {
    const twas = [56.25, 61.875, 67.5, 73.125, 78.75, 84.375, 90];
    const her = bestUpwind(measurePolar(THAMES, { windKn: 19, preset: "plain sail", twas }));
    const apollo = bestUpwind(measurePolar(APOLLO, { windKn: 19, preset: "plain sail", twas }));
    expect(her.madeGoodAngle).toBeGreaterThanOrEqual(apollo.madeGoodAngle - 1);
    expect(her.vmgKn).toBeLessThan(apollo.vmgKn);
  });
});
