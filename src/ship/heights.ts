/**
 * How high a class's people stand and how high her masts reach, for the rule of sight
 * (docs/design/the-captains-view.md, model 1; `src/orders/clarity.ts`): the officer of the watch's
 * eye on her quarterdeck, the lookout's at her masthead, and her truck (the top of her highest
 * mast), which is the first of her another ship sees over the horizon.
 *
 * The figures for the classes in service are from the research note
 * (docs/references/sighting.md, "Recommended figures"). A class not listed has them worked out
 * from what it has: the height of its highest sail's centre, and its waterline length.
 */
import type { ShipClass } from "./types.ts";

export interface Heights {
  /** The eye of a man standing on her quarterdeck (sitting in her, for a boat), above the water (m). */
  eye: number;
  /** The masthead lookout's eye (m); a boat sends no one aloft, so hers is her deck's. */
  masthead: number;
  /** The top of her highest mast above the water (m). */
  truck: number;
}

/**
 * By class id (sighting.md): a frigate's quarterdeck, topmast crosstrees and main truck (a 32-gun
 * frigate a little lower); a flush-decked brig-sloop's, whose deck is a metre above the water; a
 * lugger's and a chasse-marée's, a man aloft on the mast.
 */
const MEASURED: Readonly<Record<string, Heights>> = {
  apollo: { eye: 5.5, masthead: 33, truck: 47 },
  thames: { eye: 5.3, masthead: 30, truck: 43 },
  albatross: { eye: 2.7, masthead: 24, truck: 35 },
  "brig-corvette": { eye: 2.7, masthead: 24, truck: 35 }, // the brig-sloop's deck above the water, and her canvas (ESTIMATE)
  lugger: { eye: 2.4, masthead: 12, truck: 18 },
  "chasse-maree": { eye: 2.3, masthead: 9, truck: 13.5 },
};

/** A man's eye above the deck he stands on (m), and a man's sitting in a boat above the water. */
const STANDING = 1.7, SITTING = 1.2;
/** A decked vessel not measured: her deck above the water as a share of her waterline length (a brig-sloop's a metre). */
const DECK_PER_LENGTH = 0.04;
/** The truck above the highest sail's centre: the head of that sail and the pole above it (a frigate's royal at 40 m, her truck at 47). */
const TRUCK_PER_CE = 1.18;
/** A boat's mast above her sail's centre, which sits low on a lug sail. */
const BOAT_TRUCK_PER_CE = 2.7;
/** The lookout's place, at the topmast crosstrees, as a share of the truck's height. */
const MASTHEAD_PER_TRUCK = 0.7;

const memo = new WeakMap<ShipClass, Heights>();

export function heightsOf(cls: ShipClass): Heights {
  const known = memo.get(cls);
  if (known) return known;
  const h = MEASURED[cls.id] ?? workedOut(cls);
  memo.set(cls, h);
  return h;
}

function workedOut(cls: ShipClass): Heights {
  const highest = Math.max(...cls.sails.map((s) => s.ceZ));
  if (cls.boat) return { eye: SITTING, masthead: SITTING, truck: highest * BOAT_TRUCK_PER_CE };
  const truck = highest * TRUCK_PER_CE;
  return { eye: STANDING + DECK_PER_LENGTH * cls.hull.lwl, masthead: truck * MASTHEAD_PER_TRUCK, truck };
}
