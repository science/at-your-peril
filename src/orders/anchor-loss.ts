/**
 * A13: an anchor lost, judged as it goes (anchoring.md, M9). When an anchor is slipped, cut or lost with its cable
 * parted, its circumstances are judged from what the game knows at that moment: an enemy in sight, the wind's
 * force, the ground she lay on, the master's advice taken or not. The judgement is kept on the anchor; a recovered
 * anchor drops it, and the mission's close (`bookLostAnchors`) writes those still lost into the vessel's book for
 * the career and the letters. The judgement in port (the captain's standing, his friends ashore, the charge) is the
 * career frame's, later.
 *
 * - Of necessity: an enemy in sight; a gale; getting her off the ground (an anchor laid out); a cable parted in a
 *   gale with no advice refused.
 * - By neglect: slipped or cut with no enemy and the weather moderate, when there was time to weigh it; a cable
 *   parted after the master's advice to veer or to let go another was not taken; a cable parted on rock, where he
 *   had said she would hold poorly and chafe.
 * - By accident: a cable parted in moderate weather, with no advice refused and good ground.
 */
import { beaufortForce } from "../weather/beaufort.ts";
import { toKnots } from "../core/units.ts";
import { rocky, bottomAt } from "../coast/coast.ts";
import { expend, expendedOf, type Expended, type ExpendedWhy } from "./expended.ts";
import { enemyInSight } from "./quarters.ts";
import type { AnchorState } from "./anchors.ts";
import type { Vessel, World } from "./world.ts";

/** From this force the weather excuses a loss: a gale (ESTIMATE). */
export const GALE_FORCE = 8;

/** How the anchor went. */
export type LossHow = "slipped" | "cut" | "parted";

export interface AnchorLoss {
  why: ExpendedWhy;
  /** The circumstance, read after "was" in the letter. */
  what: string;
  /** Written into the book already. */
  booked?: boolean;
}

/** The master's advice about this anchor's riding, put to the captain and not taken (his last word on it). */
function adviceRefused(world: World, a: AnchorState): boolean {
  return Object.entries(world.officers.memory).some(([matter, r]) =>
    (r.kind === "riding-hard" || r.kind === "anchor-driving") && (matter === a.id || matter.endsWith(`|${a.id}`)) && !r.accepted);
}

/** Judge an anchor's loss now, from what is known at this moment. */
export function judgeLoss(world: World, v: Vessel, a: AnchorState, how: LossHow): AnchorLoss {
  const verb = how === "parted" ? "lost when its cable parted" : how;
  const gale = beaufortForce(toKnots(world.wind.meanSpeed)) >= GALE_FORCE;
  if (enemyInSight(world, v)) return { why: "necessity", what: `${verb} with the enemy in sight` };
  if (a.lead || v.ship.aground) return { why: "necessity", what: `${verb} in getting her off the ground` };
  if (how === "parted") {
    const where = gale ? " in a gale" : "";
    if (adviceRefused(world, a)) return { why: "neglect", what: `${verb}${where}, the master's advice not taken` };
    if (a.at && rocky(bottomAt(world, a.at))) return { why: "neglect", what: `${verb}${where}, let go on rock against the master's word` };
    return gale ? { why: "necessity", what: `${verb}${where}` } : { why: "accident", what: verb };
  }
  if (gale) return { why: "necessity", what: `${verb} in a gale` };
  return { why: "neglect", what: `${verb} with no enemy in sight and the weather moderate` };
}

/** Keep the judgement on the anchor as it goes. */
export function noteLoss(world: World, v: Vessel, a: AnchorState, how: LossHow): void {
  a.loss = judgeLoss(world, v, a, how);
}

/** The anchors still lost and not yet written, as the book's entries (pure: the letter reads these at the close). */
export function lostAnchorEntries(world: World, v: Vessel): Expended[] {
  // The tackle as it stands (a vessel never given an order about her anchors has none to lose).
  return (v.anchors ?? []).filter((a) => a.loss && !a.loss.booked && (a.where === "slipped" || a.where === "lost")).map((a) => ({
    kind: `anchor:${a.id}`, count: 1, why: a.loss!.why, t: world.t,
    what: a.where === "slipped" ? `${a.loss!.what}, and not recovered` : a.loss!.what,
  }));
}

/** The vessel's book at the mission's close: what is written, and the anchors still lost. */
export function bookAtClose(world: World, v: Vessel): Expended[] {
  return [...expendedOf(v), ...lostAnchorEntries(world, v)];
}

/**
 * At the mission's close: every anchor still lost (slipped and not recovered, cut, or parted) written into the
 * vessel's book with its circumstances, once.
 */
export function bookLostAnchors(world: World, v: Vessel): void {
  for (const e of lostAnchorEntries(world, v)) {
    expend(world, v, e);
    v.anchors!.find((a) => `anchor:${a.id}` === e.kind)!.loss!.booked = true;
  }
}
