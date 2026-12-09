/**
 * The French guns of the first command's escorts (docs/references/first-command-ships.md, section 6):
 * the long 8 and the long 6, their balls in English weight, their ranges taken from the British guns
 * nearest them, and their names in their own pounds.
 */
import { describe, expect, it } from "vitest";
import { GUN_KINDS, nominalLb, printedGraze } from "../../src/ship/guns.ts";

describe("the French long guns", () => {
  it("weigh their balls in English pounds: a French 8 throws 8 lb 10 oz, a 6 throws 6 lb 7½ oz (James)", () => {
    expect(GUN_KINDS["french-long-8"]!.shotLb).toBeCloseTo(8 + 10 / 16, 3);
    expect(GUN_KINDS["french-long-6"]!.shotLb).toBeCloseTo(6 + 7.5 / 16, 3);
  });

  it("are named by their own pounds, the British guns by theirs", () => {
    expect(nominalLb(GUN_KINDS["french-long-8"]!)).toBe(8);
    expect(nominalLb(GUN_KINDS["french-long-6"]!)).toBe(6);
    expect(nominalLb(GUN_KINDS["long-18"]!)).toBe(18);
  });

  it("weigh what Adye gives the French long 8 (24 cwt 1 qr), and the 6 a quarter less (ESTIMATE)", () => {
    expect(GUN_KINDS["french-long-8"]!.weightCwt).toBeCloseTo(24.25, 3);
    expect(GUN_KINDS["french-long-6"]!.weightCwt).toBeLessThan(GUN_KINDS["french-long-8"]!.weightCwt);
    expect(GUN_KINDS["french-long-6"]!.weightCwt).toBeGreaterThan(GUN_KINDS["long-6"]!.weightCwt);
  });

  it("reach as the British guns nearest them: the 8 as the long 9, the 6 as the long 6", () => {
    for (const deg of [0, 2, 5]) {
      expect(printedGraze(GUN_KINDS["french-long-8"]!, "round", deg, 2)).toBeCloseTo(printedGraze(GUN_KINDS["long-9"]!, "round", deg, 2), 6);
      expect(printedGraze(GUN_KINDS["french-long-6"]!, "round", deg, 2)).toBeCloseTo(printedGraze(GUN_KINDS["long-6"]!, "round", deg, 2), 6);
    }
  });
});
