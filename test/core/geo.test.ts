import { describe, expect, it } from "vitest";
import { formatLat, formatLon, fromLatLon, toLatLon } from "../../src/core/geo.ts";

const PLYMOUTH_OFFING = { lat: 50, lon: -(4 + 20 / 60) };

describe("latitude and longitude on a plane chart", () => {
  it("puts the world's origin at the chart origin", () => {
    expect(toLatLon(PLYMOUTH_OFFING, { x: 0, y: 0 })).toEqual(PLYMOUTH_OFFING);
  });

  it("a minute of latitude is a nautical mile", () => {
    const p = toLatLon(PLYMOUTH_OFFING, { x: 0, y: 1852 });
    expect((p.lat - PLYMOUTH_OFFING.lat) * 60).toBeCloseTo(1, 10);
    expect(p.lon).toBeCloseTo(PLYMOUTH_OFFING.lon, 12);
  });

  it("a minute of longitude shrinks with the cosine of the latitude", () => {
    const p = toLatLon({ lat: 60, lon: 0 }, { x: 926, y: 0 });
    expect(p.lon * 60).toBeCloseTo(1, 6);
  });

  it("converts back to metres", () => {
    const p = fromLatLon(PLYMOUTH_OFFING, toLatLon(PLYMOUTH_OFFING, { x: -1234.5, y: 6789 }));
    expect(p.x).toBeCloseTo(-1234.5, 6);
    expect(p.y).toBeCloseTo(6789, 6);
  });
});

describe("latitude and longitude written as a navigator would", () => {
  it("degrees and minutes, with the hemisphere", () => {
    expect(formatLat(50 + 12.35 / 60, 2)).toBe("50°12.35′N");
    expect(formatLat(50 + 5 / 60)).toBe("50°05′N");
    expect(formatLat(-(33 + 51.5 / 60), 1)).toBe("33°51.5′S");
    expect(formatLon(-(4 + 20 / 60))).toBe("4°20′W");
    expect(formatLon(18 + 25.1 / 60, 1)).toBe("18°25.1′E");
  });

  it("carries rounded minutes into the degrees", () => {
    expect(formatLat(49.99999, 1)).toBe("50°00.0′N");
    expect(formatLon(-4.999999)).toBe("5°00′W");
  });
});
