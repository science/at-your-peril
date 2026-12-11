/**
 * Playtest (2026-12-11): "haul down the colours" and "show no colours" were not understood. With our own colours
 * flying and an enemy in sight, hauling them down is to strike, and the first lieutenant will not; with none in
 * sight they are taken in. French colours are hauled down as before.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { colours } from "../../src/orders/colours.ts";
import { ours } from "../../src/orders/world.ts";

function play(): Session {
  const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null });
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
const say = (s: Session, l: string) => execute(s, l).join("\n");

describe("our colours hauled down", () => {
  it("in sight of the enemy: he will not, for that is to strike", () => {
    const s = play();
    say(s, "wait 1");
    say(s, "hoist our colours");
    expect(say(s, "haul down the colours")).toMatch(/With the enemy in sight they'll take it that we strike/);
    expect(colours(ours(s.clock.world))).not.toBeNull();
  });

  it("French colours: hauled down; and 'show no colours' with none flying says so", () => {
    const s = play();
    say(s, "hoist false colours");
    expect(say(s, "show no colours")).toMatch(/French colours hauled down, aye aye, sir/);
    expect(say(s, "show no colours")).toMatch(/We're showing no colours, sir/);
  });
});
