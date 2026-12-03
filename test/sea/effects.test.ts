import { describe, expect, it } from "vitest";
import { addedResistanceFactor, seaYawSpectrum } from "../../src/sea/effects.ts";

describe("sea effects", () => {
  it("adds no resistance in smooth water and more in a big sea", () => {
    expect(addedResistanceFactor(0, 42)).toBe(1);
    expect(addedResistanceFactor(4, 42)).toBeGreaterThan(addedResistanceFactor(2, 42));
  });
  it("a bigger sea knocks the bow about more", () => {
    expect(seaYawSpectrum(0).headingSd).toBe(0);
    expect(seaYawSpectrum(4).headingSd).toBeGreaterThan(seaYawSpectrum(1).headingSd);
  });
  it("bigger seas come with longer periods", () => {
    expect(seaYawSpectrum(4).period).toBeGreaterThan(seaYawSpectrum(1).period);
  });
});
