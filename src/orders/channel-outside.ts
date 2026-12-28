/**
 * The night on which she cannot be taken in by the pilot's channel (docs/design/the-night-joined.md, J1): on the 30th of November there is no water on the bar till the
 * marks are gone with the light. She is anchored outside the sands before dark, and the boats do it from there.
 */
import { CABLE } from "../core/units.ts";
import { aboutTimeWords } from "../core/clock.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { barWater, channelStage, marksSeen, marksUntil } from "./channel.ts";
import { ENTRY, entryUnlaid } from "./channel-entry.ts";
import { orderedPlace, type LevelStep } from "./level-orders.ts";
import { friendsGone } from "./lanterns.ts";
import { ours, type World } from "./world.ts";

/** From the bar's opening she wants so much light yet (s), to be brought up to the pool by the marks. ESTIMATE: from the entry, at three or four knots, and a little over. */
const LIGHT_WANTED = 900;
/** So near the entry (m) is near enough to anchor. ESTIMATE. */
const NEAR = 3 * CABLE;

/** She is outside with the marks in sight, and they will be gone before there is water enough on the bar to be any use to her. */
export function boatsOnly(world: World): boolean {
  const bar = barWater(world);
  return !!bar && channelStage(world) === "offing" && marksSeen(world) && world.t < bar.from && bar.from + LIGHT_WANTED > marksUntil(world);
}

/** What is to be done of it, till she is at anchor; null on a night when she may be taken in, and once she lies there. */
export function anchorOutside(world: World, last: boolean): LevelStep | null {
  const me = ours(world), day = boatsOnly(world);
  if (me.crew.moored || me.ship.aground || channelStage(world) !== "offing" || friendsGone(world) || !(day || (last && !marksSeen(world)))) return null;
  const at = reckonedOf(world), to = orderedPlace(world, ENTRY), near = !!to && Math.hypot(to.x - at.x, to.y - at.y) < NEAR;
  const why = day ? `There's no water on the bar for her till ${aboutTimeWords(barWater(world)!.from)}, sir, and by then the marks are gone with the light: she can't be taken in tonight. ` : "The light's gone, sir, and the marks with it: she can't be taken in tonight. ";
  const aim = `She cannot be taken in tonight. Anchor her outside the sands${near ? " here" : ", off the entry"}, darken ship, and send the boats in when the friends' light shows.`;
  // In the dark she is not taken any nearer to the sands than she is.
  if (near || !day) return { aim, remind: `${why}The boats can do it from outside. Shall we anchor her here, and wait for their light? (let go the anchor)` };
  if (entryUnlaid(world)) return { aim, remind: `${why}The boats can do it from outside, and the nearer she lies the shorter their pull. The entry's a good place for her to lie: shall the master lay it off on the chart? (lay off the entry for me; or ask the master for help)` };
  return { aim, remind: `${why}The boats can do it from outside, and the nearer she lies the shorter their pull. Shall we make for the entry, and anchor off it? (make for the entry)` };
}
