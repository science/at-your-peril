import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { bestBrace, cn } from "../../src/sailing/trim.ts";

const rig = APOLLO.rig;

describe("sail normal-force coefficient", () => {
  it("is odd in angle of attack and peaks well before 90°", () => {
    expect(cn(rig.cnSquare, 0)).toBe(0);
    expect(cn(rig.cnSquare, -27)).toBeCloseTo(-cn(rig.cnSquare, 27), 9);
    expect(cn(rig.cnSquare, 27)).toBeGreaterThan(cn(rig.cnSquare, 10));
  });
  it("treats wind from behind the chord like the same face pressed (mirror about 90°)", () => {
    expect(cn(rig.cnSquare, 150)).toBeCloseTo(cn(rig.cnSquare, 30), 9);
  });
});

describe("bracing for best drive", () => {
  it("squares the yards before the wind", () => {
    expect(bestBrace(rig, "square", 180)).toBeCloseTo(90, -1);
  });
  it("braces sharp up close-hauled, never inside the yard limit", () => {
    const b = bestBrace(rig, "square", 65);
    expect(b).toBeGreaterThanOrEqual(rig.squareLimit);
    expect(b).toBeLessThan(50);
  });
  it("mirrors on the other tack (yard line measured from the centreline, 0..180)", () => {
    expect(bestBrace(rig, "square", -65)).toBeCloseTo(180 - bestBrace(rig, "square", 65), 6);
  });
  it("sheets fore-and-aft sails to leeward, closer than square yards can go", () => {
    const b = bestBrace(rig, "fore-aft", 45);
    expect(b).toBeGreaterThanOrEqual(rig.foreAftLimit);
    expect(b).toBeLessThan(rig.squareLimit);
    expect(bestBrace(rig, "fore-aft", -45)).toBeCloseTo(-b, 6);
  });
});

describe("trimming every group to the wind", () => {
  it("sets each group's brace to its best for the apparent wind", async () => {
    const { trimToWind, bestBrace, GROUP_KIND } = await import("../../src/sailing/trim.ts");
    const { APOLLO } = await import("../../src/ship/classes/apollo.ts");
    const { createShip } = await import("../../src/ship/ship.ts");
    const ship = createShip(APOLLO, { name: "t", preset: "plain sail" });
    trimToWind(ship, APOLLO, 70);
    for (const g of ["fore", "head", "spanker"] as const) {
      expect(ship.trim[g].brace).toBeCloseTo(bestBrace(APOLLO.rig, GROUP_KIND[g], 70), 6);
    }
  });
});
