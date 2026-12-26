/**
 * What is drawn between two steps of the rules. They go thirty times a second and the screen sixty or more; so the picture lies always a little behind them, part of
 * the way from the last step to this one. The run itself is not touched.
 */
import type { Run } from "../../../src/exercise/cutter/run.ts";
import type { Crest } from "../../../src/exercise/cutter/seas.ts";

const MOVES = ["x", "y", "up", "heading", "pitch", "heel", "water"] as const;
type Place = Record<(typeof MOVES)[number], number>;
/** How things stood at a step. */
export interface Stood { t: number; boat: Place; crests: Map<number, { x: number; height: number }> }

export function stand(r: Run): Stood {
  const b = r.boat;
  return { t: r.t, boat: { x: b.x, y: b.y, up: b.up, heading: b.heading, pitch: b.pitch, heel: b.heel, water: b.water }, crests: new Map(r.seas.crests.map((c) => [c.n, { x: c.x, height: c.height }])) };
}

/** The drawn sea for each of the rules' own, the same one from frame to frame, so that the picture may keep its foam by it. */
const drawn = new WeakMap<Crest, Crest>();

export function between(was: Stood | null, r: Run, part: number): Run {
  if (!was) return r;
  const mix = (a: number, b: number): number => a + part * (b - a), boat = { ...r.boat };
  for (const k of MOVES) boat[k] = mix(was.boat[k], r.boat[k]);
  const crests = r.seas.crests.map((c) => {
    const old = was.crests.get(c.n), d = drawn.get(c) ?? { ...c };
    drawn.set(c, d);
    return Object.assign(d, c, old ? { x: mix(old.x, c.x), height: mix(old.height, c.height) } : {});
  });
  return { ...r, t: mix(was.t, r.t), boat, seas: { ...r.seas, crests } };
}
