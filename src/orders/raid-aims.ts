/**
 * The raid's aims (tickets.md T93; batteries.md, model 10): what its orders ask at each moment, for the status line,
 * and the first lieutenant's reminder of the next step when the captain has given no order for a while
 * (level-orders.ts gives it). Pure: reads the world, changes nothing.
 */
import { bearingWords } from "./bearing-words.ts";
import type { LevelStep } from "./level-orders.ts";
import { ours, type World } from "./world.ts";

export function raidStep(world: World): LevelStep | null {
  const r = world.raid;
  if (r?.stage === "over") return null;
  if (r) return { aim: "The party is away: bring them off when they come down." };
  if (world.raidDue) return { aim: "The party waits for a boat alongside." };
  if (world.council) return { aim: "Settle the plan with the first lieutenant.", remind: "The plan's before you, sir: give me a number to change it, or \"carry on\" to send them." };
  const me = ours(world), boat = me.boatRope?.vessel;
  if (boat && me.boats.boats[boat]?.stage === "afloat") {
    return { aim: "Send the party: \"land the party\".", remind: "The boat's alongside, sir, and the party's ready to go down into her. (land the party to spike the battery)" };
  }
  if (world.levelOrders?.id === "raid-night" && me.lights !== "darkened") {
    return { aim: "Darken ship, then close the cape.", remind: "We're showing our lights, sir. The battery will see them a long way off: I'd darken ship before we stand in. (darken ship)" };
  }
  const cove = world.shorePlaces?.find((p) => p.id === "cove");
  const where = cove ? `The cove under the cape bears ${bearingWords(world, me.ship, cove)}, sir. ` : "";
  return {
    aim: "Close the cape, outside their guns, and hoist out the cutter.",
    remind: `${where}We might stand in, heave to outside the reach of their guns, and hoist out the cutter. (heave to; hoist out the cutter)`,
  };
}
