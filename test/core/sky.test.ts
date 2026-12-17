/**
 * The sun and the moon (docs/design/night-and-boats.md, NB1): their places against Meeus's worked examples, the
 * moon's phases of late 1796 from the research note, and the sun's rising and setting at Erquy.
 */
import { describe, expect, it } from "vitest";
import { equatorial, isUp, julianDay, moonEcliptic, moonPhase, risings, siderealTime, skyPlace, sunEcliptic } from "../../src/core/sky.ts";

/** Unix milliseconds of a Julian day. */
const fromJd = (jd: number) => (jd - 2440587.5) * 86_400_000;
const ERQUY = { lat: 48.636, lon: -2.47 };
const MINUTE = 60_000;

describe("the places of the sun and the moon", () => {
  it("the Julian day of a moment", () => {
    expect(julianDay(Date.UTC(2000, 0, 1, 12))).toBe(2451545);
  });

  it("the sun on 13 October 1992 (Meeus, example 25.a): 199.909 deg, declination -7.785", () => {
    const ms = fromJd(2448908.5);
    const s = sunEcliptic(ms);
    expect(s.lon).toBeCloseTo(199.90895, 2);
    expect(equatorial(s, ms).dec).toBeCloseTo(-7.78507, 2);
  });

  it("the moon on 12 April 1992 (Meeus, example 47.a): 133.163 deg, -3.229, 368 410 km", () => {
    const m = moonEcliptic(fromJd(2448724.5));
    expect(Math.abs(m.lon - 133.162655)).toBeLessThan(0.05);
    expect(Math.abs(m.lat - -3.229126)).toBeLessThan(0.02);
    expect(Math.abs(m.km - 368409.7)).toBeLessThan(50);
  });

  it("sidereal time at Greenwich, 10 April 1987 0h (Meeus, example 12.a): 13h 10m 46.37s", () => {
    expect(siderealTime(Date.UTC(1987, 3, 10))).toBeCloseTo(197.693195, 3);
  });
});

describe("the moon's phases in late 1796 (particular-service.md, section 3)", () => {
  const fractionOn = (y: number, mo: number, d: number) => Math.min(...[0, 6, 12, 18].map((h) => moonPhase(Date.UTC(y, mo, d, h)).fraction));
  const fullOn = (y: number, mo: number, d: number) => Math.max(...[0, 6, 12, 18].map((h) => moonPhase(Date.UTC(y, mo, d, h)).fraction));

  it("new on 30 October and 29 November, full on 15 November and 14 December", () => {
    expect(fractionOn(1796, 9, 30)).toBeLessThan(0.01);
    expect(fractionOn(1796, 10, 29)).toBeLessThan(0.01);
    expect(fullOn(1796, 10, 15)).toBeGreaterThan(0.99);
    expect(fullOn(1796, 11, 14)).toBeGreaterThan(0.99);
  });

  it("waxing after new, waning after full, about half lit a week after new", () => {
    const quarter = moonPhase(Date.UTC(1796, 11, 6, 12));
    expect(quarter.waxing).toBe(true);
    expect(quarter.fraction).toBeGreaterThan(0.35);
    expect(quarter.fraction).toBeLessThan(0.65);
    expect(moonPhase(Date.UTC(1796, 11, 18)).waxing).toBe(false);
  });
});

describe("rising and setting at Erquy", () => {
  it("on 29 November 1796 the sun rises about 07:39 and sets about 16:18 by Greenwich", () => {
    const day = Date.UTC(1796, 10, 29);
    const { rise, set } = risings("sun", day, day + 86_400_000, ERQUY);
    expect(rise).toHaveLength(1);
    expect(set).toHaveLength(1);
    expect(Math.abs(rise[0]! - (day + (7 * 60 + 39) * MINUTE))).toBeLessThan(5 * MINUTE);
    expect(Math.abs(set[0]! - (day + (16 * 60 + 18) * MINUTE))).toBeLessThan(5 * MINUTE);
  });

  it("at the new moon she is down through the night, rising and setting near the sun", () => {
    const night = Date.UTC(1796, 10, 29, 20);
    expect(isUp("moon", night, ERQUY)).toBe(false);
    expect(isUp("sun", night, ERQUY)).toBe(false);
    expect(isUp("sun", Date.UTC(1796, 10, 29, 12), ERQUY)).toBe(true);
  });

  it("at the full moon she rises about sunset and stands high at midnight, to the south", () => {
    const midnight = skyPlace("moon", Date.UTC(1796, 11, 14, 23, 50), ERQUY);
    expect(midnight.altitude).toBeGreaterThan(50);
    expect(Math.abs(midnight.bearing - 180)).toBeLessThan(25);
    const day = Date.UTC(1796, 11, 14);
    const rise = risings("moon", day, day + 86_400_000, ERQUY).rise[0]!;
    const set = risings("sun", day, day + 86_400_000, ERQUY).set[0]!;
    expect(Math.abs(rise - set)).toBeLessThan(90 * MINUTE);
  });
});
