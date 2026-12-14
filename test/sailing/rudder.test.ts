/**
 * The rudder's stall and drag, and the helm's deadband (docs/design/rudder-and-pitch.md; the user,
 * 2026-12-11: "Yes, charge for helm").
 */
import { describe, expect, it } from "vitest";
import { toRad } from "../../src/core/angles.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { createHelm, ease, HELM_BAND, setHelmOrder, steer } from "../../src/crew/helmsman.ts";
import { Rng } from "../../src/core/rng.ts";
import { env, frigate } from "./support.ts";
import { rudderDrag, rudderLift } from "../../src/sailing/step.ts";

describe("the rudder's lift: as before to 35 degrees, stalling past it", () => {
  it("the same as the angle (radians) up to 35 degrees, either way", () => {
    for (const d of [0, 5, 10, 20, 30, 35]) {
      expect(rudderLift(d)).toBeCloseTo(toRad(d), 6);
      expect(rudderLift(-d)).toBeCloseTo(-toRad(d), 6);
    }
  });
  it("falling away past 35", () => {
    expect(rudderLift(40)).toBeLessThan(rudderLift(35));
    expect(rudderLift(45)).toBeLessThan(rudderLift(30));
  });
});

describe("the rudder's drag", () => {
  const u = 8 * 0.5144; // eight knots
  it("none with the helm amidships", () => expect(rudderDrag(APOLLO, u, 0)).toBe(0));
  it("growing with the angle, either way alike", () => {
    expect(rudderDrag(APOLLO, u, 10)).toBeGreaterThan(0);
    expect(rudderDrag(APOLLO, u, 30)).toBeGreaterThan(5 * rudderDrag(APOLLO, u, 10));
    expect(rudderDrag(APOLLO, u, -20)).toBeCloseTo(rudderDrag(APOLLO, u, 20), 6);
  });
  it("as the square of the speed", () => expect(rudderDrag(APOLLO, 2 * u, 15)).toBeCloseTo(4 * rudderDrag(APOLLO, u, 15), 3));
  it("the Apollo at eight knots: some 0.4 kN at 10 degrees and 4 kN at 30, a narrow foil's induced drag", () => {
    expect(rudderDrag(APOLLO, u, 10)).toBeGreaterThan(300);
    expect(rudderDrag(APOLLO, u, 10)).toBeLessThan(600);
    expect(rudderDrag(APOLLO, u, 30)).toBeGreaterThan(3000);
    expect(rudderDrag(APOLLO, u, 30)).toBeLessThan(5000);
  });
  it("stalled past 35 degrees, much more: a plate in the stream", () => expect(rudderDrag(APOLLO, u, 40)).toBeGreaterThan(2 * rudderDrag(APOLLO, u, 35)));
});

describe("the helm's dampener (the user, 2026-12-11)", () => {
  it("a small call for helm he eases toward, over a few seconds", () => {
    const helm = createHelm({ kind: "course", heading: 0 });
    ease(helm, 0, 0.5);
    const first = ease(helm, HELM_BAND / 2, 0.5);
    expect(first).toBeGreaterThan(0);
    expect(first).toBeLessThan(HELM_BAND / 4);
    let h = first;
    for (let i = 0; i < 20; i++) h = ease(helm, HELM_BAND / 2, 0.5);
    expect(h).toBeCloseTo(HELM_BAND / 2, 0);
  });
  it("a call beyond the band he answers at once", () => {
    const helm = createHelm({ kind: "course", heading: 0 });
    ease(helm, 0, 0.5);
    expect(ease(helm, HELM_BAND + 5, 0.5)).toBe(HELM_BAND + 5);
  });
});

describe("the helm he holds is the helm he last gave, whatever the order", () => {
  it("after a rudder order, a course called within the band is eased from that rudder, not from an old helm", () => {
    const ship = frigate("topsails", 0), e = env(90, 12, 0), rng = new Rng(1);
    const helm = createHelm({ kind: "course", heading: 0 });
    steer(helm, ship, e, 0.5, rng); // on her course: he holds about nothing
    setHelmOrder(helm, { kind: "rudder", angle: 20 });
    steer(helm, ship, e, 0.5, rng);
    expect(helm.held).toBe(20);
    // A course a few degrees to starboard: a call near the 20 he holds, eased from there.
    setHelmOrder(helm, { kind: "course", heading: 3 });
    steer(helm, ship, e, 0.5, rng);
    expect(ship.rudderCmd).toBeGreaterThan(10);
  });
});
