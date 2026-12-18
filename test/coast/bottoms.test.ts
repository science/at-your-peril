/**
 * The finer kinds of bottom (the-coast.md, the bottom on the chart, CB1 step A; the user's direction 2026-12-18:
 * "pale sand 3 cables from shore ..., rocky sand with shells beyond ..., and rocks and seaweed beyond").
 */
import { describe, expect, it } from "vitest";
import { BOTTOM_LETTERS, BOTTOMS, rocky } from "../../src/coast/coast.ts";
import { armingWords } from "../../src/orders/lead.ts";
import { BOTTOM_BITE, BOTTOM_HOLD } from "../../src/orders/anchors.ts";
import { GROUND_FRICTION } from "../../src/orders/ground.ts";
import { chartWords, groundWords } from "../../src/orders/master-asks.ts";

describe("the finer kinds of bottom (CB1)", () => {
  it("are appended, so the coast's grid keeps the meaning of every byte it holds", () => {
    expect(BOTTOMS.slice(0, 6)).toEqual(["mud", "sand", "shell", "gravel", "rock", "unknown"]);
    expect(BOTTOMS.slice(6)).toEqual(["fine sand", "coarse sand", "stones", "weed"]);
  });

  it("have the chart's letters: fs, crs, st, wd", () => {
    expect([BOTTOM_LETTERS["fine sand"], BOTTOM_LETTERS["coarse sand"], BOTTOM_LETTERS.stones, BOTTOM_LETTERS.weed]).toEqual(["fs", "crs", "st", "wd"]);
  });

  it("come up on the arming in the leadsman's words", () => {
    expect(armingWords("fine sand")).toBe("Fine sand on the arming, sir.");
    expect(armingWords("coarse sand")).toBe("Coarse sand on the arming, sir.");
    expect(armingWords("stones")).toBe("Small stones on the arming, sir.");
    expect(armingWords("weed")).toBe("The lead comes up with weed on it, sir: rock under it.");
    expect(groundWords("weed")).toBe("weed over rock");
  });

  it("weed is rock under it: it holes a hull struck on it, and an anchor holds next to nothing in it", () => {
    expect(rocky("weed")).toBe(true);
    expect(rocky("rock")).toBe(true);
    for (const b of ["fine sand", "coarse sand", "stones", "sand"] as const) expect(rocky(b)).toBe(false);
    expect(BOTTOM_HOLD.weed).toBeLessThan(BOTTOM_HOLD.gravel);
    expect(BOTTOM_HOLD.stones).toBeLessThan(BOTTOM_HOLD.gravel);
    expect(BOTTOM_HOLD["fine sand"]).toBe(BOTTOM_HOLD.sand);
    expect(BOTTOM_BITE.weed).toBeLessThan(BOTTOM_BITE.stones);
    expect(GROUND_FRICTION["fine sand"]).toBeLessThan(GROUND_FRICTION.sand);
  });
});

describe("a chart's mixed bottom in the master's words", () => {
  it("joins the two kinds, the main first", () => {
    expect(chartWords(["fine sand", "shell"])).toBe("fine sand and shell");
    expect(chartWords(["shell", "gravel"])).toBe("sand, shell and gravel");
    expect(chartWords(["rock", "sand"])).toBe("rock and sand");
    expect(chartWords(["coarse sand"])).toBe("coarse sand");
  });
});
