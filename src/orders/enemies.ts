/**
 * Whether a vessel is an armed enemy of one of ours: the master closes such a ship on her quarter, out of her
 * broadside, and any other on her beam (the user, 2026-12-11; the-first-command.md, "The master's close work").
 */
import { nationOf } from "./colours.ts";
import { enemyOf } from "./gun-reports.ts";
import { reachOf } from "./tactics.ts";
import { isOurs, ours, type Vessel, type World } from "./world.ts";

/**
 * `o` is an armed enemy of `v`: she has guns, has not struck or been taken, is no boat and no prize of ours, and
 * is of another nation, or is the ship our guns are fighting (an exercise's opponent).
 */
export function armedEnemy(world: World, v: Vessel, o: Vessel): boolean {
  const side = v.prize ? ours(world) : v; // a prize is ours, whatever her nation
  if (o === v || o === side || o.cls.boat || o.prize || !o.cls.armament?.length || o.rulings?.beaten) return false;
  const cv = world.convoy?.vessels.find((x) => x.id === o.id);
  if (cv && (cv.state === "struck" || cv.state === "taken")) return false;
  return nationOf(o) !== nationOf(side) || (isOurs(world, side) && enemyOf(world) === o);
}

/** Closing on `o`: her guns' reach if she is an armed enemy of `v` (the master keeps out of her broadside within it), else none. */
export function closeQuarter(world: World, v: Vessel, o: Vessel): { reach: number } | undefined {
  return armedEnemy(world, v, o) ? { reach: reachOf(o.cls).long } : undefined;
}
