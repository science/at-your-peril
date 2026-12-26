import { describe, expect, it } from "vitest";
import { halfPointName, halfPointWords,
  angleDiff, compassName, compassWords, degToPoints, describeRelative, norm360, norm180, pointsToDeg,
  relativeBearing,
} from "../../src/core/angles.ts";

describe("angle normalisation", () => {
  it("wraps to [0, 360)", () => {
    expect(norm360(370)).toBe(10);
    expect(norm360(-10)).toBe(350);
    expect(norm360(360)).toBe(0);
  });
  it("wraps to (-180, 180]", () => {
    expect(norm180(190)).toBe(-170);
    expect(norm180(-190)).toBe(170);
    expect(norm180(180)).toBe(180);
  });
  it("angleDiff gives the shortest signed turn from a to b", () => {
    expect(angleDiff(350, 10)).toBe(20);
    expect(angleDiff(10, 350)).toBe(-20);
  });
});

describe("points of the compass", () => {
  it("converts degrees and points (11.25° each)", () => {
    expect(degToPoints(90)).toBe(8);
    expect(pointsToDeg(6)).toBe(67.5);
  });
  it("names the 32 points", () => {
    expect(compassName(0)).toBe("N");
    expect(compassName(11.25)).toBe("N by E");
    expect(compassName(45)).toBe("NE");
    expect(compassName(56.25)).toBe("NE by E");
    expect(compassName(191.25)).toBe("S by W");
    expect(compassName(357)).toBe("N");
    expect(compassName(354)).toBe("N by W");
  });
});

describe("relative bearings", () => {
  it("measures a bearing relative to the ship's head (+ = starboard)", () => {
    expect(relativeBearing(90, 135)).toBe(45);
    expect(relativeBearing(90, 45)).toBe(-45);
  });
  it("describes them in sea language", () => {
    expect(describeRelative(0)).toBe("right ahead");
    expect(describeRelative(22.5)).toBe("two points on the starboard bow");
    expect(describeRelative(-90)).toBe("on the larboard beam");
    expect(describeRelative(101.25)).toBe("a point abaft the starboard beam");
    expect(describeRelative(-135)).toBe("on the larboard quarter");
    expect(describeRelative(180)).toBe("right astern");
  });
});

describe("parsing compass points", () => {
  it("reads point names back to degrees, ignoring case", async () => {
    const { parseCompass } = await import("../../src/core/angles.ts");
    expect(parseCompass("N")).toBe(0);
    expect(parseCompass("se by e")).toBe(123.75);
    expect(parseCompass("NNE")).toBe(22.5);
    expect(parseCompass("135")).toBe(135);
    expect(parseCompass("nonsense")).toBeNull();
  });

  it("reads the short form the charts and the deck's ribbon write: SWbW, nbe", async () => {
    const { parseCompass } = await import("../../src/core/angles.ts");
    expect(parseCompass("SWbW")).toBe(236.25);
    expect(parseCompass("swbw")).toBe(236.25);
    expect(parseCompass("nbe")).toBe(11.25);
    expect(parseCompass("wb")).toBeNull();
  });
});

describe("norm360 and norm180 made quick (T16)", () => {
  /** As they were: every angle through `%`. */
  const longWay360 = (deg: number) => { const d = deg % 360; return d < 0 ? d + 360 : d === 0 ? 0 : d; };
  const longWay180 = (deg: number) => { const d = longWay360(deg); return d > 180 ? d - 360 : d; };
  it("give the same angle, to the last bit, in and out of a turn either way, at the edges and for odd values", () => {
    const odd = [0, -0, 360, -360, 359.99999999999994, -359.99999999999994, 180, -180, 1e-300, -1e-300, 720.5, -1e6 - 0.1, 1e15 + 0.5, NaN, Infinity, -Infinity, 5e-324];
    const sweep = Array.from({ length: 20000 }, (_, i) => -1100 + i * 0.1101);
    for (const deg of [...odd, ...sweep]) {
      expect(Object.is(norm360(deg), longWay360(deg))).toBe(true);
      expect(Object.is(norm180(deg), longWay180(deg))).toBe(true);
    }
  });
});

describe("compassWords (T53)", () => {
  it("names a point in words, unhyphenated as the game writes them: northeast, north-northeast, northeast by east", () => {
    expect(compassWords(0)).toBe("north");
    expect(compassWords(45)).toBe("northeast");
    expect(compassWords(22.5)).toBe("north-northeast");
    expect(compassWords(56.25)).toBe("northeast by east");
    expect(compassWords(213.75)).toBe("southwest by south");
    expect(compassWords(11.25)).toBe("north by east");
  });
});

describe("half points", () => {
  it("names a bearing to the nearest half point, as a pilot's directions give it", () => {
    expect([140.6, 5.6, 39.4, 50.6, 84.4, 219.4, 275.6, 354.4, 174.4].map(halfPointName)).toEqual(["SE ½ S", "N ½ E", "NE ½ N", "NE ½ E", "E ½ N", "SW ½ S", "W ½ N", "N ½ W", "S ½ E"]);
    expect([16.9, 28.1, 61.9, 73.1].map(halfPointName)).toEqual(["N by E ½ E", "NNE ½ E", "NE by E ½ E", "ENE ½ E"]);
    expect([0, 225, 146.25, 168.75].map(halfPointName)).toEqual(["N", "SW", "SE by S", "S by E"]);
  });
  it("says it in words", () => {
    expect(halfPointWords(140.6)).toBe("southeast half south");
    expect(halfPointWords(225)).toBe("southwest");
    expect(halfPointWords(61.9)).toBe("northeast by east half east");
  });
});
