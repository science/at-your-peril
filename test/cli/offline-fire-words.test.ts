/**
 * T147's offline words (docs/review/agent-uat-2026-12-20.md, "Words not understood offline"): firing, the pumps and the
 * guns' crews, read by the lexicon with no keys.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { ours } from "../../src/orders/world.ts";

function play(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
const say = (s: Session, line: string) => execute(s, line).join("\n");
function atQuarters(s: Session) {
  say(s, "hoist our colours");
  say(s, "beat to quarters");
  say(s, "wait 4");
  say(s, "wait 4");
}

describe("T147's offline words", () => {
  it("'how are the guns manned?' is answered by their crews first", () => {
    const s = play();
    expect(say(s, "how are the guns manned?")).toMatch(/We're not at quarters, sir: the guns' crews are at their watch stations\./);
    atQuarters(s);
    expect(say(s, "how are the guns manned?")).toMatch(/Every pair of guns has its crew, sir\.\n.*guns have/);
  });

  it("'fire both broadsides' is the two broadsides, each answered", () => {
    const s = play();
    atQuarters(s);
    const said = say(s, "fire both broadsides");
    expect(said.split("\n").filter((l) => /^Mr Ashby|First lieutenant/.test(l)).length).toBeGreaterThanOrEqual(2);
    expect(said).not.toMatch(/don't understand/);
  });

  it("'hold your fire until I say' holds; then 'let them have it' is the word, as 'fire' is", () => {
    const s = play(), w = s.clock.world;
    atQuarters(s);
    expect(say(s, "hold your fire until I say")).toMatch(/At which vessel, sir\?/);
    ours(w).guns!.fire = "held";
    for (const line of ["fire", "let them have it", "give it them"]) {
      const r = interpretOffline(line, contextFor(w)).reply;
      expect(r.kind === "directive" ? r.directive.intent : r, line).toEqual({ kind: "fire", how: "broadside" });
    }
  });

  it("'get some men on the pumps' mans the pumps, and 'put men on the pumps' is not a landing", () => {
    const s = play();
    atQuarters(s);
    expect(say(s, "get some men on the pumps")).toMatch(/pumps/i);
    expect(say(s, "put men on the pumps")).not.toMatch(/land|ashore|cutter/i);
  });
});
