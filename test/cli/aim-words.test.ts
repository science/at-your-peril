/**
 * The officers' words on the shot and the aim (the user's UAT, 2026-12-18): a shot ordered with no aim given is laid
 * for its own mark, and he says so; a poor match of shot and aim, or a shot beyond its reach, draws his advice once,
 * and the order is obeyed; "sweep her decks" is a third aim; and "what are we aiming at?" is answered side by side.
 */
import { describe, expect, it } from "vitest";
import { reachWords, shotRange } from "../../src/orders/gun-range.ts";
import { GUN_KINDS } from "../../src/ship/guns.ts";
import { CABLE } from "../../src/core/units.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { aimAt } from "../../src/orders/firing.ts";
import { gunsOf } from "../../src/orders/guns.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { reachOf, shotAimWords } from "../../src/present/aim-words.ts";
import { engaged } from "../orders/support.ts";

/** Every gun of a side (or both) holding `shot`. */
function holding(w: World, shot: "round" | "chain" | "grape", side?: "starboard" | "larboard") {
  for (const [id, s] of Object.entries(gunsOf(ours(w)).state)) if (!side || id.includes(side)) { s.shot = shot; if (s.loaded) s.loaded = { ...s.loaded, shot }; }
}

describe("the shot and the aim in the officers' words (the user's UAT)", () => {
  it("no aim given: he says what the shot will be laid for", () => {
    const w = engaged({ south: 300 });
    expect(shotAimWords(w, "chain")).toBe("We'll lay for her rigging.");
    expect(shotAimWords(w, "grape")).toBe("We'll lay for her decks.");
    expect(shotAimWords(w, "round")).toBe("");
  });

  it("an aim given and a poor match: his advice, and the aim stands", () => {
    const w = engaged({ south: 300 });
    aimAt(w, "hull");
    expect(shotAimWords(w, "chain")).toBe("Chain will do little to her hull, sir: round shot would serve.");
    expect(shotAimWords(w, "bar")).toBe("Bar shot will do little to her hull, sir: round shot would serve.");
    aimAt(w, "rigging");
    expect(shotAimWords(w, "grape")).toBe("Grape won't hurt her masts, sir, but close in it'll clear her tops.");
    expect(shotAimWords(w, "round")).toBe("That's the French way, sir.");
    expect(gunsOf(ours(w)).aim).toBe("rigging");
  });

  // The reach is the game's own flight (gun-range.ts's effective range, as "how far will grape carry?" is answered):
  // about a cable and a half for grape from her 18-pounders, half a cable for canister (define-captain-chart-design).
  it("beyond its reach, by the flight's own effective range: too far for grape at three cables; double shot named", () => {
    const w = engaged({ south: 900 }), v = ours(w), g = v.cls.armament!.find((x) => x.side === "starboard")!;
    const grape = shotRange(GUN_KINDS[g.kind]!, "grape", g.sill).effective, double = shotRange(GUN_KINDS[g.kind]!, "double", g.sill).effective;
    expect(reachOf(v, "grape")).toBeCloseTo(grape, 6);
    expect(grape).toBeLessThan(2 * CABLE);
    expect(shotAimWords(w, "grape")).toBe("Too far for grape, sir.");
    expect(shotAimWords(w, "canister")).toBe("Too far for canister, sir.");
    expect(shotAimWords(w, "double")).toBe(`Double shot won't carry true beyond ${reachWords(double)}, sir.`);
    expect(shotAimWords(engaged({ south: 3 * CABLE }), "grape")).toBe("Too far for grape, sir.");
    expect(shotAimWords(engaged({ south: CABLE }), "grape")).not.toMatch(/Too far/);
    expect(shotAimWords(engaged({ south: 150 }), "double")).toBe("");
  });

  it("\"sweep her decks\" aims at her decks, with his word on the shot in the guns", () => {
    const w = engaged({ south: 300 }), s = createSession(w, { autoPause: "off" });
    holding(w, "chain");
    const said = execute(s, "sweep her decks").join("\n");
    expect(said).toMatch(/Aim at her decks, aye aye, sir\./);
    expect(gunsOf(ours(w)).aim).toBe("decks");
  });

  it("\"what are we aiming at?\": each side's shot and aim", () => {
    const w = engaged({ south: 300 }), s = createSession(w, { autoPause: "off" });
    holding(w, "round", "larboard");
    holding(w, "chain", "starboard");
    expect(execute(s, "what are we aiming at?").join("\n")).toMatch(/Starboard guns: chain shot, laid for her rigging\. Larboard: round shot, for her hull\./);
    holding(w, "round");
    expect(execute(s, "how are the guns laid?").join("\n")).toMatch(/Round shot, laid for her hull\./);
  });
});
