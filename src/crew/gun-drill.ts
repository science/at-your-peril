/**
 * The gun drill's pace (docs/design/gunnery.md, model 2; D3).
 *
 * - **A round** of a long 18-pounder is loading (sponge, cartridge, wad, shot, wad, ram home), running
 *   out and pointing: 120 s for an average crew. No period source gives an average rate; it is an
 *   ESTIMATE, to be tuned in play. The steps' shares are ESTIMATES too.
 * - **Training** sets the pace, through the sourced rates: a well-drilled crew in 100 s, Collingwood's
 *   standard of three broadsides in five minutes; a crack crew in 70 s, the *Dreadnought*'s three in
 *   three and a half minutes (1805). A new ship's company is slower (160 s, ESTIMATE).
 * - **Men missing** slow the gun in proportion; with fewer than half its crew it cannot be worked.
 *
 * Casting loose and securing are paced by training too, but not by the kind of gun.
 */
import type { GunKind } from "../ship/guns.ts";
import type { CrewSkill } from "../ship/types.ts";

/**
 * Seconds for an average crew at a long 18-pounder (ESTIMATES; docs/references/gunnery.md 4.9, where
 * no period source times a step alone). Casting loose (lashings, tompion, tackles, gear laid by) is
 * done while she clears for action. Running out a loaded gun is quick: some 15 s on a level deck,
 * 2 s more for every degree its side is raised by her heel (25 to 30 s at 5 to 10 degrees, 45 at
 * 15), and 5 s to trice up a shut port. Loading is the rest of the round, which stays 120 s.
 */
export const CAST_LOOSE_S = 90;
export const LOAD_S = 90;
export const RUN_OUT_S = 15;
export const RUN_OUT_UPHILL_S = 2;
export const PORTS_S = 5;
/** Priming, pointing and firing (D4). */
export const POINT_S = 15;
export const SECURE_S = 90;
/**
 * Running a gun in from its port by the train tackle, to load or to shut the port (T159): it stays cast loose and
 * loaded (ESTIMATE: a little less than running it out, being hauled on the level with no breeching to take up).
 */
export const RUN_IN_S = 12;

/** A round's time by the crew's skill at the guns, for a long 18-pounder: [skill, seconds]. */
const ROUND_BY_SKILL: readonly [number, number][] = [[0, 160], [0.5, 120], [0.75, 100], [1, 70]];
const AVERAGE_ROUND = 120;

/** The crew's skill at the guns: its own if it has one, else its training. */
export function gunnerySkill(crew: CrewSkill): number {
  return crew.gunnery ?? crew.training;
}

/** Time over any of the drill's steps against an average crew's: 1 at 0.5, 0.58 for a crack crew. */
export function drillPace(skill: number): number {
  const s = Math.min(1, Math.max(0, skill));
  for (let i = 1; i < ROUND_BY_SKILL.length; i++) {
    const [s0, t0] = ROUND_BY_SKILL[i - 1]!, [s1, t1] = ROUND_BY_SKILL[i]!;
    if (s <= s1) return (t0 + ((t1 - t0) * (s - s0)) / (s1 - s0)) / AVERAGE_ROUND;
  }
  return ROUND_BY_SKILL.at(-1)![1] / AVERAGE_ROUND;
}

/** Seconds over a round of this kind of gun, loading to firing, for a full crew of this skill. */
export function reloadCycle(kind: GunKind, skill: number): number {
  return (LOAD_S + RUN_OUT_S + POINT_S) * kind.drill * drillPace(skill);
}

/** Time over a step with `present` of `full` men at the gun, against a full crew's; null below half. */
export function crewPace(present: number, full: number): number | null {
  if (present < Math.ceil(full / 2)) return null;
  return full / present;
}
