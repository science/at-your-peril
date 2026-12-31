/** The aim of the moment with a ship fast alongside (docs/design/boarding-while-fighting.md). */
import { overThere } from "./boarding.ts";
import type { LevelStep } from "./level-orders.ts";
import type { World } from "./world.ts";

export function boardingStep(world: World): LevelStep | null {
  const b = world.handToHand;
  if (!b) return null;
  if (b.ended) return { aim: b.ended.how === "carried" || b.ended.how === "struck" ? "She is taken." : b.ended.how === "lost" ? "The ship is lost." : "She has got away." };
  if (b.fight.apart) return { aim: "The ships are apart, and what is left aboard her must shift for itself." };
  if (overThere(b.fight)) return { aim: "Carry her, or bring your people back while she is fast." };
  return { aim: "Take her: board her, or break her people first and board her then, while the lashings hold." };
}
