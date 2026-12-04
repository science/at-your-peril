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
