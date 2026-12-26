/** The aims of the night of the cliff path (docs/design/the-cliff-path.md): the landing's, and the lookout's while the boat is in. */
import { landingStep } from "./landing-aims.ts";
import { errandBoat, onErrand } from "./landing.ts";
import type { LevelStep } from "./level-orders.ts";
import type { World } from "./world.ts";

export function cliffStep(world: World): LevelStep | null {
  const n = world.cliff, how = world.service?.ended;
  if (!n) return landingStep(world);
  if (how === "part-landed") return { aim: "The boat's back, and there is no more to be done of it tonight. Stand out to sea before daylight." };
  if (how === "boat-taken") return { aim: "The boat is taken. Get the ship clear of the land before daylight." };
  if (how) return landingStep(world);
  if (onErrand(world, "land") || errandBoat(world)) return { aim: n.sand?.off !== undefined || n.roused ? "Get the boat back, and get clear." : "Keep a lookout on the cliff while the boat is in, and call her off if she must come." };
  return landingStep(world);
}
