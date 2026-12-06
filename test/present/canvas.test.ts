import { describe, expect, it } from "vitest";
import { canvasOut } from "../../src/present/view.ts";
import { frigateAtSea } from "../orders/support.ts";

/** The captain's account of canvas out but not drawing (docs/design/working-the-sails.md, R2). */
describe("canvas out but not set", () => {
  it("says nothing when every sail is set or furled", () => {
    expect(canvasOut(frigateAtSea({ preset: "plain sail" }))).toEqual([]);
  });

  it("names the sails in their gear, let fly and split, in that order", () => {
    const w = frigateAtSea({ preset: "plain sail" });
    w.ship.sails["fore-course"]!.stage = "gear";
    w.ship.sails["main-course"]!.stage = "gear";
    w.ship.sails["fore-topgallant"]!.stage = "flying";
    w.ship.sails["main-topgallant"]!.split = true;
    expect(canvasOut(w)).toEqual([
      "In their gear: fore course, main course.",
      "Let fly: fore topgallant.",
      "Split: main topgallant.",
    ]);
  });

  it("a split sail once furled is still reported split; a sail lost with its spar is not", () => {
    const w = frigateAtSea({ preset: "topsails" });
    w.ship.sails["fore-topgallant"]!.split = true; // furled already
    w.ship.sails["main-topgallant"]!.lost = true;
    expect(canvasOut(w)).toEqual(["Split: fore topgallant."]);
  });
});
