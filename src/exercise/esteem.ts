/**
 * What the channel's night and its week are worth, to those who judge them (docs/design/the-night-joined.md, "The two esteems"; T279, T295; the user, 2026-12-29 and 30). Two things are weighed, the men brought off the beach and the raids,
 * and each comes to one of four levels: nothing, enough, what was asked ("par"), and more than anybody hoped. Captain d'Auvergne and Sir Edmund Carrow, who lent the ship to him, go three parts in four by the men and one by the raids. The rest
 * of the service hears of raids and seldom of men on a beach, and goes the other way about. The four landed and fetched again are the duty itself: without them there is no such reckoning. How many of the men fell afterwards is in none of it.
 *
 * Nothing of it is ever shown to the player: he hears it in what they say (service-close.ts).
 */
import type { Career } from "./career.ts";
import type { Outcome } from "./missions.ts";
import { allBrought, FEW, HURT, MANY, SOUND, type Royalists } from "./royalists.ts";
import type { DayLog, Week } from "./week.ts";

/** Nothing, enough, what was asked, and more than anybody hoped. */
export type Level = 0 | 1 | 2 | 3;
/** Of a night from before the hurt were told apart: a hundred brought off is the best that can be done (the user, 2026-12-28). */
export const AS_HE_ASKED = 100;
/** Two thirds of the hurt are enough (the user, 2026-12-30: "Getting 66% of the wounded would be adequate"). */
export const ENOUGH_HURT = Math.round((HURT * 2) / 3);

/** The men brought off. All the hurt are what was asked, and the sound men, who will not go before them, make it more than anybody hoped when the last of them is off. */
export const menLevel = (r: Pick<Royalists, "came" | "hurt">): Level => {
  const n = allBrought(r);
  return r.hurt === undefined ? (n >= AS_HE_ASKED ? 3 : n >= MANY ? 2 : n >= FEW ? 1 : 0) : n >= HURT + SOUND ? 3 : n >= HURT ? 2 : n >= ENOUGH_HURT ? 1 : 0;
};
export const beachLevel = (w: Pick<Week, "royalists"> | undefined): Level => menLevel(w?.royalists ?? { came: 0 });

/** A party was landed against a battery and did not destroy it. */
const tried = (l: DayLog): boolean => l.choice.kind === "raid" && (["spiked", "beaten-off", "failed"].includes(l.outcome) || (l.outcome === "withdrawn" && !!l.led));
/** Somebody was killed there, or left behind. */
const dear = (l: DayLog): boolean => !!l.lost && (l.lost.leader === "killed" || [l.lost.marines, l.lost.seamen, l.lost.royalists].some((f) => !!f && f.killed + f.missing > 0));
/** She let herself be seen: off the land, or in a harbour's mouth (the user, 2026-12-30: a look into a harbour is showing her). */
const shown = (l: DayLog): boolean => (l.choice.kind === "show" || l.choice.kind === "look") && !["kept-off", "avoided"].includes(l.outcome);

/**
 * The raids (the user, 2026-12-30: "an attempted raid with no losses and showing the ship along the coast to draw attention", "a successful raid", "Two successful raids"). A prize does for the second battery. Guns spiked, or a prize and
 * no battery, are something done, and enough (ESTIMATE).
 */
export function raidsLevel(w: Week | undefined): Level {
  if (!w) return 0;
  const down = Object.values(w.targets).filter((s) => s === "destroyed").length;
  if (down) return down > 1 || w.prizes.length ? 3 : 2;
  return w.prizes.length || w.log.some((l) => tried(l) && l.outcome === "spiked") || (w.log.some((l) => tried(l) && !dear(l)) && w.log.some(shown)) ? 1 : 0;
}

/** To the nearest whole step, and from half way toward nought. */
const nearest = (x: number): number => (x < 0 ? -1 : 1) * Math.ceil(Math.abs(x) - 0.5) || 0;
/** Two levels weighed three parts to one. */
const weighed = (most: Level, least: Level): Level => nearest((3 * most + least) / 4) as Level;

const RESULT = ["empty", "adequate", "approved", "distinguished"] as const satisfies readonly Outcome[];
export interface Esteems {
  /** The mission's result, which is Sir Edmund's, and by which his regard moves (standing.ts). */
  outcome: (typeof RESULT)[number];
  /** The steps by which Sir Edmund's regard moves besides: one down, when he has nothing that he lent the ship for (ESTIMATE). */
  carrow: number;
  /** What the rest of the service makes of it, which is also the steps by which it thinks better of him as a seaman: it is spoken of from two upward. */
  service: Level;
  /** The steps by which d'Auvergne does: from two down to four up. */
  dauvergne: number;
}

/** What each of them thinks, when the four are safe. */
export function esteems(w: Week | undefined): Esteems {
  const men = beachLevel(w), raids = raidsLevel(w), his = weighed(men, raids);
  return { outcome: RESULT[his], carrow: his ? 0 : -1, service: weighed(raids, men), dauvergne: nearest((3 * men + raids) / 2 - 2) };
}

/** How many came off the beach, the hurt among them, in a career that has the pilot's channel; undefined in one that has the older cove, where there were none. */
export const broughtOff = (c: Career): number | undefined => (c.service?.channel ? allBrought(c.service.week?.royalists ?? { came: 0 }) : undefined);
