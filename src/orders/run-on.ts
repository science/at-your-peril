/**
 * Letting her run on (question 36 of docs/review/overnight-2026-12-27.md). The user, 2026-12-28: "Run on to events, and have the first LT or master
 * notice that "next" is a reasonable choice while the ship is sailed towards its destination."
 *
 * Two things: when the first lieutenant says so of himself, once for each place made for; and what a bare `next` runs past, on such a passage and
 * in a raid, so that it stops at the first thing that matters.
 */
import * as Maths from "../core/maths.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { LEAST_WAIT } from "./call-offer.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { armedEnemy } from "./enemies.ts";
import { knownOf } from "./known.ts";
import type { Said } from "./boat-officer.ts";
import { errandBoat } from "./landing.ts";
import { orderedPlace } from "./level-orders.ts";
import { matterOf } from "./officers.ts";
import { NEAR_ENOUGH } from "./raid-aims.ts";
import { passageTo } from "./stand-in-offer.ts";
import type { OrderSpec } from "./types.ts";
import { ours, type GameEvent, type World } from "./world.ts";

/** Less than this still to run (s, ESTIMATE), and it is not worth the saying. */
export const LONG_PASSAGE = 25 * 60;
/** Nothing has wanted the captain for this long (s, ESTIMATE) before he says it. */
const QUIET_FOR = 120;
/** How often he looks (s): the way still to go is worked out then, and not at every step. */
const LOOK = 30;
/** Way on her (m/s): a knot. */
const WAY_ON = 0.514;

/** Kept by `adviseNext`: the places he has said it of, and since when nothing has wanted the captain. */
export interface RunOn { said: string[]; quietSince?: number }

/** The place the master is taking her to now, by the captain's order; null while she still weighs to do it (`makingFor` counts that), or works back to where he keeps her. */
function passage(world: World): Extract<OrderSpec, { kind: "make-for" }> | null {
  const o = ours(world).order;
  return o?.status === "active" && o.spec.kind === "make-for" && !world.keepOff ? o.spec : null;
}

/**
 * Whether the captain may be told to let her run on: nothing asked or about to be, no danger seen, and nobody about to hide from or fight. Not in a
 * trial, where he sails against the clock; nor in the pilot's channel, where every course is given him by the marks; nor on the nights
 * whose whole matter is another vessel (the patrol lugger, the French fleet, the sortie).
 */
function nothingWanted(world: World): boolean {
  const me = ours(world), o = world.officers, light = world.lanterns?.[0];
  if (world.exercise || world.channel || world.patrol || world.nightFleet || world.sortie || world.council || world.wounded || world.raid || world.raidDue) return false;
  if (me.quarters || me.boats.work || me.ship.aground || me.comingTo || errandBoat(world) || o.inquiry) return false;
  if (o.findings.some((f) => f.nature === "danger" || (f.proposal && !o.memory[matterOf(f)] && !o.silenced.includes(f.kind)))) return false;
  if (world.batteries?.some((b) => b.alarm)) return false;
  if (world.ships.some((v) => armedEnemy(world, me, v) && knownOf(me, v.id))) return false;
  // Their light due, or seen and the night's work begun: he is wanted on deck.
  return !(world.service && !world.service.ended && light && world.t > light.from - LEAST_WAIT);
}

/** The master is taking her to a place, with a long way to go and nothing wanted: the first lieutenant says so, once for that place. */
export function adviseNext(world: World): Said[] {
  const spec = passage(world);
  if (!spec || !world.officers.enabled || world.forecast) { if (world.runOn) delete world.runOn.quietSince; return []; }
  if (Math.floor(world.t / LOOK) === Math.floor((world.t - 0.5) / LOOK)) return [];
  const place = orderedPlace(world, spec.target), kept = (world.runOn ??= { said: [] });
  if (!place || kept.said.includes(spec.target)) return [];
  if (!nothingWanted(world)) { delete kept.quietSince; return []; }
  kept.quietSince ??= world.t;
  if (world.t - kept.quietSince < QUIET_FOR) return [];
  const rad = ((spec.off?.bearing ?? 0) * Math.PI) / 180, off = (spec.off?.nm ?? 0) * NAUTICAL_MILE;
  const { seconds } = passageTo(world, { x: place.x + Maths.sin(rad) * off, y: place.y + Maths.cos(rad) * off });
  if (seconds < LONG_PASSAGE) return [];
  kept.said.push(spec.target);
  return [{ type: "NextAdvised", significance: 1, data: { name: place.name, seconds: Math.round(seconds), ...(world.coast ? { tide: true } : {}) } }];
}

/** A raid level, and its night not over. */
export const raidOpen = (world: World): boolean => !!world.raidLevel && !world.raidLevel.ended;

/** A raid going on that `next` may see through: she stands in by a course of the captain's, or the boats or the party are about their work. */
function raidInHand(world: World): boolean {
  if (!raidOpen(world)) return false;
  const me = ours(world);
  return !!world.raid || !!world.raidDue || !!me.boats.work || (me.crew.helm.order.kind === "course" && !me.crew.moored && me.ship.u > WAY_ON && me.crew.manoeuvre?.kind !== "heave-to");
}

/** Whether a bare `next` runs on without asking, and past what is routine (`runsPast`). */
export const runsOn = (world: World): boolean => raidInHand(world) || (!!passage(world) && !world.exercise && !world.channel);

const PASSED = new Set(["WindShift", "WindFalling", "LandSighted"]);
const SETTLED = new Set(["steer", "full-and-by", "make-sail"]);
/** What a passage runs past: the wind's small shifts, the land made out, a course steadied on and sail set. They are told, and the clock runs on. */
export const runsPast = (e: GameEvent): boolean =>
  PASSED.has(e.type) || (e.type === "OrderCompleted" && SETTLED.has(String(e.data?.kind)) && e.data?.distanceNm === undefined);

/** In a raid, with nobody sent yet: she is come within a boat's pull of the cove by his reckoning. */
export function withinPull(world: World): boolean {
  const cove = raidOpen(world) && !world.raid && !world.raidDue ? world.shorePlaces?.find((p) => p.id === "cove") : undefined, at = reckonedOf(world);
  return !!cove && Maths.hypot(cove.x - at.x, cove.y - at.y) <= NEAR_ENOUGH;
}
