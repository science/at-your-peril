/**
 * The French brig-corvette of mission 3, the Hermine (src/ship/classes/brig-corvette.ts): about the Pelican's tonnage on a longer and narrower
 * hull. No trial of the Belliqueuse class was found, so nothing here says that she is the better vessel: her figures are the brig-sloop's by her
 * own dimensions, and what comes of that is measured.
 */
import { describe, expect, it } from "vitest";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { BRIG_CORVETTE } from "../../src/ship/classes/brig-corvette.ts";
import { shapeOf } from "../../src/ship/shape.ts";
import { buildOf } from "../../src/orders/character.ts";
import { kindWord } from "../../src/orders/stages.ts";
import { estimateWeatherliness } from "../../src/orders/orders.ts";
import { CALIBRATIONS, evaluate } from "../../src/trials/calibrate.ts";
import { BRIG_CORVETTE_TARGETS } from "../../src/trials/targets.ts";
import { helmUnder } from "./helm.ts";

describe("the French brig-corvette against the brig-sloop", () => {
  it("is as heavy within a tenth, a tenth longer on the water, and narrower", () => {
    const her = BRIG_CORVETTE.hull, ours = ALBATROSS.hull;
    expect(Math.abs(her.displacement / ours.displacement - 1)).toBeLessThan(0.1);
    expect(her.lwl / ours.lwl).toBeGreaterThan(1.05);
    expect(her.beam).toBeLessThan(ours.beam - 0.5);
  });

  it("carries sixteen long 8s on one flush deck, and is known for a French build", () => {
    const shape = shapeOf(BRIG_CORVETTE);
    expect(shape.guns).toHaveLength(16);
    expect(shape.guns.every((g) => !g.carronade && g.deckId === "upper")).toBe(true);
    expect(shape.hull.raised).toBeUndefined();
    expect(buildOf(BRIG_CORVETTE)).toBe("french");
    expect(kindWord(BRIG_CORVETTE)).toBe("brig-corvette");
  });

  it("looks longer and lower than the brig-sloop: her rail no higher, her sheer flatter, her sides yellow", () => {
    const her = shapeOf(BRIG_CORVETTE).hull, ours = shapeOf(ALBATROSS).hull;
    expect(her.rail / her.lwl).toBeLessThan((ours.rail / ours.lwl) * 0.95);
    expect(her.look).toEqual({ sheer: 0.25, tumblehome: 0.11, sides: "yellow" });
    expect(ours.look).toBeUndefined();
  });
});

describe("the brig-corvette's sailing: the brig-sloop's figures by her dimensions", () => {
  const spec = CALIBRATIONS["brig-corvette"]!;
  for (const { target, measured } of evaluate(BRIG_CORVETTE, BRIG_CORVETTE_TARGETS, spec.startKn).rows) {
    it(`${target.label}: ${target.metric} ${target.value} ± ${target.tolerance}`, () => {
      expect(Math.abs(measured - target.value)).toBeLessThanOrEqual(target.tolerance);
    });
  }

  for (const windKn of [5, 8.5, 13.5]) {
    it(`lies six points off the wind close-hauled in ${windKn} knots, as every brig here`, () => {
      expect(estimateWeatherliness(BRIG_CORVETTE, "plain sail", windKn).closeHauledTwa).toBe(67.5);
    });
  }

  for (const preset of ["all plain sail", "topsails", "reefed topsails", "double-reefed topsails"]) {
    for (const windKn of [8.5, 19]) {
      it(`is held close-hauled in ${windKn} knots under ${preset} with less than half her helm`, () => {
        const { helm, twaHeld } = helmUnder(BRIG_CORVETTE, preset, 64, windKn);
        expect(Math.abs(twaHeld - 64)).toBeLessThan(3);
        expect(Math.abs(helm)).toBeLessThan(BRIG_CORVETTE.rudder.maxAngle / 2);
      });
    }
  }
});
