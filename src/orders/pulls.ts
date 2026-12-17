/**
 * The pulls on a ship from outside her (anchoring.md, M1): a tow line's, a cable's, a spring's. Each is a
 * force at a point of her, kept in `ShipState.pulls` and summed in the sailing step. They are cleared once
 * at the start of each world step and added again by whatever pulls, so none is left over from the last.
 */
import type { Pull, ShipState } from "../ship/types.ts";
import type { World } from "./world.ts";

/** Clear every ship's pulls: called once each step, before anything pulls. */
export function clearPulls(world: World): void {
  for (const v of world.ships) delete v.ship.pulls;
}

/** Add one pull on her for this step. */
export function addPull(ship: ShipState, pull: Pull): void {
  (ship.pulls ??= []).push(pull);
}

/** Take away the pulls of one kind at once (a tow cast off, a cable slipped). */
export function dropPulls(ship: ShipState, from: Pull["from"]): void {
  if (!ship.pulls) return;
  const kept = ship.pulls.filter((p) => p.from !== from);
  if (kept.length) ship.pulls = kept;
  else delete ship.pulls;
}

/** The sum of her pulls (N east and north): what T74's grounding sets against the ground's friction. */
export function pullSum(ship: ShipState): { fx: number; fy: number } {
  let fx = 0, fy = 0;
  for (const p of ship.pulls ?? []) { fx += p.fx; fy += p.fy; }
  return { fx, fy };
}
