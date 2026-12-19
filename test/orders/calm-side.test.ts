/**
 * The side to fight in a calm (the agent's UAT, 2026-12-19): with her nearly ahead, the first lieutenant names the lee
 * side, as a ship heeling under sail would want; in a calm there is no lee, and he named the side away from the vessel.
 * Becalmed, the side is the one she lies toward, however little.
 */
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { setGunTarget, sideToFight } from "../../src/orders/firing.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { flatCalm } from "../../src/weather/wind.ts";

/** The first command with the Vigilante `off` degrees on our bow (+ to starboard), a mile off. */
function withHer(off: number, calm: boolean): World {
  const w = createFirstCommand(1);
  if (calm) flatCalm(w);
  const us = ours(w), vig = w.ships.find((v) => v.id === "vigilante")!, a = (off * Math.PI) / 180;
  const at = bodyToWorld(us.ship, 8 * CABLE * Math.cos(a), 8 * CABLE * Math.sin(a));
  Object.assign(vig.ship, { x: at.x, y: at.y });
  setGunTarget(w, "vigilante");
  return w;
}

describe("the side to fight", () => {
  it("in a calm, with her nearly ahead, the side she lies toward", () => {
    expect(sideToFight(withHer(-10, true))).toBe("larboard");
    expect(sideToFight(withHer(10, true))).toBe("starboard");
    expect(sideToFight(withHer(170, true))).toBe("starboard");
    expect(sideToFight(withHer(-170, true))).toBe("larboard");
  });

  it("with a wind, nearly ahead, the lee side as before", () => {
    const a = sideToFight(withHer(-10, false)), b = sideToFight(withHer(10, false));
    expect(a).toBe(b);
  });
});
