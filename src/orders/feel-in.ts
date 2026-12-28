/**
 * Feeling in by the lead (found at seed 12 of the landing, 2026-12-28). Their light was late and she lay two miles and
 * three quarters off, where the master had her a mile and three quarters: the first lieutenant said "stand in closer" all
 * evening, and each time the master hove her to at the same place, for the room he keeps for his doubt of where she is.
 *
 * That doubt has two sides, and the lead rules out the bad one. With no bottom at twenty fathoms she has no shoal close
 * under her, whatever his reckoning says; and the hand lead kept going gives him bottom long before she could touch.
 * So with the light late and no bottom at the last cast he stands in without the room for his doubt. He keeps the room she
 * needs to leeward, and the lead's own stop (shoal-stop.ts). With bottom found, he has his doubt's room again.
 */
import type { World } from "./world.ts";

/** This long past the hour of their light with nothing seen (s), she is too far off, or the cove is not where the master has it: two of its showings missed. */
export const LATE = 1500;
/** The last cast is good for this long (s): the lead is hove at least every half hour. */
const CAST_GOOD = 1800;

/** Whether he feels in: their light late and never seen, no bottom at the last cast. */
export function feelsIn(world: World): boolean {
  const l = world.lanterns?.[0], cast = world.ships[0]!.casts?.at(-1);
  return !!l && l.watch?.reported === undefined && world.t >= (l.looked ?? l.from) + LATE && !!cast && cast.fathoms === null && world.t - cast.t <= CAST_GOOD;
}
