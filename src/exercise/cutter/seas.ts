/**
 * The seas on an open beach, for the cutter's landing (docs/design/the-cutter-game.md; docs/references/landing-through-surf.md). Pure: a fixed step, a seeded
 * draw, no clock.
 *
 * `x` is metres to seaward of the still water's edge, `y` metres along the beach, to the right of somebody who looks at the land. Every sea is a crest of its
 * own, with the shape and speed of a solitary wave: it goes as the root of g times the water under it, grows by Green's law as the water shoals, breaks
 * where it stands 0.78 of the depth (`src/coast/beach.ts`), and is broken water from there in, losing height by the rule of Dally, Dean and Dalrymple (1985).
 */
import * as Maths from "../../core/maths.ts";
import { BREAKER_INDEX } from "../../coast/beach.ts";
import type { Rng } from "../../core/rng.ts";
import { G } from "../../core/units.ts";

export type SeaName = "easy" | "moderate" | "heavy";
/** How the sea is that night: the height of the set seas and of the small ones where they are first seen (m, in eight metres of water), the time between them (s). */
export interface SeaState { name: SeaName; words: string; set: number; lull: number; period: number; /** The set along the shore, to the right as one looks at the land (m/s). */ along: number }

/** ESTIMATE, all of it: an autumn swell on a beach open to the north and west, in the bay of Saint-Brieuc. */
export const SEA_STATES: Readonly<Record<SeaName, SeaState>> = {
  easy: { name: "easy", words: "A low swell", set: 0.5, lull: 0.24, period: 8, along: 0.2 },
  moderate: { name: "moderate", words: "A swell after wind", set: 0.8, lull: 0.36, period: 9, along: 0.3 },
  heavy: { name: "heavy", words: "A heavy swell", set: 1.23, lull: 0.48, period: 10, along: 0.38 },
};

/** Where a sea is first counted (m off), and the depth there. */
export const FIRST_SEEN = 340;
const DEEPEST = 8;
/** The sand falls one in forty: ESTIMATE, for the flat beaches of the bay. */
const SLOPE = 1 / 40;

/** The still water's depth so far off the beach (m); less than nothing up the sand. */
export const depthOff = (x: number): number => Math.min(DEEPEST, x * SLOPE);

/** A sea drawn: when it is first seen, its height there, how far it comes from square to the beach (rad, positive: it runs to the right as one looks at the land), and whether it is one of a set. */
export interface Drawn { at: number; height: number; angle: number; heavy: boolean }
export interface Crest { n: number; /** Off the beach, on the line y = 0. */ x: number; height: number; speed: number; angle: number; heavy: boolean; broken: boolean; /** How high it stood when it broke. */ brokeAt: number }
export interface Seas { t: number; coming: readonly Drawn[]; next: number; crests: Crest[] }

/** So many seas, set and lull by turns. ESTIMATE: three to five in a set, three to five small ones between, and one time in six a big one alone in the lull. */
export function drawSeas(rng: Rng, state: SeaState, count: number): Drawn[] {
  const out: Drawn[] = [];
  let at = -10 - rng.range(0, 6) * state.period, heavy = rng.next() < 0.4, left = heavy ? 2 + Math.floor(rng.range(0, 3)) : 2 + Math.floor(rng.range(0, 3)), alone = -1;
  while (out.length < count) {
    const big = heavy || left === alone;
    out.push({ at, height: big ? state.set * rng.range(0.85, 1.12) : state.lull * rng.range(0.6, 1.15), angle: rng.range(-0.16, 0.16), heavy: big });
    at += state.period * rng.range(0.88, 1.14);
    if (--left > 0) continue;
    heavy = !heavy;
    left = heavy ? 3 + Math.floor(rng.range(0, 3)) : 3 + Math.floor(rng.range(0, 3));
    alone = !heavy && rng.next() < 1 / 6 ? 2 + Math.floor(rng.range(0, 2)) : -1;
  }
  return out;
}

/** The seas from the first of them; those drawn for before the start are run in to where they are by then. */
export function startSeas(coming: readonly Drawn[]): Seas {
  const s: Seas = { t: Math.min(0, coming[0]?.at ?? 0), coming, next: 0, crests: [] };
  while (s.t < -1e-9) stepSeas(s, Math.min(0.05, -s.t));
  s.t = 0;
  return s;
}

/** A crest's height so much nearer: Green's law till it breaks, then what the bottom takes from it, down to a share of the depth or, near the beach, of what it broke at (the water heaped up by a set: ESTIMATE). */
function run(c: Crest, dx: number): void {
  const d0 = Math.max(0.05, depthOff(c.x)), d = Math.max(0.05, depthOff(c.x - dx));
  if (!c.broken) {
    c.height *= Maths.pow(d0 / d, 0.25);
    if (c.height >= BREAKER_INDEX * d) { c.height = BREAKER_INDEX * d; c.broken = true; c.brokeAt = c.height; }
  } else {
    const rest = Math.max(0.42 * d, 0.2 * c.brokeAt);
    const e = c.height ** 2 * Math.sqrt(d0), least = rest ** 2 * Math.sqrt(d0);
    c.height = Math.sqrt(Math.max(least, e - ((0.17 * dx) / d) * (e - least)) / Math.sqrt(d));
    if (c.height > 0.9 * d + 0.2 * c.brokeAt) c.height = 0.9 * d + 0.2 * c.brokeAt;
    if (c.height <= 0.43 * d) c.broken = false;
  }
  c.x -= dx;
}

export function stepSeas(s: Seas, dt: number): void {
  s.t += dt;
  while (s.next < s.coming.length && s.coming[s.next]!.at <= s.t) {
    const d = s.coming[s.next]!;
    s.crests.push({ n: s.next++, x: FIRST_SEEN, height: d.height, speed: 0, angle: d.angle, heavy: d.heavy, broken: false, brokeAt: 0 });
  }
  for (const c of s.crests) {
    c.speed = Math.sqrt(G * (Math.max(0.05, depthOff(c.x)) + c.height));
    run(c, c.speed * dt);
  }
  // Up the sand it runs a little way and is done.
  if (s.crests[0] && s.crests[0].x < -14) s.crests.shift();
}

/** How far off a set sea first breaks (m), for one so high where it is first seen. */
export function breakLine(height: number): number {
  const c: Crest = { n: 0, x: FIRST_SEEN, height, speed: 0, angle: 0, heavy: true, broken: false, brokeAt: 0 };
  while (!c.broken && c.x > 0) run(c, 0.5);
  return c.x;
}

/** The crest's half width to seaward (m), by the solitary wave of its height in its depth; its face is steeper once it is about to break. */
export function widths(c: Crest): { back: number; face: number } {
  const d = Math.max(0.3, depthOff(c.x)), back = Math.min(13, Math.max(1.8, Math.sqrt((4 * Maths.pow(d, 3)) / (3 * c.height))));
  const toppling = c.broken ? 1 : Math.min(1, Math.max(0, (c.height / d - 0.5) / (BREAKER_INDEX - 0.5)));
  return { back: Math.max(back, 2.2), face: Math.max(1.6, back * (1 - 0.45 * toppling)) };
}

/** How far a point is to seaward of a crest (m), square to it: less than nothing in front of it. The crest swings square to the beach as the water shoals. */
export function behind(c: Crest, x: number, y: number): number {
  const a = slant(c);
  return (x - c.x) * Maths.cos(a) - y * Maths.sin(a);
}
/** How far from square to the beach the crest runs now (rad). */
export const slant = (c: Crest): number => c.angle * Math.min(1, Math.max(0.25, depthOff(c.x) / 3));

/** The water at a point: how high it stands above the still sea (m), its slope each way, its own motion (m/s), and how much of it is broken (0 to 1). */
export interface Surface { up: number; slopeX: number; slopeY: number; vx: number; vy: number; broken: number }

export function surfaceAt(s: Seas, x: number, y: number): Surface {
  const out: Surface = { up: 0, slopeX: 0, slopeY: 0, vx: 0, vy: 0, broken: 0 }, still = Math.max(0.05, depthOff(x));
  for (const c of s.crests) {
    const from = behind(c, x, y), w = widths(c), width = from > 0 ? w.back : w.face;
    if (Math.abs(from) > 5 * width) continue;
    const q = 1 / Maths.cosh(from / width) ** 2, up = c.height * q, slope = (-2 * up * Maths.tanh(from / width)) / width, a = slant(c);
    out.up += up;
    out.slopeX += slope * Maths.cos(a);
    out.slopeY += -slope * Maths.sin(a);
    // Under the crest the water itself goes on by eta / (d + eta) of the crest's speed; the roller of a broken one, faster.
    const v = c.speed * Math.min(1, (up / (still + up)) * (c.broken ? 1.7 : 1));
    out.vx -= v * Maths.cos(a);
    out.vy += v * Maths.sin(a);
    if (c.broken) out.broken = Math.max(out.broken, q);
  }
  return out;
}
