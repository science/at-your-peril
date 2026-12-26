/**
 * The sextant's page half (docs/design/the-pilots-channel.md, PC5): a glass whose left half looks straight at a mark and whose
 * right half, by its mirror, looks its arm's angle to the right of it. Turn the arm until the second mark stands beside the first,
 * and the arm shows the angle between them; or set the arm to an angle, and sail until the two meet. The page's alone: nothing is
 * sent to the game. Pure, so tested in test/deck/landmarks.test.ts; `main.ts` draws it.
 */
/** The arm goes no further (deg). */
export const SEXTANT_MOST = 120;

/** The arm turned by `by` degrees, kept to a tenth. */
export const turnArm = (deg: number, by: number): number => Math.max(0, Math.min(SEXTANT_MOST, Math.round((deg + by) * 10) / 10));

export const sextantWords = (deg: number): string => `${deg.toFixed(1)}°`;

/** "Set the sextant to 84": the angle, or null if the line is no such thing. */
export function angleSet(line: string): number | null {
  const m = /^\s*(?:set |put )?(?:the )?sextant (?:to |at )?(\d+(?:\.\d+)?)\s*(?:degrees?|°)?\s*$/i.exec(line);
  return m ? turnArm(Number(m[1]), 0) : null;
}
