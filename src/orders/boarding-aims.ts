/** The aim of the moment with a ship fast alongside (docs/design/boarding-while-fighting.md). */
import { overThere, pressedAt } from "./boarding.ts";
import type { LevelStep } from "./level-orders.ts";
import type { World } from "./world.ts";

export function boardingStep(world: World): LevelStep | null {
  const b = world.handToHand;
  if (!b) return null;
  if (b.ended) return { aim: b.ended.how === "carried" || b.ended.how === "struck" ? "She is taken." : b.ended.how === "lost" ? "The ship is lost." : "She has got away." };
  if (b.open && b.guns !== undefined) return { aim: b.open.times ? "You are clear of her: beat her with the guns, or lay her aboard again." : "Take her: beat her with the guns, or lay her aboard when she has had enough of them." };
  if (b.guns !== undefined) return { aim: "Beat her with the guns, now that you are clear of her." };
  if (b.repels) {
    if (b.closes) return { aim: "She is coming to board you: put your people where hers will come, and grape in the guns." };
    if (pressedAt(b)) return { aim: "Throw them back over the side." };
    if (!b.fight.apart && !overThere(b.fight)) return { aim: "Keep them out; follow them if they break, or be rid of her." };
  }
  if (b.fight.apart) return { aim: "The ships are apart, and what is left aboard her must shift for itself." };
  if (overThere(b.fight)) return { aim: "Carry her, or bring your people back while she is fast." };
  return { aim: "Take her: board her, or break her people first and board her then, while the lashings hold." };
}
