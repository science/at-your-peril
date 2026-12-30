/**
 * What a ship's boat holds (docs/design/all-her-boats.md; docs/references/ships-boats.md, "What a boat holds"): one rule, for men brought off a beach and for a party landed.
 *
 * May (*The Boats of Men-of-War*, p. 87, at second hand) gives the total that a cutter carried in moderate weather by her length, and the Navy's list of 1905 the number that each of its
 * boats could save, which is the same rule carried on to the small ones. Both are taken to count her own people. ESTIMATES: that they do; the boats between these lengths, by the
 * square of the length, because a boat grows broader as she grows longer; and the launch.
 */
import type { BoatSpec } from "./types.ts";

/** Men in a boat of so many feet, her own people among them: 13½ and 16 feet from the list of 1905, the rest May's. */
const HOLDS: readonly { ft: number; men: number }[] = [{ ft: 13.5, men: 10 }, { ft: 16, men: 14 }, { ft: 20, men: 21 }, { ft: 26, men: 36 }, { ft: 34, men: 66 }];
/** A launch is broader than a cutter of her length by so much: Steel's of 24 feet is 7 ft 10 in, where a cutter of 24 would be 6 ft 9 in. */
const LAUNCH_BROADER = 1.16;

/** How many a boat holds, her own people among them. */
export function boatHolds(b: Pick<BoatSpec, "lengthFt" | "heavy">): number {
  const i = Math.max(1, HOLDS.findIndex((h) => h.ft >= b.lengthFt)), a = HOLDS[i - 1]!, c = HOLDS[i]!;
  const men = a.men + ((c.men - a.men) * (b.lengthFt ** 2 - a.ft ** 2)) / (c.ft ** 2 - a.ft ** 2);
  return Math.max(1, Math.round(men * (b.heavy ? LAUNCH_BROADER : 1)));
}

/** Who pull and steer her (`BoatSpec.crew`). */
export const boatCrew = (b: Pick<BoatSpec, "crew">): number => b.crew ?? 10;
/** So many of her people stay with a boat at a beach, to keep her afloat and bring her in again: a third of her crew. ESTIMATE. */
export const boatKeepers = (b: Pick<BoatSpec, "crew">): number => Math.ceil(boatCrew(b) / 3);
