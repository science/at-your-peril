/**
 * The way in worked out on the chart before she sails (docs/design/the-pilots-channel.md, "Begun at the chart", B2; the user, 2026-12-27): what the captain
 * is to mark, how each is found from the pilot's directions, and what he has marked. The clock stands until he lets it run, and he may let it run with nothing done.
 */
import { compassWords, halfPointWords, norm360 } from "../core/angles.ts";
import { angleBetween, ENTRY_BEARINGS, PILOTS_ENTRY } from "../coast/pilots-bay.ts";
import { channelStage } from "./channel.ts";
import { boatsOnly } from "./channel-outside.ts";
import { ENTRY, POOL, POOL_ANGLE } from "./channel-entry.ts";
import { orderedPlace } from "./level-orders.ts";
import type { World } from "./world.ts";

export interface PlanStep { id: "entry" | "line" | "pool"; words: string; how: string; done: boolean }
export interface Plan {
  /** The clock has not run: she waits for his word to sail. */
  waiting: boolean;
  steps: PlanStep[];
  /** The two marks the line is ruled through, the farther first, by their ids: the page sees for itself when it is ruled. */
  line: [string, string];
}

/** None once she is in the channel, or the passengers are ashore. */
export function channelPlan(world: World): Plan | null {
  const c = world.channel;
  if (!c || channelStage(world) !== "offing" || world.shoreParties?.some((p) => p.kind === "passengers" && p.where === "ashore")) return null;
  const { spire, tree } = ENTRY_BEARINGS, back = (b: number) => halfPointWords(norm360(b + 180));
  const steps: PlanStep[] = [
    { id: "entry", words: "Mark the entry", done: !!orderedPlace(world, ENTRY),
      how: `The pilot gives: from the entry the ruined spire bears ${halfPointWords(spire)}, and the lone tree ${halfPointWords(tree)}. The two are ${Math.round(angleBetween("spire", "tree", PILOTS_ENTRY))} degrees apart.\nTo mark it: take "Rule, two points". From the spire rule out to sea to the ${back(spire)}, and from the tree to the ${back(tree)}. Click where the lines cross, and name it the entry.` },
    { id: "line", words: "Rule the line in", done: !!c.lineRuled,
      how: `The pilot gives: keep the white rock in one with the mill behind it, and stand in ${compassWords(c.line)}.\nTo rule it: take "Rule, two points". Press on the mill, and drag over the white rock and on out to sea. It should pass close by the entry.` },
    { id: "pool", words: "Mark the pool", done: !!orderedPlace(world, POOL),
      how: `The pilot gives: the pool is on the line in, where the ruined spire is ${POOL_ANGLE} degrees from the mill.\nTo mark it: take the "Station pointer". Click the spire and then the mill, and set it to ${POOL_ANGLE}. Bring it to your line, click where it stops, and name it the pool.` },
  ];
  // On the last night she lies outside, and the entry is all that she wants (the-night-joined.md, J1).
  return { waiting: !!c.planning, line: ["mill", "rock"], steps: boatsOnly(world) ? steps.filter((s) => s.id === "entry") : steps };
}
