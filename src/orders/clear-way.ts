/**
 * Steering round a vessel in the way (tickets.md, T23): intercepting the Deux Frères, the master ran down
 * the struck Marie-Jeanne a cable ahead; sent to a prize on the ship's far quarter, the jolly boat ran
 * across her own ship's bows and was struck. Whoever has the helm, making for a point, looks along the way
 * for a vessel his people can see that the track would touch, and passes her clear.
 *
 * (The opposing captain's `clearHeading` in `routines.ts` keeps clear of buoys and the hoy, which lie
 * still; this is for vessels, which move, and is reckoned by where she will be when he passes.)
 */
import { bearingTo, closestApproach, rangeTo, type Pt } from "../core/relative.ts";
import { sightOf } from "./sight.ts";
import type { Vessel, World } from "./world.ts";

/** He passes a vessel lying in his way this far clear of her hull (m), looking this far ahead on his way (s). */
export const PASS_CLEAR = 40, LOOK_AHEAD = 240;

/** Where the side he is passing a vessel on is kept, from one step to the next: 1 starboard of his track, -1 larboard. */
export interface Clearing { clearing?: { vessel: string; side: 1 | -1 } }

/**
 * Steering for `aim` at her present speed (a knot and a half at least), the vessel nearest in time that his
 * people can see (not `skip`) whose hull his track would pass within `PASS_CLEAR` of, short of `aim`: the point
 * that far abeam of where she will be, on the side his track already passes her, kept until she is past.
 * Null if the way is clear.
 */
export function roundVessels(world: World, v: Vessel, aim: Pt, skip: (string | undefined)[], memo: Clearing): Pt | null {
  const s = v.ship, speed = Math.max(Math.abs(s.u), 1.5);
  const far = rangeTo(s, aim), b = (bearingTo(s, aim) * Math.PI) / 180;
  const me = { x: s.x, y: s.y, east: speed * Math.sin(b), north: speed * Math.cos(b) };
  let best: { id: string; t: number; at: Pt; miss: Pt; need: number } | null = null;
  for (const o of world.ships) {
    if (o === v || skip.includes(o.id)) continue;
    const seen = sightOf(world, v, o);
    if (!seen || seen.lost !== undefined) continue;
    const cpa = closestApproach(me, { x: seen.x, y: seen.y, east: seen.east, north: seen.north });
    const need = o.cls.hull.lwl / 2 + v.cls.hull.beam / 2 + PASS_CLEAR;
    if (cpa.t <= 0 || cpa.t > LOOK_AHEAD || cpa.t * speed > far || cpa.distance >= need) continue;
    if (best && best.t <= cpa.t) continue;
    const at = { x: seen.x + seen.east * cpa.t, y: seen.y + seen.north * cpa.t };
    best = { id: o.id, t: cpa.t, at, miss: { x: me.x + me.east * cpa.t - at.x, y: me.y + me.north * cpa.t - at.y }, need };
  }
  if (!best) { delete memo.clearing; return null; }
  // Starboard of his track is (cos b, -sin b) in east and north; the side he passes her on, kept once chosen.
  const right = { x: Math.cos(b), y: -Math.sin(b) };
  let side = memo.clearing?.vessel === best.id ? memo.clearing.side : null;
  side ??= best.miss.x * right.x + best.miss.y * right.y >= 0 ? 1 : -1;
  memo.clearing = { vessel: best.id, side };
  return { x: best.at.x + right.x * side * best.need, y: best.at.y + right.y * side * best.need };
}
