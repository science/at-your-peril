import { describe, expect, it } from "vitest";
import { keelOnGround } from "../../src/sailing/ground.ts";
import { BANK, TEST_ORIGIN, testCoast } from "../coast/support.ts";

const bay = { origin: TEST_ORIGIN, coast: testCoast(), t: 0 };
/** An Albatross-like keel: 30 m on the waterline, 3.3 m deep. */
const HULL = { lwl: 30, draught: 3.3 };
const ship = (x: number, y: number, heading: number) => ({ x, y, heading });

describe("the keel against the bottom (the-coast.md, CS5)", () => {
  it("lacks no water in deep water", () => {
    expect(keelOnGround(bay, ship(0, 900, 90), HULL)).toBeNull();
  });

  it("finds her short of water over the bank, by how much and on what", () => {
    const g = keelOnGround(bay, ship(BANK.x, BANK.y, 90), HULL)!;
    expect(g.lacking).toBeCloseTo(HULL.draught - BANK.depth, 1);
    expect(g.bottom).toBe("sand");
  });

  it("touches first at the forefoot running onto the bank's edge", () => {
    // Heading east toward the bank, her bow over the bank, her heel off its western edge in deeper water.
    const g = keelOnGround(bay, ship(BANK.x - 130, BANK.y, 90), HULL)!;
    expect(g.at).toBe("forefoot");
  });

  it("bears along her length lying level, not at the forefoot alone (the-coast.md, Decided here 11)", () => {
    // In the bank's flat middle all three points lack the same: she lies level, the ground under her whole keel.
    const g = keelOnGround(bay, ship(BANK.x, BANK.y, 90), HULL)!;
    expect(g.at).toBe("midships");
    expect(g.lacking).toBeCloseTo(HULL.draught - BANK.depth, 1);
  });

  it("lacks nothing at high water where she lacked at low", () => {
    const low = keelOnGround(bay, ship(BANK.x, BANK.y, 90), HULL);
    const high = keelOnGround({ ...bay, coast: { ...bay.coast, tide: { port: "t", constants: { z0: 6, terms: {} }, minutes: 0, ratio: 1, z0: 6 } } }, ship(BANK.x, BANK.y, 90), HULL);
    expect(low).not.toBeNull();
    expect(high).toBeNull();
  });
});
