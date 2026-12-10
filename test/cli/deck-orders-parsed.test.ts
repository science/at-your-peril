/**
 * The orders on deck through the order parser (every-order-understood.md, O3): read by the lexicon
 * like every other order, carried out at once, alongside the order in force, and answered by the
 * officer who carries them out. The three lines from the user's great-guns session of 2026-12-07,
 * which were refused, are understood; a target that is not the one the guns are laid on is answered
 * by code; the new order to draw the charges and load fresh; deck orders in a sequence.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { gunsOf } from "../../src/orders/guns.ts";
import { addVessel, ours } from "../../src/orders/world.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { F5_WEATHERLINESS } from "../orders/support.ts";

const say = (s: Session, line: string) => execute(s, line).join("\n");

/** The great guns at a mark, at quarters and cleared for action, the guns not run out. */
function cleared(): Session {
  const s = createSession(SCENARIOS["great-guns"]!.create(1));
  say(s, "beat to quarters");
  for (let i = 0; i < 20 && !/cleared for action/.test(say(s, "status")); i++) say(s, "wait 2");
  return s;
}

describe("the orders on deck, through the parser", () => {
  it("understands the user's three lines from the great-guns journal: the first lieutenant offers to run out the guns", () => {
    for (const line of ["fire greatguns on the cask as they bear", "fire on the cask as they bear", "tell the gunnery officer to fire on the cask as the guns bear"]) {
      const s = cleared();
      expect(say(s, line), line).toBe("First lieutenant: The guns are not run out, sir. Shall I run out the starboard guns?");
      expect(say(s, "yes"), line).toMatch(/^First lieutenant: Run out the starboard guns, aye aye, sir, and fire as they bear\./);
      expect(gunsOf(ours(s.clock.world)).fire, line).toBe("as-they-bear");
    }
  });

  it("fires on the cask once the guns are out, the order given before they bear", () => {
    const s = cleared();
    say(s, "run out the starboard guns");
    say(s, "wait 1");
    expect(say(s, "fire greatguns on the cask as they bear")).toMatch(/^First lieutenant: Fire as they bear, aye aye, sir\./);
    expect(say(s, "status")).toMatch(/firing as they bear at the cask/);
  });

  it("answers by code when the target named is not the one the guns are laid on", () => {
    const s = cleared(), w = s.clock.world, me = ours(w).ship;
    addVessel(w, { id: "brig", cls: APOLLO, name: "the brig", preset: "bare poles", heading: me.heading, speedKn: 0, x: me.x + 900, y: me.y, weatherliness: F5_WEATHERLINESS });
    say(s, "run out the starboard guns");
    expect(say(s, "fire on the brig as they bear")).toBe("First lieutenant: We're laid on the cask, sir.");
    expect(gunsOf(ours(w)).fire ?? null).toBeNull();
  });

  it("draws the charges and loads fresh: done already by clearing for action, refused before quarters, and done for a stale charge", () => {
    const s = createSession(SCENARIOS["great-guns"]!.create(1));
    expect(say(s, "draw the charges and reload")).toBe("First lieutenant: We're not at quarters, sir. The gunner draws the sea charges and loads fresh as she clears for action.");
    say(s, "beat to quarters");
    expect(say(s, "reload with fresh powder")).toMatch(/^First lieutenant: The gunner is drawing the sea charges as she clears for action, sir: \w+ minutes? more\.$/);
    for (let i = 0; i < 20 && !/cleared for action/.test(say(s, "status")); i++) say(s, "wait 2");
    expect(say(s, "reload the guns with fresh powder")).toBe("First lieutenant: All the guns are loaded with fresh powder already, sir.");
    expect(say(s, "reload the starboard guns with fresh powder")).toBe("First lieutenant: The starboard guns are loaded with fresh powder already, sir.");
    const g = gunsOf(ours(s.clock.world)).state["upper-starboard-1"]!;
    g.loaded = { ...g.loaded!, fresh: false };
    expect(say(s, "draw the stale charges and load fresh")).toMatch(/^First lieutenant: Draw the charges and load fresh, aye aye, sir\. One gun to draw: they'll be loaded fresh in (a|\w+) minutes?\.$/);
    for (let i = 0; i < 10 && !g.loaded; i++) say(s, "wait 1");
    say(s, "wait 1");
    expect(g.loaded?.fresh).toBe(true);
  });

  it("carries out orders on deck in a sequence at once, alongside the order in force", () => {
    const s = cleared(), w = s.clock.world;
    const out = say(s, "run out the starboard guns, then fire as they bear");
    expect(out).toMatch(/Run out the starboard guns, aye aye, sir\. They'll be run out in [\w-]+ seconds\./);
    expect(out).toMatch(/Fire as they bear, aye aye, sir\./);
    expect(gunsOf(ours(w)).fire).toBe("as-they-bear");
  });

  it("reads stop firing as the guns' order, not a belay", () => {
    const s = cleared();
    expect(say(s, "stop firing")).toBe("First lieutenant: We're not firing, sir.");
  });
});
