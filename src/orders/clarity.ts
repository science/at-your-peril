/**
 * One rule of sight (docs/design/the-captains-view.md, model 1): how clearly an observer on a ship
 * sees a thing, from 0 (not seen) to 1 (plain). The watch, the lookouts, the signal midshipman, the
 * captain's view and every other ship read it, and nothing else decides what is seen.
 *
 * It is the least of three things:
 * - the air: how plain a thing so far off stands out through the weather (`src/weather/visibility.ts`), or
 *   through the dark, whichever veils it more (docs/design/night-and-boats.md, model 3: by night a ship is made
 *   out only within the night's range, which grows with the light of the sky, `src/weather/light.ts`);
 * - its size: a thing under 5 m high (a buoy, a raft) is lost beyond 2½ miles, as it was before;
 * - the horizon: how much of it stands above the horizon from the observer's height of eye
 *   (`src/core/horizon.ts`), so a far ship shows her topsails and not her hull.
 *
 * Two observers stand on each ship: her deck and her masthead lookout (`src/ship/heights.ts`). The
 * ship knows what either sees; the captain sees what the deck sees, or the masthead when he has gone up to it (cabin.ts, `postOf`).
 */
import * as Maths from "../core/maths.ts";
import { byEye } from "../core/distance.ts";
import { hiddenHeight } from "../core/horizon.ts";
import { CABLE, NAUTICAL_MILE } from "../core/units.ts";
import { heightsOf } from "../ship/heights.ts";
import { LOST, USUAL_VISIBILITY, veil, veilClarity } from "../weather/visibility.ts";
import { lightsShow, luxAt, nightRange, SMALL_AT_NIGHT } from "../weather/light.ts";
import { DEFAULT_EPOCH, tideHeight } from "../coast/coast.ts";
import { landShuts, nightShare } from "./night-sight.ts";
import { isSet } from "../ship/ship.ts";
import type { SeaObject } from "../objects/objects.ts";
import type { Vessel, World } from "./world.ts";

/** Where on a ship the observer stands. */
export type Post = "deck" | "masthead";
export const POSTS: readonly Post[] = ["deck", "masthead"];

/** A thing that can be seen: where it is (m) and how high it stands above the water (m). */
export interface Target {
  id: string;
  x: number;
  y: number;
  height: number;
  /** A light it shows at night: how far off the light is seen in clear air, and how high it stands (m). */
  light?: { range: number; height: number };
  /** For close sight by night (night-sight.ts): what shows of a ship with no sail set (her hull's height, m); a boat, and whether she lies still. */
  night?: { bare?: number; boat?: true; still?: boolean };
}

/** What one observer makes of one thing. */
export interface Seeing {
  /** How clearly it is seen: 0 not at all, 1 plainly. */
  clarity: number;
  /** How plain it stands out through the air and for its size, the horizon apart (0 to 1): what a picture fades it by. */
  air: number;
  /** How much of it, from the waterline up, is below the horizon (m). */
  hidden: number;
  /** How clearly its light is seen in the dark, 0 if it shows none or none is seen (night-and-boats.md, model 3). */
  light: number;
  /** How clearly the thing itself is seen, its light apart: 0 when only its light shows (the deck's "a light"). */
  hull: number;
}

/** A thing lower than this (m) is small, and is lost sooner. */
export const SMALL = 5;
/** How far off a small thing can be made out at best (m). */
export const SMALL_SIGHT = 2.5 * NAUTICAL_MILE;
/** The share of a thing's height that must stand over the horizon for it to be seen plainly (its upper sails). */
const PLAIN_ABOVE = 0.25;

/** How far off a ship's lantern, or one ashore, is seen in the dark and clear air (m; ESTIMATE, the plan's "Decided here" 2). */
export const LANTERN_RANGE = 2.5 * NAUTICAL_MILE;

/** Whether a vessel shows her lights at night: a ship unless she is darkened; a boat never, unless told to. */
export function showsLights(v: Vessel): boolean {
  return v.lights ? v.lights === "shown" : !v.cls.boat;
}

/** A boat with less way than this (m/s) lies on her oars. */
const STILL_UNDER = 0.3;

export function vesselTarget(v: Vessel): Target {
  const h = heightsOf(v.cls);
  const night = v.cls.boat ? { boat: true as const, still: Math.abs(v.ship.u) < STILL_UNDER } : Object.values(v.ship.sails).some((s) => isSet(s)) ? undefined : { bare: h.eye };
  return { id: v.id, x: v.ship.x, y: v.ship.y, height: h.truck, ...(night ? { night } : {}), ...(showsLights(v) ? { light: { range: LANTERN_RANGE, height: h.eye } } : {}) };
}

export function objectTarget(o: SeaObject): Target {
  return { id: o.id, x: o.x, y: o.y, height: o.height };
}

/** What of a battery shows above its platform: the parapet and the guns over it, the flagstaff (m; ESTIMATE). */
const BATTERY_SHOWS = 4;

/** The thing with this id, a ship, a sea object or a battery ashore, or null. */
export function targetOf(world: World, id: string): Target | null {
  const v = world.ships.find((s) => s.id === id);
  if (v) return vesselTarget(v);
  const o = world.objects.find((s) => s.id === id);
  if (o) return objectTarget(o);
  const b = world.batteries?.find((s) => s.id === id);
  return b ? { id: b.id, x: b.x, y: b.y, height: b.platform - tideHeight(world, world.t, b) + BATTERY_SHOWS } : null;
}

/** A buoy's or a boat's hull above the water, at most (m). A ship's is her rail, about as high as her quarterdeck eye. */
const HULL_OF_A_SMALL_THING = 2;

/**
 * The range the deck judges a thing at (nm), by eye and the officer of the watch's glass
 * (the-captains-view.md, "Range by eye"): while it is seen and some of its hull shows over the
 * horizon, rounded the coarser the further off (`byEye`). Null when it is out of sight, or hull
 * down: her sails over the horizon and nothing of her below them to judge by. From aloft the captain judges it so himself (`post`). The patrol lugger's, by night, is the
 * guess our watch made when they sighted her, so that nobody aboard has another figure for her (the-patrol-lugger.md).
 */
export function judgedRange(world: World, from: Vessel, id: string, post: Post = "deck"): number | null {
  const target = targetOf(world, id);
  if (!target) return null;
  const s = seeing(world, from, post, target);
  const v = world.ships.find((x) => x.id === id);
  const hull = v ? heightsOf(v.cls).eye : Math.min(target.height, HULL_OF_A_SMALL_THING);
  if (s.clarity <= 0 || s.hidden >= hull) return null;
  const m = Maths.hypot(target.x - from.ship.x, target.y - from.ship.y), guess = id === world.patrol?.id && from === world.ships[0] ? world.patrol.watch?.sight?.guess : undefined;
  return guess !== undefined ? byGuess(m * guess) : byEye(m / NAUTICAL_MILE);
}

/** A range by guess in the dark (nm): to the half mile over a mile and a quarter, to the cable under it. */
export const byGuess = (m: number): number => (m >= 1.25 * NAUTICAL_MILE ? Math.round((2 * m) / NAUTICAL_MILE) / 2 : Math.max(1, Math.round(m / CABLE)) / 10);

/** How high an observer at this post on this ship has his eye (m). */
export function eyeOf(from: Vessel, post: Post): number {
  const h = heightsOf(from.cls);
  return post === "deck" ? h.eye : h.masthead;
}

/**
 * What an observer at `post` on `from` makes of `target`; with `dark` false, as he would by day. A thing seen only
 * by its light is in sight (its `clarity` is its light's), but its `air` is the dark's, so nothing of it is made
 * out by the light alone.
 */
export function seeing(world: World, from: Vessel, post: Post, target: Target, dark = true): Seeing {
  return seeingFrom(world, { x: from.ship.x, y: from.ship.y, eye: eyeOf(from, post) }, target, dark);
}

/** What an eye at (`x`, `y`), `eye` metres above the water, makes of `target`: a ship's post, or a battery's lookout ashore. */
export function seeingFrom(world: World, at: { x: number; y: number; eye: number }, target: Target, dark = true): Seeing {
  const d = Maths.hypot(target.x - at.x, target.y - at.y);
  const v = veils(world, at, target, dark);
  const air = Math.min(veilClarity(Math.max(v.air, v.dark)), target.height < SMALL ? sizeClarity(d) : 1);
  const horizon = hiddenHeight(d, at.eye);
  const hidden = Math.min(target.height, horizon);
  // The land between shuts in the thing and its light alike (a level with close sight).
  if (world.closeSight && landShuts(world, at, target)) return { clarity: 0, air, hidden: target.height, light: 0, hull: 0 };
  const above = target.height > 0 ? Math.min(1, (target.height - hidden) / (target.height * PLAIN_ABOVE)) : 0;
  const lit = target.light && v.dark > 0 ? lightClarity(world, at, { x: target.x, y: target.y, ...target.light }) : 0;
  return { clarity: Math.max(0, Math.min(air, above), lit), air, hidden, light: lit, hull: Math.max(0, Math.min(air, above)) };
}

/**
 * How clearly a light is seen from an eye at (`x`, `y`), `eye` metres up (0 to 1): not at all by day or in
 * twilight, beyond its range, below the horizon, or veiled by fog; otherwise the thicker of the air's veil and
 * its range's (night-and-boats.md, model 3). The watch on a ship and the party ashore read it alike.
 */
export function lightClarity(world: World, at: { x: number; y: number; eye: number }, light: { x: number; y: number; range: number; height: number }): number {
  if (!lightsShow(lightNow(world))) return 0;
  const d = Maths.hypot(light.x - at.x, light.y - at.y);
  if (hiddenHeight(d, at.eye) >= light.height) return 0;
  if (world.closeSight && landShuts(world, at, light)) return 0;
  const air = veil(world.visibility, world.t, at.x, at.y, light.x, light.y);
  return veilClarity(Math.max(air, (LOST * d) / light.range));
}

/** How clearly an observer at `post` on `from` sees `target`, from 0 to 1. */
export function clarity(world: World, from: Vessel, post: Post, target: Target): number {
  return seeing(world, from, post, target).clarity;
}

/** Whether anyone aboard `from` sees `target`: her deck or her masthead. */
export function shipSees(world: World, from: Vessel, target: Target): boolean {
  return POSTS.some((p) => clarity(world, from, p, target) > 0);
}

/**
 * The veil between `from` and `target` now: the air's and the fog's (weather/visibility.ts), or the dark's, whichever
 * is the thicker. By day the dark's is nothing and the veil is the air's alone.
 */
function veilTo(world: World, from: Vessel, target: Target, dark = true): number {
  const v = veils(world, from.ship, target, dark);
  return Math.max(v.air, v.dark);
}

/** The air's and the fog's veil between `from` and `target`, and the dark's (0 by day, or with `dark` false). */
function veils(world: World, from: { x: number; y: number; eye?: number }, target: Target, dark: boolean): { air: number; dark: number } {
  const air = veil(world.visibility, world.t, from.x, from.y, target.x, target.y);
  if (!dark) return { air, dark: 0 };
  const range = nightRange(lightNow(world));
  if (range === Infinity) return { air, dark: 0 };
  const d = Maths.hypot(target.x - from.x, target.y - from.y);
  if (world.closeSight) return { air, dark: (LOST * d) / (range * nightShare(world, { x: from.x, y: from.y, eye: from.eye ?? 0 }, target)) };
  return { air, dark: (LOST * d) / (target.height < SMALL ? range * SMALL_AT_NIGHT : range) };
}

/** The moment it is in the world (Unix ms by Greenwich): its epoch, or the default day's, and its game time. */
export function momentOf(world: World): number {
  return (world.epoch ?? DEFAULT_EPOCH) + world.t * 1000;
}

/** The light of the sky over each world (lux), kept for the moment and the place it was last asked for. */
const LIGHT = new WeakMap<World, { ms: number; lat: number; lon: number; lux: number }>();

/** The light of the sky over the world now (lux), at its origin: the miles of a level make no difference to it. */
export function lightNow(world: World): number {
  const ms = momentOf(world);
  const { lat, lon } = world.origin;
  const kept = LIGHT.get(world);
  if (kept && kept.ms === ms && kept.lat === lat && kept.lon === lon) return kept.lux;
  const lux = luxAt(world.origin, ms, world.overcast);
  LIGHT.set(world, { ms, lat, lon, lux });
  return lux;
}

/**
 * How far off `target` would have to be in the usual weather (4 miles' visibility) to be veiled as
 * much as it is now (m), and never less than how far off it is. Rules measured in clear weather
 * (how far a flag is read, `signals.ts`) read this in place of the distance, so fog cuts them short
 * and the usual weather leaves them as they were.
 */
export function clearEquivalent(world: World, from: Vessel, target: Target, dark = true): number {
  const d = Maths.hypot(target.x - from.ship.x, target.y - from.ship.y);
  return Math.max(d, (veilTo(world, from, target, dark) * USUAL_VISIBILITY) / LOST);
}

/** A small thing fades as it nears the furthest it can be made out. */
function sizeClarity(d: number): number {
  return d >= SMALL_SIGHT ? 0 : 1 - d / SMALL_SIGHT;
}
