/**
 * T63 (the user's UAT, 2026-12-14): a merchant running for the fog runs until she reaches it, whether she can
 * see the sloop or not; "every man for himself" sends a merchant lying to, gathering or in company running for
 * it too; and only a merchant already in the fog lies to there, listening.
 */
import { describe, expect, it } from "vitest";
import { bearingTo, rangeTo } from "../../src/core/relative.ts";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { LOST_S, type MerchantState } from "../../src/orders/convoy.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { sightOf } from "../../src/orders/sight.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";

function run(w: World, seconds: number): GameEvent[] {
  const out: GameEvent[] = [];
  for (const end = w.t + seconds; w.t < end - 1e-9;) out.push(...stepWorld(w));
  return out;
}
const vessel = (w: World, id: string) => w.ships.find((v) => v.id === id)!;
const convoyOf = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;
/** Clear air to eight miles, with no fog anywhere. */
function clearAir(w: World): void {
  w.visibility = { clear: 8 * NAUTICAL_MILE };
}
/** A thick fog bank about the sloop alone: she cannot be seen, and the sea beyond the mile is clear. */
function hideUs(w: World): void {
  const us = ours(w).ship;
  w.visibility = { clear: 8 * NAUTICAL_MILE, fog: { banks: [{ x: us.x, y: us.y, radius: 1 * NAUTICAL_MILE }], thick: 50, edge: 50, drift: { east: 0, north: 0 } } };
}
/** Put a vessel `metres` short of the fog the merchants run for, on the line from the sloop. */
function shortOfFog(w: World, id: string, metres: number): void {
  const fog = w.convoy!.fog, us = ours(w).ship, v = vessel(w, id);
  const back = (bearingTo(fog, us) * Math.PI) / 180;
  Object.assign(v.ship, { x: fog.x + metres * Math.sin(back), y: fog.y + metres * Math.cos(back) });
}

describe("a merchant running for the fog runs until she reaches it (T63)", () => {
  it("losing sight of the sloop short of the fog, she runs on, and escapes into it", () => {
    const w = createFirstCommand(1);
    w.officers.enabled = false;
    const x = convoyOf(w, "jeune-adele"), v = vessel(w, "jeune-adele");
    x.believes = "enemy";
    x.state = "running";
    shortOfFog(w, "jeune-adele", 2000);
    clearAir(w);
    run(w, 30);
    expect(sightOf(w, v, ours(w))?.lost).toBeUndefined();
    hideUs(w);
    run(w, LOST_S + 60);
    expect(sightOf(w, v, ours(w))?.lost).toBeDefined();
    expect(x.state).toBe("running");
    expect(x.lostSloop).toBeUndefined();
    expect(v.order?.spec.kind).toBe("steer");
    expect(snapshot(w).ships.find((s) => s.id === "jeune-adele")!.convoy?.doing).toMatch(/running for the fog$/);
    const events = run(w, 20 * 60);
    expect(x.state).toBe("escaped");
    expect(events.some((e) => e.type === "MerchantEscaped" && e.data?.vessel === "jeune-adele")).toBe(true);
    expect(rangeTo(v.ship, w.convoy!.fog)).toBeLessThan(3 * CABLE + 50);
  }, 120_000);
});

describe("every man for himself sends the convoy running for the fog (T63)", () => {
  /** The brig's signal made, and the Sainte-Anne, in the state given, three cables from her. */
  function everyMan(state: MerchantState, apart = 3 * CABLE) {
    const w = createFirstCommand(1);
    w.officers.enabled = false;
    const x = convoyOf(w, "sainte-anne"), v = vessel(w, "sainte-anne"), brig = vessel(w, "vigilante");
    clearAir(w);
    const at = bodyToWorld(brig.ship, -apart, 0);
    Object.assign(v.ship, { x: at.x, y: at.y });
    run(w, 30);
    // Set after the first look, at which a merchant lying to who takes us for a friend makes for the brig.
    x.state = state;
    w.convoy!.signals = [{ kind: "every-man", at: w.t, by: "vigilante" }];
    return { w, x, v };
  }

  for (const state of ["lying-to", "gathering", "in-company"] as const) {
    it(`a merchant ${state} who sees it makes all sail and runs for the fog`, () => {
      const { w, x, v } = everyMan(state);
      const events = run(w, 30);
      expect(x.state).toBe("running");
      expect(v.order?.spec).toMatchObject({ kind: "steer", heading: Math.round(bearingTo(v.ship, w.convoy!.fog)) });
      const runs = events.find((e) => e.type === "MerchantRuns" && e.data?.vessel === "sainte-anne");
      expect(runs?.data?.why).toBe("every man");
    }, 120_000);
  }

  it("the officer of the watch tells it when we can see her", () => {
    const { w } = everyMan("lying-to");
    const runs = run(w, 30).find((e) => e.type === "MerchantRuns")!;
    expect(describeEvent(runs, w)).toMatch(/^Officer of the watch: .* has made all sail and is running, sir\. She's obeying the brig's signal, I think\.$/);
  }, 120_000);

  it("and says nothing of it when we cannot", () => {
    const { w, v } = everyMan("lying-to");
    w.convoy!.signals = [];
    convoyOf(w, "sainte-anne").state = "lying-to";
    hideUs(w);
    run(w, LOST_S);
    expect(sightOf(w, ours(w), v)?.lost).toBeDefined();
    convoyOf(w, "sainte-anne").state = "lying-to";
    w.convoy!.signals = [{ kind: "every-man", at: w.t, by: "vigilante" }];
    const runs = run(w, 30).find((e) => e.type === "MerchantRuns")!;
    expect(convoyOf(w, "sainte-anne").state).toBe("running");
    expect(describeEvent(runs, w)).toBeNull();
  }, 120_000);

  it("a merchant too far from the brig to read her flags does not see it, and does not run", () => {
    const { w, x } = everyMan("lying-to", 3 * NAUTICAL_MILE);
    run(w, 30);
    expect(x.state).not.toBe("running");
  }, 120_000);

  it("a struck merchant stays struck", () => {
    const { w, x } = everyMan("struck");
    run(w, 30);
    expect(x.state).toBe("struck");
  }, 120_000);
});
