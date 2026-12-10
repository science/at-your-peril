import { describe, expect, it } from "vitest";
import { airClarity, bankAt, scatterBanks, veil, veilClarity, visibleAt, type Visibility } from "../../src/weather/visibility.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";

const miles = (n: number) => n * NAUTICAL_MILE;
/** Ln 50: the veil at which a dark thing's contrast falls to the eye's threshold of 2%. */
const LOST = Math.log(50);

/** One bank a mile across, its centre two miles north, thick inside (200 m), drifting east at 3 m/s. */
const foggy = (over: Partial<NonNullable<Visibility["fog"]>> = {}): Visibility => ({
  clear: miles(8),
  fog: { banks: [{ x: 0, y: miles(2), radius: miles(0.5) }], thick: 200, edge: 300, drift: { east: 3, north: 0 }, ...over },
});

describe("fog (the-captains-view.md, model 2)", () => {
  it("veils clear air in proportion to distance, losing a thing at the visible distance", () => {
    const v: Visibility = { clear: miles(4) };
    expect(veil(v, 0, 0, 0, 0, miles(4))).toBeCloseTo(LOST, 6);
    expect(veil(v, 0, 0, 0, 0, miles(2))).toBeCloseTo(LOST / 2, 6);
    expect(veilClarity(veil(v, 0, 0, 0, 0, miles(2)))).toBeCloseTo(airClarity(miles(2), miles(4)), 9);
  });

  it("is thick inside a bank and clear outside it", () => {
    const v = foggy();
    expect(visibleAt(v, 0, 0, miles(2))).toBeCloseTo(200, 0);
    expect(visibleAt(v, 0, 0, 0)).toBeCloseTo(miles(8), 0);
  });

  it("hides two ships from each other across a bank, though both stand in clear air", () => {
    const v = foggy();
    const across = veil(v, 0, 0, 0, 0, miles(4));
    expect(veilClarity(across)).toBe(0);
    // The same distance a mile and a half to one side of the bank is clear.
    expect(veilClarity(veil(v, 0, miles(1.5), 0, miles(1.5), miles(4)))).toBeGreaterThan(0.1);
  });

  it("drifts with the wind", () => {
    const v = foggy();
    expect(bankAt(v.fog!, v.fog!.banks[0]!, 1000)).toMatchObject({ x: 3000, y: miles(2) });
    // After an hour the bank is ten kilometres east: the line north is clear again.
    expect(veilClarity(veil(v, 3600, 0, 0, 0, miles(4)))).toBeGreaterThan(0.1);
  });

  it("breaks up between the times a level gives, and closes in again", () => {
    const breaking = foggy({ drift: { east: 0, north: 0 }, breaks: [600, 1200] });
    expect(bankAt(breaking.fog!, breaking.fog!.banks[0]!, 0).radius).toBeCloseTo(miles(0.5), 6);
    expect(bankAt(breaking.fog!, breaking.fog!.banks[0]!, 900).radius).toBeCloseTo(miles(0.25), 6);
    expect(bankAt(breaking.fog!, breaking.fog!.banks[0]!, 1200).radius).toBe(0);
    expect(visibleAt(breaking, 1300, 0, miles(2))).toBeCloseTo(miles(8), 0);
    const closing = foggy({ drift: { east: 0, north: 0 }, closes: [600, 1200] });
    expect(bankAt(closing.fog!, closing.fog!.banks[0]!, 0).radius).toBe(0);
    expect(bankAt(closing.fog!, closing.fog!.banks[0]!, 1500).radius).toBeCloseTo(miles(0.5), 6);
  });

  it("scatters banks from a seed: the same seed gives the same banks, another seed others", () => {
    const area = { x: 0, y: 0, half: miles(10) };
    const a = scatterBanks(7, { count: 5, area, radius: [miles(0.3), miles(1)] });
    expect(a).toHaveLength(5);
    expect(scatterBanks(7, { count: 5, area, radius: [miles(0.3), miles(1)] })).toEqual(a);
    expect(scatterBanks(8, { count: 5, area, radius: [miles(0.3), miles(1)] })).not.toEqual(a);
    for (const b of a) {
      expect(Math.abs(b.x)).toBeLessThanOrEqual(miles(10));
      expect(b.radius).toBeGreaterThanOrEqual(miles(0.3));
      expect(b.radius).toBeLessThanOrEqual(miles(1));
    }
  });
});
