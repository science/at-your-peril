/** What a district so far alarmed keeps about the cove by night (docs/design/the-pickup-watched.md): figures alone, from one number. */

/** Alarm at Erquy above which more signs of it are seen: the week's own report changes its words at the same figures (week-day.ts). */
export const UNEASY = 0.3, ROUSED = 0.5;

/** What a district so far alarmed keeps about the cove by night. */
export interface CoveWatch {
  /** Rounds on the path at once, each of so many men, resting so long at each end (s). */
  rounds: number;
  men: number;
  rest: readonly [number, number];
  /** The chance that a picket sleeps at the cove. */
  picket: number;
  /** The chance that any one showing of a light from the cove is seen by somebody who tells of it, and a company is sent. */
  told: number;
  /** After a shot, more soldiers are at the cove so long after (s). */
  more: readonly [number, number];
}

/**
 * - **The ordinary watch** (under 0.3): the parish's own round, four men and one lantern, as on any night since March. No
 *   soldiers nearer than Lamballe, and nobody who would be thanked for telling of a light.
 * - **Uneasy** (0.3 to 0.5): some thirty soldiers quartered at Erquy, two miles off. Two rounds, so that one passes the cove about
 *   every fifty minutes; they rest less, having an officer over them.
 * - **Roused** (0.5 and over): a company on the cliffs. Three rounds, so that one passes about every half hour, and the rest
 *   under arms within a mile.
 *
 * A picket at the one good landing place between two posts: never for the ordinary watch, always by 0.7, and in between as
 * the men can be spared. A light told of grows likelier as there are more people set to look for one.
 */
export function coveWatch(attention: number): CoveWatch {
  const picket = Math.min(1, Math.max(0, (attention - UNEASY) / 0.4)), told = 0.2 * Math.max(0, attention - 0.2);
  if (attention < UNEASY) return { rounds: 1, men: 4, rest: [1200, 2400], picket, told, more: [2400, 3900] };
  if (attention < ROUSED) return { rounds: 2, men: 6, rest: [900, 1800], picket, told, more: [1500, 2700] };
  return { rounds: 3, men: 6, rest: [600, 1200], picket, told, more: [900, 1500] };
}
