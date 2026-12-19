/**
 * The enemy's company (docs/design/the-ships-company-plan.md, K4): a ship whose crew was drawn (the French escorts,
 * src/ship/crews.ts, T98) has her groups' tempers from that draw, so that her nerve at quarters (src/orders/nerve.ts)
 * wears and breaks by the same rules as ours.
 *
 * The quality of her groups is the mix of her men, which is what her drill (`training`) stands for: the French navy of
 * 1796 had lost its seamen gunners and filled its ships with "requisitioned peasants" (Kerguelen, 1796, in
 * docs/references/french-crews.md). Her gunnery is not read: a crew laying its guns badly is not for that more likely
 * to run below, and James says of the Réunion's people that "if the officers and men ... lacked skill, they were by no
 * means deficient in courage". Her confidence and her belief in her captain are ordinary: we know nothing of her
 * treatment.
 */
import { BAND_WIDTH, PAR_TEMPER, companyFor, type Company } from "./company.ts";
import type { CrewSkill, ShipClass } from "../ship/types.ts";

/** Drill this far below an average crew's (0.5) is one band of quality (two points) below ordinary (ESTIMATE). */
export const TRAINING_PER_BAND = 0.3;

/**
 * Her men's quality from her drill: 0 at an average crew's, a band (two points) below at 0.2, the worst French crew
 * drawn, and within -3 to +3.
 */
export function crewQuality(crew: CrewSkill): number {
  const q = ((crew.training - 0.5) / TRAINING_PER_BAND) * BAND_WIDTH;
  return Math.max(-3, Math.min(3, q));
}

/** Her company from her drawn crew: every group of her quarter bill of that quality, its confidence and belief ordinary. */
export function crewCompany(cls: ShipClass, crew: CrewSkill): Company {
  return companyFor(cls, { ...PAR_TEMPER, quality: crewQuality(crew) });
}
