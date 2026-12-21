/**
 * Jev-only orders (jev-only-orders.md, T148, c): questions the model only deflected ("You'd best ask that of the
 * officer who keeps that reckoning") answered by code: whether we are at quarters, and whether she has struck.
 */
import { describe, expect, it } from "vitest";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { quartersAnswer, struckAnswer } from "../../src/present/state-answers.ts";
import { frigateAtSea, hold, shamFight } from "../orders/support.ts";

const asked = (world: Parameters<typeof contextFor>[0], line: string) => {
  const r = interpretOffline(line, contextFor(world));
  return r.reply.kind === "directive" ? r.reply.directive.intent : r.reply;
};

describe("the questions read", () => {
  it("are we at quarters, has she struck, what about her, what distance is she", () => {
    const { w } = shamFight();
    expect(asked(w, "are we at quarters yet?")).toEqual({ kind: "ask", about: "quarters" });
    expect(asked(w, "are the people at their quarters")).toEqual({ kind: "ask", about: "quarters" });
    expect(asked(w, "has the circe struck")).toEqual({ kind: "ask", about: "struck", of: "circe" });
    expect(asked(w, "has she struck her colours?")).toEqual({ kind: "ask", about: "struck" });
    expect(asked(w, "what about the circe")).toEqual({ kind: "make-of", vessel: "circe" });
    expect(asked(w, "what distance is the circe?")).toEqual({ kind: "make-of", vessel: "circe" });
  });
});

describe("the answers", () => {
  it("at quarters: not, clearing for action, cleared", () => {
    const w = frigateAtSea();
    expect(quartersAnswer(w)).toBe("No, sir: the people are at their watch stations.");
    beatToQuarters(w);
    expect(quartersAnswer(w)).toMatch(/^The drum has beat, sir: we'll be cleared for action in \d+ minutes?\.$/);
    hold(w, 1200);
    expect(quartersAnswer(w)).toBe("Yes, sir: cleared for action, every man at his station.");
  });

  it("struck: the vessel named or the one in hand, by what is seen", () => {
    const { w, circe } = shamFight();
    // Her colours, or none shown (T154): the Circe shows none in the sham fight.
    expect(struckAnswer(w, "circe")).toBe("No, sir: she shows none.");
    circe.rulings = { ...(circe.rulings ?? { out: {}, dismounted: [], cut: [] }), beaten: true } as unknown as typeof circe.rulings;
    // In an exercise the umpires rule her beaten (T154).
    expect(struckAnswer(w, "circe")).toBe("Yes, sir: Circe is ruled beaten.");
    expect(struckAnswer(w, "nobody")).toBe("Which vessel, sir?");
  });
});
