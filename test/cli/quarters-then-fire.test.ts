/**
 * Playtest (2026-12-11, game 6): ordered to fire before quarters, the first lieutenant asked "Shall I beat to
 * quarters?"; yes beat to quarters and dropped the order to fire, so the guns were never run out. As with the
 * false-colours question, yes does what was asked and then what was ordered: once she is cleared for action
 * the guns are run out and fire as they bear.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute } from "../../src/cli/session.ts";
import { gunsOf } from "../../src/orders/guns.ts";
import { ours } from "../../src/orders/world.ts";

describe("quarters, then fire as ordered", () => {
  it("yes to beating to quarters keeps the order to fire: run out and fire as they bear once cleared", () => {
    const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
    if ("error" in r) throw new Error(r.error);
    const s = r.session;
    execute(s, "hoist our colours");
    expect(execute(s, "fire at the Vigilante as they bear").join("\n")).toContain("Shall I beat to quarters?");
    execute(s, "yes");
    execute(s, "wait 8");
    const g = gunsOf(ours(s.clock.world));
    expect(g.fire).toBe("as-they-bear");
    expect(Object.values(g.state).some((x) => x.want === "run-out")).toBe(true);
  });
});
