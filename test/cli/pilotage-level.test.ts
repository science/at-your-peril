/**
 * The pilotage trial's level (the-coast.md, CS12; Decided here 16): the brig-sloop seven kilometres north of the Cap
 * d'Erquy at eight in the morning of 7 May 1796, two hours after high water at springs, to anchor in Erquy roads.
 */
import { describe, expect, it } from "vitest";
import { pilotageTrial, ERQUY_ROADS } from "../../src/cli/pilotage-level.ts";
import { tideTurns } from "../../src/coast/coast.ts";
import { placeAt } from "../../src/coast/places.ts";
import { ours } from "../../src/orders/world.ts";
import { createSession, execute } from "../../src/cli/session.ts";

describe("the pilotage trial's level (CS12)", () => {
  it("opens on the falling tide north of the cape, the berth in her orders, par the master's own run", () => {
    const w = pilotageTrial(1);
    const cape = placeAt(w, "cap-erquy"), me = ours(w).ship;
    expect(Math.round(me.y - cape.y)).toBe(7000);
    // The tide is falling: low water next, before noon.
    const next = tideTurns(w, w.t, 12 * 3600)[0]!;
    expect(next.kind).toBe("low");
    expect(next.t - w.t).toBeLessThan(4.5 * 3600);
    const ex = w.exercise!;
    expect(ex.kind).toBe("pilotage");
    if (ex.kind !== "pilotage") return;
    expect(ex.pilotage.berth.name).toBe("Erquy roads");
    expect(Math.round(ex.pilotage.berth.x - cape.x)).toBe(ERQUY_ROADS.dx);
    // Par: the master takes her round the plateau and brings her up, without touching, in under an hour.
    expect(ex.par).not.toBeNull();
    expect(ex.par!).toBeGreaterThan(30 * 60);
    expect(ex.par!).toBeLessThan(60 * 60);
  });

  it("names the berth in an order out of sight, and the master lays his way to it", () => {
    const s = createSession(pilotageTrial(1, { par: false }), { scenario: "pilotage", seed: 1, autoPause: false });
    const said = execute(s, "make for Erquy roads").join("\n");
    expect(said).toContain("Master: Make for Erquy roads, aye aye, sir.");
    expect(ours(s.clock.world).crew.route?.legs.length).toBeGreaterThan(1);
  });

  it("has its written orders from the station at Jersey, not the Port Admiral at Plymouth", () => {
    const s = createSession(pilotageTrial(1, { par: false }), { scenario: "pilotage", seed: 1, autoPause: false });
    const orders = execute(s, "orders").join("\n");
    expect(orders).toContain("By Philippe d'Auvergne, Prince de Bouillon");
    expect(orders).not.toMatch(/Plymouth|Channel Fleet|of her trials/);
    expect(orders).toContain("1. go to Erquy roads");
  });
});

