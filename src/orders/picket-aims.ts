/** The aim of the moment with the corvette that ran ahead of her fleet (docs/design/level-3-the-fight.md). */
import type { LevelStep } from "./level-orders.ts";
import { knownOf, spokenName } from "./known.ts";
import { ours, type World } from "./world.ts";

export function picketStep(world: World): LevelStep | null {
  const p = world.picket;
  if (!p) return null;
  const w = p.watch, cv = world.convoy?.vessels.find((x) => x.id === p.her), said = spokenName(world, p.her) ?? "the strange sail", name = /^(the|a) /i.test(said) ? said : `the ${said}`;
  if (w?.over) return { aim: w.over.how === "away" ? "She is taken, and you are away with her." : w.over.how === "taken" ? "The ship is lost." : `${name.charAt(0).toUpperCase()}${name.slice(1)} is gone.` };
  if (cv?.state === "taken") return { aim: `Get away with ${name}.` };
  if (cv?.state === "struck") return { aim: `Put your people into ${name}.` };
  if (p.action !== undefined) return { aim: `Take ${name}: beat her with the guns, or lay her aboard.` };
  return knownOf(ours(world), p.her) ? { aim: `Stop ${name}, or let her by.` } : { aim: "See what the daylight shows you." };
}
