import { describe, expect, it } from "vitest";
import { OBJECT_KINDS } from "../../src/objects/objects.ts";
import { HOY, hoyTrim } from "../../tools/deck/src/fine/hoy.ts";
import { swingForeAft } from "../../tools/deck/src/geometry.ts";

describe("the dockyard hoy in the new view", () => {
  it("is as long, as broad and as tall as the game has her", () => {
    const { footprint, height } = OBJECT_KINDS.hoy;
    expect(HOY.hull.lwl).toBeLessThanOrEqual(2 * (footprint.half + footprint.radius));
    expect(HOY.hull.lwl).toBeGreaterThan(2 * footprint.half);
    expect(HOY.hull.beam).toBeCloseTo(2 * footprint.radius, 0);
    expect(Math.max(...HOY.masts.flatMap((m) => m.tops))).toBeCloseTo(height, 1);
    for (const s of HOY.sails) for (const [, , z] of s.points) expect(z).toBeLessThanOrEqual(height);
  });
  it("lets her boom off to leeward, further the more the wind draws aft", () => {
    const main = HOY.sails.find((s) => s.group === "spanker")!;
    for (const off of [50, 90, 150]) for (const side of [1, -1]) {
      const clew = swingForeAft(main.points, hoyTrim(off * side)["spanker"]!)[3]!;
      expect(Math.sign(clew[1])).toBe(-side); // to starboard is +: the wind from starboard sends it to larboard
    }
    expect(Math.abs(hoyTrim(150)["spanker"]!)).toBeGreaterThan(Math.abs(hoyTrim(60)["spanker"]!));
    expect(Math.abs(hoyTrim(180)["spanker"]!)).toBeLessThanOrEqual(75);
  });
});
