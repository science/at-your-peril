/**
 * The light of the sky (docs/design/night-and-boats.md, model 2) and how far a ship is made out by it (model 3).
 */
import { describe, expect, it } from "vitest";
import { DAYLIGHT_LUX, lightsShow, luxAt, nightRange, skyLight } from "../../src/weather/light.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";

const ERQUY = { lat: 48.636, lon: -2.47 };
const nm = (m: number) => m / NAUTICAL_MILE;

describe("the light of the sky", () => {
  it("is full daylight at noon, and the sun's altitude is given", () => {
    const l = skyLight(ERQUY, Date.UTC(1796, 10, 29, 12, 10));
    expect(l.lux).toBeGreaterThan(1000);
    expect(l.sun).toBeGreaterThan(15);
  });

  it("is starlight alone on the night of the new moon, 29 November 1796", () => {
    const l = skyLight(ERQUY, Date.UTC(1796, 10, 29, 22));
    expect(l.moon.altitude).toBeLessThan(0);
    expect(l.lux).toBeGreaterThan(0.0005);
    expect(l.lux).toBeLessThan(0.002);
  });

  it("is about a quarter of a lux under the full moon high at midnight, 14 December 1796", () => {
    const l = skyLight(ERQUY, Date.UTC(1796, 11, 14, 23, 50));
    expect(l.moon.fraction).toBeGreaterThan(0.99);
    expect(l.lux).toBeGreaterThan(0.15);
    expect(l.lux).toBeLessThan(0.35);
  });

  it("an overcast sky lets through a fifth of the moon and the stars", () => {
    const clear = skyLight(ERQUY, Date.UTC(1796, 11, 14, 23, 50)).lux;
    expect(skyLight(ERQUY, Date.UTC(1796, 11, 14, 23, 50), true).lux).toBeCloseTo(clear / 5, 3);
  });

  it("falls through the twilights: brighter than daylight's limit at sunset, under it an hour after", () => {
    expect(skyLight(ERQUY, Date.UTC(1796, 10, 29, 16, 17)).lux).toBeGreaterThan(DAYLIGHT_LUX);
    expect(skyLight(ERQUY, Date.UTC(1796, 10, 29, 17, 17)).lux).toBeLessThan(DAYLIGHT_LUX);
  });
});

describe("the light alone, for the rule of sight", () => {
  it("is the sky's light at night and above daylight's limit by day", () => {
    const night = Date.UTC(1796, 11, 14, 23, 50);
    expect(luxAt(ERQUY, night)).toBe(skyLight(ERQUY, night).lux);
    expect(luxAt(ERQUY, Date.UTC(1796, 10, 29, 12))).toBeGreaterThan(DAYLIGHT_LUX);
    expect(luxAt(ERQUY, Date.UTC(1796, 10, 29, 17, 30))).toBe(skyLight(ERQUY, Date.UTC(1796, 10, 29, 17, 30)).lux);
  });
});

describe("how far a ship is made out by the light (Decided here 1)", () => {
  it("about 6 cables by starlight, a mile and a quarter under a quarter moon, 2½ miles under a full moon", () => {
    expect(nm(nightRange(0.001))).toBeCloseTo(0.6, 2);
    expect(nm(nightRange(0.02))).toBeCloseTo(1.25, 1);
    expect(nm(nightRange(0.25))).toBeGreaterThan(2.3);
    expect(nm(nightRange(0.25))).toBeLessThan(2.7);
  });

  it("puts no limit on sight from the end of civil twilight up", () => {
    expect(nightRange(DAYLIGHT_LUX)).toBe(Infinity);
    expect(nightRange(50_000)).toBe(Infinity);
  });

  it("grows with the light", () => {
    expect(nightRange(0.01)).toBeGreaterThan(nightRange(0.001));
    expect(nightRange(1)).toBeGreaterThan(nightRange(0.1));
  });

  it("lights show only when it is darker than civil twilight", () => {
    expect(lightsShow(0.01)).toBe(true);
    expect(lightsShow(1000)).toBe(false);
  });
});
