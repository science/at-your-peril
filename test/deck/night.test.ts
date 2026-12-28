import { describe, expect, it } from "vitest";
import { daylight, lightLabels, moonLit, sailGlow, SAIL_NIGHT, shortOfLand, skyVector, sunStrength, smallAtNight } from "../../tools/deck/src/night.ts";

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

// The user's UAT, 2026-12-25 (T221): "She was 10 meters off and I couldn't see her at all, so it seems like she was not being drawn at all."
describe("a boat or a mark by starlight", () => {
  it("gives back a little starlight close to on a dark night, and none by day or under a good moon", () => {
    expect(smallAtNight(daylight(0.001), 0.95).lift).toBe(1);
    expect(smallAtNight(1, 0.95)).toEqual({ lift: 0, seen: 1 });
    expect(smallAtNight(daylight(0.3), 0.95).lift).toBe(0);
    expect(smallAtNight(daylight(0.02), 0.95).lift).toBeGreaterThan(0.2);
  });
  it("is whole close to, thins out as the watch makes less of her, and is gone when they lose her", () => {
    const at = (air: number) => smallAtNight(0, air).seen;
    expect(at(0.95)).toBe(1); expect(at(0.6)).toBe(1); expect(at(0)).toBe(0);
    for (let a = 0; a < 1; a += 0.01) expect(at(a + 0.01)).toBeGreaterThanOrEqual(at(a));
    // Two thirds of the way to where they lose her there is still something to be seen; in the last of it, next to nothing.
    expect(at(0.1)).toBeGreaterThan(0.5); expect(at(0.004)).toBeLessThan(0.2);
  });
});

describe("the lights named (the user's UAT, 2026-12-17: knowledge, not sight)", () => {
  const light = (o: object) => ({ kind: "ship" as const, dx: 0, dy: 1000, height: 5, clarity: 0.5, name: "a light", ...o });
  it("labels each light the picture does not already name (a thing seen where it is): by her name, or a light, with its range as judged", () => {
    const out = lightLabels([light({ id: "cutter", name: "the cutter", range: 0.4, dx: 500 }), light({ range: null, dx: -900 }), light({ name: "a light", dx: 2000, dy: 10 })], [{ dx: 2010, dy: 0 }]);
    expect(out.map((l) => [l.name, l.words])).toEqual([["the cutter", "four cables"], ["a light", ""]]);
    expect(new Set(out.map((l) => l.key)).size).toBe(2);
  });

  it("draws a light ashore on the line of sight to it and well short of the land that carries it", () => {
    const eye: [number, number, number] = [3, 5, -2], light: [number, number, number] = [1000, 40, 2000], p = shortOfLand(eye, light), way = (a: number[]) => { const v = a.map((x, i) => x - eye[i]!), n = Math.hypot(...v); return { v: v.map((x) => x / n), n }; };
    way(p).v.forEach((x, i) => expect(x).toBeCloseTo(way(light).v[i]!, 9));
    expect(way(p).n).toBeLessThan(way(light).n / 2);
  });
});
