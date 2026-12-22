/**
 * The officers' counsel on the landing's nights (T178 part 2; the user, 2026-12-21: "That's the first test for the
 * captain: listen to your crew and the environment"). As she closes the beach with the party still aboard, the master
 * and the first lieutenant say what they see of the surf, the wind and the sea, never a figure or a chance. On a night
 * too rough for the boat (`Service.capsize`, the 28th) the first lieutenant asks whether to risk her or come back
 * tomorrow, and asks again if she is ordered away before he has his answer. On any other they say it can be done.
 */
import { compassWords } from "../core/angles.ts";
import { NAUTICAL_MILE, toKnots } from "../core/units.ts";
import type { DeckIntent } from "./directive.ts";
import { noticed, ofKind } from "./findings.ts";
import { boatOfficerOf } from "./boat-officer.ts";
import { noBoatLeft } from "./boats.ts";
import { partyFor, type Service } from "./landing.ts";
import type { Seen } from "./officers.ts";
import { lastSeenLantern } from "./lanterns.ts";
import { ours, type GameEvent, type World } from "./world.ts";

/** How near the beach its surf is seen by daylight, and heard in the dark (m). ESTIMATES. */
const SURF_SEEN = 2 * NAUTICAL_MILE, SURF_HEARD = NAUTICAL_MILE;
const MATTER = "the surf on the beach";

type LandOrder = Extract<DeckIntent, { kind: "land" }>;

/** The landing still to be made: the level's service in hand, and its party still in the ship. Null otherwise. */
function landingToMake(world: World): Service | null {
  const sv = world.service;
  if (!sv || sv.ended || sv.how === "take-off" || sv.goldLost) return null;
  return world.shoreParties?.find((p) => p.id === sv.party)?.where === "ship" ? sv : null;
}

/** How the officers know the surf from where she lies: seen by day, heard in the dark, or felt in the swell with the light ashore in sight. */
function surfKnown(world: World, sv: Service): "seen" | "heard" | "felt" | null {
  const place = world.shorePlaces?.find((p) => p.id === sv.place), me = ours(world).ship;
  if (!place) return null;
  const off = Math.hypot(place.x - me.x, place.y - me.y);
  if (!world.sky?.dark && off <= SURF_SEEN) return "seen";
  if (world.sky?.dark && off <= SURF_HEARD) return "heard";
  return lastSeenLantern(world) ? "felt" : null;
}

/** What the master says of the surf and the wind. */
function masterSees(world: World, sv: Service, how: "seen" | "heard" | "felt"): GameEvent {
  const kn = toKnots(world.wind.meanSpeed);
  return {
    t: world.t, type: "SurfSeen", significance: 1,
    data: { how, rough: sv.capsize !== undefined, wind: compassWords(world.wind.meanDir), blow: kn >= 14 ? "fresh" : kn >= 9 ? "moderate" : "light" },
  };
}

/**
 * The surf as the officers would tell it now, asked by the captain (T187, 4) or by the master's own advice: what the
 * master sees, hears or feels of it; "too far" from the beach to tell; null with nobody to send to a beach.
 */
export function surfNow(world: World): { seen: GameEvent; rough: boolean } | "too far" | null {
  const sv = world.service;
  if (!sv || sv.ended) return null;
  const how = surfKnown(world, sv);
  return how ? { seen: masterSees(world, sv, how), rough: sv.capsize !== undefined } : "too far";
}

/** The master's word of the surf, once, as she closes the beach; and on a night the boat can be sent, the first lieutenant's. */
export function watchSurf(world: World): GameEvent[] {
  const sv = landingToMake(world);
  if (!sv || sv.surfTold || !world.officers.enabled) return [];
  const how = surfKnown(world, sv);
  if (!how) return [];
  sv.surfTold = true;
  const said = [masterSees(world, sv, how)];
  if (sv.capsize === undefined) said.push({ t: world.t, type: "SurfFair", significance: 1, data: {} });
  return said;
}

/** The first lieutenant's question on a night too rough for the boat, until the captain has said to risk her. */
export function surfChecks(world: World): Seen[] {
  const sv = landingToMake(world);
  if (!sv?.surfTold || !unanswered(sv)) return [];
  return [noticed("surf-counsel", { due: world.t, facts: {}, matter: MATTER, proposal: { kind: "risk-boat" } })];
}

/** Whether the officers have spoken of a surf too rough for the boat, and the captain has not said to risk her. */
export function counselUnanswered(world: World): boolean {
  const sv = landingToMake(world);
  return !!sv?.surfTold && unanswered(sv);
}

const unanswered = (sv: Service): boolean => sv.capsize !== undefined && !sv.risked;

/**
 * The boat ordered in on a night too rough for her, and the question not answered: he asks it first, and "risk it"
 * carries out the order. Returns what the master says of the surf, if he has not said it, or null where nothing is asked.
 */
export function offerSurfCounsel(world: World, order: LandOrder): GameEvent[] | null {
  const sv = landingToMake(world), o = world.officers;
  if (!sv || !unanswered(sv) || !o.enabled || o.silenced.includes("surf-counsel")) return null;
  const said = sv.surfTold ? [] : [masterSees(world, sv, surfKnown(world, sv) ?? "felt")];
  sv.surfTold = true;
  o.inquiry = { ...ofKind("surf-counsel"), facts: {}, proposal: { kind: "risk-boat", order }, at: world.t, matter: MATTER, offered: true };
  return said;
}

/**
 * The passengers ordered in with no light seen from the shore (T187, 2): he asks, once a night, whether to wait for it.
 * Whether he asked; the order waits in the question, and "send her in" carries it out.
 */
export function offerToWaitForLight(world: World, order: LandOrder): boolean {
  const sv = landingToMake(world), o = world.officers;
  if (!sv || sv.lightAsked || !world.lanterns?.length || lastSeenLantern(world) || world.lanterns.some((l) => l.answered !== undefined)) return false;
  if (!o.enabled || o.silenced.includes("no-light") || order.party && partyFor(world, "land", order.party)?.id !== sv.party) return false;
  sv.lightAsked = true;
  o.inquiry = { ...ofKind("no-light"), facts: {}, proposal: { kind: "wait-for-light", order }, at: world.t, matter: "their light", offered: true };
  return true;
}

/** "Risk it": the boat may go in when she is ordered, and he does not ask again. */
export function riskTheBoat(world: World): void {
  if (world.service) world.service.risked = true;
}

/** Why the landing cannot be left for another night now, or null if it can. */
export function whyNotAnotherNight(world: World): "no landing" | "taking off" | "over" | "landed" | "boat away" | null {
  const sv = world.service;
  if (!sv) return "no landing";
  if (sv.ended) return "over";
  if (sv.how === "take-off") return "taking off";
  if (world.ships.some((v) => boatOfficerOf(v)?.duty === "landing") || (world.landingsDue?.length ?? 0) > 0) return "boat away";
  return landingToMake(world) ? null : "landed";
}

/** On a night the boat can be sent, the master doubts there will be a better, and asks before it is given up. False where he has no such doubt. */
export function offerToLeaveNight(world: World): boolean {
  if (world.service?.capsize !== undefined || !world.officers.enabled || noBoatLeft(world)) return false;
  world.officers.inquiry = { ...ofKind("leave-the-night"), facts: {}, proposal: { kind: "another-night" }, at: world.t, matter: "a better night", offered: true };
  return true;
}

/** The night left for another by the captain's word: the service's end at once, or null where it cannot be. */
export function leaveForTonight(world: World): GameEvent | null {
  if (whyNotAnotherNight(world) !== null) return null;
  world.service!.ended = "refused";
  world.officers.inquiry = null;
  return { t: world.t, type: "ServiceEnded", significance: 2, data: { how: "refused", party: "", rough: world.service!.capsize !== undefined } };
}
