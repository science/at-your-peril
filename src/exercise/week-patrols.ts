/**
 * Patrols and the warship in the week (docs/design/the-week.md, model 5; WK6). Each district keeps craft by its
 * attention, in the classes already built (Decided here, 4): the chasse-marée as the customs boat, the armed
 * lugger, the gun-brig. When the coast is roused, a corvette sails from Saint-Malo the next morning and searches
 * where the noise was last; roused further, a frigate is ordered round from Brest and comes two days later
 * (Decided here, 5). Placed in the world as vessels in an episode with WK7.
 */
import { DISTRICTS, type DistrictId } from "./week-bay.ts";
import { REST, type Attention } from "./week-attention.ts";
import type { Week } from "./week.ts";

export type PatrolKind = "chasse-maree" | "lugger" | "gun-brig";

/** The craft a district puts out, in order, and the attention at which each comes out (ESTIMATES). */
const KINDS: readonly PatrolKind[] = ["chasse-maree", "lugger", "gun-brig"];
const PATROL_AT = [0.3, 0.5, 0.7];

/** How the first lieutenant names each. */
export const PATROL_NAMES: Readonly<Record<PatrolKind, string>> = { "chasse-maree": "a chasse-marée", lugger: "a lugger", "gun-brig": "a gun-brig" };

/** The craft keeping a district at this attention. */
export function patrolsFor(attention: number): PatrolKind[] {
  return KINDS.filter((_, i) => attention >= PATROL_AT[i]!);
}

/** Each morning, every district's patrols by its attention. */
export function setPatrols(week: Week): void {
  for (const d of DISTRICTS) week.patrols[d.id] = patrolsFor(week.attention[d.id]);
}

/**
 * The coast roused: the attention above the ordinary watch, summed over the districts. The plan's thresholds are
 * read against this, not the raw sum: six districts at rest already sum to 1.2.
 */
export function rousedAbove(att: Attention): number {
  return DISTRICTS.reduce((s, d) => s + Math.max(0, att[d.id] - REST), 0);
}

/** The corvette sails past this; the frigate is ordered round past this (ESTIMATES, Decided here 5). */
export const CORVETTE_AT = 1.5, FRIGATE_AT = 2.5;

/**
 * At the end of a day: the corvette sails the next morning once the coast is roused past CORVETTE_AT, to search the
 * district where the noise was last (and goes on to each new noise); the frigate comes two days after it passes
 * FRIGATE_AT.
 */
export function stepWarship(week: Week, noise: DistrictId | undefined): void {
  const roused = rousedAbove(week.attention);
  if (week.corvette && noise) week.corvette.searching = noise;
  else if (!week.corvette && noise && roused > CORVETTE_AT) week.corvette = { from: week.day + 1, searching: noise };
  if (!week.frigate && roused > FRIGATE_AT) week.frigate = { from: week.day + 2 };
}

/** The craft a list of patrols makes in words: "a chasse-marée, a lugger and a gun-brig". */
export function patrolWords(ps: readonly PatrolKind[]): string {
  const names = ps.map((p) => PATROL_NAMES[p]);
  return names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}
