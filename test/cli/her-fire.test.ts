/**
 * T161 (the user's UAT, 2026-12-20): ""what do you make of the vigilante" (or warship) should include what shot she has
 * last fired and where she was aiming." Only what our people could tell: the shot by its sound and what it did, her aim
 * by where it fell, the side by the smoke; out of sight or too far, that she fired and no more.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { watchHerFire } from "../../src/orders/her-fire.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { herFireShort } from "../../src/present/her-fire.ts";

function play(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
const say = (s: Session, line: string) => execute(s, line).join("\n");
function bring(s: Session, id: string, miles: number): void {
  const w = s.clock.world, me = ours(w).ship, v = w.ships.find((x) => x.id === id)!;
  v.ship.x = me.x + miles * NAUTICAL_MILE;
  v.ship.y = me.y;
}
/** Her shot's first falls, as the shot's flight reports them (shot.ts `fall`). */
function falls(w: World, n: number, o: Record<string, unknown>): void {
  const me = ours(w);
  const e: GameEvent[] = Array.from({ length: n }, (_, i) => ({
    t: w.t, type: "ShotFell", significance: 0,
    data: { by: "vigilante", gun: `g${i}`, side: "larboard", deck: "upper", target: me.id, rigging: false, aimHeight: 2, laid: null, salvo: 1,
      origin: { x: me.ship.x + 0.8 * NAUTICAL_MILE, y: me.ship.y }, notional: false, along: 0, across: 0, range: 1480, x: me.ship.x, y: me.ship.y, t: w.t, ...o },
  }));
  watchHerFire(w, e);
}

describe("what she last fired, in make-of (T161)", () => {
  it("chain at our rigging, then round shot at our hull: after her state, before her bearing", () => {
    const s = play(), w = s.clock.world;
    bring(s, "vigilante", 0.8);
    falls(w, 4, { shot: "chain", kind: "strike", struck: ours(w).id, part: "rigging", z: 14 });
    w.t += 40;
    expect(say(s, "what do you make of the Vigilante?")).toMatch(/master: She fired her larboard broadside forty seconds ago, sir: chain, at our rigging\. Vigilante bears E, /);
    falls(w, 4, { shot: "round", kind: "strike", struck: ours(w).id, part: "hull", z: 2, side: "starboard" });
    w.t += 120;
    expect(say(s, "what do you make of her?")).toMatch(/She fired her starboard broadside two minutes ago, sir: round shot, at our hull\./);
  });

  it("firing at a merchant: at her, and where it fell", () => {
    const s = play(), w = s.clock.world, me = ours(w).ship;
    bring(s, "vigilante", 0.8);
    falls(w, 2, { shot: "round", kind: "splash", target: "marie-jeanne", along: -80, salvo: undefined, x: me.x + 0.4 * NAUTICAL_MILE, y: me.y + 0.2 * NAUTICAL_MILE });
    expect(say(s, "what do you make of the Vigilante?")).toMatch(/She fired her larboard guns just now, sir: round shot, at the Marie-Jeanne, falling short\./);
  });

  it("quiet these ten minutes", () => {
    const s = play(), w = s.clock.world;
    bring(s, "vigilante", 0.8);
    falls(w, 4, { shot: "chain", kind: "strike", struck: ours(w).id, part: "rigging", z: 14 });
    w.t += 601;
    expect(say(s, "what do you make of the Vigilante?")).toMatch(/She has not fired these ten minutes, sir\. Vigilante bears/);
  });

  it("a vessel that has never fired: nothing said of her guns", () => {
    const s = play();
    bring(s, "vigilante", 0.8);
    expect(say(s, "what do you make of the Vigilante?")).not.toMatch(/fired/);
  });

  it("too far to see where it fell: that she fired, and no more", () => {
    const s = play(), w = s.clock.world, me = ours(w).ship;
    bring(s, "vigilante", 0.8);
    falls(w, 2, { shot: "round", kind: "splash", target: "jeune-adele", along: 0, x: me.x + 30 * NAUTICAL_MILE, y: me.y });
    expect(say(s, "what do you make of the Vigilante?")).toMatch(/She fired her larboard broadside just now, sir; I couldn't see at what\./);
  });

  it("'how is she firing?' and 'what is she firing at?' are make-of", () => {
    const s = play(), w = s.clock.world;
    for (const line of ["how is the vigilante firing?", "what is the vigilante firing at?", "what is she firing?"]) {
      const r = interpretOffline(line, contextFor(w)).reply;
      expect(r.kind === "directive" ? r.directive.intent : r, line).toMatchObject({ kind: "make-of" });
    }
  });

  it("the study's short line: 'chain, high, 40 s ago'", () => {
    const s = play(), w = s.clock.world;
    bring(s, "vigilante", 0.8);
    falls(w, 4, { shot: "chain", kind: "strike", struck: ours(w).id, part: "rigging", z: 14 });
    w.t += 40;
    expect(herFireShort(w, w.ships.find((v) => v.id === "vigilante")!)).toBe("chain, high, 40 s ago");
  });
});
