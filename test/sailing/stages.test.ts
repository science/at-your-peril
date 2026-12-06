import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { effectiveSailArea, isSet, planSailArea } from "../../src/ship/ship.ts";
import type { SailStage, ShipState } from "../../src/ship/types.ts";
import { stepShip } from "../../src/sailing/step.ts";
import { DT, env, frigate } from "./support.ts";

/**
 * The stages of a sail (docs/design/working-the-sails.md, R2): furled, in its gear (clewed up,
 * not stowed), set, let fly; and split. Only a set sail draws; the others give drag only.
 */

/** One step's force (N, body axes) from the fore topgallant alone, with the wind on the beam. */
function topgallantForce(prepare: (ship: ShipState) => void): { x: number; y: number } | undefined {
  const ship = frigate("bare poles", 0, 0);
  ship.sails["fore-topgallant"]!.stage = "set";
  prepare(ship);
  const tel = stepShip(ship, APOLLO, env(90, 20), DT, new Rng(1));
  return tel.sailForces["fore-topgallant"];
}

const stage = (s: SailStage) => (ship: ShipState) => { ship.sails["fore-topgallant"]!.stage = s; };

describe("the stages of a sail", () => {
  it("a new ship's sails are furled, whole and not split", () => {
    const ship = frigate("bare poles");
    expect(Object.values(ship.sails).every((s) => s.stage === "furled" && !s.split && !s.lost)).toBe(true);
  });

  it("a preset sets its sails and furls the rest", () => {
    const ship = frigate("topsails");
    expect(ship.sails["fore-topsail"]!.stage).toBe("set");
    expect(ship.sails["fore-course"]!.stage).toBe("furled");
  });

  it("only a set sail that is whole counts as set and has drawing area", () => {
    const spec = APOLLO.sails.find((s) => s.id === "fore-topsail")!;
    const whole = { stage: "set" as const, reef: 0, lost: false, split: false };
    expect(isSet(whole)).toBe(true);
    expect(effectiveSailArea(spec, whole)).toBeCloseTo(spec.area, 6);
    for (const s of [{ ...whole, stage: "gear" as const }, { ...whole, stage: "flying" as const }, { ...whole, stage: "furled" as const }, { ...whole, split: true }, { ...whole, lost: true }]) {
      expect(isSet(s)).toBe(false);
      expect(effectiveSailArea(spec, s)).toBe(0);
    }
  });

  it("a plan's area counts its sails as set, reefs taken in", () => {
    const spec = APOLLO.sails.find((s) => s.id === "fore-topsail")!;
    expect(planSailArea(spec, { set: true, reef: 2 })).toBeCloseTo(spec.area * spec.reefFactors[2]!, 6);
    expect(planSailArea(spec, { set: false, reef: 0 })).toBe(0);
  });

  it("furled: no force at all", () => {
    expect(topgallantForce(stage("furled"))).toBeUndefined();
  });

  it("set: draws, with a force well across the wind", () => {
    const f = topgallantForce(stage("set"))!;
    expect(Math.hypot(f.x, f.y)).toBeGreaterThan(5000);
  });

  it("in its gear: only a little drag, along the wind, a small fraction of what it draws set", () => {
    const set = topgallantForce(stage("set"))!;
    const gear = topgallantForce(stage("gear"))!;
    expect(Math.hypot(gear.x, gear.y)).toBeGreaterThan(0);
    expect(Math.hypot(gear.x, gear.y)).toBeLessThan(0.05 * Math.hypot(set.x, set.y));
    // The wind is on the beam from starboard (+y wind from 90°): drag pushes to larboard, no drive ahead.
    expect(gear.y).toBeLessThan(0);
    expect(Math.abs(gear.x)).toBeLessThan(Math.abs(gear.y) * 0.2);
  });

  it("let fly: flogging drag along the wind, no lift; more than in its gear, far less than set", () => {
    const set = topgallantForce(stage("set"))!;
    const gear = topgallantForce(stage("gear"))!;
    const fly = topgallantForce(stage("flying"))!;
    const m = (f: { x: number; y: number }) => Math.hypot(f.x, f.y);
    expect(m(fly)).toBeGreaterThan(2 * m(gear));
    expect(m(fly)).toBeLessThan(0.3 * m(set));
    expect(Math.abs(fly.x)).toBeLessThan(Math.abs(fly.y) * 0.2);
  });

  it("split: rags give a little drag until it is furled, and nothing after", () => {
    const rags = topgallantForce((ship) => { ship.sails["fore-topgallant"]!.split = true; })!;
    const set = topgallantForce(stage("set"))!;
    expect(Math.hypot(rags.x, rags.y)).toBeGreaterThan(0);
    expect(Math.hypot(rags.x, rags.y)).toBeLessThan(0.1 * Math.hypot(set.x, set.y));
    expect(topgallantForce((ship) => { ship.sails["fore-topgallant"]!.split = true; ship.sails["fore-topgallant"]!.stage = "furled"; })).toBeUndefined();
  });
});
