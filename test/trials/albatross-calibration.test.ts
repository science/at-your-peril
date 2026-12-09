import { describe, expect, it } from "vitest";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { THAMES } from "../../src/ship/classes/thames.ts";
import { CALIBRATIONS, evaluate } from "../../src/trials/calibrate.ts";
import { measureSteady } from "../../src/trials/sea-trials.ts";
import { ALBATROSS_TARGETS } from "../../src/trials/targets.ts";

describe("the Albatross class's calibration: the frigate's figures scaled by Froude's law, tender (the-first-command.md)", () => {
  const spec = CALIBRATIONS.albatross!;
  const ev = evaluate(ALBATROSS, ALBATROSS_TARGETS, spec.startKn);
  for (const { target, measured } of ev.rows) {
    it(`${target.label}: ${target.metric} ${target.value} ± ${target.tolerance}`, () => {
      expect(Math.abs(measured - target.value)).toBeLessThanOrEqual(target.tolerance);
    });
  }

  it("is calibrated as the Albatross, with her own targets", () => {
    expect(spec.cls).toBe(ALBATROSS);
    expect(spec.targets).toBe(ALBATROSS_TARGETS);
  });

  it("is slower than the Thames on a reach, with the same canvas set, but not by much more than Froude's law", () => {
    const her = measureSteady(ALBATROSS, { preset: "plain sail", twa: 90, windKn: 19 }).speedKn;
    const thames = measureSteady(THAMES, { preset: "plain sail", twa: 90, windKn: 19 }).speedKn;
    expect(her).toBeLessThan(thames);
    expect(her).toBeGreaterThan(thames * Math.sqrt(96 / 127) * 0.92);
  });

  it("heels more than the Thames close-hauled in force 5: she is tender", () => {
    const her = measureSteady(ALBATROSS, { preset: "plain sail", twa: 62, windKn: 19 }).heelDeg;
    const thames = measureSteady(THAMES, { preset: "plain sail", twa: 62, windKn: 19 }).heelDeg;
    expect(her).toBeGreaterThan(thames);
  });
});
