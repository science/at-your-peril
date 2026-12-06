import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { knots } from "../../src/core/units.ts";
import { stepShip } from "../../src/sailing/step.ts";
import { CUTTER } from "../../src/ship/classes/cutter.ts";
import { createShip } from "../../src/ship/ship.ts";
import { CALIBRATIONS, evaluate } from "../../src/trials/calibrate.ts";
import { bestUpwind, measurePolar, measureSteady } from "../../src/trials/sea-trials.ts";
import { CUTTER_TARGETS } from "../../src/trials/targets.ts";

const HULL_SPEED_KN = 6.4; // 1.34 × √(22.5 ft on the waterline)

describe("the cutter's calibration against the research's figures (ships-boats.md, section 6)", () => {
  const spec = CALIBRATIONS.cutter!;
  const ev = evaluate(CUTTER, CUTTER_TARGETS, spec.startKn);
  for (const { target, measured } of ev.rows) {
    it(`${target.label}: ${target.metric} ${target.value} ± ${target.tolerance}`, () => {
      expect(Math.abs(measured - target.value)).toBeLessThanOrEqual(target.tolerance);
    });
  }

  it("is calibrated as the cutter, with her own targets", () => {
    expect(spec.cls).toBe(CUTTER);
    expect(spec.targets).toBe(CUTTER_TARGETS);
  });

  it("makes her best course to windward about six points off the wind, leeway counted: no better than the frigate", () => {
    const rows = measurePolar(CUTTER, { windKn: 13.5, preset: "both lugs", twas: [50, 56, 62, 68, 74, 80, 90] });
    const best = bestUpwind(rows);
    expect(best.madeGoodAngle).toBeGreaterThanOrEqual(67.5);
    expect(best.madeGoodAngle).toBeLessThanOrEqual(84);
    expect(best.vmgKn).toBeGreaterThan(0.5);
  });

  it("never much exceeds her hull speed, reefed in force 5 or under both lugs in force 4", () => {
    for (const twa of [90, 112.5, 135]) {
      expect(measureSteady(CUTTER, { preset: "reefed main lug", twa, windKn: 21 }).speedKn).toBeLessThan(HULL_SPEED_KN + 0.4);
      expect(measureSteady(CUTTER, { preset: "both lugs", twa, windKn: 16 }).speedKn).toBeLessThan(HULL_SPEED_KN + 0.4);
    }
  });

  it("is slower on every reach than a frigate needs to be: she can lead only a frigate that holds back", () => {
    const reach = measureSteady(CUTTER, { preset: "both lugs", twa: 100, windKn: 13.5 });
    expect(reach.speedKn).toBeGreaterThan(4.5);
    expect(reach.speedKn).toBeLessThan(6);
  });

  it("stays in hand on a reach under the double-reefed fore lug alone in force 6", () => {
    const r = measureSteady(CUTTER, { preset: "double-reefed fore lug", twa: 100, windKn: 24.5 });
    expect(Number.isFinite(r.speedKn)).toBe(true);
    expect(r.speedKn).toBeGreaterThan(1);
    expect(r.speedKn).toBeLessThan(HULL_SPEED_KN);
    expect(r.heelDeg).toBeLessThan(20);
  });

  it("under both lugs heels to her danger angle, about 20°, close-hauled in force 5: she must reef", () => {
    const full = measureSteady(CUTTER, { preset: "both lugs", twa: 62, windKn: 19, initialKn: spec.startKn });
    const reefed = measureSteady(CUTTER, { preset: "reefed lugs", twa: 62, windKn: 19, initialKn: spec.startKn });
    expect(full.heelDeg).toBeGreaterThan(15);
    expect(reefed.heelDeg).toBeLessThan(full.heelDeg - 3);
  });

  it("carries a little weather helm close-hauled in force 4", () => {
    // Heading held, as in a sea trial: the rudder angle that would balance the sails' and the
    // hull's turning moments. Positive is weather helm (the rudder holding her off the wind).
    const boat = createShip(CUTTER, { name: "trial", preset: "both lugs", speed: knots(spec.startKn) });
    const env = { wind: { dir: 62, speed: knots(13.5) }, waveHeight: 0.5, current: { east: 0, north: 0 } };
    const rng = new Rng(1);
    let helm = 0, n = 0;
    for (let t = 0; t < 600; t += 0.5) {
      const tel = stepShip(boat, CUTTER, env, 0.5, rng);
      boat.heading = 0; boat.r = 0; boat.seaYawAmp = 0;
      if (t >= 480) {
        // Wind on the starboard side: a moment turning her to starboard (+) is luffing.
        const luffing = tel.forces.sails.n + tel.forces.hullLift.n;
        helm += (luffing / (CUTTER.rudder.coeff * boat.u * boat.u)) * (180 / Math.PI);
        n++;
      }
    }
    expect(helm / n).toBeGreaterThan(0);
    expect(helm / n).toBeLessThan(8);
  });
});
