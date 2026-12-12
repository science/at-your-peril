/**
 * Pitch at the encounter period, and pitching that costs drive in a head sea (docs/design/rudder-and-pitch.md;
 * the user's answers to the evening questions' pitch Q1 and Q2, 2026-12-11).
 */
import { describe, expect, it } from "vitest";
import { KNOT } from "../../src/core/units.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { advancePitch, encounterPeriod, pitchAt, pitchDriveLoss } from "../../src/sailing/pitch.ts";
import { seaYawSpectrum } from "../../src/sea/effects.ts";
import { env, frigate } from "./support.ts";

describe("the encounter period", () => {
  const T = seaYawSpectrum(2).period;
  it("lying still, the sea's own", () => expect(encounterPeriod(T, 0, 0, 0)).toBeCloseTo(T, 9));
  it("head to the sea she meets the waves more often; running before it, less", () => {
    expect(encounterPeriod(T, 6 * KNOT, 0, 0)).toBeLessThan(T * 0.8);
    expect(encounterPeriod(T, 6 * KNOT, 180, 0)).toBeGreaterThan(T * 1.3);
  });
  it("with the sea on the beam, the sea's own", () => expect(encounterPeriod(T, 6 * KNOT, 90, 0)).toBeCloseTo(T, 6));
  it("never more than four times the sea's, riding nearly with a following wave", () => {
    for (const kn of [4, 6, 8, 10, 12]) expect(encounterPeriod(T, kn * KNOT, 180, 0)).toBeLessThanOrEqual(4 * T + 1e-9);
  });
});

describe("pitching at the encounter period, without a jump as her way changes", () => {
  it("head to the sea at six knots, she pitches at the encounter period", () => {
    const ship = frigate("topsails", 0);
    ship.u = 6 * KNOT;
    const e = env(0, 12, 2);
    advancePitch(100, APOLLO, ship, e, "apollo");
    expect(pitchAt(100, APOLLO, ship, e, "apollo").period).toBeCloseTo(encounterPeriod(seaYawSpectrum(2).period, 6 * KNOT, 0, 0), 6);
  });
  it("her way changing, the angle goes on from where it was", () => {
    const ship = frigate("topsails", 0);
    ship.u = 6 * KNOT;
    const e = env(0, 12, 2);
    for (let t = 0; t <= 3000; t += 0.5) advancePitch(t, APOLLO, ship, e, "apollo");
    const before = pitchAt(3000, APOLLO, ship, e, "apollo").angle;
    ship.u = 2 * KNOT;
    advancePitch(3000.5, APOLLO, ship, e, "apollo");
    const after = pitchAt(3000.5, APOLLO, ship, e, "apollo");
    // Half a second on at most a few degrees a second: no jump of the whole swing.
    expect(Math.abs(after.angle - before)).toBeLessThan(Math.abs(after.rate) * 0.5 + 1);
  });
});

describe("pitching costs drive in a head sea", () => {
  it("none in a smooth sea, nor with the sea abeam or abaft", () => {
    const ship = frigate("topsails", 0);
    expect(pitchDriveLoss(APOLLO, ship, env(0, 12, 0))).toBe(0);
    expect(pitchDriveLoss(APOLLO, frigate("topsails", 90), env(0, 12, 2))).toBe(0);
    expect(pitchDriveLoss(APOLLO, frigate("topsails", 180), env(0, 12, 2))).toBe(0);
  });
  it("head to a two-metre sea, the Apollo loses some ten percent of her drive", () => {
    const loss = pitchDriveLoss(APOLLO, frigate("topsails", 0), env(0, 12, 2));
    expect(loss).toBeGreaterThan(0.06);
    expect(loss).toBeLessThan(0.14);
  });
  it("never more than fifteen percent", () => expect(pitchDriveLoss(APOLLO, frigate("topsails", 0), env(0, 40, 8))).toBeLessThanOrEqual(0.15));
});
