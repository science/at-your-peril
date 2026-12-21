/**
 * The armed lugger calibrated (the-first-command.md, S5): the cutter's targets scaled by Froude's law
 * to her waterline, and the period's remarks that luggers outsailed square-rigged vessels close-hauled
 * and on a reach (first-command-ships.md, 3.4).
 */
import { describe, expect, it } from "vitest";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { LUGGER } from "../../src/ship/classes/lugger.ts";
import { CALIBRATIONS, evaluate } from "../../src/trials/calibrate.ts";
import { measureSteady } from "../../src/trials/sea-trials.ts";
import { LUGGER_TARGETS } from "../../src/trials/targets.ts";
import { helmUnder } from "./helm.ts";
import { estimateWeatherliness } from "../../src/orders/orders.ts";

describe("the armed lugger's calibration: the cutter's figures scaled to her waterline", () => {
  const spec = CALIBRATIONS.lugger!;
  const ev = evaluate(LUGGER, LUGGER_TARGETS, spec.startKn);
  for (const { target, measured } of ev.rows) {
    it(`${target.label}: ${target.metric} ${target.value} ± ${target.tolerance}`, () => {
      expect(Math.abs(measured - target.value)).toBeLessThanOrEqual(target.tolerance);
    });
  }

  it("is calibrated as the lugger, with her own targets", () => {
    expect(spec.cls).toBe(LUGGER);
    expect(spec.targets).toBe(LUGGER_TARGETS);
  });

  // Balance (helm.ts): lee helm, the bow falling off when the helm is let go, is the dangerous fault.
  // Close-hauled in forces 3 to 5 under every plan of her ladder that she would carry there, she is
  // held with little lee helm and well under half her helm; under plain sail in force 4 she is nearly
  // neutral (positive is lee helm).
  for (const [windKn, plans] of [[8.5, ["plain sail", "lugs", "reefed lugs"]], [13.5, ["plain sail", "lugs", "reefed lugs", "double-reefed lugs"]], [19, ["lugs", "reefed lugs", "double-reefed lugs", "close-reefed lugs"]]] as const) {
    for (const preset of plans) {
      it(`is held close-hauled in ${windKn} knots under ${preset} with little lee helm`, () => {
        const { helm, twaHeld } = helmUnder(LUGGER, preset, 62, windKn);
        expect(Math.abs(twaHeld - 62)).toBeLessThan(3);
        expect(helm).toBeLessThan(3);
        expect(helm).toBeGreaterThan(-17.5);
      });
    }
  }

  it("is nearly neutral under plain sail close-hauled in force 4", () => {
    expect(Math.abs(helmUnder(LUGGER, "plain sail", 62, 13.5).helm)).toBeLessThan(3);
  });

  // The first command's weather is a light breeze, force 2 rising to 3. The brig gains on her only
  // running (first-command-ships.md, 3.4), which is why the level springs her mainmast in the gale.
  // Close-hauled she weathers her (below): at the brig's six points the brig under all plain sail is a tenth of a knot
  // the faster through the water, but the lugger lies some ten degrees closer (T141 part 2).
  it("in the level's force 3 she outsails the brig on a reach, but not running", () => {
    for (const twa of [90, 135]) {
      const her = measureSteady(LUGGER, { preset: "plain sail", twa, windKn: 8.5 }).speedKn;
      expect(her, `${twa}°`).toBeGreaterThan(measureSteady(ALBATROSS, { preset: twa >= 90 ? "all sail" : "all plain sail", twa, windKn: 8.5 }).speedKn);
    }
    const running = measureSteady(LUGGER, { preset: "plain sail", twa: 170, windKn: 8.5 }).speedKn;
    expect(running).toBeLessThan(measureSteady(ALBATROSS, { preset: "all sail", twa: 170, windKn: 8.5 }).speedKn);
  });

  it("outsails the brig-sloop close-hauled and on a reach in force 4, each under plain sail", () => {
    for (const twa of [62, 90]) {
      const her = measureSteady(LUGGER, { preset: "plain sail", twa, windKn: 13.5 }).speedKn;
      const brig = measureSteady(ALBATROSS, { preset: "plain sail", twa: Math.max(twa, 67.5), windKn: 13.5 }).speedKn;
      expect(her, `${twa}°`).toBeGreaterThan(brig);
    }
  });

  // T141 part 2 (the user, 2026-12-20): the lugger weathers the brig, each lying where her crew sails her
  // close-hauled. What she makes good to windward: her speed there along the line she makes good, leeway counted.
  for (const windKn of [8.5, 13.5]) {
    it(`weathers the brig-sloop close-hauled in ${windKn} knots, each under plain sail`, () => {
      const madeGood = (cls: typeof LUGGER) => {
        const w = estimateWeatherliness(cls, "plain sail", windKn);
        const speed = measureSteady(cls, { preset: "plain sail", twa: w.closeHauledTwa, windKn }).speedKn;
        return speed * Math.cos((w.madeGoodTwa * Math.PI) / 180);
      };
      expect(madeGood(LUGGER)).toBeGreaterThan(madeGood(ALBATROSS));
    });
  }
});
