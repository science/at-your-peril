import { describe, expect, it } from "vitest";
import { describeEvent } from "../../src/present/text.ts";
import { makeSail } from "../../src/crew/master.ts";
import { frigateAtSea, sail } from "./support.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours } from "../../src/orders/world.ts";

/** A sail that splits at sea (docs/design/working-the-sails.md, R4): reported at once, and the game stops. */
describe("a sail split at sea", () => {
  it("is an event the captain must know of now, in the officer of the watch's words", () => {
    const world = frigateAtSea({ preset: "plain sail", windKn: 34, seed: 3 });
    const tg = ours(world).ship.sails["fore-topgallant"]!;
    tg.stage = "flying";
    tg.letFly = true;
    const events = sail(world, 600, (types) => types.includes("SailSplit"));
    const split = events.find((e) => e.type === "SailSplit");
    expect(split?.significance).toBe(3);
    expect(split?.data?.sail).toBeDefined();
    const said = describeEvent(split!, world);
    expect(said).toMatch(/^Master: The .+ has split, sir!$/);
  });

  it("is not set again: the crew drops a job to set it, and furls what is left of it", () => {
    const world = frigateAtSea({ preset: "topsails", windKn: 14 });
    makeSail(ours(world).crew, ours(world).ship, ours(world).cls, "plain sail", 14);
    ours(world).ship.sails["fore-topgallant"]!.split = true;
    sail(world, 900);
    const tg = ours(world).ship.sails["fore-topgallant"]!;
    expect(tg.stage).not.toBe("set");
    makeSail(ours(world).crew, ours(world).ship, ours(world).cls, "topsails", 14);
    sail(world, 900);
    expect(ours(world).ship.sails["fore-topgallant"]!.stage).toBe("furled");
  });
});

describe("canvas coming in is not canvas aback", () => {
  it("shortening sail close-hauled to storm staysails: the drag of the canvas being taken in is not reported as taken aback", () => {
    const w = frigateAtSea({ preset: "all plain sail", heading: 62, windKn: 13, speedKn: 5.5 });
    issueOrder(w, { kind: "full-and-by" });
    sail(w, 60);
    issueOrder(w, { kind: "make-sail", preset: "storm staysails" });
    expect(sail(w, 300).map((e) => e.type)).not.toContain("TakenAback");
  });
});

describe("fore-and-aft canvas is sheeted to leeward", () => {
  // The hoy, UAT 2026-12-06: under storm staysails with the wind drawing onto the quarter, the
  // fore topmast staysail's sheet was hauled across the centreline to the weather side, the sail
  // aback on the way, and the officer of the watch reported her taken aback.
  it("bearing away under storm staysails from a beam reach to the quarter, she is never taken aback", () => {
    // The wind from the south, on her starboard side; bearing away is turning to larboard.
    const w = frigateAtSea({ preset: "storm staysails", heading: 90, windFrom: 180, windKn: 19, speedKn: 3 });
    const types: string[] = [];
    const sides = new Set<number>();
    for (let heading = 90; heading >= 30; heading -= 2) {
      issueOrder(w, { kind: "steer", heading });
      for (let i = 0; i < 10; i++) {
        types.push(...sail(w, 1).map((e) => e.type));
        sides.add(Math.sign(ours(w).ship.trim.head.brace));
      }
    }
    expect(types).not.toContain("TakenAback");
    expect([...sides]).toEqual([1]); // the wind on her starboard side: sheeted to larboard throughout
  });
});
