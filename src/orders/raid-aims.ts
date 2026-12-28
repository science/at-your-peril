/**
 * The raid's aims (tickets.md T93; batteries.md, model 10): what its orders ask at each moment, for the status line,
 * and the first lieutenant's reminder of the next step when the captain has given no order for a while
 * (level-orders.ts gives it). Pure: reads the world, changes nothing.
 */
import { reckonedOf } from "./dead-reckoning.ts";
import { bearingWords } from "./bearing-words.ts";
import { colours } from "./colours.ts";
import { makingFor, type LevelStep } from "./level-orders.ts";
import { ours, type World } from "./world.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { lyingFast } from "./anchor-watch.ts";

/** Near enough to the cove to send the party from (m): a boat's pull of under an hour (ESTIMATE). */
export const NEAR_ENOUGH = 3 * NAUTICAL_MILE;
/** Lying to: under a knot and a half through the water (m/s). */
const LYING_TO = 0.77;

export function raidStep(world: World): LevelStep | null {
  const r = world.raid;
  // The level ended (its letter written): its orders ask nothing more (the agent's UAT, 2026-12-19: "The party is away"
  // after the letter).
  if (r?.stage === "over" || world.raidLevel?.ended) return null;
  if (r) return { aim: "The party is away: bring them off when they come down.", ...waitsFor(world, "away") };
  if (world.raidDue) return { aim: "The party waits for a boat alongside." };
  if (world.council) return { aim: "Settle the plan with the first lieutenant.", remind: "The plan's before you, sir: give me a number to change it, or \"carry on\" to send them." };
  const me = ours(world), boat = me.boatRope?.vessel;
  if (boat && me.boats.boats[boat]?.stage === "afloat") {
    return { aim: "Send the party: \"land the party\".", remind: "The boat's alongside, sir, and the party's ready to go down into her. (land the party to spike the battery)" };
  }
  if (Object.values(me.boats.boats).some((b) => b?.stage === "hoisting out")) return { aim: "Hoist out the cutter: she's going into the water.", ...waitsFor(world, "hoisting") };
  if (world.levelOrders?.id === "raid-night" && me.lights !== "darkened") {
    return { aim: "Darken ship, then close the cape.", remind: "We're showing our lights, sir. The battery will see them a long way off: I'd darken ship before we stand in. (darken ship)" };
  }
  const cove = world.shorePlaces?.find((p) => p.id === "cove"), at = reckonedOf(world);
  // Hove to or anchored within a boat's pull of the cove by his reckoning: the cutter is the next thing.
  if (cove && Math.hypot(cove.x - at.x, cove.y - at.y) <= NEAR_ENOUGH && (Math.abs(me.ship.u) < LYING_TO || lyingFast(me))) {
    return { aim: "Hoist out the cutter.", remind: `The cove bears ${bearingWords(world, at, cove)}, sir: near enough to send the party in. (hoist out the cutter)` };
  }
  const where = cove ? `The cove under the cape bears ${bearingWords(world, at, cove)}, sir. ` : "", aim = "Close the cape, outside their guns, and hoist out the cutter.";
  if (cove && Math.hypot(cove.x - at.x, cove.y - at.y) <= NEAR_ENOUGH) return { aim, remind: `${where}We're near enough to send the party in: we might heave to, and hoist out the cutter. (heave to; then hoist out the cutter)` };
  if (makingFor(world)) return { aim, remind: `${where}We're standing in for it: we'll want the cutter in the water once we're within three miles.` };
  // The order that takes her there, and not the one for when she is come (T242, P7: hove to four miles off, he was told to heave to). By day a ship of war under her own colours is an alarm to the whole coast.
  if (world.levelOrders?.id === "raid" && colours(me) !== "french") return { aim, remind: `${where}They'll know us from the battery by our colours: under French ones they'd let us stand in. (hoist french colours; then make for the cove)` };
  return { aim, remind: `${where}We might stand in, heave to outside the reach of their guns, and hoist out the cutter. (make for the cove)` };
}

/**
 * A boat away with the party, or swayed out and not yet lowered, and the ship under way: she stands in again when the boat would have more than an hour's pull, and lies to
 * when she is near enough (T242, P7: told to stand off a shoal, she ran fifteen miles to sea with her boat after her, or with the cutter at the yards, and nobody said more).
 */
function waitsFor(world: World, boat: "hoisting" | "away"): Pick<LevelStep, "remind"> {
  const me = ours(world), to = world.raid?.plan.place ?? "cove", place = world.shorePlaces?.find((p) => p.id === to), at = reckonedOf(world);
  if (!place || Math.abs(me.ship.u) < LYING_TO || lyingFast(me)) return {};
  const making = makingFor(world);
  if (Math.hypot(place.x - at.x, place.y - at.y) > NEAR_ENOUGH) {
    const why = boat === "away" ? "We're leaving the boat a long pull after us, sir" : "The cutter's swayed out, sir, and we're standing away";
    return making ? {} : { remind: `${why}: ${to === "cove" ? "the cove under the cape" : place.name} bears ${bearingWords(world, at, place)}. We might stand in again. (make for the ${to === "cove" ? "cove" : /\bstrand\b/.test(place.name) ? "strand" : place.name.replace(/^the /, "")})` };
  }
  if (boat === "hoisting") return { remind: "The cutter can't be lowered while we have this way on, sir. (heave to)" };
  return making ? { remind: "We're near enough for the boat to come back to us, sir: we might heave to and wait for her. (heave to)" } : {};
}
