/**
 * The brig closing a vessel far off in light airs (the-first-command.md, step 11, S6 step 2; overnight
 * question 7): "I must make sail to keep pace with Vigilante", then "I must shorten sail not to overrun
 * Vigilante" a minute later, with her three and a half miles off, and the brig ambling at two and a
 * half knots for three quarters of an hour. With no rate given the close's station slides toward her at
 * four knots and waits when our ship falls a cable behind it; while it waited, the speed asked fell to
 * the small correction toward it. Behind her station, she is asked the rate still: her best.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { CABLE } from "../../src/core/units.ts";
import type { World } from "../../src/orders/world.ts";

const range = (w: World, id: string) => {
  const a = w.ships[0]!.ship, b = w.ships.find((v) => v.id === id)!.ship;
  return Math.hypot(a.x - b.x, a.y - b.y);
};

describe("the brig closing a vessel far off in light airs", () => {
  it("makes sail and keeps it: no word of overrunning her while she is miles off, and she closes faster than she ambled", () => {
    const r = knownLevel(startLevel("first-command", { seed: 2, autoPause: "off", station: null, save: null, replay: null }));
    if ("error" in r) throw new Error(r.error);
    const s: Session = r.session;
    execute(s, "hoist French colours");
    const from = range(s.clock.world, "vigilante");
    const said = [...execute(s, "close the Vigilante")];
    for (let i = 0; i < 30; i++) said.push(...execute(s, "wait 1"));
    const text = said.join("\n");
    expect(text).not.toMatch(/shorten sail not to overrun Vigilante/);
    // T147, 14 (the agent's UAT of 2026-12-20, game b, 08:01): sail made to come up with her is not "to keep pace with" her.
    expect(text).not.toMatch(/keep pace with/);
    expect(text).toMatch(/I must make sail to close (?:the )?Vigilante, sir: /);
    // Before: 16 cables in 45 minutes, about 10½ in thirty. Under all sail in force 2 she makes about three knots:
    expect(from - range(s.clock.world, "vigilante"), text).toBeGreaterThan(11.5 * CABLE);
  }, 300_000);
});
