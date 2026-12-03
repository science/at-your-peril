import { describe, expect, it } from "vitest";
import { addedResistanceFactor, yawDisturbanceSd } from "../../src/sea/effects.ts";

describe("sea effects", () => {
  it("adds no resistance in smooth water and more in a big sea", () => {
    expect(addedResistanceFactor(0, 42)).toBe(1);
    expect(addedResistanceFactor(4, 42)).toBeGreaterThan(addedResistanceFactor(2, 42));
  });
  it("a bigger sea knocks the bow about more", () => {
    expect(yawDisturbanceSd(0)).toBe(0);
    expect(yawDisturbanceSd(4)).toBeGreaterThan(yawDisturbanceSd(1));
  });
});
