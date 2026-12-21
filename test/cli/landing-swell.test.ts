/**
 * The landing level's swell (night-and-boats.md, NB18; T89 item 4, from T87's UAT: the surf and the tide never
 * varied, so the level had no risk the player could see coming).
 */
import { describe, expect, it } from "vitest";
import { landingLevel, landingSwell, pickupLevel } from "../../src/cli/landing-level.ts";
import { createSea, stepSea } from "../../src/weather/sea-state.ts";
import { SURF_MOST, SURF_RUN } from "../../src/orders/landing.ts";

/** The sea at `hours` after four in the evening, from the swell of `seed`, in the level's 7 knots. */
function seaAfter(seed: number, hours: number): number {
  const sea = createSea(landingSwell(seed));
  for (let t = 0; t < hours * 3600; t += 0.5) stepSea(sea, 7, 0.5);
  return sea.waveHeight;
}

describe("the landing's swell (NB18)", () => {
  it("is the seed's: at eight, too heavy to land on some nights, stern-first on more, light on others", () => {
    const at8 = Array.from({ length: 24 }, (_, i) => seaAfter(i + 1, 4));
    const heavy = at8.filter((h) => h > SURF_MOST).length, stern = at8.filter((h) => h >= SURF_RUN && h <= SURF_MOST).length;
    expect(heavy).toBeGreaterThanOrEqual(2);
    expect(heavy).toBeLessThanOrEqual(8);
    expect(stern).toBeGreaterThanOrEqual(6);
    expect(24 - heavy - stern).toBeGreaterThanOrEqual(4);
  });

  it("goes down through the night: a heavy night at eight is landable by midnight", () => {
    const heavy = Array.from({ length: 24 }, (_, i) => i + 1).filter((s) => seaAfter(s, 4) > SURF_MOST);
    expect(heavy.length).toBeGreaterThan(0);
    for (const s of heavy) expect(seaAfter(s, 8)).toBeLessThanOrEqual(SURF_MOST);
  });

  it("is the pickup's sea when it begins (the landing's nights are designed since T170), the same for the same seed", () => {
    expect(pickupLevel(3).sea.waveHeight).toBeCloseTo(landingSwell(3 + 7919), 6);
    expect(landingLevel(3).sea.waveHeight).toBeCloseTo(landingLevel(4).sea.waveHeight, 6);
    expect(landingSwell(3)).toBe(landingSwell(3));
    expect(landingSwell(3)).not.toBe(landingSwell(4));
  });
});
