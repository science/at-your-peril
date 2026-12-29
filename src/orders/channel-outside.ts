/**
 * She is outside the sands with the light gone (docs/design/the-night-joined.md, "One night"): she cannot be taken in by the marks, and there is no other night for it. She is
 * anchored, and the boats do it from there.
 */
import { channelStage, entryOrdered, marksSeen } from "./channel.ts";
import { offTheEntry, tooFarForBoats } from "./channel-lie-outside.ts";
import { numberWords } from "../core/words.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import type { LevelStep } from "./level-orders.ts";
import { friendsGone, lastSeenLantern } from "./lanterns.ts";
import { ours, type World } from "./world.ts";

/** What is to be done of it, till she is at anchor; null while the marks can be seen, and once she lies there. In the dark she is not taken any nearer to the sands than she is. */
export function anchorOutside(world: World): LevelStep | null {
  const me = ours(world);
  // Their light answered, or the four ashore, the boats are what is in hand: their own steps say what is next.
  if (lastSeenLantern(world)?.answered !== undefined || world.service?.ended) return null;
  if (me.crew.moored || me.ship.aground || channelStage(world) !== "offing" || friendsGone(world) || marksSeen(world)) return null;
  // He was asked to anchor her where she was, thirty miles off (a newcomer's play, 2026-12-28).
  // Making for the entry yet by his order: told at once, for there is nothing there to be seen.
  const atOnce = entryOrdered(me) ? { atOnce: true as const, same: "bound for it in the dark" } : {};
  if (tooFarForBoats(world)) return {
    ...atOnce,
    aim: "She cannot be taken in now, and she is too far off for the boats. Stand back, anchor her outside the sands, and send the boats in when the friends' light shows.",
    remind: `The light's gone, sir, and the marks with it: she can't be taken in now. The boats can do it from outside, but we're ${numberWords(Math.round(offTheEntry(world) / NAUTICAL_MILE))} miles off the entry, too far for the boats. Shall we stand back, and anchor her outside the sands? (anchor outside the sands)`,
  };
  return {
    ...atOnce,
    aim: "She cannot be taken in now. Anchor her outside the sands here, darken ship, and send the boats in when the friends' light shows.",
    remind: "The light's gone, sir, and the marks with it: she can't be taken in now. The boats can do it from outside. Shall we anchor her here, and wait for their light? (let go the anchor)",
  };
}
