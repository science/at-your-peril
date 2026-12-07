/**
 * The gunner's range table (docs/design/gunnery.md, model 3; D4): Adye's first grazes by elevation,
 * which the gun's captain lays by. The shot's true flight comes in D5.
 */
import { describe, expect, it } from "vitest";
import { printedElevation, printedGraze, GUN_KINDS } from "../../src/ship/guns.ts";

const YD = 0.9144;
const L18 = GUN_KINDS["long-18"]!, C32 = GUN_KINDS["carronade-32"]!;
const H = 3; // the gun's height above the water (m)

describe("the gunner's range table", () => {
  it("gives Adye's first grazes for a long 18-pounder with a full charge: 1,200 yd at 2 degrees, 1,600 at 4, 2,150 at 7", () => {
    expect(printedGraze(L18, "round", 2, H)).toBeCloseTo(1200 * YD, 0);
    expect(printedGraze(L18, "round", 4, H)).toBeCloseTo(1600 * YD, 0);
    expect(printedGraze(L18, "round", 7, H)).toBeCloseTo(2150 * YD, 0);
  });

  it("gives Adye's carronade table (1798): a 32-pounder 330 yd point blank, 830 at 2 degrees, 1,087 at 5", () => {
    expect(printedGraze(C32, "round", 0, H)).toBeCloseTo(330 * YD, 0);
    expect(printedGraze(C32, "round", 2, H)).toBeCloseTo(830 * YD, 0);
    expect(printedGraze(C32, "round", 5, H)).toBeCloseTo(1087 * YD, 0);
  });

  it("ranges farther the higher the gun is laid, and a gun laid below the level grazes close under her side", () => {
    for (let e = -4; e < 9; e += 0.5) expect(printedGraze(L18, "round", e + 0.5, H)).toBeGreaterThanOrEqual(printedGraze(L18, "round", e, H));
    expect(printedGraze(L18, "round", -3, H)).toBeCloseTo(H / Math.tan((3 * Math.PI) / 180), 3);
  });

  it("ranges double shot half as far, bar and chain shorter, grape shorter still (Adye's ratios)", () => {
    const r = (s: Parameters<typeof printedGraze>[1]) => printedGraze(L18, s, 2, H);
    expect(r("double") / r("round")).toBeCloseTo(0.5, 2);
    expect(r("bar") / r("round")).toBeCloseTo(0.8, 2);
    expect(r("grape")).toBeLessThan(r("bar"));
    expect(r("canister")).toBeLessThan(r("grape"));
  });

  it("finds the elevation for a range, the table read backwards", () => {
    for (const yd of [200, 500, 1000, 1400, 2000]) {
      const e = printedElevation(L18, "round", yd * YD, H);
      expect(printedGraze(L18, "round", e, H)).toBeCloseTo(yd * YD, 0);
    }
    expect(printedElevation(L18, "round", 100, H)).toBeLessThan(0); // close under her side: depressed
  });
});
