/**
 * How long the boatswain's people take over the rigging (docs/design/balance-and-spares.md, C3; the user's
 * answer to Q15, 2026-12-11). The research's ranges (`docs/references/spare-sails.md`, "Repairing rather
 * than replacing"; ESTIMATES, no period figure found):
 *
 * - a brace or sheet rove anew from the coil: 5 to 10 minutes;
 * - a stay or shroud knotted or spliced to stand: 15 to 30 minutes, after its preventer;
 * - a stopper or preventer clapped on in place of a stay shot away: 2 to 5 minutes.
 *
 * The crew's training places the time in its range (a crack crew at the low end, an average one in the
 * middle, the rawest at the high end). The wind slows it as all sail work, men lost from the sail
 * trimmers slow it, and hove to or lying still it takes a fifth less (as bending a sail does). A party
 * sent to the work divides it by its `factor` (the repairs by order, the-convoy-orders.md, step 7).
 *
 * Hauled off to refit (refit.ts), the whole company turns to the rigging, the guns' crews with the topmen
 * ("Lay to all night splicing and knotting the rigging", *Audacious*, 1794; "All the seamen employed
 * stoppering and repairing", *Goliath* at the Nile): the work goes at a full company's pace, however many
 * sail trimmers are away or out of action (ticket T65).
 */
import { STILL_BELOW, STILL_FACTOR } from "../crew/bending.ts";
import { weatherFactor } from "../crew/sail-handling.ts";
import type { Vessel } from "./world.ts";

export type RigWork = "brace" | "stay" | "preventer";

/** The research's range for each piece of work (s): the crack crew's and the rawest crew's. */
export const RIG_WORK: Record<RigWork, { lo: number; hi: number }> = {
  brace: { lo: 5 * 60, hi: 10 * 60 },
  stay: { lo: 15 * 60, hi: 30 * 60 },
  preventer: { lo: 2 * 60, hi: 5 * 60 },
};

/** She is hauled off to refit: her order to refit is in hand. */
export const refitting = (v: Vessel): boolean => v.order?.spec.kind === "refit" && v.order.status === "active";

/**
 * Seconds for this piece of work on her rigging, in this wind (kn), with a party's `factor` (more than 1 is
 * quicker); `allHands`, the whole company at it (hauled off to refit): not thinned by trimmers away.
 */
export function rigWorkSeconds(v: Vessel, kind: RigWork, windKn: number, factor = 1, allHands = refitting(v)): number {
  const r = RIG_WORK[kind], training = Math.min(1, Math.max(0, v.ship.crew.training));
  const still = Math.abs(v.ship.u) < STILL_BELOW ? STILL_FACTOR : 1;
  return ((r.hi - (r.hi - r.lo) * training) * weatherFactor(windKn) * still) / ((allHands ? 1 : (v.ship.crew.hands ?? 1)) * factor);
}
