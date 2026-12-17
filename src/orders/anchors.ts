/**
 * Anchoring (docs/design/anchoring.md): each ship's anchors and cables as they stand, and, as the plan's
 * steps are built, letting go, riding, holding, dragging, weighing, slipping and kedging.
 *
 * A1: the state of each anchor, kept on the vessel from the first time it is asked for. At sea every anchor
 * is stowed and every cable unbent (Lever: the bower cables are bent "when Land is expected to be made").
 */
import type { AnchorId } from "../ship/ground-tackle.ts";
import type { Vessel } from "./world.ts";

/**
 * Where an anchor is: `stowed` (at the cathead or in the chains, or on the booms for the stream and kedge),
 * `cock-billed` (hanging from the cathead ready to let go), `down` (on the bottom at `at`, her cable out to
 * `out` m), `slipped` (on the bottom with a buoy on its cable's end, no longer hers to pull), `lost`.
 */
export type AnchorWhere = "stowed" | "cock-billed" | "down" | "slipped" | "lost";

export interface AnchorState {
  id: AnchorId;
  where: AnchorWhere;
  /** Her cable is clinched to the anchor's ring and ranged ready to run. */
  bent: boolean;
  /** Cable veered from the hawse, m: 0 unless down. */
  out: number;
  /** On the bottom (down or slipped): its place in the world (m). */
  at?: { x: number; y: number };
}

/** Her anchors as they stand, made when first asked for (all stowed, unbent); none if her class has no ground tackle. */
export function tackleOf(v: Vessel): AnchorState[] {
  if (v.anchors) return v.anchors;
  const specs = v.cls.groundTackle?.anchors;
  if (!specs) return [];
  return (v.anchors = specs.map((a) => ({ id: a.id, where: "stowed", bent: false, out: 0 })));
}
