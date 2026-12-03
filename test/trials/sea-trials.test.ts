import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { bestUpwind, measurePolar, measureSteady } from "../../src/trials/sea-trials.ts";

describe("sea-trials harness", () => {
  it("measures a steady speed, leeway and heel on a fixed heading", () => {
    const r = measureSteady(APOLLO, { preset: "plain sail", twa: 90, windKn: 19 });
    expect(r.speedKn).toBeGreaterThan(3);
    expect(r.leewayDeg).toBeGreaterThan(0);
    expect(r.heelDeg).toBeGreaterThan(0); // reported as a magnitude
  });
  it("finds the best course to windward from a polar slice, counting leeway", () => {
    const rows = measurePolar(APOLLO, { windKn: 19, preset: "plain sail", twas: [60, 67.5, 75, 90] });
    const best = bestUpwind(rows);
    expect([60, 67.5, 75, 90]).toContain(best.twa);
    expect(best.madeGoodAngle).toBeGreaterThan(best.twa);
    expect(best.vmgKn).toBeGreaterThan(0);
  });
});
