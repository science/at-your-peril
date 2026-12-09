import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { Rng } from "../../src/core/rng.ts";
import { knots } from "../../src/core/units.ts";
import { createHelm, steer } from "../../src/crew/helmsman.ts";
import { stepShip } from "../../src/sailing/step.ts";
import { createShip } from "../../src/ship/ship.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { THAMES } from "../../src/ship/classes/thames.ts";
import { CALIBRATIONS, evaluate } from "../../src/trials/calibrate.ts";
import { refit } from "../../src/ship/refit.ts";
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

/** Her helmsman holds her `twa` off the wind for five minutes; the mean rudder angle of the last two (negative is weather helm). */
function helmUnder(preset: string, twa: number, windKn: number): { helm: number; twaHeld: number; speedKn: number } {
  const ship = createShip(ALBATROSS, { name: "trial", preset, heading: 0, speed: knots(5) });
  const helm = createHelm({ kind: "wind", twa });
  const rng = new Rng(1);
  const env = { wind: { dir: twa, speed: knots(windKn) }, waveHeight: 0, current: { east: 0, north: 0 } };
  let rudder = 0, n = 0, speedKn = 0;
  for (let t = 0; t < 300; t += 0.5) {
    steer(helm, ship, env, 0.5, rng);
    speedKn = stepShip(ship, ALBATROSS, env, 0.5, rng).speedKn;
    if (t >= 180) { rudder += ship.rudder; n++; }
  }
  return { helm: rudder / n, twaHeld: norm180(twa - ship.heading), speedKn };
}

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
