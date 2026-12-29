/**
 * The lead's orders through the parser (the-coast.md, section 4; CS6): "keep the lead going", "get a cast
 * of the lead", "a man in each chains", "out of the chains", and "what water have we?", read offline by the
 * lexicon and answered by the master.
 */
import { describe, expect, it } from "vitest";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { createWorld, ours, type World } from "../../src/orders/world.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { fathomWords } from "../../src/orders/lead.ts";
import type { Coast } from "../../src/coast/coast.ts";
import { F5_WEATHERLINESS, sail } from "../orders/support.ts";
import { TEST_ORIGIN, testCoast } from "./support.ts";

function tideAt(coast: Coast, h: number): Coast {
  return { ...coast, tide: { port: "test", constants: { z0: 0, terms: {} }, minutes: 0, ratio: 1, z0: h } };
}

/** The sloop in the test bay's deep water (no man in the chains yet), or at (x, y), in a light air; `coast` false, open sea. */
function game(at: { x: number; y: number } = { x: 0, y: 950 }, coast = true): { s: Session; w: World } {
  const w = createWorld({
    cls: ALBATROSS, name: "Albatross", preset: "plain sail", heading: 90, speedKn: 0,
    wind: { from: 0, kn: 3 }, seed: 1, weatherliness: F5_WEATHERLINESS, origin: TEST_ORIGIN,
    ...(coast ? { coast: tideAt(testCoast(), 30) } : {}),
  });
  Object.assign(w.ships[0]!.ship, at);
  return { s: createSession(w, { autoPause: "off" }), w };
}
const say = (s: Session, line: string) => execute(s, line).join("\n");

describe("the lead's orders (CS6)", () => {
  it("'keep the lead going' puts a man in the chains, and he heaves", () => {
    const { s, w } = game();
    expect(say(s, "keep the lead going")).toBe("Master: Aye aye, sir: a man in the chains.");
    expect(ours(w).lead).toMatchObject({ on: true, by: "captain", chains: 1 });
    expect(sail(w, 60).some((e) => e.type === "Sounding")).toBe(true);
    expect(say(s, "keep the lead going")).toMatch(/^Master: The lead's going, sir\.$/);
  });

  it("'get a man in the chains with the lead' is the same (J6's UAT: not understood)", () => {
    for (const line of ["get a man in the chains with the lead", "put a leadsman in the chains", "a man in the chains with the lead"]) {
      const { s, w } = game();
      expect(say(s, line)).toBe("Master: Aye aye, sir: a man in the chains.");
      expect(ours(w).lead).toMatchObject({ on: true, chains: 1 });
    }
    const { s, w } = game();
    expect(say(s, "a man in each chains with the lead")).toBe("Master: Aye aye, sir: a man in each chains.");
    expect(ours(w).lead).toMatchObject({ chains: 2 });
  });

  it("'a man in each chains' puts two there", () => {
    const { s, w } = game();
    expect(say(s, "a man in each chains")).toBe("Master: Aye aye, sir: a man in each chains.");
    expect(ours(w).lead).toMatchObject({ on: true, chains: 2 });
  });

  it("'get a cast of the lead' heaves once", () => {
    const { s, w } = game();
    expect(say(s, "get a cast of the lead")).toBe("Master: Aye aye, sir: a cast of the lead.");
    expect(sail(w, 300).filter((e) => e.type === "Sounding")).toHaveLength(1);
  });

  it("'out of the chains' stops the lead", () => {
    const { s, w } = game();
    say(s, "keep the lead going");
    expect(say(s, "lay in the leadsman")).toBe("Master: Aye aye, sir: the leadsman out of the chains.");
    expect(ours(w).lead?.on).toBe(false);
    expect(sail(w, 120).some((e) => e.type === "Sounding")).toBe(false);
    expect(say(s, "stop the lead")).toBe("Master: There's no man in the chains, sir.");
  });

  it("reads the plain ways of asking what is under her and what she needs", () => {
    const { s } = game();
    for (const line of ["how much water have we under her?", "how much is under the keel?"]) expect(say(s, line), line).toMatch(/cast/);
    for (const line of ["how much water does she need?", "how deep is our keel?", "how many fathoms do we draw?"]) expect(say(s, line), line).toMatch(/draws ten feet ten inches/);
  });

  it("'what water have we?' gives the last cast, or has one got", () => {
    const { s, w } = game();
    expect(say(s, "what water have we?")).toBe("Master: We've had no cast this while, sir: I'll have one got.");
    const cast = sail(w, 60).find((e) => e.type === "Sounding")!;
    const fathoms = cast.data!.fathoms as number | null;
    expect(say(s, "what water have we?")).toContain(`Master: ${fathoms === null ? "No bottom with the hand line" : fathomWords(fathoms)} at the last cast, sir.`);
  });

  it("says the depth in fathoms and quarters", () => {
    expect(fathomWords(5)).toBe("Five fathoms");
    expect(fathomWords(4.25)).toBe("Four fathoms and a quarter");
    expect(fathomWords(4.5)).toBe("Four fathoms and a half");
    expect(fathomWords(4.75)).toBe("A quarter less five fathoms");
    // Not "a quarter less one fathoms" (T87, the agent's UAT); and a fathom alone is one.
    expect(fathomWords(0.75)).toBe("Three quarters of a fathom");
    expect(fathomWords(0.5)).toBe("Half a fathom");
    expect(fathomWords(1.75)).toBe("A quarter less two fathoms");
    expect(fathomWords(1)).toBe("One fathom");
  });

  it("on open water the lead finds no bottom", () => {
    const { s, w } = game({ x: 0, y: 0 }, false);
    say(s, "get a cast of the lead");
    sail(w, 60);
    expect(say(s, "what water have we?")).toBe("Master: No bottom with the hand line at the last cast, sir.");
  });

  it("reads the user's words for the depth and a cast (T93): none goes to the carpenter's well", () => {
    // From the user's UAT of the landing (2026-12-18): these went to the well's report, or were not understood.
    for (const line of ["what's the depth of water here?", "how deep is it here?", "what's the sounding?", "what is the depth here?"]) {
      const { s } = game();
      expect(say(s, line), line).toBe("Master: We've had no cast this while, sir: I'll have one got.");
    }
    for (const line of ["take soundings of our depth", "take soundings of the water", "take a sounding"]) {
      const { s, w } = game();
      const said = say(s, line);
      expect(said, line).not.toMatch(/carpenter|well/i);
      sail(w, 60);
      expect(ours(w).casts?.length ?? 0, line).toBeGreaterThan(0);
    }
  });

  it("gives her draught fore and aft when asked (T93)", () => {
    for (const line of ["what's our draught?", "her draught", "what does she draw?", "what is her draught?"]) {
      const { s } = game();
      expect(say(s, line), line).toBe("Master: She draws ten feet ten inches fore and aft, sir: she's on an even keel.");
    }
  });
});

