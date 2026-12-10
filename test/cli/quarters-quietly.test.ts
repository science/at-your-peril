/**
 * "Beat to quarters, quietly" (the user's UAT, 2026-12-10; the-convoy-and-the-summons.md, 3b): the
 * same order as beating to quarters, without the drum and fife. The boatswain's mates pass the word
 * along the decks instead. Clearing for action takes the same time, and no vessel hears the drum
 * either way: it is the period's colour.
 */
import { describe, expect, it } from "vitest";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { ours, type World } from "../../src/orders/world.ts";

const session = () => createSession(SCENARIOS["sham-fight"]!.create(1), { autoPause: "off" });
const intentOf = (w: World, line: string) => {
  const r = interpretOffline(line, contextFor(w)).reply;
  return r.kind === "directive" ? r.directive.intent : r;
};

describe("beat to quarters, quietly", () => {
  it("is read by the lexicon as quarters without the drum", () => {
    const w = session().clock.world;
    for (const line of ["beat to quarters, quietly", "beat to quarters quietly", "quietly beat to quarters", "clear for action quietly",
      "beat to quarters without the drum", "to quarters, no drum", "all hands to quarters quietly"]) {
      expect(intentOf(w, line), line).toEqual({ kind: "quarters", beat: "to", quietly: true });
    }
    expect(intentOf(w, "beat to quarters")).toEqual({ kind: "quarters", beat: "to" });
  });

  it("the first lieutenant passes the word; she clears for action in the same time", () => {
    const s = session();
    const said = execute(s, "beat to quarters, quietly").join("\n");
    expect(said).toContain("First lieutenant: Quietly, aye aye, sir: no drum. Pass the word to quarters! She'll be cleared for action in six minutes.");
    expect(ours(s.clock.world).quarters).not.toBeNull();
  });
});
