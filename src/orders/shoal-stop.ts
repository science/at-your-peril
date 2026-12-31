/**
 * Making for a place by the lead (the landing at the chart, overnight 2026-12-17): the master steers for a place in
 * the orders where his reckoning puts it, which may be a mile or two wrong. He stands in only while the lead gives
 * water: at `STAND_OFF_FATHOMS` or less at low water he puts her about, her way still on her, to stand back the way she came, and
 * says so; the captain finds the place himself. Found in play: by his reckoning alone he stood on past the cove and
 * onto the shore two kilometres west of it; and hove to there, with no way to tack or wear clear, she struck.
 */
import * as Maths from "../core/maths.ts";
import { issueOrder } from "./orders.ts";
import { soundedIn, standBackHeading, UNDER_KEEL, wayBack } from "./pilotage.ts";
import { placeInSight } from "./land-watch.ts";
import { draughtOf } from "./lighten.ts";
import { tideHeight } from "../coast/coast.ts";
import { FATHOM } from "./lead.ts";
import { masterTurned } from "./course-again.ts";
import { standsClear } from "./keep-off.ts";
import { orderedPlace } from "./level-orders.ts";
import type { GameEvent } from "./types.ts";
import { doubtOf, reckonedOf } from "./dead-reckoning.ts";
import { CABLE, NAUTICAL_MILE } from "../core/units.ts";
import { lightNow } from "./clarity.ts";
import { lightsShow } from "../weather/light.ts";
import { ours, type World } from "./world.ts";

/** Where the lead turned him from a place, by his reckoning, and how many times near there. */
export interface LeadTurned { place: string; x: number; y: number; times: number }
/** So near where he was turned (m), it is the same shoal. ESTIMATE. */
const THEREABOUTS = 3 * NAUTICAL_MILE;
/** How many times the lead has turned him hereabouts from this place: twice, and he will take her no closer. */
export function turnedHere(world: World, place: string): number {
  const k = world.leadTurned, at = reckonedOf(world);
  return k?.place === place && Maths.hypot(k.x - at.x, k.y - at.y) <= THEREABOUTS ? k.times : 0;
}

/**
 * The depth at low water (fathoms at chart datum) at which he will stand in no closer by the lead alone: about 700 m
 * off the cove's low-water line. The tide here rises nine metres and more, and falls through the night: seven
 * fathoms called at high water was found in play to be a cable and a half off the drying sand.
 */
export const STAND_OFF_FATHOMS = 5;

/** Sure of her place by day within this (m), he goes in by the land and not by the lead. ESTIMATE: three cables, a line of soundings' own doubt. */
const SURE = 3 * CABLE;
/**
 * Whether he goes in by the land and not by the lead alone: by day, the place itself in sight, or his bearings of the land good. (The week played, 2026-12-28: turned
 * back twice "for want of a sight of the strand" at two of a clear afternoon.) He then stands on into any water that would float her at the bottom of the tide.
 */
const byTheLand = (world: World, place: { x: number; y: number }): boolean => !lightsShow(lightNow(world)) && (placeInSight(world, place) || (!!world.reckoned?.doubt && doubtOf(world) <= SURE));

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
  const seen = byTheLand(world, place);
  if (seen && ((cast.data!.fathoms as number) - tide) * FATHOM > draughtOf(me) + UNDER_KEEL) return [];
  soundedIn(world);
  const at = reckonedOf(world);
  world.leadTurned = { place: spec.target, x: at.x, y: at.y, times: turnedHere(world, spec.target) + 1 };
  // He has done what he was asking leave to do, or the like of it: the question goes with it.
  if (world.officers.inquiry?.facts.back) world.officers.inquiry = null;
  const keeps = world.keepOff, turned = world.turnedOff;
  issueOrder(world, { kind: "steer", heading: standBackHeading(world, me, wayBack(world, me)) });
  if (keeps) standsClear(world, keeps); // working back to her place: he goes on with it when he has sea room again
  else masterTurned(world, spec, turned); // and otherwise asks to, once she has it (course-again.ts)
  return [{ t: world.t, type: "MasterStandsOff", significance: 3, data: { fathoms: cast.data!.fathoms, low: Math.max(0, Math.round((cast.data!.fathoms as number) - tide)), place: place.name, ...(seen ? { seen: true } : {}) } }];
}
