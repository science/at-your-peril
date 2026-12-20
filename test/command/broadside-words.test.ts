/**
 * T130 (the user's UAT, 2026-12-19): the words of the broadside orders. A broadside held for the captain's word ("stand
 * by to fire a broadside", "on my word", "load and hold"), and the word itself ("fire").
 */
import { describe, expect, it } from "vitest";
import { interpretOffline } from "../../src/command/interpret.ts";
import { contextFor } from "../../src/command/context.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";

const ctx = contextFor(SCENARIOS["first-command"]!.create(1));
const intent = (line: string) => {
  const r = interpretOffline(line, ctx).reply;
  return r.kind === "directive" ? r.directive.intent : r;
};

describe("the broadside orders' words (T130)", () => {
  it.each([
    "stand by to fire a broadside", "stand by for a broadside", "stand by to fire", "hold your fire till I give the word",
    "hold your fire until my order", "fire on my word", "on my word", "load and hold", "wait for my word to fire",
    "hold the broadside for my word", "load and run out and wait for my word",
  ])("%s: held for the captain's word", (line) => {
    expect(intent(line)).toEqual({ kind: "fire", how: "held" });
  });

  it.each(["fire", "fire!", "fire now", "give fire"])("%s, the guns held for the word: a broadside now", (line) => {
    const r = interpretOffline(line, { ...ctx, heldForWord: true }).reply;
    expect(r.kind === "directive" ? r.directive.intent : r).toEqual({ kind: "fire", how: "broadside" });
  });

  it("a bare 'fire' with the guns not held is not read by the lexicon: it is asked which (fire-which)", () => {
    expect(interpretOffline("fire", ctx).unresolved).toBe(true);
  });

  it("the standing orders are as they were", () => {
    expect(intent("fire broadsides")).toEqual({ kind: "fire", how: "by-broadside" });
    expect(intent("hold your fire for a broadside")).toEqual({ kind: "fire", how: "by-broadside" });
    expect(intent("hold your fire")).toEqual({ kind: "cease-fire" });
    expect(intent("fire a broadside")).toEqual({ kind: "fire", how: "broadside" });
  });
});
