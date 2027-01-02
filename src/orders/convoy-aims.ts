/**
 * What the first command's orders ask at each moment of the day (docs/design/all-on-the-page.md, P1): the aim on the slate, in the Orders tab and in the
 * status. It says only what the status line and the first lieutenant tell already, and reminds him of nothing: the day is his.
 */
import { convoyCount, dayComplete, mayMakeForPort, nothingInSight } from "./convoy.ts";
import type { LevelStep } from "./level-orders.ts";
import type { World } from "./world.ts";

export function convoyStep(world: World): LevelStep | null {
  const c = world.convoy;
  if (!c || c.ended) return null;
  const n = convoyCount(world);
  if (mayMakeForPort(world) || dayComplete(world)) return { aim: "Take what more you can of the convoy, or make for port" };
  if (nothingInSight(world)) return { aim: "Find them again, or make for port" };
  return { aim: n.escortsBeaten ? "Beat the other of her escorts, and take what you can of the convoy before the fog comes down" : "Beat the convoy's escorts, and take what you can of it before the fog comes down" };
}
