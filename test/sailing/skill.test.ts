import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { handlingModifiers } from "../../src/sailing/modifiers.ts";
import { bestUpwind, measurePolar } from "../../src/trials/sea-trials.ts";

const vmg = (crew: { seamanship: number; master: number; training: number }) =>
  bestUpwind(measurePolar(APOLLO, { windKn: 19, preset: "plain sail", twas: [61.875, 67.5, 73.125, 78.75], crew })).vmgKn;

describe("captain and crew skill", () => {
  it("an average ship's company sails exactly as calibrated", () => {
    expect(handlingModifiers({ seamanship: 0.5, master: 0.5, training: 0.5 })).toEqual({
      efficiency: 1, squareLimitDelta: 0, trimError: 0, handling: 1, forceLead: 0,
    });
  });
  it("a fine seaman with a good master makes better ground to windward than a lubber", () => {
    const good = vmg({ seamanship: 1, master: 1, training: 1 });
    const poor = vmg({ seamanship: 0, master: 0, training: 0 });
    expect(good).toBeGreaterThan(poor * 1.08);
  });
  it("a good master gets more drive from the same canvas: the sail force leans forward", () => {
    expect(handlingModifiers({ seamanship: 0.5, master: 1, training: 0.5 }).forceLead).toBeGreaterThan(0);
    expect(handlingModifiers({ seamanship: 0.5, master: 0, training: 0.5 }).forceLead).toBeLessThan(0);
  });
  it("a well-drilled crew braces round faster", () => {
    expect(handlingModifiers({ seamanship: 0.5, master: 0.5, training: 1 }).handling)
      .toBeGreaterThan(handlingModifiers({ seamanship: 0.5, master: 0.5, training: 0 }).handling);
  });
});
