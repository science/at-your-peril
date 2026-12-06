import { describe, expect, it } from "vitest";
import { addedResistanceFactor, scaledSeawayCoeff, seaYawSpectrum } from "../../src/sea/effects.ts";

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
  describe("a class's seaway coefficient scaled from another's", () => {
    const frigate = { lwl: 41.5, beam: 11.68, resistanceCoeff: 2673, seawayCoeff: 267.6 };
    it("is the reference's own for the reference hull", () => {
      expect(scaledSeawayCoeff(frigate, frigate)).toBeCloseTo(267.6, 6);
    });
    it("is about a tenth of the frigate's for a 25 ft cutter", () => {
      const c = scaledSeawayCoeff({ lwl: 6.9, beam: 1.85, resistanceCoeff: 110 }, frigate);
      expect(c).toBeGreaterThan(22);
      expect(c).toBeLessThan(32);
    });
    it("gives two hulls the same added resistance in newtons per beam squared over length, at one speed and wave height", () => {
      const boat = { lwl: 6.9, beam: 1.85, resistanceCoeff: 110 };
      const added = (h: { lwl: number; beam: number; resistanceCoeff: number }, c: number) =>
        h.resistanceCoeff * 2 * 2 * (addedResistanceFactor(1, h.lwl, 1, c) - 1) / (h.beam ** 2 / h.lwl);
      expect(added(boat, scaledSeawayCoeff(boat, frigate))).toBeCloseTo(added(frigate, frigate.seawayCoeff), 6);
    });
  });
});
