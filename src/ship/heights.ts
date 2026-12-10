/**
 * How high a class's people stand and how high her masts reach, for the rule of sight
 * (docs/design/the-captains-view.md, model 1; `src/orders/clarity.ts`): the officer of the watch's eye
 * on her quarterdeck, the lookout's at her masthead, and her truck (the top of her highest mast),
 * which is the first of her another ship sees over the horizon.
 *
 * Until a class has its rig geometry (the plan's CV6) they are worked out from what it has: the
 * height of its highest sail's centre, and its waterline length for the height of its deck.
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

/** A man's eye above the deck he stands on (m), and a man's sitting in a boat above the water. */
const STANDING = 1.7, SITTING = 1.2;
/** A decked vessel's quarterdeck above the water, as a share of her waterline length (a frigate's some 4 m). */
const DECK_PER_LENGTH = 0.1;
/** The truck above the highest sail's centre: the head of that sail and the pole above it (a frigate's royal at 40 m, her truck near 48). */
const TRUCK_PER_CE = 1.2;
/** A boat's mast above her sail's centre, which sits low on a lug sail. */
const BOAT_TRUCK_PER_CE = 2.7;
/** The lookout's place, at the topmast crosstrees, as a share of the truck's height. */
const MASTHEAD_PER_TRUCK = 0.65;

const memo = new WeakMap<ShipClass, Heights>();

export function heightsOf(cls: ShipClass): Heights {
  const known = memo.get(cls);
  if (known) return known;
  const highest = Math.max(...cls.sails.map((s) => s.ceZ));
  let h: Heights;
  if (cls.boat) {
    h = { eye: SITTING, masthead: SITTING, truck: highest * BOAT_TRUCK_PER_CE };
  } else {
    const truck = highest * TRUCK_PER_CE;
    h = { eye: STANDING + DECK_PER_LENGTH * cls.hull.lwl, masthead: truck * MASTHEAD_PER_TRUCK, truck };
  }
  memo.set(cls, h);
  return h;
}
