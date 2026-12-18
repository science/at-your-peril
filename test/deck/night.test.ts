import { describe, expect, it } from "vitest";
import { daylight, lightLabels, moonLit, sailGlow, SAIL_NIGHT, skyVector, sunStrength } from "../../tools/deck/src/night.ts";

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

  // The night playthrough (2026-12-18): with the sun 7 degrees down (about 1 lux) the page drew half a day, and the deck
  // looked like an overcast afternoon fifty minutes after sunset.
  it("falls away through the twilight faster than the log of the light: deep dusk at civil twilight's end, nearly dark by nautical", () => {
    expect(daylight(2.5)).toBeLessThan(0.35); // the sun 6 degrees down
    expect(daylight(1.1)).toBeLessThan(0.25); // 7 degrees
    expect(daylight(0.26)).toBeLessThan(0.15); // 8 and a half
    expect(daylight(0.26)).toBeGreaterThan(0);
    expect(daylight(150)).toBeGreaterThan(0.75); // the sun a degree down: still most of the day
  });

  it("leaves the sails a faint pale glow on a dark night, and their full light by day", () => {
    expect(sailGlow(0)).toBe(SAIL_NIGHT);
    expect(SAIL_NIGHT).toBeLessThan(0.25);
    expect(sailGlow(1)).toBe(1);
    expect(sailGlow(0.5)).toBeGreaterThan(sailGlow(0.2));
  });

  it("lights the moon's face from the sun: full with the sun behind the eye, dark with it beyond her, half at a quarter", () => {
    const toMoon = skyVector(180, 20);
    const litShare = (toSun: number[]) => {
      let lit = 0, all = 0;
      for (let x = -0.95; x <= 0.95; x += 0.05) for (let y = -0.95; y <= 0.95; y += 0.05) {
        if (x * x + y * y >= 1) continue;
        all++;
        lit += moonLit(x, y, toMoon, toSun as [number, number, number]);
      }
      return lit / all;
    };
    expect(litShare(toMoon.map((v) => -v))).toBeGreaterThan(0.97);
    expect(litShare(toMoon)).toBeLessThan(0.03);
    // The sun ninety degrees round from her, below the horizon: half her face, the half toward the sun.
    const quarter = skyVector(270, -20);
    expect(litShare(quarter)).toBeGreaterThan(0.4);
    expect(litShare(quarter)).toBeLessThan(0.6);
    // Looking south at her, west is to the right of the picture's middle: the lit side.
    expect(moonLit(0.6, 0, toMoon, quarter)).toBe(1);
    expect(moonLit(-0.6, 0, toMoon, quarter)).toBe(0);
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
    expect(out.map((l) => [l.name, l.words])).toEqual([["the cutter", "four cables"], ["a light", ""]]);
    expect(new Set(out.map((l) => l.key)).size).toBe(2);
  });
});
