/**
 * Beaches and the surf (docs/design/night-and-boats.md, model 6), read only from the coast's lookups: the depth,
 * the bottom and the tide. Where the sea breaks, how high the surf stands, where a beach is, and where the water
 * ends along a line from seaward to the shore at a given time.
 */
import * as Maths from "../core/maths.ts";
import { bottomAt, chartedDepth, depthAt, type Bottom, type Coastal } from "./coast.ts";

interface Pt { x: number; y: number }

/**
 * A place on the shore where boats land people (agreed with T85, the batteries): its id and name, where it is (m),
 * and the bearing from it out to sea (deg), the line a boat comes in on. Without `seaward`, she comes straight in
 * from where she is.
 */
export interface ShorePlace {
  id: string;
  name: string;
  x: number;
  y: number;
  seaward?: number;
  /**
   * The place is come at by a channel through drying ground, along the seaward line: how far out from it the channel opens (m), and how near it the
   * boat must be before the ground she touches is its beach (m). She keeps to the line from the mouth in, and from the beach out.
   */
  lane?: { mouth: number; beach: number };
}

/** A wave breaks where the depth is less than its height over this (the breaker index, McCowan's 0.78). */
export const BREAKER_INDEX = 0.78;

/**
 * How high the surf stands at `pt` at time `t` (m) with a sea `seaHeight` high: 0 where the water is deep enough
 * for the sea to pass unbroken, or dry; where it breaks, the sea's height, lessening as the water shoals inside.
 */
export function breakerHeight(world: Coastal, pt: Pt, seaHeight: number, t: number = world.t): number {
  const d = depthAt(world, pt, t);
  if (d <= 0 || seaHeight <= 0 || d * BREAKER_INDEX >= seaHeight) return 0;
  return d * BREAKER_INDEX;
}

/** Whether `pt` is beach: sand, shell or gravel that dries at some state of the tide. */
/** The drying ground a boat may run up on: sand of every grain, shell, gravel and stones (shingle); not mud or rock. */
const BEACH_KINDS: ReadonlySet<Bottom> = new Set<Bottom>(["sand", "fine sand", "coarse sand", "shell", "gravel", "stones"]);

export function isBeach(world: Coastal, pt: Pt): boolean {
  const b = bottomAt(world, pt);
  return BEACH_KINDS.has(b) && chartedDepth(world, pt) < 0;
}

/** How finely the lines below are walked (m). */
const STEP = 5;

/** The first point along the line from `from` to `toward` where `test` holds, to within a few centimetres, or null. */
function firstAlong(from: Pt, toward: Pt, test: (p: Pt) => boolean): Pt | null {
  const length = Maths.hypot(toward.x - from.x, toward.y - from.y);
  if (length === 0) return test(from) ? { ...from } : null;
  const at = (s: number): Pt => ({ x: from.x + ((toward.x - from.x) * s) / length, y: from.y + ((toward.y - from.y) * s) / length });
  if (test(from)) return at(0);
  let lo = 0;
  for (let s = STEP; s < length + STEP; s += STEP) {
    const hi = Math.min(s, length);
    if (test(at(hi))) {
      let a = lo, b = hi;
      while (b - a > 0.05) {
        const m = (a + b) / 2;
        if (test(at(m))) b = m; else a = m;
      }
      return at(b);
    }
    lo = hi;
  }
  return null;
}

/**
 * Where the water ends at time `t` along the line from `from`, at sea, to `toward`, ashore: the first point at which
 * the depth comes to nothing. Null if the line is afloat all the way, or `from` is dry.
 */
export function waterEdge(world: Coastal, from: Pt, toward: Pt, t: number = world.t): Pt | null {
  if (depthAt(world, from, t) <= 0) return null;
  return firstAlong(from, toward, (p) => depthAt(world, p, t) <= 0);
}

/**
 * Where the sea first breaks along the line from `from` to `toward` at time `t`, with a sea `seaHeight` high: the
 * surf line a boat pulling in comes to. Null if it does not break before the water ends.
 */
export function surfLine(world: Coastal, from: Pt, toward: Pt, seaHeight: number, t: number = world.t): Pt | null {
  if (seaHeight <= 0) return null;
  return firstAlong(from, toward, (p) => {
    const d = depthAt(world, p, t);
    return d > 0 && d * BREAKER_INDEX < seaHeight;
  });
}
