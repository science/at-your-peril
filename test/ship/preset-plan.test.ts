/**
 * A class's sail plans, worked out once (T16): `presetPlan` is what `resolvePreset` gives, kept for
 * the class and frozen, so that no reader can alter it for the next.
 */
import { describe, expect, it } from "vitest";
import { presetPlan, resolvePreset } from "../../src/ship/ship.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";

describe("a class's sail plans, kept", () => {
  it("is the plan resolvePreset gives, for every plan of every class, its sails in the same order", () => {
    for (const cls of SHIP_CLASSES) {
      for (const name of Object.keys(cls.presets)) {
        expect(presetPlan(cls, name)).toEqual(resolvePreset(cls, name));
        expect(Object.keys(presetPlan(cls, name))).toEqual(Object.keys(resolvePreset(cls, name)));
      }
    }
  });

  it("is the same object each time, frozen through", () => {
    const a = presetPlan(APOLLO, "plain sail");
    expect(presetPlan(APOLLO, "plain sail")).toBe(a);
    expect(Object.isFrozen(a)).toBe(true);
    expect(Object.values(a).every((p) => Object.isFrozen(p))).toBe(true);
  });

  it("is kept for each class object: a class a test builds has its own", () => {
    const mine = { ...APOLLO, presets: { ...APOLLO.presets, "plain sail": [{ sail: "fore-topsail" }] } };
    expect(presetPlan(mine, "plain sail")["main-topsail"]!.set).toBe(false);
    expect(presetPlan(APOLLO, "plain sail")["main-topsail"]!.set).toBe(true);
  });

  it("refuses a plan the class does not have, as resolvePreset does", () => {
    expect(() => presetPlan(APOLLO, "no such plan")).toThrow(/unknown sail plan/);
  });

  it("leaves resolvePreset giving a fresh plan to change", () => {
    const p = resolvePreset(APOLLO, "plain sail");
    p["main-topsail"]!.reef = 3;
    expect(presetPlan(APOLLO, "plain sail")["main-topsail"]!.reef).toBe(0);
  });
});
