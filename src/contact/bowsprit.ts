/**
 * The bowsprit as a body of its own (docs/design/boarding-while-fighting.md, B3). It stands out over the stem from the
 * height of the rail and rises, as `ship/shape.ts` draws it, the jib-boom beyond it. So when ships meet:
 *
 * - it **passes over** a deck whose rail is lower than it is, and men may cross by it;
 * - the part of it lower than the other's rail **butts** against her side (a brig's against a frigate);
 * - over her deck it **brings up** in the shrouds of a mast that stands. They are taken as a block across her, from the mast
 *   aft as far as the shrouds are spread, as wide as they are at the height the spar has there: nothing passes them.
 *
 * `liesOver` says where one ship's bowsprit lies over another's deck, from their poses alone: nothing is kept, so it is
 * true of any two ships at any moment. World-level readings are in `orders/solids.ts`.
 *
 * What is left out: stays, yards and boats in its way, another's bowsprit, the heel and pitch of either ship.
 */
import { segmentCrossing, pointInPolygon } from "../core/shapes.ts";
import { norm180 } from "../core/angles.ts";
import { bodyToWorld, hullOutline, worldToBody, type BodyPt, type Pose } from "../ship/outline.ts";
import { shapeOf } from "../ship/shape.ts";
import type { MastId, ShipClass } from "../ship/types.ts";
import type { Bodies, Shape } from "./hulls.ts";

/** A ship where she lies, and the spars she has lost by their sections (`ShipState.sectionsLost`). */
export interface Lying extends Pose { cls: ShipClass; lost: Readonly<Record<string, boolean>> }

export type DeckPlace = "forecastle" | "waist" | "quarterdeck";

/** Half the spar's thickness as a body (m): the bowsprit with its gear about it (ESTIMATE). */
const HALF_THICK = 0.3;
/** How far the shrouds are spread abaft their mast, as a share of her length, and how far the channels stand out from her side (m): ESTIMATES (a brig's five or six pairs at two feet and a half; a frigate's eight). */
export const SHROUDS = { spread: 0.12, channel: 0.3 } as const;
/** The bowsprit's share of the two spars' length: Steel's jib-boom stands out beyond it by six tenths of its own 0.7 (ship/shape.ts). */
const BOWSPRIT_SHARE = 1 / 1.42;

export interface Spar {
  /** What stands outermost. */
  spar: "bowsprit" | "jib-boom";
  /** From the stem to its end, and where the bowsprit itself ends (m forward of midships). */
  from: number; end: number; bowspritEnd: number;
  /** Its height above the water at so far forward of midships (m). */
  heightAt(x: number): number;
}

/** What stands of her bowsprit; null in a vessel that has none, or has lost it. */
export function sparsOf(cls: ShipClass, lost: Readonly<Record<string, boolean>>): Spar | null {
  const b = shapeOf(cls).bowsprit;
  if (!b || lost.bowsprit) return null;
  const [x0, z0] = b.from, [x1, z1] = b.to, slope = (z1 - z0) / (x1 - x0);
  const boom = cls.sections.some((s) => s.id === "jibboom");
  const bowspritEnd = boom ? x0 + (x1 - x0) * BOWSPRIT_SHARE : x1, whole = boom && !lost.jibboom;
  return { spar: whole ? "jib-boom" : "bowsprit", from: cls.hull.lwl / 2, end: whole ? x1 : bowspritEnd, bowspritEnd, heightAt: (x) => z0 + (x - x0) * slope };
}

/** The part of her deck so far forward of midships (m): a flush deck has the same three, named by her masts (as `shape.ts` raises a frigate's). */
export function placeAlong(cls: ShipClass, x: number): DeckPlace {
  const masts = shapeOf(cls).masts, fore = masts.find((m) => m.id === "fore")?.x ?? cls.hull.lwl / 4, main = masts.find((m) => m.id === "main")?.x ?? 0;
  return x > fore - 3 ? "forecastle" : x < main + 2 ? "quarterdeck" : "waist";
}

/** A straight piece of spar as a body: from `a` to `b` (m forward of midships). */
const piece = (a: number, b: number): Shape => ({ body: [[b, HALF_THICK / 2], [a, HALF_THICK], [a, -HALF_THICK], [b, -HALF_THICK / 2]] });
const hullShapes = new WeakMap<ShipClass, Shape>();
/** Her hull's outline as a body. */
export function hullShape(cls: ShipClass): Shape {
  let s = hullShapes.get(cls);
  if (!s) hullShapes.set(cls, (s = { body: hullOutline(cls.hull.lwl, cls.hull.beam) }));
  return s;
}

/** A mast's shrouds and the mast, as a block across her at height `z` (m above the water). */
function rigging(cls: ShipClass, mast: { x: number; tops: number[] }, z: number): Shape {
  const rail = shapeOf(cls).hull.rail, head = mast.tops[0]!, up = Math.max(0, Math.min(0.95, (z - rail) / Math.max(1, head - rail)));
  const half = Math.max(0.5, (cls.hull.beam / 2 + SHROUDS.channel) * (1 - up)), aft = mast.x - SHROUDS.spread * cls.hull.lwl;
  return { body: [[mast.x + 0.4, half], [aft, half], [aft, -half], [mast.x + 0.4, -half]] as BodyPt[] };
}

/** Two bodies of two ships that may meet: their hulls; one's spar and the other's side; one's spar and the rigging of the other's mast. */
export interface Meeting {
  what: "hulls" | "side" | "rigging";
  /** Whose spar it is, where there is one. */
  of?: "a" | "b";
  mast?: Exclude<MastId, "bowsprit">;
  /** Always the first ship's body as `a`, and the second's as `b`. */
  pair: Bodies;
}

/** Everything of two ships near each other that may meet. */
export function meetings(a: Lying, b: Lying): Meeting[] {
  const out: Meeting[] = [{ what: "hulls", pair: { a: hullShape(a.cls), b: hullShape(b.cls) } }];
  for (const of of ["a", "b"] as const) {
    const own = of === "a" ? a : b, other = of === "a" ? b : a, spar = sparsOf(own.cls, own.lost);
    if (!spar) continue;
    const pair = (mine: Shape, hers: Shape): Bodies => (of === "a" ? { a: mine, b: hers } : { a: hers, b: mine });
    const her = shapeOf(other.cls), rail = her.hull.rail;
    // As far out as it is lower than her rail, it is met by her side.
    let low = spar.from;
    for (let x = spar.from; x <= spar.end && spar.heightAt(x) < rail; x += 0.25) low = x;
    if (low > spar.from + 0.5) out.push({ what: "side", of, pair: pair(piece(spar.from - 0.5, low), hullShape(other.cls)) });
    for (const m of her.masts) {
      const lower = other.cls.sections.find((s) => s.mast === m.id && s.level === 0);
      if (lower && other.lost[lower.id]) continue;
      // The height the spar has where it is abreast of the mast.
      const x = Math.max(spar.from, Math.min(spar.end, worldToBody(own, bodyToWorld(other, m.x, 0)).x)), z = spar.heightAt(x);
      if (z >= m.tops[0]!) continue;
      out.push({ what: "rigging", of, mast: m.id, pair: pair(piece(Math.max(spar.from - 0.5, low), spar.end), rigging(other.cls, m, z)) });
    }
  }
  return out;
}

/** A place on a ship: m forward of midships and to starboard, the part of her deck and the side. */
export interface PlaceOn { x: number; y: number; place: DeckPlace; side: "starboard" | "larboard" }

export function placeOn(cls: ShipClass, x: number, y: number): PlaceOn {
  return { x, y, place: placeAlong(cls, x), side: y >= 0 ? "starboard" : "larboard" };
}

/** One ship's bowsprit over another's deck. */
export interface Over {
  /** The outermost spar that stands, and so lies over her. */
  spar: "bowsprit" | "jib-boom";
  /** Where it comes in over her rail, and its innermost end over her deck, both on HER deck. */
  enters: PlaceOn;
  end: PlaceOn;
  /** How much of it lies over her deck (m). */
  inboard: number;
  /** How high it is above her rail where it comes in (m); less than nothing, it is through her bulwark. */
  above: number;
  /** The bowsprit itself is over her rail, and not the jib-boom alone: a way for men, one or two abreast. */
  bridge: boolean;
  /** The angle (deg, 0 to 180) between the ships' heads: 0 lying the same way, 90 square across her. */
  angle: number;
}

/** Where `own`'s bowsprit lies over `other`'s deck, or null when it does not. */
export function liesOver(own: Lying, other: Lying): Over | null {
  const spar = sparsOf(own.cls, own.lost);
  if (!spar) return null;
  const to = (x: number) => { const p = worldToBody(other, bodyToWorld(own, x, 0)); return { x: p.x, y: p.y }; };
  const from = to(spar.from), end = to(spar.end), plan = hullShape(other.cls).body.map(([x, y]) => ({ x, y }));
  const cuts: number[] = [];
  if (pointInPolygon(from, plan)) cuts.push(0);
  if (pointInPolygon(end, plan)) cuts.push(1);
  plan.forEach((p, i) => { const c = segmentCrossing(from, end, p, plan[(i + 1) % plan.length]!); if (c) cuts.push(c.t); });
  if (cuts.length < 2) return null;
  const t0 = Math.min(...cuts), t1 = Math.max(...cuts), length = spar.end - spar.from;
  if ((t1 - t0) * length < 0.05) return null;
  const place = (t: number) => placeOn(other.cls, from.x + (end.x - from.x) * t, from.y + (end.y - from.y) * t);
  const x = spar.from + t0 * length;
  return {
    spar: spar.spar, enters: place(t0), end: place(t1), inboard: (t1 - t0) * length, above: spar.heightAt(x) - shapeOf(other.cls).hull.rail,
    bridge: x < spar.bowspritEnd - 0.5, angle: Math.abs(norm180(own.heading - other.heading)),
  };
}
