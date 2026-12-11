/**
 * The master of a French merchantman in the first command's convoy (docs/design/the-merchant-masters.md,
 * MM1): his character, drawn by the level's seed, and how sure he is that the sloop is French. The
 * figures are the research's ESTIMATES (docs/references/merchant-masters.md, "For the decision model");
 * that masters differed, and that a stranger in home waters was taken for French until British colours
 * went up, is SOURCED.
 */
import type { Rng } from "../core/rng.ts";
import { colours, nationOf } from "./colours.ts";
import { ours, type World } from "./world.ts";

export const MASTER_KINDS = ["timid", "ordinary", "stubborn"] as const;
export type MasterKind = (typeof MASTER_KINDS)[number];

export interface Master {
  kind: MasterKind;
  /** The part of his belief he keeps after what has made him doubt her (1: nothing has). */
  kept: number;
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
