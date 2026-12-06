import { describe, expect, it } from "vitest";
import { scaledSeawayCoeff } from "../../src/sea/effects.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { CUTTER } from "../../src/ship/classes/cutter.ts";
import { createShip, isSet, presetArea } from "../../src/ship/ship.ts";
import { validateClass } from "../../src/ship/validate.ts";

describe("the 25 ft cutter as a class", () => {
  it("is a valid class", () => {
    expect(validateClass(CUTTER)).toEqual([]);
  });

  it("has the research's hull: 6.9 m on the waterline, 1.85 m broad, 1.6 tonnes with ten men", () => {
    expect(CUTTER.hull.lwl).toBeCloseTo(6.9, 2);
    expect(CUTTER.hull.beam).toBeCloseTo(1.85, 2);
    expect(CUTTER.hull.draught).toBeCloseTo(0.45, 2);
    expect(CUTTER.hull.displacement).toBe(1600);
    expect(CUTTER.complement).toBe(10);
    expect(CUTTER.guns).toBe(0);
  });

  it("sets two lug sails, fore and main, each with two reefs", () => {
    expect(CUTTER.sails.map((s) => s.id)).toEqual(["fore-lug", "main-lug"]);
    const [fore, main] = CUTTER.sails;
    expect(fore).toMatchObject({ mast: "fore", kind: "fore-aft", area: 10 });
    expect(main).toMatchObject({ mast: "main", kind: "fore-aft", area: 12.5 });
    for (const s of CUTTER.sails) expect(s.reefFactors).toEqual([1, 0.7, 0.45]);
    // The fore lug's centre is forward of amidships and the main's abaft it, so she balances.
    expect(fore!.ceX).toBeGreaterThan(0);
    expect(main!.ceX).toBeLessThan(0);
  });

  it("trims her sails to leeward only: a rig all fore-and-aft cannot have its sheets hunting from side to side", () => {
    expect(CUTTER.rig.leeSheets).toBe(true);
  });

  it("trims her two lugs apart, so one can be eased without the other", () => {
    const [fore, main] = CUTTER.sails;
    expect(fore!.trim).not.toBe(main!.trim);
  });

  it("shortens sail from both lugs to bare poles", () => {
    expect(CUTTER.sailLadder[0]).toBe("both lugs");
    expect(CUTTER.sailLadder.at(-1)).toBe("bare poles");
    expect(presetArea(CUTTER, "both lugs")).toBeCloseTo(22.5, 6);
    expect(presetArea(CUTTER, "reefed main lug")).toBeCloseTo(10 + 12.5 * 0.7, 6);
  });

  it("can be put in the water under both lugs", () => {
    const boat = createShip(CUTTER, { name: "Cutter", preset: "both lugs" });
    expect(boat.classId).toBe("cutter");
    expect(CUTTER.sails.every((s) => isSet(boat.sails[s.id]!))).toBe(true);
  });

  it("has a seaway coefficient of her own, a small part of the frigate's", () => {
    // The scaling rule gives a first figure from the frigate's; calibration then sets it.
    // Used untouched, the frigate's figure gives a boat twenty times her resistance in a sea.
    expect(CUTTER.hull.seawayCoeff).toBeLessThan(APOLLO.hull.seawayCoeff / 5);
    expect(CUTTER.hull.seawayCoeff).toBeGreaterThan(5);
    expect(scaledSeawayCoeff(CUTTER.hull, APOLLO.hull)).toBeLessThan(APOLLO.hull.seawayCoeff / 2);
  });

  it("answers her helm no faster than the half-second step can follow", () => {
    // Yaw damping is worked out from the rate of turn at the start of a step. If her turn would
    // settle in less than a step, the step overshoots (sailing/step.ts, toRest). Her figures
    // keep the settling time at hull speed to a step or more.
    const hullSpeed = 3.3; // m/s, about 6.4 knots
    const iz = CUTTER.hull.displacement * CUTTER.hull.yawGyration ** 2;
    expect(iz / (CUTTER.rudder.yawDamping * (hullSpeed + 0.3))).toBeGreaterThanOrEqual(0.5);
  });
});
