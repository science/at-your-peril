/**
 * The treatment ledger (the-ships-company-plan.md, "K5 revised", K5a; T140): what was done to the people and what they
 * saw, each with its cause and its weight on their belief. The company's spirits are its view: the spirits the career
 * began with, and every entry's weight halved for each mission finished since it was written. Pure.
 */
import * as Maths from "../core/maths.ts";
import { personIn, type Career, type Treatment } from "./career.ts";

/** An entry's weight is multiplied by this for each mission finished since it was written (ESTIMATE, the default). */
export const TREATMENT_HALVES = 0.5;
/** The spirits' view held within this either way. */
const SPIRITS_HELD = 3;

/** How many missions the career has finished, the skip counted. */
export function finishedMissions(c: Career): number {
  return Object.values(c.missions).filter((m) => m?.outcome).length;
}

/** The career with an entry written, at the missions finished now; the career given is left as it was. */
export function treated(c: Career, e: Omit<Treatment, "at">): Career {
  return { ...c, treatment: [...(c.treatment ?? []), { ...e, at: finishedMissions(c) }] };
}

/** The company's spirits now: a small whole number, 0 ordinary, -3 to +3, rounded alike either side of nothing. */
export function spiritsOf(c: Career): number {
  const now = finishedMissions(c);
  const sum = (c.treatment ?? []).reduce((s, e) => s + e.by * Maths.pow(TREATMENT_HALVES, Math.max(0, now - e.at)), c.spirits);
  const n = Math.sign(sum) * Math.round(Math.abs(sum));
  return Math.max(-SPIRITS_HELD, Math.min(SPIRITS_HELD, n)) || 0;
}

/**
 * The weightiest cause of their mood now (K5d): the entry whose weight, faded by the missions since, is greatest either
 * way, the later of two alike; none from an entry that weighs nothing (a fair punishment).
 */
export function moodCause(c: Career): { cause: string; by: number } | null {
  const now = finishedMissions(c);
  let best: { cause: string; by: number; w: number } | null = null;
  for (const e of c.treatment ?? []) {
    const w = Math.abs(e.by * Maths.pow(TREATMENT_HALVES, Math.max(0, now - e.at)));
    if (w > 0 && (!best || w >= best.w)) best = { cause: e.cause, by: e.by, w };
  }
  return best && { cause: best.cause, by: best.by };
}

/** The cause as the first lieutenant tells it: none from one who stands ill with the captain (regard under 0), or none left. */
export function told(c: Career): { cause: string; by: number } | undefined {
  const fl = personIn(c, "first-lieutenant");
  return fl && fl.regard >= 0 ? moodCause(c) ?? undefined : undefined;
}
