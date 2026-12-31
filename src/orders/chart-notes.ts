/**
 * The captain's chart learns from his own casts (T103, the user, 2026-12-18): "The old chart gets updated from casts
 * that the ship makes if the ship's location is known (during the day, near a coast, a ship's position is effectively
 * perfect - at night, nonexistent)."
 *
 * Each cast of the lead, hand or deep-sea, is written onto the chart where the master reckons she was, while the land is
 * in sight and his doubt of her place is under NOTE_DOUBT. Out of sight of the land his doubt may be small and his
 * reckoning still wrong, for a stream he cannot see sets her (T100's lee shore in thick weather): a cast written there
 * would agree with the next cast and hide the set from him. By day near the coast, a fix by cross bearings every glass keeps it so for a good
 * part of each half hour; at night, with no marks to take, it grows past it within the hour, and a line of soundings
 * allows three cables at the least, so nothing found by the lead in the dark is written. The depth is reduced to low
 * water by the tide, as a surveyor reduced his soundings, and kept in the coast's own plane, so the note stays where it
 * was written when the reckoning is later put right. The lookups (`chartSays`, `chartBottoms` in coast/coast.ts) read
 * the nearest note before the old survey.
 */
import * as Maths from "../core/maths.ts";
import { CABLE } from "../core/units.ts";
import { coastPoint, tideHeight, type ChartNote } from "../coast/coast.ts";
import { FATHOM } from "../ship/ground-tackle.ts";
import { doubtOf } from "./dead-reckoning.ts";
import { landInSight } from "./land-watch.ts";
import type { Cast } from "./lead.ts";
import type { World } from "./world.ts";

export { NOTE_RADIUS } from "../coast/coast.ts";

/** Under this doubt of her place (m) a cast is written on the chart: two cables, an ESTIMATE (T103, "a cable or two"). */
export const NOTE_DOUBT = 2 * CABLE;
/** A note already within this of a cast (m), the cast is not written again: half the note's own reach, an ESTIMATE. */
export const NOTE_APART = 50;

/**
 * Write a cast of our own ship's onto the captain's chart, if the land is in sight and the master is sure enough of where
 * he reckoned it taken.
 * `lineFathoms` is the line's length, the least water a cast of no bottom stands for.
 */
export function noteCast(world: World, cast: Cast, lineFathoms: number): void {
  const at = cast.reckoned;
  if (!world.coast || !at || doubtOf(world) >= NOTE_DOUBT || !landInSight(world)) return;
  const p = coastPoint(world, at), notes = (world.chartNotes ??= []);
  if (notes.some((n) => Maths.hypot(n.x - p.x, n.y - p.y) < NOTE_APART)) return;
  const tide = tideHeight(world, cast.t, at);
  const note: ChartNote = cast.fathoms === null
    ? { t: cast.t, x: Math.round(p.x), y: Math.round(p.y), depth: cm(lineFathoms * FATHOM - tide), deeper: true }
    : { t: cast.t, x: Math.round(p.x), y: Math.round(p.y), depth: cm(cast.fathoms * FATHOM - tide), ...(cast.bottom ? { bottom: cast.bottom } : {}) };
  notes.push(note);
  cast.noted = true;
}

const cm = (m: number) => Math.round(m * 100) / 100;
