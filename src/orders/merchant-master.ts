/**
 * The master of a French merchantman in the first command's convoy (docs/design/the-merchant-masters.md,
 * MM1): his character, drawn by the level's seed, and how sure he is that the sloop is French. The
 * figures are the research's ESTIMATES (docs/references/merchant-masters.md, "For the decision model");
 * that masters differed, and that a stranger in home waters was taken for French until British colours
 * went up, is SOURCED.
 */
import type { Rng } from "../core/rng.ts";
import { CABLE, NAUTICAL_MILE } from "../core/units.ts";
import { colours, nationOf } from "./colours.ts";
import { ours, type World } from "./world.ts";

export const MASTER_KINDS = ["timid", "ordinary", "stubborn"] as const;
export type MasterKind = (typeof MASTER_KINDS)[number];

export interface Master {
  kind: MasterKind;
  /** The part of his belief he keeps after what has made him doubt her (1: nothing has). */
  kept: number;
  /** Seconds he has watched her inside DOUBT_RANGE, at his doubt's rate, less what a cheer has taken back (T134). */
  watched?: number;
  /** Seconds of his watching a cheer has taken back and that are not yet run out: no doubt can come of them (T134). */
  undone?: number;
  /** The cheer he last took (its start, s), and how many he has taken in this approach (T134, disguise.ts). */
  cheered?: number;
  cheers?: number;
}

/** Of ten masters: three timid, five ordinary, two stubborn (ESTIMATE). */
const TIMID = 0.3, ORDINARY = 0.8;

export function drawMaster(rng: Rng): Master {
  const r = rng.next();
  return { kind: r < TIMID ? "timid" : r < ORDINARY ? "ordinary" : "stubborn", kept: 1 };
}

/** How sure a master is of a stranger by her colours: French colours, or none (ESTIMATE). */
const SURE_FRENCH = 0.9, SURE_NONE = 0.7;
/** A timid master trusts a stranger this much less. */
const TIMID_LESS = 0.15;

/**
 * How sure he is that the sloop is French, 0 to 1: by the colours she shows, his character, and
 * what has made him doubt her. Under her own colours, not at all. He takes her for French while it is
 * above one half.
 */
export function belief(w: World, m: Master): number {
  const us = ours(w);
  const flying = colours(us);
  if (flying === nationOf(us)) return 0;
  const prior = flying === "french" ? SURE_FRENCH : SURE_NONE;
  return Math.max(0, prior - (m.kind === "timid" ? TIMID_LESS : 0)) * m.kept;
}

/** Within hail her English build and cut of sail are plain to any master but a stubborn one (the overnight stand-in's distance, kept). */
export const PLAIN_RANGE = 1.5 * CABLE;
/** Inside half a mile, in clear air, a master may come to doubt her (research, ESTIMATE: no source on range). */
export const DOUBT_RANGE = 0.5 * NAUTICAL_MILE;
/** His chance each minute of noticing her English build and doubting her there (research, ESTIMATE). */
export const DOUBT_PER_MINUTE = 0.02;
/** What a doubt leaves of his belief: from 90% or less, under a half, so he takes her for an enemy. */
const DOUBT_LEAVES = 0.5;

/**
 * How his doubt runs, by what he sees of the sloop's disguise (T120, disguise.ts): `rate`, a share of
 * DOUBT_PER_MINUTE; `plain`, whether within hail he is certain.
 */
export interface Doubt { rate: number; plain: boolean }

/**
 * Whether, at a look `dt` seconds after the last, the master sees through the sloop's disguise at this
 * range (MM4). A stubborn master believes her French until her colours change. Within hail the others
 * see her English build plain; inside half a mile they may come to doubt her, by his own dice. A disguise
 * (`doubt`) slows the doubt, and a hail in French can hold off the certainty within hail.
 */
export function seesThrough(w: World, m: Master, range: number, dice: Rng, dt: number, doubt: Doubt = { rate: 1, plain: true }): boolean {
  if (m.kind === "stubborn" || range > DOUBT_RANGE) return false;
  if (range <= PLAIN_RANGE && doubt.plain) return true;
  // A cheer that took back some of his watching (T134): those seconds run out first, and no doubt comes of them.
  let watching = doubt.rate * dt;
  if (m.undone) { const run = Math.min(m.undone, watching); m.undone -= run; watching -= run; }
  m.watched = (m.watched ?? 0) + watching;
  if (dice.next() < 1 - (1 - DOUBT_PER_MINUTE) ** (watching / 60)) m.kept *= DOUBT_LEAVES;
  return belief(w, m) < 0.5;
}

/**
 * What makes a master who knows her an enemy weigh striking (MM4):
 * - "shot near": the first shot of hers to fall within hail of him;
 * - "second shot": another, after the first;
 * - "hit": a shot that strikes his vessel;
 * - "point blank": her broadside falling about him, or a hit within musket shot;
 * - "overhauled": within two cables, with her guns run out and bearing on him.
 */
export type StrikeCause = "shot near" | "second shot" | "hit" | "point blank" | "overhauled";

/** The figures (research, ESTIMATE from the SOURCED record: coasters ran first, and struck at the second gun or when shot began to reach them). */
const ORDINARY_STRIKES: Record<StrikeCause, number> = { "shot near": 0.5, "second shot": 0.85, hit: 0.85, "point blank": 1, overhauled: 1 };

/**
 * His chance of striking, 0 to 1, for what has just happened, with `modifier` added (twenty points
 * for or against, `strikeModifier` in convoy.ts) to every figure that is not already certain one way
 * or the other. A timid master strikes at the first shot near him; a stubborn one only when hit, or
 * point blank, or overhauled.
 */
export function strikeChance(kind: MasterKind, cause: StrikeCause, modifier: number): number {
  const base = kind === "timid" ? (cause === "shot near" || cause === "second shot" || cause === "hit" ? 1 : ORDINARY_STRIKES[cause])
    : kind === "stubborn" && (cause === "shot near" || cause === "second shot") ? 0
    : ORDINARY_STRIKES[cause];
  if (base <= 0 || base >= 1) return base;
  return Math.min(1, Math.max(0, base + modifier));
}
