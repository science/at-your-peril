/**
 * Mustering to repel boarders (T82; the agent's UAT of 2026-12-16, uat-14 10:08: "prepare to repel boarders" said with
 * the Vigilante's boarders mustering in her waist, and not understood). At the word the people not at the guns take pikes
 * and cutlasses to the side she will board, and the marines stand with them.
 *
 * What it does (Decided here, T82; a fuller boarding fight is for later): the escort that lies alongside a beaten sloop
 * takes her only after a longer time, by a factor on the boarding rule's time (press.ts, `TAKEN_S`): three times as long
 * if her people were mustered a minute or more before the enemy came within a cable of her, twice as long if they were
 * mustered later. The time bought is time for the sloop to fill away, or for the escort's captain to think again. No chance
 * is drawn. With nerve (T111, K2) the time bought shrinks by the share of her people broken and gone below.
 */
import { brokenShare } from "./nerve.ts";
import { ours, type Vessel, type World } from "./world.ts";

/** Mustered this long (s) before the enemy came within a cable: ready at the side (ESTIMATE). */
export const REPEL_READY_S = 60;
/** The boarding rule's time is so many times as long against people ready at the side, or mustered late (ESTIMATES). */
export const REPEL_FACTOR = 3, REPEL_LATE_FACTOR = 2;

/** "Prepare to repel boarders": her people mustered from now, if they are not already. False if they were. */
export function repelBoarders(world: World, v: Vessel = ours(world)): boolean {
  if (v.repelling) return false;
  v.repelling = { since: world.t };
  return true;
}

/** The people stood down from repelling boarders (the retreat beaten). */
export function standDownRepel(v: Vessel): void {
  delete v.repelling;
}

/**
 * How long (s) the enemy must lie within a cable of `v` before her boarders take her: `base`, the boarding rule's time
 * (press.ts), times the factor for her people mustered to repel. `alongsideSince` is when the enemy came within a cable.
 */
export function takenAfter(v: Vessel, base: number, alongsideSince: number): number {
  const r = v.repelling;
  if (!r) return base;
  const factor = alongsideSince - r.since >= REPEL_READY_S ? REPEL_FACTOR : REPEL_LATE_FACTOR;
  // With nerve (T111, K2): only the people still standing repel; those gone below buy no time.
  return base * (1 + (factor - 1) * (1 - brokenShare(v)));
}
