/**
 * Orders for sail plans the commands fixture does not list (its context is frozen so that the
 * recorded Jev and Claude answers stay valid): read offline against the real ship's plans.
 */
import { describe, expect, it } from "vitest";
import { contextFor } from "../../src/command/context.ts";
import { interpret } from "../../src/command/interpret.ts";
import { createTrial } from "../../src/exercise/trials.ts";

const ctx = contextFor(createTrial("windward-leeward", 1, { par: false }));

describe("all sail, studding sails included", () => {
  for (const line of [
    "make all sail", "all sail", "set all sail", "make sail all sail",
    "set studding sails", "set the studding sails", "studding sails alow and aloft", "set stuns'ls", "stunsails",
  ]) {
    it(line, async () => {
      const r = await interpret(line, ctx);
      expect(r.reply).toEqual({ kind: "directive", directive: { intent: { kind: "make-sail", preset: "all sail" } } });
    });
  }
  it("all plain sail still means plain sail without them", async () => {
    const r = await interpret("make all plain sail", ctx);
    expect(r.reply).toEqual({ kind: "directive", directive: { intent: { kind: "make-sail", preset: "all plain sail" } } });
  });
});

describe("make all sail she can carry: a standing order, the master's judgement", () => {
  for (const line of [
    "make all sail she can carry", "make all the sail she can carry", "make all sail she can handle",
    "master, make all sail she can handle", "Mr. Master, make all the sail she will bear", "carry all she will bear",
    "carry all the sail she will bear", "crack on", "crack on, master",
    // UAT 2026-12-05: the captain's own words, which went to Jev
    "set all the sail she will bear", "set all sail she will bear", "set all the sail she'll bear",
    "set all the sail she can carry", "set all sail she can carry", "set all the sail she can bear",
    "make all the sail she'll bear", "carry all she'll bear",
  ]) {
    it(line, async () => {
      const r = await interpret(line, ctx);
      expect(r.reply).toMatchObject({ kind: "directive", directive: { intent: { kind: "carry-sail" } } });
    });
  }
});
