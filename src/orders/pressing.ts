/**
 * Whether an enemy presses her, and whether her rig is cut badly enough to be worth hauling off to put
 * right (docs/design/balance-and-spares.md, C4 and C6; the user's answers to Q10 and Q14, 2026-12-11).
 *
 * An armed enemy presses her when she is within that enemy's long guns' reach and either closing, within
 * half that reach, or firing on her (her guns laid on her and firing as they bear, or a broadside ordered): a ship chased under fire at the edge of half her
 * reach is pressed, however slowly the chase gains. Out of gunshot, or opening the range beyond half her
 * reach with her guns elsewhere, she does not.
 * Shared with the escorts pressing a beaten sloop (the-convoy-orders.md, step 8), so the word means one
 * thing.
 */
import { closingRate, rangeTo } from "../core/relative.ts";
import { groundVelocity } from "../sailing/apparent.ts";
import { armedEnemy } from "./enemies.ts";
import { enemyOf } from "./gun-reports.ts";
import { gunsOf } from "./guns.ts";
import { reachOf } from "./tactics.ts";
import { isOurs, type Vessel, type World } from "./world.ts";
import { streamAt } from "../coast/streams.ts";

/** Closing faster than this (m/s, about half a knot) is closing; slower is holding the range. */
export const CLOSING = 0.25;

/** `o` is an armed enemy of `v`, from either side: an exercise's opponent counts our ship as hers. */
export function foeOf(world: World, v: Vessel, o: Vessel): boolean {
  if (armedEnemy(world, v, o)) return true;
  return isOurs(world, o) && enemyOf(world) === v && !!o.cls.armament?.length && !o.rulings?.beaten;
}

/** `o` is firing on `v`: her guns laid on her, firing as they bear or a broadside ordered. */
function firingOn(o: Vessel, v: Vessel): boolean {
  const g = gunsOf(o);
  return g.target === v.id && !g.ceased && (!!g.fire || !!g.broadside);
}

const moving = (v: Vessel, world: World) => ({ x: v.ship.x, y: v.ship.y, ...groundVelocity(v.ship, streamAt(world, v.ship)) });

/** Whether `o` presses `v`: `v` is within her long reach, and she closes, is within half of it, or is firing on `v`. */
export function presses(world: World, o: Vessel, v: Vessel): boolean {
  const reach = reachOf(o.cls).long, d = rangeTo({ x: o.ship.x, y: o.ship.y }, { x: v.ship.x, y: v.ship.y });
  if (d > reach) return false;
  return d <= reach / 2 || firingOn(o, v) || closingRate(moving(o, world), moving(v, world)) > CLOSING;
}

/** The armed enemies pressing her now. */
export function pressedBy(world: World, v: Vessel): Vessel[] {
  return world.ships.filter((o) => o !== v && foeOf(world, v, o) && presses(world, o, v));
}

/** Whether any armed enemy presses her now. */
export function pressing(world: World, v: Vessel): boolean {
  return pressedBy(world, v).length > 0;
}
