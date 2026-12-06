import { describe, expect, it } from "vitest";
import { canvasOut } from "../../src/present/view.ts";
import { frigateAtSea } from "../orders/support.ts";
import { ours } from "../../src/orders/world.ts";

/** The captain's account of canvas out but not drawing (docs/design/working-the-sails.md, R2). */
describe("canvas out but not set", () => {
  it("says nothing when every sail is set or furled", () => {
    expect(canvasOut(frigateAtSea({ preset: "plain sail" }))).toEqual([]);
  });

  it("names the sails in their gear, let fly and split, in that order", () => {
    const w = frigateAtSea({ preset: "plain sail" });
    ours(w).ship.sails["fore-course"]!.stage = "gear";
    ours(w).ship.sails["main-course"]!.stage = "gear";
    ours(w).ship.sails["fore-topgallant"]!.stage = "flying";
    ours(w).ship.sails["main-topgallant"]!.split = true;
    expect(canvasOut(w)).toEqual([
      "In their gear: fore course, main course.",
      "Let fly: fore topgallant.",
      "Split: main topgallant.",
    ]);
  });

  it("a split sail once furled is still reported split; a sail lost with its spar is not", () => {
    const w = frigateAtSea({ preset: "topsails" });
    ours(w).ship.sails["fore-topgallant"]!.split = true; // furled already
    ours(w).ship.sails["main-topgallant"]!.lost = true;
    expect(canvasOut(w)).toEqual(["Split: fore topgallant."]);
  });
});

describe("the work in hand, as the officer of the watch reports it", () => {
  it("names what the hands are at on deck and aloft (working-the-sails.md, R3)", async () => {
    const { issueOrder } = await import("../../src/orders/orders.ts");
    const { perceive } = await import("../../src/present/view.ts");
    const { sail } = await import("../orders/support.ts");
    const w = frigateAtSea({ preset: "plain sail" });
    issueOrder(w, { kind: "make-sail", preset: "topsails" });
    sail(w, 5);
    expect(perceive(w).activity).toBe("clewing up the fore course, the fore topgallant, the main course, the main topgallant, the mizzen topgallant");
    sail(w, 60);
    expect(perceive(w).activity).toMatch(/^furling the fore topgallant, the main topgallant/);
  });
});
