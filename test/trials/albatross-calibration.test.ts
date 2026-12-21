import { describe, expect, it } from "vitest";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { THAMES } from "../../src/ship/classes/thames.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { CALIBRATIONS, evaluate } from "../../src/trials/calibrate.ts";
import { refit } from "../../src/ship/refit.ts";
import { measureSteady } from "../../src/trials/sea-trials.ts";
import { ALBATROSS_TARGETS } from "../../src/trials/targets.ts";
import { helmUnder as helmOf } from "./helm.ts";
import { estimateWeatherliness } from "../../src/orders/orders.ts";

describe("the Albatross class's calibration: the frigate's figures toward the Cruizer's trial, tender (the-first-command.md)", () => {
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

  // Toward the Cruizer's trial (T97, 2026-12-18): faster than Froude's law from the frigates gives her, about as fast
  // as the Thames on a reach, and slower than the Apollo. It was "slower than the Thames, by Froude's law".
  it("is faster on a reach than Froude's law from the Thames gives her, and slower than the Apollo", () => {
    const at = (cls: typeof ALBATROSS) => measureSteady(cls, { preset: "plain sail", twa: 90, windKn: 19 }).speedKn;
    const her = at(ALBATROSS), thames = at(THAMES), apollo = at(APOLLO);
    expect(her).toBeGreaterThan(thames * Math.sqrt(96 / 127));
    expect(her).toBeLessThan(apollo);
  });

  it("heels more than the Thames close-hauled in force 5: she is tender", () => {
    const her = measureSteady(ALBATROSS, { preset: "plain sail", twa: 62, windKn: 19 }).heelDeg;
    const thames = measureSteady(THAMES, { preset: "plain sail", twa: 62, windKn: 19 }).heelDeg;
    expect(her).toBeGreaterThan(thames);
  });

  // T141 part 2 (the user, 2026-12-20): a brig lies about six points off the wind close-hauled
  // (first-command-ships.md, 1.5), not the 56° her polar's best progress to windward gives.
  for (const windKn of [8.5, 13.5, 19]) {
    it(`lies six points off the wind close-hauled in ${windKn} knots`, () => {
      expect(estimateWeatherliness(ALBATROSS, "plain sail", windKn).closeHauledTwa).toBe(67.5);
    });
  }
});

const helmUnder = (preset: string, twa: number, windKn: number) => helmOf(ALBATROSS, preset, twa, windKn);

describe("the Albatross under her helmsman: a brig's balance (her table's ladders need it)", () => {
  it("carries a little weather helm close-hauled in force 5 under plain sail, as the frigates do", () => {
    const { helm, twaHeld, speedKn } = helmUnder("plain sail", 62, 19);
    expect(Math.abs(twaHeld - 62)).toBeLessThan(3);
    expect(speedKn).toBeGreaterThan(5);
    expect(helm).toBeLessThan(-1);
    expect(helm).toBeGreaterThan(-10);
  });

  for (const preset of ["topsails", "reefed topsails", "double-reefed topsails"]) {
    it(`is held close-hauled in force 5 under ${preset} with less than half her helm`, () => {
      const { helm, twaHeld, speedKn } = helmUnder(preset, 62, 19);
      expect(Math.abs(twaHeld - 62)).toBeLessThan(3);
      expect(speedKn).toBeGreaterThan(3);
      expect(helm).toBeGreaterThan(-ALBATROSS.rudder.maxAngle / 2);
    });
  }
});

describe("the Albatross's sea trials under both armaments (the-first-command.md, S8)", () => {
  const guns = ALBATROSS.armament ?? [];
  const with24s = refit(ALBATROSS, guns.map((g) => (g.kind === "carronade-32" ? { ...g, kind: "carronade-24" } : g)), "24-pounder carronades");

  it("with 24-pounder carronades she is stiffer: less heel close-hauled in force 5", () => {
    const as32s = measureSteady(ALBATROSS, { preset: "plain sail", twa: 62, windKn: 19 });
    const as24s = measureSteady(with24s, { preset: "plain sail", twa: 62, windKn: 19 });
    expect(as24s.heelDeg).toBeLessThan(as32s.heelDeg);
  });

  it("the three tons less leave her no slower on any point of sail, and faster by under a tenth of a knot", () => {
    for (const twa of [62, 90, 135]) {
      const as32s = measureSteady(ALBATROSS, { preset: "plain sail", twa, windKn: 19 }).speedKn;
      const as24s = measureSteady(with24s, { preset: "plain sail", twa, windKn: 19 }).speedKn;
      expect(as24s, `${twa}°`).toBeGreaterThan(as32s - 0.005);
      expect(as24s - as32s, `${twa}°`).toBeLessThan(0.1);
    }
  });
});
