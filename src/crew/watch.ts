/**
 * The watch on vessels (docs/design/the-watch-on-vessels.md, V1): a reckoning of every vessel in
 * sight, kept up all the time, whether or not an order needs it.
 *
 * The lookouts at the crosstrees see a vessel and hail her; from then on the deck takes her
 * bearing and her range every few seconds (`estimate.ts`) and keeps a figure for her course and
 * speed. The master is given the figure when the captain's order needs it: he does not begin
 * looking when the captain speaks. Keeping station and steering her course hold no estimate of
 * their own; they read this one.
 *
 * The world says which vessels are in sight and where they are (`World`, each time a sighting is
 * due). A vessel an order is about is watched besides, from the order's own knowledge of her, so
 * the crew can be stepped without a world. No chance is drawn.
 */
import * as Maths from "../core/maths.ts";
import type { Pt } from "../core/relative.ts";
import { createEstimate, observe, SIGHT_EVERY, type VesselEstimate } from "./estimate.ts";

/** A vessel in sight, as she is at this moment. */
export interface Sighted { id: string; x: number; y: number }

/** His reckoning of one vessel. */
export interface Reckoning {
  vessel: string;
  est: VesselEstimate;
  /** Her track over the ground, as he has put her (for a station astern on it), on the watch's clock. */
  track: { x: number; y: number; t: number }[];
  /** The figure the master last gave the captain for her, and when (the watch's clock). */
  said: { t: number; speedKn: number; course: number } | null;
  /** Where she was put at the last sighting, and when: a leap no vessel could make begins the reckoning again. */
  at?: { x: number; y: number; t: number };
}

export interface Watch {
  /** The watch's clock (s). Every sighting and every track point is on it. */
  t: number;
  /** When sightings were last taken. */
  sightedAt: number;
  /** The vessels in sight, as the world last gave them: fresh whenever a sighting is due. */
  inSight: readonly Sighted[];
  on: Record<string, Reckoning>;
}

const TRACK_EVERY = 10; // s between points of her track
const TRACK_MOST = 400;
/** No vessel goes so fast (m/s): she was carried on in fog where he thought she was, and is seen again elsewhere (T218: "the cutter 102 knots, sir"). */
const LEAP = 15;

export function createWatch(): Watch {
  return { t: 0, sightedAt: -Infinity, inSight: [], on: {} };
}

/** Whether sightings will be taken in the step of `dt` now beginning: the world then says afresh what is in sight. */
export function sightingDue(watch: Watch, dt: number): boolean {
  return watch.t + dt - watch.sightedAt >= SIGHT_EVERY - 1e-9;
}

/** His reckoning of a vessel, begun now if he had none. */
export function reckoningOf(watch: Watch, vessel: string): Reckoning {
  return (watch.on[vessel] ??= { vessel, est: createEstimate(), track: [], said: null });
}

/** A vessel is lost to sight, made fast alongside or hoisted in: her reckoning is done with. */
export function dropReckoning(watch: Watch, vessel: string): void {
  delete watch.on[vessel];
}

/**
 * One step of the watch: when a sighting is due, one of every vessel in sight and of every vessel
 * `also` (those an order is about), from `us`; and each reckoning's track of her kept up.
 */
export function stepWatch(watch: Watch, us: Pt, dt: number, also: readonly (Sighted | null | undefined)[] = []): void {
  watch.t += dt;
  if (watch.t - watch.sightedAt < SIGHT_EVERY - 1e-9) return;
  watch.sightedAt = watch.t;
  const seen = new Set<string>();
  const sight = (her: Sighted) => {
    if (seen.has(her.id)) return;
    seen.add(her.id);
    const r = reckoningOf(watch, her.id);
    if (r.at && Maths.hypot(her.x - r.at.x, her.y - r.at.y) > LEAP * Math.max(SIGHT_EVERY, watch.t - r.at.t)) { r.est = createEstimate(); r.track = []; }
    r.at = { x: her.x, y: her.y, t: watch.t };
    observe(r.est, watch.t, us, her);
    if (r.est.ready && watch.t - (r.track[r.track.length - 1]?.t ?? -Infinity) >= TRACK_EVERY - 1e-9) {
      r.track.push({ ...reckonedPlace(r, watch.t), t: watch.t });
      if (r.track.length > TRACK_MOST) r.track.shift();
    }
  };
  for (const her of also) if (her) sight(her);
  for (const her of watch.inSight) sight(her);
}

/** Where he reckons she is at `t` on the watch's clock: his track of her carried on from the last sighting. Only with a figure. */
export function reckonedPlace(r: Reckoning, t: number): { x: number; y: number } {
  const est = r.est, last = est.sightings[est.sightings.length - 1]!;
  return { x: est.x! + est.east! * (t - last.t), y: est.y! + est.north! * (t - last.t) };
}
