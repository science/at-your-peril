/**
 * A ship's rigging in the deck view (docs/design/the-deck-drawn.md, model 5), worked out from her
 * shape (`src/ship/shape.ts`) by the proportions of the period: the standing rigging (shrouds and
 * their ratlines, futtock shrouds, backstays, stays) and the running rigging that shows most (braces,
 * lifts, footropes, the courses' sheets). Pure geometry, no Three.js: unit tested in test/deck.
 *
 * Body axes: x forward of midships, y to starboard, z up from the waterline (m). Every line is a pair
 * of points; a list of lines is a flat list of points, two to a line.
 */
import type { MastShape, ShipShape } from "../../../src/ship/shape.ts";
import { halfBreadthAt } from "../../../src/core/shapes.ts";
import type { P3 } from "./geometry.ts";

/** Steel's heads: the lower mast's and the topmast's doublings as shares of their length (ship-shapes.md, 4.2). */
const LOWER_HEAD = 0.139, TOP_HEAD = 0.111;
/** Ratlines this far apart (m): about fifteen inches. */
export const RATLINE_STEP = 0.4;

export interface MastLevels {
  /** The top (on its trestletrees), the crosstrees and the topgallant masthead (m above the water); null where the mast has none. */
  top: number | null;
  crosstrees: number | null;
  head: number;
  /** The half-breadth of the top and of the crosstrees (m). */
  topHalf: number;
  crossHalf: number;
}

/** Where a mast's top and crosstrees stand, by Steel's heads, and how broad they are. */
export function levelsOf(shape: ShipShape, m: MastShape): MastLevels {
  const truck = m.tops.at(-1)!;
  if (m.tops.length < 3) return { top: null, crosstrees: null, head: truck - 0.3, topHalf: 0, crossHalf: 0 };
  const heel = -0.85 * shape.hull.draught;
  const [cap, topCap] = m.tops as [number, number, number];
  const top = cap - LOWER_HEAD * (cap - heel);
  const crosstrees = topCap - TOP_HEAD * (topCap - top);
  const tallest = Math.max(...shape.masts.map((x) => x.tops[0]!));
  const topHalf = 0.17 * shape.hull.beam * Math.sqrt(cap / tallest);
  return { top, crosstrees, head: truck - 0.15 * (truck - crosstrees), topHalf, crossHalf: 0.55 * topHalf };
}

/** The mast's axis at height `z`: raked aft from where it meets the deck. */
export function mastAt(shape: ShipShape, m: MastShape, z: number): number {
  return m.x - (z - shape.hull.deck) * Math.tan((m.rake * Math.PI) / 180);
}

/** The ship's side at `x`, a little outboard, where the channels take the shrouds (m from the centreline). */
export function sideAt(shape: ShipShape, x: number): number {
  return halfBreadthAt(shape.hull.outline, Math.max(-0.48 * shape.hull.lwl, Math.min(0.45 * shape.hull.lwl, x))) + 0.3;
}

/** How many lower shrouds a side: more on a taller mast, three at the least. */
export function shroudsOf(m: MastShape): number {
  return Math.max(3, Math.min(9, Math.round(m.tops[0]! / 3.2)));
}

const SHROUD_STEP = 0.75;

export interface Standing {
  /** Shrouds, stays, backstays: two points to a line. */
  lines: P3[];
  /** The ratlines across the shrouds: two points to a line. */
  ratlines: P3[];
  /** The tops and crosstrees: each a platform's centre, half-length and half-breadth. */
  platforms: { x: number; z: number; halfX: number; halfY: number }[];
}

/** One side's shrouds as canvas meets them: a leaning ladder from its foot to its head, its foremost and aftmost rope at each end (starboard; larboard is its image). */
export interface Ladder { z0: number; z1: number; fore0: number; aft0: number; y0: number; fore1: number; aft1: number; y1: number }

/** The ladders of one mast's shrouds, lower and topmast. */
export function shroudsBy(shape: ShipShape, id: string | undefined): Ladder[] {
  const m = shape.masts.find((x) => x.id === id);
  if (!m || shape.hull.open) return [];
  const L = levelsOf(shape, m), h = shape.hull;
  if (L.top === null) return [];
  const channel = (h.raised?.rail ?? h.rail) - 0.5, x = m.x + 0.4, aft = x - (shroudsOf(m) - 1) * SHROUD_STEP, head = mastAt(shape, m, L.top - 0.4), tx = mastAt(shape, m, L.top), cross = mastAt(shape, m, L.crosstrees! - 0.4);
  return [
    { z0: channel, z1: L.top - 0.4, fore0: x, aft0: aft, y0: sideAt(shape, x), fore1: head, aft1: head, y1: 0.35 },
    { z0: L.top + 0.1, z1: L.crosstrees! - 0.4, fore0: tx + 0.2, aft0: tx - 1.15, y0: L.topHalf * 0.95, fore1: cross, aft1: cross, y1: 0.2 },
  ];
}

/** Lines from points on two shrouds at each height between `from` and `to`: the ratlines. */
function ratlinesBetween(a: [P3, P3], b: [P3, P3], from: number, to: number, out: P3[]): void {
  const at = (s: [P3, P3], z: number): P3 => {
    const t = (z - s[0][2]) / (s[1][2] - s[0][2]);
    return [s[0][0] + t * (s[1][0] - s[0][0]), s[0][1] + t * (s[1][1] - s[0][1]), z];
  };
  for (let z = from; z <= to; z += RATLINE_STEP) out.push(at(a, z), at(b, z));
}

/** The standing rigging of a ship. An open boat has none. */
export function standingRigging(shape: ShipShape): Standing {
  const lines: P3[] = [], ratlines: P3[] = [], platforms: Standing["platforms"] = [];
  if (shape.hull.open) return { lines, ratlines, platforms };
  const h = shape.hull, rail = h.raised?.rail ?? h.rail, channel = rail - 0.5;
  const masts = [...shape.masts].sort((a, b) => b.x - a.x); // from forward
  const bs = shape.bowsprit;
  const onBowsprit = (share: number): P3 => bs ? [bs.from[0] + share * (bs.to[0] - bs.from[0]), 0, bs.from[1] + share * (bs.to[1] - bs.from[1])] : [h.lwl / 2, 0, rail];
  masts.forEach((m, i) => {
    const L = levelsOf(shape, m);
    const ahead = i > 0 ? masts[i - 1]! : null;
    const axis = (z: number, y = 0): P3 => [mastAt(shape, m, z), y, z];
    if (L.top === null) {
      // A pole mast (luggers): two shrouds a side and a stay forward.
      const head = 0.78 * L.head;
      for (const side of [1, -1]) for (let k = 0; k < 2; k++) {
        const x = m.x - 0.3 - k * SHROUD_STEP;
        lines.push(axis(head, side * 0.1), [x, side * sideAt(shape, x), rail]);
      }
      lines.push(axis(head), ahead ? [ahead.x, 0, h.deck + 1] : onBowsprit(0.6));
      return;
    }
    const top = L.top, cross = L.crosstrees!;
    platforms.push({ x: mastAt(shape, m, top), z: top, halfX: 0.75 * L.topHalf, halfY: L.topHalf });
    platforms.push({ x: mastAt(shape, m, cross), z: cross, halfX: 0.35 * L.crossHalf, halfY: L.crossHalf });
    const n = shroudsOf(m);
    for (const side of [1, -1]) {
      // The lower shrouds, from the channel to the masthead, and the ratlines across them.
      const shrouds: [P3, P3][] = [];
      for (let k = 0; k < n; k++) {
        const x = m.x + 0.4 - k * SHROUD_STEP;
        const s: [P3, P3] = [[x, side * sideAt(shape, x), channel], axis(top - 0.4, side * 0.35)];
        shrouds.push(s);
        lines.push(...s);
      }
      for (let k = 0; k + 1 < n; k++) ratlinesBetween(shrouds[k]!, shrouds[k + 1]!, rail + 0.6, top - 1.6, ratlines);
      // The futtock shrouds, from under the top's rim to the mast below it.
      const tx = mastAt(shape, m, top);
      for (let k = 0; k < 3; k++) lines.push([tx - 0.3 * k, side * L.topHalf * 0.95, top], axis(top - 2.2, side * 0.3));
      // The topmast shrouds from the top's rim to the topmast head, and their ratlines.
      const topShrouds: [P3, P3][] = [];
      for (let k = 0; k < 4; k++) {
        const s: [P3, P3] = [[tx + 0.2 - 0.45 * k, side * L.topHalf * 0.95, top + 0.1], axis(cross - 0.4, side * 0.2)];
        topShrouds.push(s);
        lines.push(...s);
      }
      for (let k = 0; k < 3; k++) ratlinesBetween(topShrouds[k]!, topShrouds[k + 1]!, top + 0.5, cross - 1.2, ratlines);
      // The topgallant shrouds from the crosstrees' ends.
      const cx = mastAt(shape, m, cross);
      for (let k = 0; k < 2; k++) lines.push([cx - 0.3 * k, side * L.crossHalf, cross], axis(L.head - 0.6, side * 0.12));
      // Backstays from the topmast and topgallant heads to the channel abaft the shrouds.
      const aftmost = m.x + 0.4 - (n - 1) * SHROUD_STEP;
      for (let k = 0; k < 2; k++) {
        const x = aftmost - 0.8 - k * 0.7;
        lines.push(axis(cross - 0.4, side * 0.2), [x, side * sideAt(shape, x), channel]);
      }
      const xb = aftmost - 2.4;
      lines.push(axis(L.head - 0.6, side * 0.12), [xb, side * sideAt(shape, xb), channel]);
    }
    // The stays, forward: the lower to the foot of the mast ahead (or the bowsprit), the topmast to the
    // top ahead (or the bowsprit's end), the topgallant to the crosstrees ahead (or the jib-boom's end).
    if (ahead) {
      const A = levelsOf(shape, ahead);
      lines.push(axis(top - 0.3), [ahead.x + 0.6, 0, (ahead.x > (h.raised?.foreOf ?? Infinity) ? h.raised!.deck : h.deck) + 0.8]);
      lines.push(axis(cross - 0.3), [mastAt(shape, ahead, A.top ?? A.head), 0, A.top ?? A.head]);
      lines.push(axis(L.head - 0.4), [mastAt(shape, ahead, A.crosstrees ?? A.head), 0, A.crosstrees ?? A.head]);
    } else {
      lines.push(axis(top - 0.3), onBowsprit(0.3));
      lines.push(axis(cross - 0.3), onBowsprit(0.62));
      lines.push(axis(L.head - 0.4), onBowsprit(1));
    }
  });
  if (bs) {
    // The bobstay, from the bowsprit to the stem at the water.
    lines.push(onBowsprit(0.35), [h.lwl / 2 - 0.3, 0, 0.3]);
  }
  return { lines, ratlines, platforms };
}

/** Where a yard's braces lead (body point), by its mast and its height: forward masts' aft, the aftmost's to the quarter. */
export function braceLead(shape: ShipShape, mast: string, yardZ: number, side: 1 | -1): P3 {
  const masts = [...shape.masts].sort((a, b) => b.x - a.x);
  const i = masts.findIndex((m) => m.id === mast);
  const h = shape.hull, rail = h.raised?.rail ?? h.rail;
  const mainIdx = masts.findIndex((m) => m.id === "main");
  // The main's braces lead aft to the quarter; the fore's to the main; the mizzen's forward to the main.
  if (i === mainIdx || (i === masts.length - 1 && mast !== "mizzen")) {
    const behind = masts[i + 1];
    if (yardZ > (levelsOf(shape, masts[i]!).top ?? Infinity) && behind) {
      const B = levelsOf(shape, behind);
      const z = Math.min(yardZ - 4, B.crosstrees ?? B.head);
      return [mastAt(shape, behind, z), side * 0.6, z];
    }
    const x = -0.44 * h.lwl;
    return [x, side * sideAt(shape, x), rail + 0.3];
  }
  const target = mast === "mizzen" ? masts[i - 1] : masts[i + 1];
  if (!target) return [-0.44 * h.lwl, side * sideAt(shape, -0.44 * h.lwl), rail + 0.3];
  const z = Math.max(h.deck + 2, yardZ - 3.5);
  return [mastAt(shape, target, z), side * 0.8, z];
}

/** A yard's running rigging: braces, lifts and footropes, from its two yardarms (body points) and its centre on the mast. */
export function yardRigging(shape: ShipShape, mast: string, centre: P3, arms: [P3, P3], liftTo: P3): P3[] {
  const out: P3[] = [];
  arms.forEach((arm, i) => {
    const side = (i === 0 ? -1 : 1) as 1 | -1;
    out.push(arm, braceLead(shape, mast, arm[2], side));
    out.push(arm, [liftTo[0], liftTo[1], liftTo[2]]);
    // The footrope sags under the yard from near its middle to the arm.
    const inner: P3 = [centre[0] + 0.12 * (arm[0] - centre[0]), centre[1] + 0.12 * (arm[1] - centre[1]), centre[2] - 0.5];
    const mid: P3 = [(inner[0] + arm[0]) / 2, (inner[1] + arm[1]) / 2, centre[2] - 1.0];
    const end: P3 = [arm[0], arm[1], arm[2] - 0.45];
    out.push(inner, mid, mid, end);
  });
  return out;
}
