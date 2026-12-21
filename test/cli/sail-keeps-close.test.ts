/**
 * A sail order during a close keeps the close (overnight question 9; the user, 2026-12-11: "a sail order keeps
 * the close or chase and changes the sail"). Before, "crack on" or "make all sail" ended it: "I leave off closing
 * Vigilante: you have the ship". A player who says "chase her, and crack on" means both. The sail is then the
 * captain's: the master keeps the helm, steering for her, and neither makes, shortens nor spills sail himself.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { presetSet } from "../../src/ship/ship.ts";
import type { World } from "../../src/orders/world.ts";

const range = (w: World, id: string) => {
  const a = w.ships[0]!.ship, b = w.ships.find((v) => v.id === id)!.ship;
  return Math.hypot(a.x - b.x, a.y - b.y);
};

function closing(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 2, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  execute(r.session, "hoist French colours");
  execute(r.session, "close the Vigilante");
  execute(r.session, "wait 5");
  return r.session;
}

describe("a sail order during a close", () => {
  it.each(["crack on", "make all plain sail", "reduce to topsails"])("%s: the close goes on, under the captain's sail", (order) => {
    const s = closing(), w = s.clock.world, us = w.ships[0]!;
    const said = execute(s, order).join("\n");
    expect(said).not.toMatch(/leave off/);
    expect(us.crew.station?.mode).toBe("close");
    expect(us.crew.station?.vessel).toBe("vigilante");
    const from = range(w, "vigilante");
    execute(s, "wait 5"); // the hands at the sails ordered
    const plan = presetSet(us.ship, us.cls);
    const later = execute(s, "wait 10").join("\n");
    // His sail is the captain's: the plan stands as the order left it, and nothing is spilled.
    expect(presetSet(us.ship, us.cls)).toBe(plan);
    expect(Object.values(us.ship.trim).every((g) => g.mode === "auto")).toBe(true);
    expect(later).not.toMatch(/I must (make|shorten) sail/);
    expect(us.crew.station?.mode).toBe("close");
    expect(range(w, "vigilante")).toBeLessThan(from);
  }, 300_000);

  it("intercepting her, 'crack on' keeps the chase", () => {
    const r = knownLevel(startLevel("first-command", { seed: 2, autoPause: "off", station: null, save: null, replay: null }));
    if ("error" in r) throw new Error(r.error);
    const s = r.session, us = s.clock.world.ships[0]!;
    execute(s, "hoist French colours");
    execute(s, "intercept the Vigilante");
    execute(s, "wait 2");
    expect(us.order?.spec.kind).toBe("chase");
    expect(execute(s, "crack on").join("\n")).not.toMatch(/leave off/);
    execute(s, "wait 2");
    expect(us.order?.spec.kind).toBe("chase");
    expect(us.order?.status).toBe("active");
  }, 300_000);

  it("a helm order still ends it, and gives the captain the ship", () => {
    const s = closing();
    expect(execute(s, "steer north").join("\n")).toMatch(/leave off/);
    expect(s.clock.world.ships[0]!.crew.station).toBeNull();
  }, 300_000);
});
