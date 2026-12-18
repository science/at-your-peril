import { describe, expect, it } from "vitest";
import { daylight, lightLabels, skyVector, sunStrength } from "../../tools/deck/src/night.ts";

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

describe("the lights named (the user's UAT, 2026-12-17: knowledge, not sight)", () => {
  const light = (o: object) => ({ kind: "ship" as const, dx: 0, dy: 1000, height: 5, clarity: 0.5, name: "a light", ...o });
  it("labels each light the picture does not already name (a thing seen where it is): by her name, or a light, with its range as judged", () => {
    const out = lightLabels([light({ id: "cutter", name: "the cutter", range: 0.4, dx: 500 }), light({ range: null, dx: -900 }), light({ name: "a light", dx: 2000, dy: 10 })], [{ dx: 2010, dy: 0 }]);
    expect(out.map((l) => [l.name, l.words])).toEqual([["the cutter", "4 cables"], ["a light", ""]]);
    expect(new Set(out.map((l) => l.key)).size).toBe(2);
  });
});
