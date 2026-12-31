/**
 * The guns that a ship's boats carry (docs/references/boat-guns.md; T292, the user, 2026-12-30): the 12-pounder carronade that a sloop's launch
 * might ship in her bow, an order of August 1795, and the half-pounder swivels on a boat's rails.
 *
 * The carronade on her slide, with twenty rounds, is as heavy as seven or eight men and lies where the two foremost thwarts are: she takes the room of eight. Four men serve
 * her, and those are the keepers who stay with the launch at a beach in any case. It is the boat that is pointed, and not the gun, so she bears over the bow and nowhere else.
 * A swivel is a hundredweight, and one man points it: he is a keeper too, and the two of them in a boat cost nobody a seat. In the launch the keepers are at the
 * carronade when she has it, and her swivels wait.
 *
 * ESTIMATES, all chosen before a raid was measured with them and none altered after: the seats and the crew (the note's), the reaches, the times, and what
 * share of the soldiers' fire they keep down. Soldiers on a beach under grape lie down or go behind a bank, and fire less and worse for it; they are not driven off. In the dark the boats
 * have flashes and voices to fire at.
 */

import * as Maths from "../core/maths.ts";

/** The men's room that the carronade takes up in the launch. */
export const GUN_SEATS = 8;
/** `rigS`: getting her up, on her slide and secured in the bow (s). `reach`: her grape, two hundred yards (m). `roundS`: between one round and the next. `keepsDown`: the share of their fire that she stops. */
export const CARRONADE = { rigS: 10 * 60, reach: 180, roundS: 90, rounds: 20, keepsDown: { day: 0.5, night: 0.3 } } as const;
/** The same of one boat's two swivels: musket balls, to a hundred yards. */
export const SWIVEL = { reach: 90, roundS: 60, keepsDown: { day: 0.08, night: 0.04 } } as const;

/** What is firing on them: the carronade or not, and from how many boats the swivels. */
export interface BoatFire { carronade: boolean; swivels: number }

/** The share of the soldiers' fire that is left (`day`: 1 by day, 0 in the dark). */
export function fireLeft(f: BoatFire, day: number): number {
  const kept = (g: { day: number; night: number }) => g.night + (g.day - g.night) * day;
  return (f.carronade ? 1 - kept(CARRONADE.keepsDown) : 1) * Maths.pow(1 - kept(SWIVEL.keepsDown), f.swivels);
}
