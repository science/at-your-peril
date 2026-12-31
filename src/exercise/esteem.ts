/**
 * What the channel's night and its week are worth, to those who judge them (docs/design/the-night-joined.md, "The two esteems"; T279; the user, 2026-12-29: "75% esteem from soliders for Jersey and 75% esteem
 * for successful raids from admirality"). Captain d'Auvergne goes three parts in four by the soldiers brought off the beach, and one by the raids. The Admiralty and Sir Edmund Carrow go three parts in four by the raids, and one by the
 * soldiers, of whom a few there know by word of mouth. The four landed and fetched again are the duty itself: without them there is no such reckoning. How many of the soldiers fell afterwards is in neither.
 *
 * Each half is counted in sixths, so that everything here is whole numbers until the last step. Nothing of it is ever shown to the player: he hears it in what they say (service-close.ts).
 */
import type { Career } from "./career.ts";
import type { Outcome } from "./missions.ts";
import { allBrought, FEW, MANY } from "./royalists.ts";

/** A hundred brought off is the best that can be done for them (the user's figure for d'Auvergne's esteem, 2026-12-28): the rest of the hundred and twenty add nothing. */
export const AS_HE_ASKED = 100;
const WHOLE = 6;

/** The soldiers' half, in sixths, by the marks at which d'Auvergne's words change: none for fewer than twenty, a third for twenty, two thirds for fifty, all of it for a hundred. */
const soldiersHalf = (came: number): number => (came >= AS_HE_ASKED ? WHOLE : came >= MANY ? 4 : came >= FEW ? 2 : 0);
/** The raids' half, in sixths: the best week is two batteries destroyed, or one and a prize; one battery is half of that; and with none destroyed there is nothing. */
const raidsHalf = (destroyed: number, prizes: number): number => (destroyed >= 2 || (destroyed && prizes) ? WHOLE : destroyed ? WHOLE / 2 : 0);

/** To the nearest whole step, and from half way toward nought. */
const nearest = (x: number): number => (x < 0 ? -1 : 1) * Math.ceil(Math.abs(x) - 0.5) || 0;

export interface Esteems {
  /** The mission's result, which is the Admiralty's, and by which Sir Edmund's regard moves (standing.ts). */
  outcome: Extract<Outcome, "distinguished" | "approved" | "empty">;
  /** The steps by which the service thinks better of him as a seaman: three at the best. */
  seamanship: number;
  /** The steps by which d'Auvergne does: from two down to four up. */
  dauvergne: number;
}

/** What both think, when the four are safe. */
export function esteems(came: number, destroyed: number, prizes: number): Esteems {
  const s = soldiersHalf(came), r = raidsHalf(destroyed, prizes), all = 4 * WHOLE, admiralty = 3 * r + s, his = 3 * s + r;
  return {
    outcome: admiralty >= (3 * all) / 4 ? "distinguished" : admiralty >= all / 4 ? "approved" : "empty",
    seamanship: nearest((3 * admiralty) / all),
    dauvergne: nearest((6 * his) / all - 2),
  };
}

/** How many came off the beach, the hurt among them, in a career that has the pilot's channel; undefined in one that has the older cove, where there were none. */
export const broughtOff = (c: Career): number | undefined => (c.service?.channel ? allBrought(c.service.week?.royalists ?? { came: 0 }) : undefined);
