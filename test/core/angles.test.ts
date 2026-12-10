import { describe, expect, it } from "vitest";
import {
  angleDiff, compassName, degToPoints, describeRelative, norm360, norm180, pointsToDeg,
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
