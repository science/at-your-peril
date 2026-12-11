/**
 * Holding fire for fear of hitting a friend (docs/design/the-convoy-and-the-summons.md, section 7): a gun
 * holds when a vessel it must not hit lies near its line of fire, nearer than the target or up to two
 * cables beyond it. Our guns must not hit our boats or our prizes; a French gun, any French vessel.
 */
import { describe, expect, it } from "vitest";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { fouledBy, setGunTarget, stepFiring } from "../../src/orders/firing.ts";
import { ensureGuns } from "../../src/orders/guns.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { showColours } from "../../src/orders/colours.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, type Vessel, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;

/** Put a vessel at (`along`, `out`) in `from`'s body axes (m), heading as `from` heads. */
function put(w: World, id: string, from: Vessel, along: number, out: number): void {
  const v = ship(w, id), at = bodyToWorld(from.ship, along, out);
  v.ship.x = at.x;
  v.ship.y = at.y;
  v.ship.heading = from.ship.heading;
  v.ship.u = 0;
}

/** The Vigilante three cables off our starboard beam; everyone else far off; our guns run out. */
function scene(): World {
  const w = createFirstCommand(1);
  showColours(ours(w), "own");
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  put(w, "vigilante", ours(w), 0, 3 * CABLE);
  return w;
}

/** Our guns at quarters, run out and laid on the Vigilante, firing as they bear. */
function firing(w: World, v: Vessel = ours(w), target = "vigilante"): void {
  beatToQuarters(w, v);
  for (const g of Object.values(ensureGuns(v).state)) { g.stage = "run-out"; g.want = "run-out"; }
  setGunTarget(w, target, v);
  ensureGuns(v).fire = "as-they-bear";
}

/** stepFiring alone, the clock moved on, for `s` seconds: the events. */
function fire(w: World, s: number, v: Vessel = ours(w)): GameEvent[] {
  const out: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) { out.push(...stepFiring(w, v)); w.t += 0.5; }
  return out;
}

describe("holding fire for a friend in the line", () => {
  it("a prize of ours between us and the target, or a cable beyond her, fouls the line; well off it, or three cables beyond, she does not", () => {
    const w = scene(), us = ours(w), gun = us.cls.armament!.find((g) => g.side === "starboard" && !g.id.endsWith("-1"))!;
    const target = { ...ship(w, "vigilante").ship, id: "vigilante" };
    cv(w, "marie-jeanne").state = "taken";
    put(w, "marie-jeanne", us, 0, 1.5 * CABLE);
    expect(fouledBy(w, us, gun, target)?.id).toBe("marie-jeanne");
    put(w, "marie-jeanne", us, 0, 4 * CABLE);
    expect(fouledBy(w, us, gun, target)?.id).toBe("marie-jeanne");
    put(w, "marie-jeanne", us, 0, 6 * CABLE);
    expect(fouledBy(w, us, gun, target)).toBeNull();
    put(w, "marie-jeanne", us, 120, 1.5 * CABLE);
    expect(fouledBy(w, us, gun, target)).toBeNull();
    // A French merchant not taken is nothing to our guns.
    cv(w, "marie-jeanne").state = "struck";
    put(w, "marie-jeanne", us, 0, 1.5 * CABLE);
    expect(fouledBy(w, us, gun, target)).toBeNull();
  });

  it("our guns hold while a prize is in the line, the first lieutenant says so once, and when it clears they fire and he says that", () => {
    const w = scene();
    cv(w, "marie-jeanne").state = "taken";
    put(w, "marie-jeanne", ours(w), 0, 1.5 * CABLE);
    firing(w);
    const held = fire(w, 30);
    expect(held.filter((e) => e.type === "ShotsFired")).toHaveLength(0);
    const said = held.filter((e) => e.type === "GunsHolding");
    expect(said).toHaveLength(1);
    expect(describeEvent(said[0]!, w)).toBe("First lieutenant: The guns are holding, sir: Marie-Jeanne is in the line of fire.");
    ship(w, "marie-jeanne").ship.x += 10 * CABLE;
    const clear = fire(w, 30);
    expect(clear.some((e) => e.type === "ShotsFired")).toBe(true);
    expect(clear.filter((e) => e.type === "GunsClear")).toHaveLength(1);
  });

  it("a French gun holds for a French vessel in the line, struck or not", () => {
    const w = scene(), vig = ship(w, "vigilante");
    put(w, "deux-freres", ours(w), 0, 1.5 * CABLE);
    cv(w, "deux-freres").state = "struck";
    vig.ship.heading = ours(w).ship.heading;
    firing(w, vig, ours(w).id);
    expect(fire(w, 30, vig).filter((e) => e.type === "ShotsFired")).toHaveLength(0);
    ship(w, "deux-freres").ship.x += 10 * CABLE;
    expect(fire(w, 30, vig).some((e) => e.type === "ShotsFired")).toBe(true);
  });
});
