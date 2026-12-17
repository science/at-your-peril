/**
 * The god view's coast layer (the-coast.md, section 7; CS10): its words, unit tested here; the drawing is tried in the
 * browser test.
 */
import { describe, expect, it } from "vitest";
import { agroundText, coastText, errorLook } from "../../tools/viz/src/coast.ts";

describe("the coast's words in the god view (CS10)", () => {
  it("says the tide, the stream where she is, and the water under her keel", () => {
    expect(coastText({ tide: { height: 2.34, rising: true }, stream: { dir: 41.6, kn: 1.234 }, underKeel: 3.46 }))
      .toEqual(["tide 2.3 m above datum, rising", "stream sets 042°, 1.2 kn", "3.5 m under her keel"]);
    expect(coastText({ tide: { height: 0.5, rising: false }, underKeel: -0.3 }))
      .toEqual(["tide 0.5 m above datum, falling", "she lacks 0.3 m under her keel"]);
  });

  it("says a ship aground: where she touched, on what, and whether she is bilged", () => {
    expect(agroundText({ at: "forefoot", bottom: "sand", lacking: 0.31 })).toBe("aground forward on sand, 0.3 m short");
    expect(agroundText({ at: "midships", bottom: "rock", lacking: 0.8, bilged: true })).toBe("bilged amidships on rock");
  });

  it("draws each of the chart's errors in its own way", () => {
    expect(errorLook("moved")).toEqual({ join: true, label: "moved" });
    expect(errorLook("doubled")).toEqual({ join: true, label: "doubled" });
    expect(errorLook("doubtful")).toEqual({ join: false, label: "doubtful" });
    expect(errorLook("left-off")).toEqual({ join: false, label: "left off" });
  });
});
