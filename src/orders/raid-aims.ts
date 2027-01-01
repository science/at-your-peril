/**
 * The raid's aims (tickets.md T93; batteries.md, model 10): what its orders ask at each moment, for the status line,
 * and the first lieutenant's reminder of the next step when the captain has given no order for a while
 * (level-orders.ts gives it). Pure: reads the world, changes nothing.
 */
import { ropesOf } from "./berths.ts";
import { boatAlongside } from "./boats.ts";
import * as Maths from "../core/maths.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { bearingWords } from "./bearing-words.ts";
import { colours } from "./colours.ts";
import { makingFor, type LevelStep } from "./level-orders.ts";
import { anchorageHere, liesFor, ROOM_TO_LIE, setsDownOn } from "./pilotage.ts";
import { ours, type World } from "./world.ts";
import { PULL_MOST } from "./raid.ts";
import { lyingFast } from "./anchor-watch.ts";
import { turnedHere } from "./shoal-stop.ts";
import { PULL_RECKONED } from "./landing.ts";
import { aboutWords, upperFirst } from "../core/words.ts";

/** Near enough to the cove to send the party from (m). */
export const NEAR_ENOUGH = PULL_MOST;
/** Long in coming to the place, and within a boat's pull of it. */
const OR_FROM_HERE = "Close the cape, or send the boats in from here.";
/** A landing place as an order names it: "cove", "strand". */
export const shortName = (p: { id: string; name: string }): string => (p.id === "cove" ? "cove" : /\bstrand\b/.test(p.name) ? "strand" : p.name.replace(/^the /, ""));
/** How long her boats would pull over so far (m), by their officers' reckoning, to the five minutes. */
export const pullWords = (d: number): string => aboutWords(Math.ceil(d / PULL_RECKONED / 300) * 300);
/** The master has been turned back twice by the lead from the place where the party lands: he will take her no closer, and nobody is to advise it. */
export const noCloser = (world: World, place: string): boolean => turnedHere(world, place) >= 2;
/** Lying to: under a knot and a half through the water (m/s). */
const LYING_TO = 0.77;

/** Why she would not lie hove to here: what she would set down on, and how soon. */
const wontLie = (world: World): string => {
  const s = setsDownOn(world)!;
  return `she'd be on the ${s.ground === "land" ? "land" : "shoals"} in ${aboutWords(s.seconds)}`;
};

/**
 * Near enough for the boat: heave to for her, if she can lie so long (`ROOM_TO_LIE`); else come to an anchor, where there is ground for one; else go where the
 * master can lie. One counsel for the boat and for the ship: the pilot is not to say a minute after it that she is setting down on the land.
 */
function lieFor(world: World): string {
  if (liesFor(world) >= ROOM_TO_LIE) return "We're near enough to send the party in: we might heave to, and hoist out the cutter. (heave to; then hoist out the cutter)";
  const near = `We're near enough to send the party in, but she'd not lie here hove to: ${wontLie(world)}.`;
  if (anchorageHere(world, ours(world))) return `${near} We might come to an anchor, and hoist out the cutter. (anchor here; then hoist out the cutter)`;
  return `${near} The master will ${makingFor(world) ? "heave her to where there's room to lie." : "know where there's room to lie. (make for the cove)"}`;
}

export function raidStep(world: World): LevelStep | null {
  const r = world.raid;
  // The level ended (its letter written): its orders ask nothing more (the agent's UAT, 2026-12-19: "The party is away"
  // after the letter).
  if (r?.stage === "over" || world.raidLevel?.ended) return null;
  if (r) return { aim: "The party is away: bring them off when they come down.", ...waitsFor(world, "away") };
  if (world.raidDue) {
    if (world.t < world.raidDue.at) return { aim: "The party goes in after dark." };
    const boats = ours(world).boats, aim = "The party waits for a boat alongside.";
    return ropesOf(ours(world)).length || boats.work ? { aim } : { aim, atOnce: true, remind: "The party's ready to go, sir, and there's no boat alongside for them. (hoist out the cutter)" };
  }
  if (world.council) return { aim: "Settle the plan with the first lieutenant.", remind: "The plan's before you, sir: give me a number to change it, or \"carry on\" to send them." };
  const me = ours(world), boat = boatAlongside(world);
  if (boat && me.boats.boats[boat]?.stage === "afloat") {
    return { aim: "Send the party: \"land the party\".", remind: "The boat's alongside, sir, and the party's ready to go down into her. (land the party to spike the battery)" };
  }
  if (Object.values(me.boats.boats).some((b) => b?.stage === "hoisting out")) return { aim: "Hoist out the cutter: she's going into the water.", ...waitsFor(world, "hoisting") };
  if (world.levelOrders?.id === "raid-night" && me.lights !== "darkened") {
    return { aim: "Darken ship, then close the cape.", remind: "We're showing our lights, sir. The battery will see them a long way off: I'd darken ship before we stand in. (darken ship)" };
  }
  const cove = world.shorePlaces?.find((p) => p.id === (world.raidLevel?.toward ?? "cove")), short = cove ? shortName(cove) : "cove", at = reckonedOf(world);
  // Hove to or anchored within a boat's pull of the cove by his reckoning: the cutter is the next thing.
  if (cove && Maths.hypot(cove.x - at.x, cove.y - at.y) <= NEAR_ENOUGH && (Math.abs(me.ship.u) < LYING_TO || lyingFast(me))) {
    return { aim: "Hoist out the cutter.", remind: `The ${short} bears ${bearingWords(world, at, cove)}, sir: near enough to send the party in. (hoist out the cutter)` };
  }
  const where = cove ? `${upperFirst(cove.name)} bears ${bearingWords(world, at, cove)}, sir. ` : "", aim = "Close the cape, outside their guns, and hoist out the cutter.";
  // Standing out of the bay with nobody sent, she will soon have left it, and the raid with it: said at once, whatever else is asked.
  if (world.raidLevel?.out !== undefined) return { aim: "Stand in again for the cape, or give the raid up.", atOnce: true, remind: `We're standing out of the bay, sir, and we've landed nobody. ${where.replace(", sir.", ".")}Shall we stand in again, or are we to leave the battery be? (make for the ${short}; or stand out to sea)` };
  if (cove && Maths.hypot(cove.x - at.x, cove.y - at.y) <= NEAR_ENOUGH) {
    if (world.raidLevel?.long) {
      const how = lieFor(world), d = Maths.hypot(cove.x - at.x, cove.y - at.y);
      return { aim: OR_FROM_HERE, atOnce: true, ...(how.endsWith(")") ? { remind: `${where}We've been ${aboutWords(world.t - (world.raidLevel.near ?? world.t))} beating in, and it's a pull of ${pullWords(d)} for the boats from here. ${how}` } : {}) };
    }
    return { aim, remind: `${where}${lieFor(world)}` };
  }
  if (makingFor(world)) return { aim, remind: `${where}We're standing in for it: we'll want the cutter in the water once we're within three miles.` };
  // Stood off by the lead (shoal-stop.ts), he is not to be sent in again by another officer: he says himself when he can try for it, once; and turned back again, the boat goes from here.
  if (cove && noCloser(world, cove.id)) return { aim, remind: `${where}The master has been turned back twice by the lead, and won't take her closer. We might send the party in from here: it's a pull of ${pullWords(Maths.hypot(cove.x - at.x, cove.y - at.y))}. (heave to; then hoist out the cutter)` };
  if (world.turnedOff?.why === "stands-off" && world.turnedOff.offer !== null) return { aim, remind: `${where}The master has stood off for want of water, and he'll tell you when he can try for it again.` };
  // The order that takes her there, and not the one for when she is come (T242, P7: hove to four miles off, he was told to heave to). By day a ship of war under her own colours is an alarm to the whole coast.
  if (world.levelOrders?.id === "raid" && colours(me) !== "french") return { aim, remind: `${where}They'll know us from the battery by our colours: under French ones they'd let us stand in. (hoist french colours; then make for the ${short})` };
  return { aim, remind: `${where}We might stand in, heave to outside the reach of their guns, and hoist out the cutter. (make for the ${short})` };
}

/**
 * A boat away with the party, or swayed out and not yet lowered, and the ship under way: she stands in again when the boat would have more than an hour's pull, and lies to
 * when she is near enough (T242, P7: told to stand off a shoal, she ran fifteen miles to sea with her boat after her, or with the cutter at the yards, and nobody said more).
 */
function waitsFor(world: World, boat: "hoisting" | "away"): Pick<LevelStep, "remind"> {
  const me = ours(world), to = world.raid?.plan.place ?? "cove", place = world.shorePlaces?.find((p) => p.id === to), at = reckonedOf(world);
  if (!place || Math.abs(me.ship.u) < LYING_TO || lyingFast(me)) return {};
  const making = makingFor(world);
  if (Maths.hypot(place.x - at.x, place.y - at.y) > NEAR_ENOUGH) {
    if (noCloser(world, to)) return { remind: boat === "away" ? "The master has been turned back twice by the lead, sir, and won't take her closer. We might heave to here, and let the boat come out to us. (heave to)" : "The master won't take her closer, sir, and the cutter can't be lowered while we have this way on. (heave to)" };
    const why = boat === "away" ? "We're leaving the boat a long pull after us, sir" : "The cutter's swayed out, sir, and we're standing away";
    return making ? {} : { remind: `${why}: ${to === "cove" ? "the cove under the cape" : place.name} bears ${bearingWords(world, at, place)}. We might stand in again. (make for the ${shortName(place)})` };
  }
  // She is not to be hove to where she would set down on the land with the boat at the yards: the pilot would have her filled again.
  if (liesFor(world) < ROOM_TO_LIE) {
    const why = `hove to here ${wontLie(world)}`, first = boat === "hoisting" ? "We'll lower the cutter when there's room to lie, sir" : "The boat's within reach of us, sir, but there's no room to lie";
    if (anchorageHere(world, me)) return { remind: `${first}: ${why}. We might come to an anchor for her. (anchor here)` };
    return making || boat === "away" ? {} : { remind: `${first}: ${why}. The master will know where. (make for the cove)` };
  }
  if (boat === "hoisting") return { remind: "The cutter can't be lowered while we have this way on, sir. (heave to)" };
  return making ? { remind: "We're near enough for the boat to come back to us, sir: we might heave to and wait for her. (heave to)" } : {};
}
