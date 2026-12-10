/**
 * The chasse-marée calibrated (the-first-command.md, S5): the cutter's targets scaled by Froude's law
 * to her waterline and a tenth slower for her cargo; slower than the armed lugger, and slower than the
 * brig-sloop off the wind (first-command-ships.md, 4.3).
 */
import { describe, expect, it } from "vitest";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { CHASSE_MAREE } from "../../src/ship/classes/chasse-maree.ts";
import { LUGGER } from "../../src/ship/classes/lugger.ts";
import { CALIBRATIONS, evaluate } from "../../src/trials/calibrate.ts";
import { measureSteady } from "../../src/trials/sea-trials.ts";
import { CHASSE_MAREE_TARGETS } from "../../src/trials/targets.ts";
import { helmUnder } from "./helm.ts";

describe("the chasse-marée's calibration: the cutter's figures scaled to her waterline, laden", () => {
  const spec = CALIBRATIONS["chasse-maree"]!;
  const ev = evaluate(CHASSE_MAREE, CHASSE_MAREE_TARGETS, spec.startKn);
  for (const { target, measured } of ev.rows) {
    it(`${target.label}: ${target.metric} ${target.value} ± ${target.tolerance}`, () => {
      expect(Math.abs(measured - target.value)).toBeLessThanOrEqual(target.tolerance);
    });
  }

  it("is calibrated as the chasse-marée, with her own targets", () => {
    expect(spec.cls).toBe(CHASSE_MAREE);
    expect(spec.targets).toBe(CHASSE_MAREE_TARGETS);
  });

  it("is slower than the armed lugger close-hauled and on a reach, and than the brig-sloop on a broad reach, in force 4", () => {
    for (const twa of [62, 90, 135]) {
      const her = measureSteady(CHASSE_MAREE, { preset: "plain sail", twa, windKn: 13.5 }).speedKn;
      expect(her, `${twa}°`).toBeLessThan(measureSteady(LUGGER, { preset: "plain sail", twa, windKn: 13.5 }).speedKn);
    }
    const broad = measureSteady(CHASSE_MAREE, { preset: "plain sail", twa: 135, windKn: 13.5 }).speedKn;
    expect(broad).toBeLessThan(measureSteady(ALBATROSS, { preset: "all plain sail", twa: 135, windKn: 13.5 }).speedKn);
  });

  // The first command's weather, force 2 rising to 3: the sloop can run down a merchant that does not
  // reach the fog, on whatever point she sails (the-first-command.md, "The convoy").
  it("in the level's force 3 the brig-sloop outsails her on every point the brig will lie", () => {
    for (const twa of [68, 90, 135, 170]) {
      const her = measureSteady(CHASSE_MAREE, { preset: "plain sail", twa, windKn: 8.5 }).speedKn;
      expect(her, `${twa}°`).toBeLessThan(measureSteady(ALBATROSS, { preset: twa >= 90 ? "all sail" : "all plain sail", twa, windKn: 8.5 }).speedKn);
    }
  });

  for (const [windKn, plans] of [[8.5, ["plain sail", "lugs", "reefed lugs"]], [13.5, ["plain sail", "lugs", "reefed lugs", "double-reefed lugs"]], [19, ["lugs", "reefed lugs", "double-reefed lugs", "close-reefed lugs"]]] as const) {
    for (const preset of plans) {
      it(`is held close-hauled in ${windKn} knots under ${preset} with little lee helm`, () => {
        const { helm, twaHeld } = helmUnder(CHASSE_MAREE, preset, 62, windKn);
        expect(Math.abs(twaHeld - 62)).toBeLessThan(3);
        expect(helm).toBeLessThan(3);
        expect(helm).toBeGreaterThan(-17.5);
      });
    }
  }
});
