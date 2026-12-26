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
import { carryOutDeck } from "../../src/cli/deck.ts";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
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

  it("laying all aback, the master names only her main topsail: a brig has no mizzen (T87, the agent's UAT)", () => {
    // The landing's brig, put on a reach with the wind forward of the beam, so that her yards will lie aback.
    const s = createSession(landingLevel(1), { scenario: "landing", seed: 1, autoPause: "off" });
    execute(s, "steer south by west");
    execute(s, "wait 5"); // the tack done and her steady: in the stream along the shore (T224) she is some seconds longer about it
    const said = carryOutDeck(s.clock.world, { kind: "trim-sail", work: "stop" }).join("\n");
    expect(said).toMatch(/Lay all aback, aye aye, sir\. The main topsail aback, and spill the rest!/);
    expect(said).not.toMatch(/mizzen/);
  });

  it("backing the topsails, the master names only her main topsail; her mizzen, she has none (T90, the agent's UAT)", () => {
    const s = createSession(landingLevel(1), { scenario: "landing", seed: 1, autoPause: "off" });
    execute(s, "steer south by west");
    execute(s, "wait 5"); // the tack done and her steady: in the stream along the shore (T224) she is some seconds longer about it
    const said = execute(s, "back the topsails").join("\n");
    expect(said).toMatch(/Back the main topsail, aye aye, sir/);
    expect(said).not.toMatch(/mizzen/);
    expect(execute(s, "back the mizzen topsail").join("\n")).toMatch(/She has no mizzen, sir/);
  });

  it("spilled to hold a speed", () => {
    const k = createKeeper([{ group: "spanker", mode: "luff" }]);
    k.rung = 1;
    expect(spilledWords(k, ALBATROSS)).toBe("the boom mainsail spilled");
    expect(spilledWords(k, APOLLO)).toBe("the spanker spilled");
  });
});
