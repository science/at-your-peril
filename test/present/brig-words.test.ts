/**
 * Her own sails' names (the-first-command.md, step 11, S6 step 6): a brig's boom mainsail plays the
 * spanker's part and carries its trim group, but her officers name it as it is. Before, the brig's
 * playtest heard "The spanker's shot away" and "The spanker sheet is cut" in the same fight as "the main
 * course and the boom mainsail are split".
 */
import { describe, expect, it } from "vitest";
import { createKeeper } from "../../src/crew/speed-keeper.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { describeEvent } from "../../src/present/text.ts";
import { spilledWords } from "../../src/present/view.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";

const event = (type: string, data: Record<string, unknown>): GameEvent => ({ t: 0, type, significance: 2, data });

describe("the brig's officers name her boom mainsail", () => {
  it("shot away, and its sheet cut", () => {
    const w = createFirstCommand(1);
    expect(describeEvent(event("DamageReported", { items: [{ what: "sail", sail: "spanker", away: true }] }), w)).toMatch(/The boom mainsail's shot away, sir/);
    expect(describeEvent(event("DamageReported", { items: [{ what: "braces", group: "spanker" }] }), w)).toMatch(/The boom mainsail sheet is cut, sir/);
  });

  it("boxing her off, the call brails up the boom mainsail", () => {
    const w = createFirstCommand(1);
    expect(describeEvent(event("ManoeuvrePhase", { phase: "box off" }), w)).toMatch(/Brail up the boom mainsail!/);
  });

  it("spilled to hold a speed", () => {
    const k = createKeeper([{ group: "spanker", mode: "luff" }]);
    k.rung = 1;
    expect(spilledWords(k, ALBATROSS)).toBe("the boom mainsail spilled");
    expect(spilledWords(k, APOLLO)).toBe("the spanker spilled");
  });
});
