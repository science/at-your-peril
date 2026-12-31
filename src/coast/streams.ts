/**
 * The tide's streams over a coast (docs/design/the-coast.md, model 2; CS4).
 *
 * A bay like Saint-Brieuc's fills and empties as one: the stream runs in while the tide rises and out
 * while it falls, fastest at half tide and slack near high and low water. So each zone's stream here is
 * its rate at mean springs times the tide's rate of rise at the moment (with the zone's own lag), as a
 * share of the rate of rise at mean springs. Springs run harder and neaps softer of themselves.
 *
 * Zones are hand-written from published figures (data/coast/streams.json): each has a place, a reach,
 * the direction the flood runs toward, its rate at mean springs, its lag, and how far it turns (a share of
 * its rate across the flood's line, a quarter tide out of step, making the stream rotary). Within a zone's
 * reach its stream is blended with its neighbours'; beyond every zone the open bay's holds. In shoal water
 * the stream slackens, and on dry ground there is none.
 */
import * as Maths from "../core/maths.ts";
import type { Current } from "../sea/effects.ts";
import { type Coastal, coastPoint, depthAt, tideHeight } from "./coast.ts";
import { coefficient, harmonicHeight, type TideConstants } from "./tide.ts";

export interface StreamZone {
  name: string;
  /**
   * Its centre in the coast's plane (m) and how far it reaches (m); none, the open bay's stream, everywhere. With `y`
   * and no `x`, a belt lying east and west along a straight shore, reaching so far to either side of its line.
   */
  x?: number;
  y?: number;
  reach?: number;
  /**
   * Sheltered water (a cove between two points): to this far from its centre (m) the zone's stream holds alone, whatever
   * runs past outside, giving way to it from there to its reach. None, a zone blended with its neighbours.
   */
  core?: number;
  /** The direction the flood runs toward (degrees true); the ebb runs the other way. */
  flood: number;
  /** Its greatest rate at mean springs (knots). */
  springsKn: number;
  /** Minutes after the bay's fastest rise that its flood is strongest. */
  lagMinutes: number;
  /** How far it turns: the share of its rate across the flood's line at slack water (0, rectilinear). */
  turn: number;
  /** Where the figure comes from, or "estimate" and how. */
  source: string;
}

interface Pt { x: number; y: number }

/** What streamAt reads of the world: the coast lookups' needs and the world's own current. */
export type Streamed = Coastal & { current: Current };

const KNOT = 1852 / 3600;
const RAD = Math.PI / 180;
/** Below this depth (m) the stream slackens in proportion; on dry ground it stops. An estimate. */
const SLACK_DEPTH = 5;
/** Seconds either side of a moment over which the tide's rate of rise is taken. */
const HALF = 60;

/** How far a point lies from a zone's centre, or from its belt's line (m); null, the open bay's, which has no place. */
function awayFrom(zone: StreamZone, p: Pt): number | null {
  return zone.y === undefined || !zone.reach ? null : zone.x === undefined ? Math.abs(p.y - zone.y) : Maths.hypot(p.x - zone.x, p.y - zone.y);
}

const springsRises = new WeakMap<TideConstants, number>();

/**
 * The tide's greatest rate of rise in a mean spring tide (m/s), coefficient 95: each day of a month's
 * greatest rise over its coefficient, the median of them, times 95. Kept by the constants.
 */
function springsRise(k: TideConstants): number {
  const kept = springsRises.get(k);
  if (kept !== undefined) return kept;
  const start = Date.UTC(2000, 0, 1), step = 600_000, ratios: number[] = [];
  for (let d = 0; d < 30; d++) {
    let most = 0;
    for (let ms = start + d * 86_400_000; ms < start + (d + 1) * 86_400_000; ms += step) {
      most = Math.max(most, (harmonicHeight(k, ms + step / 2) - harmonicHeight(k, ms - step / 2)) / (step / 1000));
    }
    const c = coefficient(k, start + d * 86_400_000 + 43_200_000);
    if (c > 0) ratios.push(most / c);
  }
  ratios.sort((a, b) => a - b);
  const rise = 95 * (ratios[ratios.length >> 1] ?? 0);
  springsRises.set(k, rise);
  return rise;
}

/** How hard the tide is making (+) or falling (-) at a moment by the tables, as a share of its greatest rate in a mean spring tide; 0 with no tide. */
export function tideRun(world: Streamed, pt: Pt, t: number = world.t): number {
  const tide = world.coast?.tide, most = springsRiseOf(world);
  return tide && most > 0 ? (tideHeight(world, t + HALF, pt) - tideHeight(world, t - HALF, pt)) / (2 * HALF) / most : 0; // a tide with no terms neither rises nor runs
}

/** The greatest rate of rise in a mean spring tide on this coast (m/s), by the tables: 0 with no tide. */
export const springsRiseOf = (world: Streamed): number => (world.coast?.tide ? springsRise(world.coast.tide.constants) : 0);

/** The tide's stream at a world position and game time (s), a Current in m/s: the world's own current where there is no coast. */
export function streamAt(world: Streamed, pt: Pt, t: number = world.t): Current {
  const coast = world.coast, zones = coast?.streams, tide = coast?.tide;
  if (!coast || !zones?.length || !tide) return world.current;
  const depth = depthAt(world, pt, t);
  if (depth <= 0) return { east: 0, north: 0 };
  const shoal = Math.min(1, depth / SLACK_DEPTH);
  const unit = springsRise(tide.constants);
  if (!(unit > 0)) return { east: 0, north: 0 }; // a tide that never moves
  const range = (tide.constants.terms.M2?.H ?? 0) + (tide.constants.terms.S2?.H ?? 0);
  // The point in the coast's own plane, where the zones are placed.
  const p = coastPoint(world, pt);
  let weights = 0, east = 0, north = 0;
  let local: { zone: StreamZone; w: number }[] = [];
  let open: StreamZone | undefined, shelter: { zone: StreamZone; w: number } | undefined;
  for (const zone of zones) {
    const d = awayFrom(zone, p);
    if (d === null) { open ??= zone; continue; }
    if (d >= zone.reach!) continue;
    if (zone.core !== undefined) { shelter = { zone, w: (1 - Math.max(0, d - zone.core) / (zone.reach! - zone.core)) ** 2 }; continue; }
    const w = (1 - d / zone.reach!) ** 2;
    local.push({ zone, w }); weights += w;
  }
  if (open && weights < 1) { local.push({ zone: open, w: 1 - weights }); weights = 1; }
  // Sheltered water has its share first, and what runs past outside the rest.
  if (shelter) {
    const outside = weights > 0 ? (1 - shelter.w) / weights : 0;
    local = [...local.map((l) => ({ zone: l.zone, w: l.w * outside })), shelter];
    weights = 1;
  }
  for (const { zone, w } of local) {
    const at = t - zone.lagMinutes * 60;
    const rise = (tideHeight(world, at + HALF, pt) - tideHeight(world, at - HALF, pt)) / (2 * HALF);
    const along = zone.springsKn * KNOT * (rise / unit);
    const across = zone.turn * zone.springsKn * KNOT * ((tideHeight(world, at, pt) - tide.z0) / (tide.ratio * range));
    const f = zone.flood * RAD, r = (zone.flood + 90) * RAD;
    east += (w / weights) * (along * Maths.sin(f) + across * Maths.sin(r));
    north += (w / weights) * (along * Maths.cos(f) + across * Maths.cos(r));
  }
  return { east: shoal * east + world.current.east, north: shoal * north + world.current.north };
}

/**
 * The stream as the master has it from the sailing directions (J7 4): in the zone he reckons her in (the nearest whose
 * reach holds the point, else the open bay's), the flood's direction to the point and its spring rate to the half knot,
 * scaled by the tide's rate of rise from his tables. He does not know a zone's lag, how far it turns, nor how it
 * slackens in shoal water, nor any current of the open sea: that is his error. Nothing on a coast without streams, nor on
 * one whose streams no directions give (`streamsUncharted`).
 */
export function streamByDirections(world: Streamed, pt: Pt, t: number = world.t): Current {
  const coast = world.coast, zones = coast?.streams, tide = coast?.tide;
  if (!coast || !zones?.length || !tide || coast.streamsUncharted) return { east: 0, north: 0 };
  const p = coastPoint(world, pt);
  let zone: StreamZone | undefined, best = Infinity;
  for (const z of zones) {
    const d = awayFrom(z, p);
    if (d !== null && d < z.reach! && d < best) { zone = z; best = d; }
  }
  zone ??= zones.find((z) => awayFrom(z, p) === null);
  if (!zone) return { east: 0, north: 0 };
  const flood = Math.round(zone.flood / 11.25) * 11.25 * RAD, kn = Math.round(zone.springsKn * 2) / 2;
  const along = kn * KNOT * tideRun(world, pt, t);
  return { east: along * Maths.sin(flood), north: along * Maths.cos(flood) };
}
