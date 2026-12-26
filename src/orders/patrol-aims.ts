/** The aims of the night with the patrol lugger about (docs/design/the-patrol-lugger.md): the landing's, and the ship's own while her boat is in. */
import { landingStep } from "./landing-aims.ts";
import { onErrand } from "./landing.ts";
import type { LevelStep } from "./level-orders.ts";
import type { World } from "./world.ts";

export function patrolStep(world: World): LevelStep | null {
  const n = world.patrol, sv = world.service;
  if (!n) return landingStep(world);
  if (sv?.ended) return landingStep(world);
  if (n.taken) return { aim: "The boat is taken. Get the ship clear of the land before daylight." };
  const party = world.shoreParties?.find((p) => p.id === sv?.party);
  if (onErrand(world, "land")) return { aim: n.roused ? "The coast is up: get the boat back, and get clear." : "Keep the ship unseen, and be where the boat can find you when she comes off." };
  if (n.roused && party?.where === "ship") return { aim: "The coast is roused, and there is no landing tonight. Stand out to sea.", remind: "The whole coast's awake, sir, and there's no landing them tonight. Shall we stand out? (stand out to sea)" };
  return landingStep(world);
}
