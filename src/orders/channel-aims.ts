/** The aims of the evening in the pilot's channel (docs/design/the-pilots-channel.md, PC2): the way in, the landing's own while she lies in the pool, and the way out before the bar shuts. */
import { aboutTimeWords } from "../core/clock.ts";
import { compassWords, halfPointWords } from "../core/angles.ts";
import { ENTRY_BEARINGS, byTheLine } from "../coast/pilots-bay.ts";
import { barLeft, barWater, channelStage, OUT, pilotAway } from "./channel.ts";
import { landingStep } from "./landing-aims.ts";
import type { LevelStep } from "./level-orders.ts";
import { onErrand } from "./landing.ts";
import { ours, type World } from "./world.ts";

/** The aim with what is left of the tide after it, which everything in the pool is done against (PC6). */
function withTide(world: World, step: LevelStep | null): LevelStep | null {
  const left = barLeft(world);
  return step && left ? { ...step, aim: `${step.aim} There is water on the bar for ${left} yet.` } : step;
}

export function channelStep(world: World): LevelStep | null {
  const c = world.channel;
  if (!c) return null;
  const me = ours(world), stage = channelStage(world), bar = barWater(world), out = compassWords(c.line + 180), shuts = bar ? aboutTimeWords(bar.until) : "";
  const landed = world.shoreParties?.some((p) => p.kind === "passengers" && p.where === "ashore") && !onErrand(world, "land");
  if (landed) {
    if (byTheLine(me.ship).along <= OUT && pilotAway(world)) return { aim: "She is over the bar: take the way off her, and pick up the jolly boat.", remind: "The jolly boat's pulling after us, sir, with the pilot in her. Shall we heave to for her? (heave to)" };
    if (byTheLine(me.ship).along <= OUT) return { aim: "Done: the passengers are ashore, and she is clear of the sands. Stand out to sea before daylight." };
    if (me.ship.aground) return { aim: "She is on the sand, and the ebb is leaving her: get her off, or wait for the next tide." };
    return {
      aim: `Take her out by the channel, ${out}, before the bar shuts at ${shuts}${barLeft(world) ? `, ${barLeft(world)} from now` : ""}.`,
      remind: `The passengers are ashore, sir, and the tide won't wait: there's water on the bar till ${shuts}, and none after it. Shall we get her out? (weigh anchor; and steer ${out} down the channel)`,
    };
  }
  // At anchor in the pool with her lights showing: the landing's own aim would send her in to the cove, and she lies off it.
  const light = world.lanterns?.[0]?.from;
  if (me.crew.moored && stage === "pool" && me.lights !== "darkened" && light !== undefined && world.t < light) {
    return withTide(world, { aim: `Darken ship, have her head turned to ${out}, and watch for the friends' light at ${aboutTimeWords(light)}.` });
  }
  if (me.crew.moored || world.t >= (world.lanterns?.[0]?.from ?? Infinity)) return withTide(world, landingStep(world));
  if (stage === "pool") return { aim: "Anchor in the pool, and turn her head out, before the friends' light.", remind: "She's in the pool, sir. Shall we let go the anchor? (let go the anchor)" };
  if (stage === "line") return { aim: `Keep the white rock and the mill in one, ${compassWords(c.line)}, till she is in the pool.` };
  return {
    aim: `Bring her to the entry, where the ruined spire bears ${halfPointWords(ENTRY_BEARINGS.spire)} and the lone tree ${halfPointWords(ENTRY_BEARINGS.tree)}, once there is water on the bar.`,
    remind: `The entry's where the spire bears ${halfPointWords(ENTRY_BEARINGS.spire)}, sir, and the tree ${halfPointWords(ENTRY_BEARINGS.tree)}, and we've the light till about a quarter to five. Shall we stand in for it? (make for the entry)`,
  };
}
