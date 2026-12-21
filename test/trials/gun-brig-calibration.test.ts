/**
 * The gun-brig's calibration (the-first-command.md, "The situation"): the brig-sloop's figures scaled
 * by Froude's law to her waterline, a tenth slower ("a slow sailer"), and crank. The sloop must be
 * faster than both escorts (the plan's pushback 2), on every point, in the level's weather.
 */
import { describe, expect, it } from "vitest";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { GUN_BRIG } from "../../src/ship/classes/gun-brig.ts";
import { CALIBRATIONS, evaluate } from "../../src/trials/calibrate.ts";
import { measureSteady } from "../../src/trials/sea-trials.ts";
import { GUN_BRIG_TARGETS } from "../../src/trials/targets.ts";
import { helmUnder } from "./helm.ts";
import { estimateWeatherliness } from "../../src/orders/orders.ts";

describe("the gun-brig's calibration: the brig-sloop's figures scaled to her waterline, slower, crank", () => {
  const spec = CALIBRATIONS["gun-brig"]!;
  const ev = evaluate(GUN_BRIG, GUN_BRIG_TARGETS, spec.startKn);
  for (const { target, measured } of ev.rows) {
    it(`${target.label}: ${target.metric} ${target.value} ± ${target.tolerance}`, () => {
      expect(Math.abs(measured - target.value)).toBeLessThanOrEqual(target.tolerance);
    });
  }

  it("is calibrated as the gun-brig, with her own targets", () => {
    expect(spec.cls).toBe(GUN_BRIG);
    expect(spec.targets).toBe(GUN_BRIG_TARGETS);
  });

  it("heels more than the brig-sloop close-hauled in force 5: she is crank", () => {
    const her = measureSteady(GUN_BRIG, { preset: "plain sail", twa: 62, windKn: 19 }).heelDeg;
    expect(her).toBeGreaterThan(measureSteady(ALBATROSS, { preset: "plain sail", twa: 62, windKn: 19 }).heelDeg);
  });

  for (const windKn of [5, 8.5, 13.5]) {
    it(`the brig-sloop outsails her on every point in ${windKn} knots, each under the same plan`, () => {
      for (const twa of [68, 90, 135, 170]) {
        const preset = twa >= 90 ? "all sail" : "all plain sail";
        const her = measureSteady(GUN_BRIG, { preset, twa, windKn }).speedKn;
        expect(her, `${twa}°`).toBeLessThan(measureSteady(ALBATROSS, { preset, twa, windKn }).speedKn);
      }
    });
  }

  // A brig is sailed by her square sails: six points, as the brig-sloop (T141 part 2, the user, 2026-12-21).
  for (const windKn of [5, 8.5, 13.5]) {
    it(`lies six points off the wind close-hauled in ${windKn} knots, as the brig-sloop`, () => {
      expect(estimateWeatherliness(GUN_BRIG, "plain sail", windKn).closeHauledTwa).toBe(67.5);
    });
  }
});

describe("the gun-brig under her helmsman", () => {
  it("is held close-hauled in force 5 under plain sail with a little weather helm", () => {
    const { helm, twaHeld, speedKn } = helmUnder(GUN_BRIG, "plain sail", 62, 19);
    expect(Math.abs(twaHeld - 62)).toBeLessThan(3);
    expect(speedKn).toBeGreaterThan(4);
    expect(helm).toBeLessThan(1);
    expect(helm).toBeGreaterThan(-12);
  });

  for (const preset of ["all plain sail", "topsails", "reefed topsails", "double-reefed topsails"]) {
    for (const windKn of [8.5, 19]) {
      it(`is held close-hauled in ${windKn} knots under ${preset} with less than half her helm`, () => {
        const { helm, twaHeld } = helmUnder(GUN_BRIG, preset, 64, windKn);
        expect(Math.abs(twaHeld - 64)).toBeLessThan(3);
        expect(Math.abs(helm)).toBeLessThan(GUN_BRIG.rudder.maxAngle / 2);
      });
    }
  }
});
