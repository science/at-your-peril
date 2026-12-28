/**
 * Making for a place by the lead (the landing at the chart, overnight 2026-12-17): the master steers for a place in
 * the orders where his reckoning puts it, which may be a mile or two wrong. He stands in only while the lead gives
 * water: at `STAND_OFF_FATHOMS` or less at low water he puts her about, her way still on her, to stand back the way she came, and
 * says so; the captain finds the place himself. Found in play: by his reckoning alone he stood on past the cove and
 * onto the shore two kilometres west of it; and hove to there, with no way to tack or wear clear, she struck.
 */
import { issueOrder } from "./orders.ts";
import { soundedIn, standBackHeading, wayBack } from "./pilotage.ts";
import { tideHeight } from "../coast/coast.ts";
import { FATHOM } from "./lead.ts";
import { masterTurned } from "./course-again.ts";
import { standsClear } from "./keep-off.ts";
import { orderedPlace } from "./level-orders.ts";
import type { GameEvent } from "./types.ts";
import { ours, type World } from "./world.ts";

/**
 * The depth at low water (fathoms at chart datum) at which he will stand in no closer by the lead alone: about 700 m
 * off the cove's low-water line. The tide here rises nine metres and more, and falls through the night: seven
 * fathoms called at high water was found in play to be a cable and a half off the drying sand.
 */
export const STAND_OFF_FATHOMS = 5;

/**
 * After a step: if he is making for a place in the orders and the lead gives this or less, he heaves her to. Not for a place
 * she is to pass through, whose approach the pilot has given him.
 */
export function shoalStop(world: World, events: GameEvent[]): GameEvent[] {
  const me = ours(world), spec = me.order?.spec;
  if (spec?.kind !== "make-for") return [];
  const place = orderedPlace(world, spec.target);
  if (!place || place.through !== undefined) return [];
  // The depth called, less the tide standing above chart datum now: what she would have at low water.
  const tide = tideHeight(world, world.t, me.ship) / FATHOM;
  const cast = events.find((e) => e.type === "Sounding" && typeof e.data?.fathoms === "number" && (e.data.fathoms as number) - tide <= STAND_OFF_FATHOMS);
  if (!cast) return [];
  soundedIn(world);
  // He has done what he was asking leave to do, or the like of it: the question goes with it.
  if (world.officers.inquiry?.facts.back) world.officers.inquiry = null;
  const keeps = world.keepOff, turned = world.turnedOff;
  issueOrder(world, { kind: "steer", heading: standBackHeading(world, me, wayBack(world, me)) });
  if (keeps) standsClear(world, keeps); // working back to her place: he goes on with it when he has sea room again
  else masterTurned(world, spec, turned); // and otherwise asks to, once she has it (course-again.ts)
  return [{ t: world.t, type: "MasterStandsOff", significance: 3, data: { fathoms: cast.data!.fathoms, low: Math.max(0, Math.round((cast.data!.fathoms as number) - tide)), place: place.name } }];
}
