import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { cloneWorld, createWorld } from "../../src/orders/world.ts";
import { chartedDepth } from "../../src/coast/coast.ts";
import { F5_WEATHERLINESS } from "../orders/support.ts";
import { BANK, TEST_ORIGIN, testCoast } from "./support.ts";

function worldOnTheCoast() {
  return createWorld({
    cls: APOLLO, name: "Apollo", preset: "plain sail", heading: 90, speedKn: 4,
    wind: { from: 0, kn: 12 }, seed: 1, weatherliness: F5_WEATHERLINESS,
    origin: TEST_ORIGIN, coast: testCoast(),
  });
}

describe("the world carries its coast (the-coast.md, CS1)", () => {
  it("a world set up on a coast reads its depths", () => {
    expect(chartedDepth(worldOnTheCoast(), BANK)).toBeCloseTo(BANK.depth, 1);
  });

  it("a copy of the world shares the coast rather than copying the grid", () => {
    const w = worldOnTheCoast();
    expect(cloneWorld(w).coast).toBe(w.coast);
  });
});
