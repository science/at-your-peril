/**
 * The way in worked out on the chart before she sails (docs/design/the-pilots-channel.md, "Begun at the chart", B2; the user, 2026-12-27): what the captain
 * is to mark, how each is found from the pilot's directions, and what he has marked. The clock stands until he lets it run, and he may let it run with nothing done.
 */
import { compassWords, halfPointWords, norm360 } from "../core/angles.ts";
import { ENTRY_BEARINGS } from "../coast/pilots-bay.ts";
import { channelStage } from "./channel.ts";
import { ENTRY, POOL, POOL_ANGLE } from "./channel-entry.ts";
import { orderedPlace } from "./level-orders.ts";
import type { World } from "./world.ts";

export interface PlanStep { id: "entry" | "line" | "pool"; words: string; how: string; done: boolean }
export interface Plan {
  /** The clock has not run: she waits for his word to sail. */
  waiting: boolean;
  /** How she lies and what he is about, told by the narrator before his orders. */
  scene: string;
  steps: PlanStep[];
  /** The two marks the line is ruled through, the farther first, by their ids: the page sees for itself when it is ruled. */
  line: [string, string];
}

/** By docs/references/narrator-style-guide.md. */
const SCENE = "At twenty past three in the afternoon of the 29th of November the Pelican is standing to the south-west, close-hauled in a light breeze, about two miles and a half from the head of the bay, with the flood making and rather less than an hour and a half of light left to her. "
  + "Renouf has brought your chart up to the binnacle, and before you take her any nearer he would have you find his channel upon it, for once the marks are gone in the dusk there will be nobody aboard who can tell you where you are.";

/** None once she is in the channel, or the passengers are ashore. */
export function channelPlan(world: World): Plan | null {
  const c = world.channel;
  if (!c || channelStage(world) !== "offing" || world.shoreParties?.some((p) => p.kind === "passengers" && p.where === "ashore")) return null;
  const { spire, tree } = ENTRY_BEARINGS, back = (b: number) => halfPointWords(norm360(b + 180));
  return {
    waiting: !!c.planning, scene: SCENE,
    line: ["mill", "rock"],
    steps: [
      { id: "entry", words: "Mark the entry", done: !!orderedPlace(world, ENTRY),
        how: `From the entry the lone tree bears ${halfPointWords(tree)} and the ruined spire ${halfPointWords(spire)}. Rule a line out to sea from each, the other way about: from the tree ${back(tree)}, from the spire ${back(spire)}. Click where they cross, and name it the entry.` },
      { id: "line", words: "Rule the line in", done: !!c.lineRuled,
        how: `Rule from the mill, over the white rock, and on out to sea past the entry. It is the way in, ${compassWords(c.line)}.` },
      { id: "pool", words: "Mark the pool", done: !!orderedPlace(world, POOL),
        how: `It is on that line, where the spire is ${POOL_ANGLE} degrees from the mill. Take the Station pointer, click the spire and then the mill, and set it to ${POOL_ANGLE}. Bring it to the line, click, and name it the pool.` },
    ],
  };
}
