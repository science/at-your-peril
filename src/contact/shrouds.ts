/**
 * Shrouds that give (docs/design/boarding-while-fighting.md, B4): what a mast's lower shrouds are in each class, how far hemp
 * stretches and what it bears, and how a bowsprit pressing on them is held, bends and breaks. Pure.
 *
 * Sources: Steel, *Rigging and Seamanship* (1794), vol. 2, the tables of standing rigging, for number and size, and vol. 1, p. 186,
 * for the heaving out; the *Book of Allowances* as quoted in Luce, *Seamanship* (1868), for the strength and the stretch of hemp
 * rope, and Luce for cable-laid against plain. The figures and their reasons are in the plan, written before they were measured.
 */
import * as Maths from "../core/maths.ts";
import { shapeOf } from "../ship/shape.ts";
import type { MastId, ShipClass } from "../ship/types.ts";

/** A long ton (N). */
const TON = 9964;
/** What a plain-laid hemp rope so many inches round parts at (N): a fifth of the square of it in tons (the Book of Allowances). */
export const ropeStrength = (inches: number): number => (inches * inches / 5) * TON;
/** Cable-laid rope against plain (Luce). */
const CABLE_LAID = 6 / 8.7;
/** How far new hemp rope stretches before it parts, as a share of its length: between a seventh and a fifth (the Book of Allowances). */
export const NEW_ROPE_STRETCH = 0.17;
/** And shrouds, which were hove out about nine in the hundred before they were fitted (Steel). */
export const SHROUD_STRETCH = 0.08;
/** They are set up to this share of their strength; so many take a spar together; and rope's damping, as a share of critical, the tow's (ESTIMATES). */
const SET_UP = 0.1, SHARE = 2;
export const ROPE_DAMPING = 0.4;
/** The hounds, where the shrouds go over the mast, stand at this share of the height from rail to lower masthead (ESTIMATE). */
const HOUNDS = 0.87;

/** The lower shrouds on each side of a mast: how many, and their size (inches round). Steel's for the three British classes; ESTIMATES for the rest. */
const SHROUDS_OF: Readonly<Record<string, { legs: number; inches: number }>> = {
  apollo: { legs: 7, inches: 9 }, thames: { legs: 7, inches: 8 }, albatross: { legs: 6, inches: 7 },
  "gun-brig": { legs: 5, inches: 6.5 }, "brig-corvette": { legs: 6, inches: 7 }, lugger: { legs: 3, inches: 5 }, "chasse-maree": { legs: 2, inches: 4 },
};

export interface Shrouds {
  /** On each side. */
  legs: number;
  /** What each parts at (N), its length (m), and the pull it is set up to (N). */
  strength: number;
  length: number;
  setUp: number;
}

export function shroudsOf(cls: ShipClass, mast: Exclude<MastId, "bowsprit">): Shrouds {
  const s = SHROUDS_OF[cls.id] ?? { legs: 5, inches: 7 * Maths.pow(cls.hull.displacement / 340_000, 0.18) };
  const shape = shapeOf(cls), m = shape.masts.find((x) => x.id === mast), strength = ropeStrength(s.inches) * CABLE_LAID;
  return { legs: s.legs, strength, length: Math.max(3, HOUNDS * ((m?.tops[0] ?? 12) - shape.hull.rail)), setUp: SET_UP * strength };
}

/**
 * The push (N) of a pair of shrouds pressed `aside` metres at a height `up` above the channel, and whether they part. Each is a string: its two
 * lengths grow, its pull rises in a straight line with the stretch, and the push is what of that pull is across.
 */
export function pressed(s: Shrouds, up: number, aside: number): { push: number; pull: number; parts: boolean } {
  const a = Math.min(s.length - 0.5, Math.max(0.5, up)), b = s.length - a, la = Maths.hypot(a, aside), lb = Maths.hypot(b, aside);
  const pull = s.setUp + ((la + lb - s.length) / (SHROUD_STRETCH * s.length)) * (s.strength - s.setUp);
  return { push: SHARE * pull * (aside / la + aside / lb), pull, parts: pull > s.strength };
}

/** How many go when a pair parts. */
export const PART_TOGETHER = SHARE;

/** Green fir's breaking stress in a great spar (N/m²): three fifths of what small clear pieces bear. */
const FIR = 32e6;

/**
 * What bending a round spar bears (N m) where it is held: `thick` its thickness there (m).
 */
export const bendingBears = (thick: number): number => FIR * (Math.PI / 32) * Maths.pow(thick, 3);

/**
 * The part of a level push that bends a spar: `ahead` is what of it is along the ship, `across` athwart her, `slope` how steeply the spar rises (its rise
 * for each metre forward). What is along the spar itself only thrusts it home.
 */
export function bendingPart(ahead: number, across: number, slope: number): number {
  const along = ahead / Maths.hypot(1, slope);
  return Math.sqrt(Math.max(0, ahead * ahead + across * across - along * along));
}
