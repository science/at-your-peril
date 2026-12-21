/**
 * The master of a French merchantman in the first command's convoy (docs/design/the-merchant-masters.md,
 * MM1): his character, drawn by the level's seed, and how sure he is that the sloop is French. The
 * figures are the research's ESTIMATES (docs/references/merchant-masters.md, "For the decision model");
 * that masters differed, and that a stranger in home waters was taken for French until British colours
 * went up, is SOURCED.
 */
import type { Rng } from "../core/rng.ts";
import { CABLE } from "../core/units.ts";
import { colours, nationOf } from "./colours.ts";
import { ours, type World } from "./world.ts";

export const MASTER_KINDS = ["timid", "ordinary", "stubborn"] as const;
export type MasterKind = (typeof MASTER_KINDS)[number];

export interface Master {
  kind: MasterKind;
  /** The part of his belief he keeps after what has made him doubt her (1: nothing has). */
  kept: number;
  /** Where he sees through her as she closes (m), drawn once by his own dice from SEES_AT (T143). */
  seesAt?: number;
  /** He has doubted her by her build (T143: once, as she came within his range). */
  doubted?: true;
  /** How much nearer a cheer has brought his range (m, T143, disguise.ts). */
  closer?: number;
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
/**
 * Where a master sees through the sloop's build as she closes (m), drawn once for each between these by his own dice
 * (T143, the user, 2026-12-20: "he spots us as English at half a mile"): an ordinary master at about half a mile, a
 * timid one a cable further off, a stubborn one never. So most run before they are under our guns (STRIKE_RANGE).
 */
export const SEES_AT: Record<MasterKind, readonly [number, number] | null> = { ordinary: [4 * CABLE, 6 * CABLE], timid: [5 * CABLE, 7 * CABLE], stubborn: null };
/** What a doubt leaves of his belief: from 90% or less, under a half, so he takes her for an enemy. */
const DOUBT_LEAVES = 0.5;

/**
 * What he sees of the sloop's disguise (T120, disguise.ts): `rate`, the share of his doubt it leaves, which brings
 * his range in by its square root (T143: the people below, two fifths, bring five cables in to about three; ESTIMATE);
 * `plain`, false while a hail in good French holds him: then neither her build within hail nor his range gives her away.
 */
export interface Doubt { rate: number; plain: boolean }

/**
 * Whether the master sees through the sloop's disguise at this range (MM4, T143). A stubborn master believes her
 * French until her colours change. Within hail the others see her English build plain. Further off each sees through
 * her once she is within his own range (`Master.seesAt`), brought in by her disguise and by a cheer he has seen
 * (`Master.closer`); and a hail in French can hold off the certainty within hail.
 */
export function seesThrough(w: World, m: Master, range: number, dice: Rng, doubt: Doubt = { rate: 1, plain: true }): boolean {
  const reach = SEES_AT[m.kind];
  if (!reach) return false;
  if (range <= PLAIN_RANGE && doubt.plain) return true;
  m.seesAt ??= reach[0] + dice.next() * (reach[1] - reach[0]);
  if (range > m.seesAt) return false; // too far off to judge her build at all
  // Hailed in good French (`plain` false), he is a friend's while it lasts: the hail is given within hail, always well
  // inside his range, and it is the hail he listens to (T143, decided here).
  if (!m.doubted && doubt.plain && range <= m.seesAt * Math.sqrt(doubt.rate) - (m.closer ?? 0)) {
    m.doubted = true;
    m.kept *= DOUBT_LEAVES;
  }
  return belief(w, m) < 0.5;
}

/**
 * What makes a master who knows her an enemy weigh striking (MM4):
 * - "shot near": the first shot of hers to fall within hail of him;
 * - "second shot": another, after the first;
 * - "hit": a shot that strikes his vessel;
 * - "point blank": her broadside falling about him, or a hit within musket shot;
 * - "overhauled": within STRIKE_RANGE (a quarter mile), with her guns run out and bearing on him.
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
