/**
 * What is to be done about a vessel that has struck and is not yet ours (docs/review/lessons-stranger.md), said by the first lieutenant in the same breath as that she
 * has struck, with the words for it. She is ours when our people are in her, and till then may think better of it. Nothing where no boat can be sent.
 */
import { boatToSend } from "../orders/boats.ts";
import { colours, nationOf } from "../orders/colours.ts";
import { friendName, frigateUpon } from "../orders/picket-friend.ts";
import { ours, type World } from "../orders/world.ts";

/** The order that takes her: "send the cutter to take possession of the Vigilante". `name` as he calls her, with or without "the". */
export const takeOrder = (name: string, boat = "cutter"): string => `send the ${boat} to take possession of the ${name.replace(/^the /i, "")}`;

/** The words after "has struck": a boat to be sent, or our own colours first. */
export function notYetOurs(world: World, id: string, name: string): string {
  if (!world.convoy?.vessels.some((x) => x.id === id)) return "";
  if (colours(ours(world)) !== nationOf(ours(world))) return " We can't take her under these colours. (hoist our colours)";
  if (frigateUpon(world)) return ` She's not ours till we've people in her, and ${friendName(world) ?? "the frigate"} has us under her guns.`; // (the fact, and no order: picket-words.ts)
  const boat = boatToSend(world, id);
  return boat ? ` She's not ours till we've people in her. (${takeOrder(name, boat.name)})` : "";
}
