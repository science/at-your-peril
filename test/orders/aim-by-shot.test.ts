/**
 * The aim follows the shot unless the captain gave one (the user's UAT, 2026-12-18: "loading chainshot should
 * automatically target sails and rigging"): chain and bar for her rigging, grape and canister for her decks, round
 * and double for her hull. "Decks" is a third aim: laid level at her bulwarks and deck.
 */
import { describe, expect, it } from "vitest";
import { aimHeight, DECK_AIM_M, RIG_AIM_M } from "../../src/crew/laying.ts";
import { aimAt, aimFor, fireAsTheyBear, type Shot } from "../../src/orders/firing.ts";
import { drawAndLoad, gunsOf, runOut } from "../../src/orders/guns.ts";
import { ours, type GameEvent, type World } from "../../src/orders/world.ts";
import type { ShotKind } from "../../src/ship/guns.ts";
import { engaged, hold } from "./support.ts";

const shotsIn = (events: GameEvent[]): Shot[] => events.filter((e) => e.type === "ShotsFired").flatMap((e) => e.data!.shots as Shot[]);

/** Our frigate engaged, her starboard guns drawn and loaded with `shot`, run out, and firing as they bear. */
function firing(shot: ShotKind, aim?: "hull" | "rigging" | "decks"): Shot[] {
  const w: World = engaged();
  drawAndLoad(w, shot, "starboard");
  hold(w, 240);
  if (aim) aimAt(w, aim);
  runOut(w, "starboard");
  fireAsTheyBear(w);
  return shotsIn(hold(w, 240)).filter((s) => s.shot === shot);
}

describe("the aim follows the shot (the user's UAT)", () => {
  it("each shot's own aim, with none given", () => {
    const st = gunsOf(ours(engaged()));
    expect(aimFor(st, "chain")).toBe("rigging");
    expect(aimFor(st, "bar")).toBe("rigging");
    expect(aimFor(st, "grape")).toBe("decks");
    expect(aimFor(st, "canister")).toBe("decks");
    expect(aimFor(st, "round")).toBe("hull");
    expect(aimFor(st, "double")).toBe("hull");
  });

  it("an aim the captain gave stands over the shot's", () => {
    const w = engaged();
    aimAt(w, "hull");
    expect(aimFor(gunsOf(ours(w)), "chain")).toBe("hull");
  });

  it("chain with no aim given is laid for her rigging", () => {
    const shots = firing("chain");
    expect(shots.length).toBeGreaterThan(5);
    for (const s of shots) {
      expect(s.aim).toBe("rigging");
      expect(aimHeight(s.aim, s.shot)).toBe(RIG_AIM_M);
    }
  });

  it("round shot laid for her decks is laid at her bulwarks", () => {
    const shots = firing("round", "decks");
    expect(shots.length).toBeGreaterThan(5);
    for (const s of shots) {
      expect(s.aim).toBe("decks");
      expect(aimHeight(s.aim, s.shot)).toBe(DECK_AIM_M);
    }
  });
});
