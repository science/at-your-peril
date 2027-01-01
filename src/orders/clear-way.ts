/**
 * Steering round a vessel in the way (tickets.md, T23): intercepting the Deux Frères, the master ran down
 * the struck Marie-Jeanne a cable ahead; sent to a prize on the ship's far quarter, the jolly boat ran
 * across her own ship's bows and was struck. Whoever has the helm, making for a point, looks along the way
 * for a vessel his people can see that the track would touch, and passes her clear.
 *
 * (The opposing captain's `clearHeading` in `routines.ts` keeps clear of buoys and the hoy, which lie
 * still; this is for vessels, which move, and is reckoned by where she will be when he passes.)
 */
import * as Maths from "../core/maths.ts";
import { bearingTo, closestApproach, rangeTo, type Pt } from "../core/relative.ts";
import { CABLE } from "../core/units.ts";
import { sightOf } from "./sight.ts";
import type { Vessel, World } from "./world.ts";

/** He passes a vessel lying in his way this far clear of her hull (m), looking this far ahead on his way (s). */
export const PASS_CLEAR = 40, LOOK_AHEAD = 240;

/**
 * A vessel making more than this over the ground (m/s, about a knot) is passed astern, never raced for her bow
 * (T39: the cutter chased a point beside her own ship, which kept pace with her, for four minutes). Ahead of her
 * he crosses only this far ahead of her (m): a cable.
 */
export const MAKING_WAY = 0.5, CROSS_AHEAD = CABLE;

/**
 * Two boats of ours under oars pass with a few oars' lengths between them (m), and neither bears away round the other's stern: put off together from one side of the ship, each used to turn right round to
 * give the other forty metres, and came back against the ship's side. Keeping company, at less than so much from one to the other (m/s), they look out for nothing. ESTIMATES.
 */
const OARS_CLEAR = 8, IN_COMPANY = 0.4;
const pulled = (v: Vessel): boolean => v.officer?.kind === "boat" && v.officer.oars === true;

/**
 * Where the side he is passing a vessel on is kept, from one step to the next: 1 starboard of his track, -1
 * larboard; for a vessel making way, her own starboard or larboard, the side of her he passes astern by (`astern`).
 */
export interface Clearing { clearing?: { vessel: string; side: 1 | -1; astern?: true } }

/**
 * Steering for `aim` at her present speed (a knot and a half at least), the vessel nearest in time that his
 * people can see (not `skip`) whose hull his track would pass within `PASS_CLEAR` of, short of `aim`: the point
 * that far abeam of where she will be, on the side his track already passes her, kept until she is past.
 * Null if the way is clear.
 */
export function roundVessels(world: World, v: Vessel, aim: Pt, skip: (string | undefined)[], memo: Clearing): Pt | null {
  const s = v.ship, speed = Math.max(Math.abs(s.u), 1.5);
  const far = rangeTo(s, aim), b = (bearingTo(s, aim) * Math.PI) / 180;
  const me = { x: s.x, y: s.y, east: speed * Maths.sin(b), north: speed * Maths.cos(b) };
  let best: { id: string; o: Vessel; t: number; now: Pt; heading: number; at: Pt; miss: Pt; need: number; ahead: Pt | null } | null = null;
  for (const o of world.ships) {
    if (o === v || skip.includes(o.id)) continue;
    const seen = sightOf(world, v, o);
    if (!seen || seen.lost !== undefined) continue;
    const cpa = closestApproach(me, { x: seen.x, y: seen.y, east: seen.east, north: seen.north });
    const oars = pulled(v) && pulled(o);
    if (oars && Maths.hypot(me.east - seen.east, me.north - seen.north) < IN_COMPANY) continue;
    const need = o.cls.hull.lwl / 2 + v.cls.hull.beam / 2 + (oars ? OARS_CLEAR : PASS_CLEAR);
    if (cpa.t <= 0 || cpa.t > LOOK_AHEAD || cpa.t * speed > far) continue;
    const at = { x: seen.x + seen.east * cpa.t, y: seen.y + seen.north * cpa.t };
    const miss = { x: me.x + me.east * cpa.t - at.x, y: me.y + me.north * cpa.t - at.y };
    // Her way, a unit vector, if she is making way: then crossing ahead of her wants a cable.
    const way = Maths.hypot(seen.east, seen.north);
    const ahead = way > MAKING_WAY && !oars && !joining(o, v) ? { x: seen.east / way, y: seen.north / way } : null;
    const clear = ahead && miss.x * ahead.x + miss.y * ahead.y > 0 ? Math.max(need, CROSS_AHEAD) : need;
    if (cpa.distance >= clear) continue;
    if (best && best.t <= cpa.t) continue;
    best = { id: o.id, o, t: cpa.t, now: { x: seen.x, y: seen.y }, heading: seen.heading, at, miss, need, ahead };
  }
  if (!best) { delete memo.clearing; return null; }
  if (best.ahead) return astern(v, best.o, best.now, best.heading, best.ahead, memo);
  // Starboard of his track is (cos b, -sin b) in east and north; the side he passes her on, kept once chosen.
  const right = { x: Maths.cos(b), y: -Maths.sin(b) };
  let side = memo.clearing?.vessel === best.id && !memo.clearing.astern ? memo.clearing.side : null;
  side ??= best.miss.x * right.x + best.miss.y * right.y >= 0 ? 1 : -1;
  memo.clearing = { vessel: best.id, side };
  return { x: best.at.x + right.x * side * best.need, y: best.at.y + right.y * side * best.need };
}

/**
 * A vessel working to a station on us (T80: the merchants that took the sloop for a friend came to take their place
 * astern of her): she means to pass under our stern herself, so passing astern of her chases her round in a circle.
 * He passes her as he would one lying still, abeam of where she will be, and she takes her place behind him.
 */
function joining(o: Vessel, v: Vessel): boolean {
  return o.crew.station?.vessel === v.id;
}

/**
 * Passing astern of a vessel making way (T39), in her own frame, on the side of her he is on (kept once chosen):
 * forward of her quarter and inside the passing distance, he bears away out and aft of where he is, so that she
 * draws ahead of him; out on her beam, he runs down outside her to her quarter, `PASS_CLEAR` abaft her stern, from
 * where his way to his mark crosses her wake; abaft that, he keeps outside her on a track parallel to hers. He never
 * steers for a point beside her that keeps pace with her, nor converges with her on a parallel course.
 *
 * The side is her hull's, by her `heading`, not her track's (T47: the sloop, drifting as she gathered way, made good
 * a track some 30 degrees off her head, and the cutter on her starboard bow was sent round to larboard, across her stem).
 */
function astern(v: Vessel, o: Vessel, her: Pt, heading: number, f: Pt, memo: Clearing): Pt {
  const r = { x: f.y, y: -f.x }; // her starboard, by her track
  const dx = v.ship.x - her.x, dy = v.ship.y - her.y;
  const along = dx * f.x + dy * f.y, lat = dx * r.x + dy * r.y;
  const h = (heading * Math.PI) / 180;
  // A side kept from before she made way was his track's, not hers (T47), and is chosen again.
  let side = memo.clearing?.vessel === o.id && memo.clearing.astern ? memo.clearing.side : null;
  side ??= dx * Maths.cos(h) - dy * Maths.sin(h) >= 0 ? 1 : -1;
  memo.clearing = { vessel: o.id, side, astern: true };
  const abeam = o.cls.hull.beam / 2 + v.cls.hull.beam / 2 + PASS_CLEAR, stern = -(o.cls.hull.lwl / 2 + PASS_CLEAR);
  const outside = lat * side >= abeam;
  const to = along > stern
    ? outside ? { along: stern, lat: side * abeam } : { along: along - abeam, lat: side * abeam }
    : { along: along + abeam, lat: side * abeam };
  return { x: her.x + f.x * to.along + r.x * to.lat, y: her.y + f.y * to.along + r.y * to.lat };
}
