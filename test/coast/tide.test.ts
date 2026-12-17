import { describe, expect, it } from "vitest";
import { CONSTITUENTS, argument, astro, coefficient, fitTide, harmonicHeight, type TideConstants } from "../../src/coast/tide.ts";
import { chartedDepth, depthAt, tideHeight } from "../../src/coast/coast.ts";
import { TEST_ORIGIN, testCoast } from "./support.ts";

const HOUR = 3_600_000;
const J2000 = Date.UTC(2000, 0, 1, 12);

/** How fast a constituent's argument turns (degrees an hour): none turns 360 in an hour. */
function speed(name: string, at = J2000): number {
  const c = CONSTITUENTS.find((k) => k.name === name)!;
  const a = argument(c, astro(at)).arg, b = argument(c, astro(at + HOUR)).arg;
  return (b - a + 360) % 360;
}

describe("the tide's astronomy (the-coast.md, CS3)", () => {
  it("gives the mean longitudes at J2000", () => {
    const a = astro(J2000);
    expect(a.s).toBeCloseTo(218.316, 2);
    expect(a.h).toBeCloseTo(280.466, 2);
    expect(a.p).toBeCloseTo(83.353, 2);
    expect(a.N).toBeCloseTo(125.045, 2);
  });

  it("turns each constituent at its known speed", () => {
    const known: Record<string, number> = {
      M2: 28.9841042, S2: 30, N2: 28.4397295, K2: 30.0821373,
      K1: 15.0410686, O1: 13.9430356, M4: 57.9682084, MS4: 58.9841042,
      Sa: 0.0410686, Ssa: 0.0821373, MSf: 1.0158958, Q1: 13.3986609, P1: 14.9589314, "2N2": 27.8953548,
      MU2: 27.9682084, NU2: 28.5125831, L2: 29.5284789, T2: 29.9589333, M3: 43.4761563, MN4: 57.4238337,
      MK4: 59.0662415, M6: 86.9523127, "2MS6": 87.9682084, "2MN6": 86.4079380, M8: 115.9364166,
    };
    for (const [name, deg] of Object.entries(known)) expect(speed(name), name).toBeCloseTo(deg, 3);
  });
});

/** Constants of about Saint-Malo's size (the research note, section 2), the phases invented. */
const LIKE_SAINT_MALO: TideConstants = {
  z0: 6.8,
  terms: { M2: { H: 3.69, g: 180 }, S2: { H: 1.43, g: 225 }, N2: { H: 0.72, g: 160 }, K2: { H: 0.4, g: 222 },
    K1: { H: 0.08, g: 80 }, O1: { H: 0.07, g: 330 }, M4: { H: 0.2, g: 30 }, MS4: { H: 0.12, g: 90 } },
};

/** The highest and lowest water in a day from a moment (sampled every 5 minutes). */
function rangeOver(k: TideConstants, from: number, hours = 25): number {
  let hi = -Infinity, lo = Infinity;
  for (let t = from; t < from + hours * HOUR; t += 5 * 60_000) {
    const z = harmonicHeight(k, t);
    hi = Math.max(hi, z); lo = Math.min(lo, z);
  }
  return hi - lo;
}

describe("the tide's height (the-coast.md, CS3)", () => {
  it("rises and falls twice a day about the mean level", () => {
    const z = [0, 3, 6, 9, 12].map((h) => harmonicHeight(LIKE_SAINT_MALO, J2000 + h * HOUR));
    expect(Math.max(...z)).toBeGreaterThan(LIKE_SAINT_MALO.z0 + 1);
    expect(Math.min(...z)).toBeLessThan(LIKE_SAINT_MALO.z0 - 1);
  });

  it("has springs and neaps about a week apart", () => {
    const days = Array.from({ length: 15 }, (_, d) => rangeOver(LIKE_SAINT_MALO, Date.UTC(1796, 2, 1) + d * 24 * HOUR));
    const big = days.indexOf(Math.max(...days)), small = days.indexOf(Math.min(...days));
    expect(Math.max(...days)).toBeGreaterThan(9);
    expect(Math.min(...days)).toBeLessThan(6);
    expect(Math.abs(big - small)).toBeGreaterThanOrEqual(5);
    expect(Math.abs(big - small)).toBeLessThanOrEqual(9);
  });

  it("recovers the constants from a year of hourly heights", () => {
    const start = Date.UTC(2020, 0, 1);
    const obs = Array.from({ length: 24 * 365 }, (_, i) => {
      const ms = start + i * HOUR;
      return { ms, z: harmonicHeight(LIKE_SAINT_MALO, ms) + 0.05 * Math.sin(i * 0.7) };
    });
    const fit = fitTide(obs);
    expect(fit.z0).toBeCloseTo(LIKE_SAINT_MALO.z0, 2);
    for (const [name, { H, g }] of Object.entries(LIKE_SAINT_MALO.terms)) {
      expect(fit.terms[name]!.H, name).toBeCloseTo(H, 1);
      const dg = ((fit.terms[name]!.g - g + 540) % 360) - 180;
      expect(Math.abs(dg), name).toBeLessThan(H > 0.3 ? 2 : 10);
    }
    expect(Math.abs(harmonicHeight(fit, Date.UTC(1796, 2, 18, 9)) - harmonicHeight(LIKE_SAINT_MALO, Date.UTC(1796, 2, 18, 9)))).toBeLessThan(0.05);
  });
});

describe("the tide in the world (the-coast.md, CS3)", () => {
  const epoch = Date.UTC(1796, 2, 18, 8);
  const withTide = (minutes: number, ratio: number, z0: number) => {
    const coast = testCoast();
    coast.tide = { port: "like Saint-Malo", constants: LIKE_SAINT_MALO, minutes, ratio, z0 };
    return { origin: TEST_ORIGIN, coast, t: 0, epoch };
  };

  it("is the port's tide at the world's date and hour", () => {
    const w = withTide(0, 1, LIKE_SAINT_MALO.z0);
    expect(tideHeight(w, 3600, { x: 0, y: 0 })).toBeCloseTo(harmonicHeight(LIKE_SAINT_MALO, epoch + HOUR), 6);
  });

  it("comes earlier and smaller by the place's differences", () => {
    const w = withTide(20, 0.9, 6);
    const there = harmonicHeight(LIKE_SAINT_MALO, epoch + 20 * 60_000);
    expect(tideHeight(w, 0, { x: 0, y: 0 })).toBeCloseTo(6 + 0.9 * (there - LIKE_SAINT_MALO.z0), 6);
  });

  it("adds to the charted depth", () => {
    const w = withTide(0, 1, LIKE_SAINT_MALO.z0);
    const p = { x: 0, y: 900 };
    expect(depthAt(w, p, 7200)).toBeCloseTo(chartedDepth(w, p) + tideHeight(w, 7200, p), 6);
    expect(depthAt(w, p)).toBeCloseTo(chartedDepth(w, p) + tideHeight(w, 0, p), 6);
  });
});

describe("the tide's coefficient (the-coast.md, CS3)", () => {
  it("is about 95 at mean springs and 45 at mean neaps, and within 20 to 120 over a year", () => {
    const day = 24 * HOUR, start = Date.UTC(1796, 0, 1);
    const coefs = Array.from({ length: 365 * 4 }, (_, i) => coefficient(LIKE_SAINT_MALO, start + i * day / 4));
    expect(Math.min(...coefs)).toBeGreaterThan(20);
    expect(Math.max(...coefs)).toBeLessThan(120);
    const sorted = [...coefs].sort((a, b) => a - b);
    expect(sorted[Math.floor(coefs.length * 0.95)]).toBeGreaterThan(90);
    expect(sorted[Math.floor(coefs.length * 0.05)]).toBeLessThan(50);
  });

  it("goes with the day's range", () => {
    const days = Array.from({ length: 15 }, (_, d) => Date.UTC(1796, 2, 1) + d * 24 * HOUR);
    const ranges = days.map((ms) => rangeOver(LIKE_SAINT_MALO, ms));
    const coefs = days.map((ms) => coefficient(LIKE_SAINT_MALO, ms + 12 * HOUR));
    expect(Math.abs(coefs.indexOf(Math.max(...coefs)) - ranges.indexOf(Math.max(...ranges)))).toBeLessThanOrEqual(1);
  });
});
