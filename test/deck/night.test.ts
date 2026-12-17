import { describe, expect, it } from "vitest";
import { daylight, skyVector, sunStrength } from "../../tools/deck/src/night.ts";

describe("the quarterdeck at night", () => {
  it("draws full day by day, nothing under starlight, and between by the log of the light", () => {
    expect(daylight(50_000)).toBe(1);
    expect(daylight(400)).toBe(1);
    expect(daylight(0.001)).toBe(0);
    expect(daylight(0)).toBe(0);
    const twilight = daylight(3), moonlit = daylight(0.1);
    expect(twilight).toBeGreaterThan(moonlit);
    expect(moonlit).toBeGreaterThan(0);
  });

  it("points at a body by its bearing and height: east on the horizon is +x, south is +z, overhead is +y", () => {
    const close = (v: number[], w: number[]) => v.forEach((x, i) => expect(x).toBeCloseTo(w[i]!, 6));
    close(skyVector(90, 0), [1, 0, 0]);
    close(skyVector(180, 0), [0, 0, 1]);
    close(skyVector(0, 0), [0, 0, -1]);
    close(skyVector(123, 90), [0, 1, 0]);
  });

  it("gives the sun no strength below the horizon, and full strength by eight degrees up", () => {
    expect(sunStrength(-5)).toBe(0);
    expect(sunStrength(4)).toBeCloseTo(0.5);
    expect(sunStrength(30)).toBe(1);
  });
});
