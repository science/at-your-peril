/**
 * French crews, not perfect (docs/design/french-crews.md, T98; the user, 2026-12-18: "poor seamanship execution, not
 * poor captain's tactics"). Each French escort's company is drawn: slower and less sure than an average one at the
 * guns and the sails, her officers sound. The period's judgement is in docs/references/french-crews.md; the bounds are
 * ESTIMATES set against it.
 */
import type { Rng } from "../core/rng.ts";
import type { CrewSkill } from "./types.ts";

/** The bounds each figure is drawn within (ESTIMATES): the guns and the sails below an average crew, the officers about it. */
export const FRENCH_CREW_BOUNDS = {
  gunnery: [0.05, 0.35],
  training: [0.2, 0.5],
  seamanship: [0.45, 0.65],
  master: [0.4, 0.6],
} as const;

/** The share of her tacks mishandled by training: [training, share] (ESTIMATES; one in seven at 0.3 was every captain's). */
const STAYS_BY_TRAINING: readonly [number, number][] = [[0.1, 0.25], [0.3, 0.15], [0.5, 0.05]];

/** The share of tacks a crew of this training mishandles (the spanker left as the helm goes down; the-imperfect-captain.md, 3). */
export function staysMishandled(training: number): number {
  const t = STAYS_BY_TRAINING;
  if (training <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) {
    const [x0, y0] = t[i - 1]!, [x1, y1] = t[i]!;
    if (training <= x1) return y0 + ((y1 - y0) * (training - x0)) / (x1 - x0);
  }
  return t.at(-1)![1];
}

/** A French escort's company, drawn evenly within its bounds. */
export function drawFrenchCrew(rng: Rng): CrewSkill {
  const between = ([a, b]: readonly [number, number]) => a + (b - a) * rng.next();
  const gunnery = between(FRENCH_CREW_BOUNDS.gunnery), training = between(FRENCH_CREW_BOUNDS.training);
  const seamanship = between(FRENCH_CREW_BOUNDS.seamanship), master = between(FRENCH_CREW_BOUNDS.master);
  return { seamanship, master, training, gunnery, stays: staysMishandled(training) };
}
