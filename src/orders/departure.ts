/**
 * Taking a departure (night-and-boats.md, "The user's decisions on the landing", E2; item 5 of the chart's work):
 * the captain gives the master a point he knows, and the master's reckoning runs on from it. Three ways, as in the
 * period: a place's bearing and distance from her ("the cove bears south, two miles"), two places' bearings crossed
 * ("the west point bears southwest, the east point southeast"), or her latitude and longitude, read off the chart
 * ("our position is 48 41.5 N 2 28.3 W"). The master says how far it moves her from where he had her.
 *
 * The bearings are the captain's: true, as he gives them; what he gives is taken as he gives it, right or wrong.
 */
import { NAUTICAL_MILE } from "../core/units.ts";
import { compassWords, norm180 } from "../core/angles.ts";
import { fromLatLon } from "../core/geo.ts";
import { beginReckoning, doubtOf, FIX_DOUBT, knownPoint, reckonedOf } from "./dead-reckoning.ts";
import { withinWords } from "../core/words.ts";
import { orderedPlace } from "./level-orders.ts";
import { chartToTrue, pencilFix } from "./chart.ts";
import { marksSeen } from "./channel-sight.ts";
import type { World } from "./world.ts";

import type { DepartureBy } from "./directive.ts";

type Pt = { x: number; y: number };

/** Two bearing lines crossing finer than this (deg), or nearer square than 180 less it, give no fix. */
const FINEST_CROSS = 30;

/** Where a bearing of a place puts her: back along the bearing from the place, `m` metres. */
const back = (p: Pt, bearing: number, m: number): Pt => {
  const b = (bearing * Math.PI) / 180;
  return { x: p.x - m * Math.sin(b), y: p.y - m * Math.cos(b) };
};

/** Where two bearing lines, drawn back from their places, meet; null if they cross too fine or behind. */
export function crossBearings(p: Pt, bp: number, q: Pt, bq: number): Pt | null {
  const angle = Math.abs(norm180(bp - bq));
  if (angle < FINEST_CROSS || angle > 180 - FINEST_CROSS) return null;
  // She lies at p - s·u = q - t·v, with u and v the bearings' unit vectors; s and t must be positive.
  const u = { x: Math.sin((bp * Math.PI) / 180), y: Math.cos((bp * Math.PI) / 180) };
  const v = { x: Math.sin((bq * Math.PI) / 180), y: Math.cos((bq * Math.PI) / 180) };
  const det = -u.x * v.y + u.y * v.x;
  const dx = q.x - p.x, dy = q.y - p.y;
  const s = (dx * v.y - dy * v.x) / det, t = (u.y * dx - u.x * dy) / det;
  if (s <= 0 || t <= 0) return null;
  return { x: p.x - s * u.x, y: p.y - s * u.y };
}

/** A place the captain may name: one his orders name. */
function placeNamed(world: World, name: string): { name: string; x: number; y: number } | null {
  return orderedPlace(world, name);
}

/** No bearing is had of a mark on the land after dark (the user, 2026-12-29). */
export const tooDarkFor = (name: string): string => `It's too dark to take a bearing of ${name}, sir.`;
/** The first of these places that is one of the pilot's marks, with no light to have its bearing by: it is no bearing, whoever gives it. */
const inTheDark = (world: World, ...at: { name: string; x: number; y: number }[]) => (marksSeen(world) ? undefined : at.find((p) => world.channel?.marks.some((m) => m.x === p.x && m.y === p.y)));

/** The master's answer to "take a departure", and his reckoning set from it. */
export function takeDeparture(world: World, by: DepartureBy | null): string {
  if (!by) return "From what, sir? Give me the bearing and distance of a mark, or two bearings, or our latitude and longitude.";
  let at: Pt | null;
  let from: string;
  if (by.kind === "position") {
    // Read off the chart's printed lines, so plotted by them (Decided here 14).
    at = fromLatLon(world.origin, chartToTrue(world, { lat: by.lat, lon: by.lon }));
    from = "the position you give";
  } else if (by.kind === "bearing") {
    const p = placeNamed(world, by.place);
    if (!p) return `I don't have ${by.place} on the chart, sir.`;
    if (inTheDark(world, p)) return tooDarkFor(p.name);
    at = back(p, by.bearing, by.nm * NAUTICAL_MILE);
    from = `${p.name} ${compassWords(by.bearing)}`;
  } else {
    const p = placeNamed(world, by.a.place), q = placeNamed(world, by.b.place);
    if (!p) return `I don't have ${by.a.place} on the chart, sir.`;
    if (!q) return `I don't have ${by.b.place} on the chart, sir.`;
    const dark = inTheDark(world, p, q);
    if (dark) return tooDarkFor(dark.name);
    at = crossBearings(p, by.a.bearing, q, by.b.bearing);
    if (!at) return `Those bearings cross too fine to fix her by, sir. A mark more nearly abeam of the other would serve.`;
    from = `${p.name} and ${q.name}`;
  }
  return `Very good, sir: I take my departure from ${from}. ${setReckoning(world, at, departureDoubt(by))}`;
}

/** Two bearings of marks in sight, crossed (marks.ts): the reckoning set there. */
export const fixByMarks = (world: World, at: Pt): string => setReckoning(world, at, FIX_DOUBT);

/** His reckoning set to a place, pencilled, and what he says of the change. */
function setReckoning(world: World, at: Pt, doubt: number): string {
  beginReckoning(world);
  const r = world.reckoned!, was = reckonedOf(world);
  r.x = at.x;
  r.y = at.y;
  r.departure = { t: world.t, x: at.x, y: at.y };
  const moved = Math.hypot(at.x - was.x, at.y - was.y);
  const shift = moved < 185.2 ? "That agrees with my reckoning within a cable."
    : `That puts her ${distanceWords(moved)} ${compassWords((Math.atan2(at.x - was.x, at.y - was.y) * 180) / Math.PI)} of where I had her.`;
  knownPoint(world, doubt, { kind: "departure" });
  pencilFix(world, at, was); // after his doubt is the fix's own, which is the circle about it
  return `${shift} Within ${withinWords(doubtOf(world))}, by that.`;
}

/**
 * What the master allows at a departure the captain gives (m): a cable for a position off the chart or two bearings
 * crossed, and a tenth of the distance more for a bearing and a distance judged by eye.
 */
function departureDoubt(by: DepartureBy): number {
  return by.kind === "bearing" ? FIX_DOUBT + (by.nm * NAUTICAL_MILE) / 10 : FIX_DOUBT;
}

function distanceWords(m: number): string {
  const nm = m / NAUTICAL_MILE;
  if (nm < 1) { const c = Math.round(m / 185.2); return c === 1 ? "a cable" : `${c} cables`; }
  const h = Math.round(nm * 2) / 2;
  return h === 1 ? "a mile" : `${h} miles`;
}
