/**
 * Relative sail orders: "shorten sail", "make more sail", "take another reef", "shake out a reef".
 * Each is one step from the sail she has (or is making), to another of the class's plans.
 */
import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { resolvePreset } from "../../src/ship/ship.ts";
import { nextPlan, type SailChange } from "../../src/ship/plans.ts";

const from = (preset: string, change: SailChange) => nextPlan(APOLLO, resolvePreset(APOLLO, preset), change);

describe("shortening sail and making more, a step at a time", () => {
  it("steps down the ladder as the wind rises, in the order of Beaufort's scale", () => {
    const down: string[] = [];
    let p = "all sail";
    for (;;) {
      const r = from(p, "less");
      if (!("preset" in r)) break;
      down.push(r.preset);
      p = r.preset;
    }
    expect(down).toEqual(APOLLO.sailLadder.slice(1));
    expect(from("bare poles", "less")).toEqual({ none: "no-sail" });
  });

  it("steps back up the same ladder, and says when every stitch is set", () => {
    for (let i = 1; i < APOLLO.sailLadder.length; i++) {
      expect(from(APOLLO.sailLadder[i]!, "more")).toEqual({ preset: APOLLO.sailLadder[i - 1] });
    }
    expect(from("all sail", "more")).toEqual({ none: "all-set" });
  });

  it("from a plan off the ladder, shortens to one that takes in sail without setting any", () => {
    // Topsails alone (fighting sail): no courses, so the reefed plans that carry courses will not do.
    expect(from("topsails", "less")).toEqual({ preset: "close-reefed topsails" });
    expect(from("double-reefed topsails and topgallants", "less")).toEqual({ preset: "double-reefed topsails" });
  });

  it("from a plan off the ladder, makes more sail by one that keeps all she carries", () => {
    expect(from("topsails", "more")).toEqual({ preset: "plain sail" });
    expect(from("double-reefed topsails and topgallants", "more")).toEqual({ preset: "reefed topsails and topgallants" });
  });

  it("from sails that match no plan (the courses clewed up when hove to), goes by canvas", () => {
    const hoveTo = resolvePreset(APOLLO, "plain sail");
    for (const s of APOLLO.sails) if (s.id.endsWith("course")) hoveTo[s.id] = { set: false, reef: 0 };
    expect(nextPlan(APOLLO, hoveTo, "more")).toEqual({ preset: "plain sail" });
    expect(nextPlan(APOLLO, hoveTo, "less")).toEqual({ preset: "topsails" });
  });
});

describe("reefing the topsails a reef at a time", () => {
  it("takes in a reef and keeps the rest as it is, where a plan allows", () => {
    expect(from("plain sail", "reef")).toEqual({ preset: "reefed topsails and topgallants" });
    expect(from("reefed topsails and topgallants", "reef")).toEqual({ preset: "double-reefed topsails and topgallants" });
    expect(from("reefed topsails", "reef")).toEqual({ preset: "double-reefed topsails" });
    expect(from("double-reefed topsails", "reef")).toEqual({ preset: "courses and close-reefed topsails" });
  });

  it("never sets a sail to reef another: from topsails alone the next reefed plan is close-reefed", () => {
    expect(from("topsails", "reef")).toEqual({ preset: "close-reefed topsails" });
  });

  it("says so when the topsails are close-reefed, or not set at all", () => {
    expect(from("close-reefed topsails", "reef")).toEqual({ none: "close-reefed" });
    expect(from("storm staysails", "reef")).toEqual({ none: "no-topsails" });
  });

  it("shakes out a reef and takes in nothing else", () => {
    expect(from("double-reefed topsails", "unreef")).toEqual({ preset: "reefed topsails" });
    expect(from("double-reefed topsails and topgallants", "unreef")).toEqual({ preset: "reefed topsails and topgallants" });
    expect(from("reefed topsails and topgallants", "unreef")).toEqual({ preset: "plain sail" });
    expect(from("close-reefed topsails", "unreef")).toEqual({ preset: "double-reefed topsails" });
  });

  it("says so when there is no reef to shake out", () => {
    expect(from("plain sail", "unreef")).toEqual({ none: "no-reef" });
    expect(from("bare poles", "unreef")).toEqual({ none: "no-topsails" });
  });
});
