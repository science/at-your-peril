/**
 * The captain's station (docs/design/the-chart-table.md, model 1; requirement CR3 of
 * captains-chart.md): on deck, or below at the chart table in his cabin.
 *
 * - **World state,** so a replay puts him in the same places at the same times. Absent, he is on
 *   deck, and nothing in the world differs from a game where he never moved.
 * - **Going either way takes his class's cabin time** (`cls.cabin.seconds`): a few seconds in a
 *   brig-sloop, longer in a frigate. He leaves the deck the moment he starts down, and is on deck
 *   again only when he gets there. Turned back on the ladder, he takes the time he has spent on it.
 * - **Below, the officer of the watch has the deck** and cons her under the orders in force, as he
 *   does now. Orders given below are shouted up through the skylight and heard at once, in every
 *   class whose cabin is within hail (all of them, so far).
 */
import { toKnots } from "../core/units.ts";
import { beaufortForce } from "../weather/beaufort.ts";
import type { CabinSpec, ShipClass } from "../ship/types.ts";
import type { GameEvent } from "./types.ts";
import { plotBrief } from "./chart.ts";
import { ours, type World } from "./world.ts";

export type Where = "deck" | "below";

export interface CabinState {
  /** Where he is, or where he last was while he is on the ladder. */
  at: Where;
  /** On the ladder: where to, when he set off and when he gets there (game time, s). */
  moving: { to: Where; from: number; arrives: number } | null;
  /** The log as he last saw it on deck: her speed through the water (kn, to the half knot) and when. */
  log?: { t: number; kn: number };
  /** The wind as he last had it on deck (the user's UAT, 2026-12-17): from (deg true, whole), its mean speed (kn, whole), its force and when. */
  wind?: { t: number; from: number; kn: number; force: number };
}

/** A class with no cabin given (none, since every decked class has one): this many seconds. */
const NO_CABIN: CabinSpec = { seconds: 10, withinHail: true };

/** Her captain's cabin: how far from the quarterdeck, and whether within hail. */
export function cabinOf(cls: ShipClass): CabinSpec {
  return cls.cabin ?? NO_CABIN;
}

/** Where the captain is. */
export function stationOf(world: World): CabinState {
  return world.cabin ?? { at: "deck", moving: null };
}

/** On deck and not on the ladder: he sees what the deck sees. */
export function onDeck(world: World): boolean {
  const c = stationOf(world);
  return c.at === "deck" && !c.moving;
}

/**
 * Down to the cabin or up to the deck when no gun of ours is being worked (s; ESTIMATE): a few steps for a captain
 * not hurried by action (the user, 2026-12-17: "outside of quarters it's possible to switch to chart mode very
 * quickly", so that a night's navigation can be played from the chart).
 */
export const QUICK_LADDER_S = 2;

/**
 * The time to go below or come on deck now: the class's cabin time while any gun of ours is cast loose, run out, or
 * being worked (loaded, fired, run in or out); otherwise `QUICK_LADDER_S`. The guns' state is the test, not quarters
 * alone: the drum beaten and the guns still housed, he may still go below quickly.
 */
export function ladderSeconds(world: World): number {
  const us = ours(world), full = cabinOf(us.cls).seconds;
  if (!us.guns) return Math.min(full, QUICK_LADDER_S);
  const working = Object.values(us.guns.state).some((g) => g.stage !== "secured" || g.busy !== null);
  return working ? full : Math.min(full, QUICK_LADDER_S);
}

/** Set off for the deck or the cabin. */
export function goTo(world: World, to: Where): { ok: true; seconds: number } | { ok: false; already: true } {
  const c = stationOf(world);
  if (c.moving ? c.moving.to === to : c.at === to) return { ok: false, already: true };
  const full = ladderSeconds(world);
  // Turned back on the ladder, he climbs back the way he came: the time he has spent on it.
  const seconds = c.moving ? Math.min(full, world.t - c.moving.from) : full;
  // Leaving the deck, he has the log as it was last read to him, and the brief: everything the ship knows goes on the chart.
  const leaving = to === "below" && onDeck(world);
  const log = leaving ? { t: world.t, kn: Math.round(toKnots(ours(world).ship.u) * 2) / 2 } : c.log;
  // And the wind as it was on deck: below, the cabin cannot see it.
  const wind = leaving ? { t: world.t, from: Math.round(world.wind.meanDir) % 360, kn: Math.round(toKnots(world.wind.meanSpeed)), force: beaufortForce(toKnots(world.wind.meanSpeed)) } : c.wind;
  if (leaving && !world.forecast) plotBrief(world);
  world.cabin = { at: c.at, moving: { to, from: world.t, arrives: world.t + seconds }, ...(log ? { log } : {}), ...(wind ? { wind } : {}) };
  return { ok: true, seconds };
}

/** Each step: he arrives where he was going. */
export function stepCabin(world: World): GameEvent[] {
  const c = world.cabin;
  if (!c?.moving || world.t < c.moving.arrives - 1e-9) return [];
  const at = c.moving.to;
  world.cabin = { ...c, at, moving: null };
  return [{ t: world.t, type: "CaptainArrived", significance: 0, data: { at } }];
}
