/**
 * T60 (the user's UAT, 2026-12-14), played through the REPL: in the first command with the Marie-Jeanne and
 * the Deux Frères struck to us, each of the user's lines sends the cutter to the Marie-Jeanne. When the first
 * lieutenant must still ask, he names the choice; a vessel he does not know, he says so.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";

function twoStruck(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  const w = r.session.clock.world;
  for (const id of ["marie-jeanne", "deux-freres"]) w.convoy!.vessels.find((x) => x.id === id)!.state = "struck";
  // Under our own colours, so that the order is carried out and not first asked about (she opens under French colours).
  execute(r.session, "hoist our colours");
  return r.session;
}
const say = (s: Session, line: string) => execute(s, line).join("\n");

describe("a possession order keeps the vessel's name, in the first command (T60)", () => {
  it.each([
    "send a boarding party in the cutter to take possession of Marie-jeanne",
    "send a boarding party in the cutter to take possession of the ship Marie-jeanne",
    "send the cutter to take possession of the ship Marie-jeanne",
    "send the cutter to take the ship Marie-jeanne",
  ])("'%s' sends the cutter to the Marie-Jeanne", (line) => {
    const s = twoStruck();
    const out = say(s, line);
    expect(out).not.toContain("Which of them");
    expect(out).toContain("Hoist out the cutter, aye aye, sir.");
    expect(out).toContain("Mr Lisle will take her to Marie-Jeanne.");
    expect(ours(s.clock.world).boats.sendTo).toEqual({ boat: "first-cutter", vessel: "marie-jeanne" });
  });

  it("asked which, he names the struck vessels", () => {
    expect(say(twoStruck(), "away the cutter")).toContain("Which of them, sir: the Marie-Jeanne or the Deux Frères?");
  });

  it("a vessel he does not know, he says so, and names the struck ones", () => {
    const out = say(twoStruck(), "send the cutter to take possession of the Belle Poule");
    expect(out).toContain("I don't know a vessel called the Belle Poule, sir. The Marie-Jeanne and the Deux Frères have struck to us.");
    expect(ours(twoStruck().clock.world).boats.sendTo).toBeUndefined();
  });

  it("a short word of her name mistyped is still her: 'the duex freres' is the Deux Frères (the user's T39 line)", () => {
    const s = twoStruck();
    expect(say(s, "send the cutter to take possession of the duex freres")).toContain("Mr Lisle will take her to Deux Frères.");
    expect(ours(s.clock.world).boats.sendTo).toEqual({ boat: "first-cutter", vessel: "deux-freres" });
  });

  it("a slip in her name is still put right, before he says he does not know her", () => {
    expect(say(twoStruck(), "send the cutter to take possession of the Marie-Jeane")).toContain("Mr Lisle will take her to Marie-Jeanne.");
  });
});
