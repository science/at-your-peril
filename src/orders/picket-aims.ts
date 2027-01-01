/** The aim of the moment with the corvette that ran ahead of her fleet (docs/design/level-3-the-fight.md). */
import type { LevelStep } from "./level-orders.ts";
import { knownOf } from "./known.ts";
import { ours, type World } from "./world.ts";

export function picketStep(world: World): LevelStep | null {
  const p = world.picket;
  if (!p) return null;
  const w = p.watch, cv = world.convoy?.vessels.find((x) => x.id === p.her), name = world.ships.find((v) => v.id === p.her)!.ship.name, seen = w?.told.friend !== undefined;
  if (w?.over) return { aim: w.over.how === "away" ? "She is taken, and you are away with her." : w.over.how === "taken" ? "The ship is lost." : `The ${name} is gone.` };
  if (cv?.state === "taken") return { aim: seen ? `Get away with the ${name} before the frigate is up with you.` : `Get away with the ${name} before whoever she signalled to is up with you.` };
  if (cv?.state === "struck") return { aim: `Put your people into the ${name}, and be gone.` };
  if (p.action !== undefined) return { aim: seen ? `Take the ${name} before the frigate is up, or leave her.` : `Take the ${name}: beat her with the guns, or lay her aboard.` };
  return knownOf(ours(world), p.her) ? { aim: `Stop the ${name}, or let her by.` } : { aim: "See what the daylight shows you." };
}
