/**
 * The ship's company in groups (docs/design/the-ships-company-plan.md, K1 and K2): the pure model.
 *
 * Every group of the quarter bill (the gun crews, the sail trimmers, the marines, the officers and idlers) carries a
 * hidden **temper**: its quality (the mix of its men: able, ordinary, landsmen, drafts), its confidence in itself and
 * the ship, and its belief in the captain. Each is a small number, 0 ordinary, about -3 to +3, as the career's regard
 * and spirits are. Par is every group ordinary in all three, which is the game as it was.
 *
 * From the temper comes how far a group will go before it breaks in action (`breakShare`): the share of its men struck
 * down at which it is likely to give way. The figures are the research's rough ones (docs/references/morale-in-action.md,
 * section 6): poor crews about 5 to 25 per cent, ordinary 25 to 40, good 40 to 60 and seldom at all. Belief in the
 * captain weighs about one band at its height (the user, 2026-12-18): a believed-in captain's ordinary crew breaks
 * like a good one, a hated or slack captain's like a poor one.
 *
 * The nerve in action that wears against it (K2) is kept here as types, and stepped in src/orders/nerve.ts.
 */
import { billFor, type GroupKind } from "./quarter-bill.ts";
import type { ShipClass } from "../ship/types.ts";

/** A group's temper: each a small number, 0 ordinary, about -3 to +3 (hidden; told only in words). */
export interface Temper {
  /** The mix of its men: able seamen and old hands above, landsmen, drafts and the unwilling below. */
  quality: number;
  /** Its belief in itself and the ship: raised by success, lowered by failure and losses. */
  confidence: number;
  /** Its belief in the captain: from his treatment of his people (the career's spirits, the ledger later). */
  belief: number;
}

export const PAR_TEMPER: Readonly<Temper> = Object.freeze({ quality: 0, confidence: 0, belief: 0 });

/** The company: each quarter-bill group's temper, by the group's id. */
export interface Company {
  groups: Record<string, Temper>;
}

export type Band = "poor" | "ordinary" | "good";

/**
 * How the temper's parts add, in points of quality (ESTIMATES). Two points of quality is one band; belief at its height
 * (3) is worth one band (the user's answer to K0 question 7), confidence half as much.
 */
export const BAND_WIDTH = 2;
export const BELIEF_WEIGHT = BAND_WIDTH / 3;
export const CONFIDENCE_WEIGHT = BAND_WIDTH / 6;

/** The company of a class at the temper given (par if none), every group alike. */
export function companyFor(cls: ShipClass, temper: Partial<Temper> = {}): Company {
  const groups: Record<string, Temper> = {};
  for (const g of billFor(cls).groups) groups[g.id] = { ...PAR_TEMPER, ...temper };
  return { groups };
}

/** A group's standing, in points of quality: its quality with its belief and confidence weighed in. */
export function standingOf(t: Temper): number {
  return t.quality + BELIEF_WEIGHT * t.belief + CONFIDENCE_WEIGHT * t.confidence;
}

/** Poor at a band below ordinary or worse, good at a band above or better. */
export function bandOf(t: Temper): Band {
  const s = standingOf(t);
  return s <= -BAND_WIDTH / 2 ? "poor" : s >= BAND_WIDTH / 2 ? "good" : "ordinary";
}

/**
 * The share of its men struck down at which a group is likely to break (ESTIMATES, the research's section 6): 15 per
 * cent a band below ordinary, 32 ordinary, 50 a band above, and between 5 and 60 at the ends.
 */
export function breakShare(t: Temper): number {
  const s = standingOf(t) / BAND_WIDTH;
  const share = s < 0 ? 0.32 + 0.17 * s : 0.32 + 0.18 * s;
  return Math.min(0.6, Math.max(0.05, share));
}

/** How a group stands at quarters (K2): at its work, serving slower, going below, or gone below but for a core. */
export type NerveStateName = "holding" | "flagging" | "breaking" | "broken";

/** One group's nerve at quarters (K2). */
export interface GroupNerve {
  /** 1 fresh, 0 at the end of what it will bear. */
  nerve: number;
  state: NerveStateName;
  /** When it came to this state. */
  since: number;
  /** Lifts and lowerings given it (K3's remedies, liftNerve), each lapsing at `until` if it has one. */
  lifts?: { amount: number; until?: number }[];
  /** Jolts it has had (a shock, a group beside it breaking), each passing off over JOLT_S from `at`. */
  jolts?: { amount: number; at: number }[];
  /** The share of its men at their work (K2's step): 1 but when it breaks; read by the guns and the braces. */
  work?: number;
  /** The state last told the captain (absent: holding), so a change made by a shock between steps is told too. */
  told?: NerveStateName;
  /** K3's remedies: while an officer stands with it, it holds again above this (in place of STEADY), and flags only
   * below it by STEADY - FLAGGING. */
  steadyAt?: number;
  /** K3's remedies: men turned back at the hatches or steadied by an officer, it rallies from breaking or broken above
   * this (in place of RALLY). */
  rallyAt?: number;
}

/** A ship's nerve at quarters (K2), absent when the game is played without nerve (--nerve off) or she is not at quarters. */
export interface NerveState {
  groups: Record<string, GroupNerve>;
  /** The share of the men going below that a guard at the hatchways holds at their quarters (K3's hatches; 0 none). */
  guard?: number;
  /** An officer sent to a group, by the group's id (K3): he steadies it. */
  officerAt?: Record<string, string>;
  /** The places already told in each state ("the forward guns" flagging), so a place is not told flagging twice, and a second break there is "more men" (the playtest, 2026-12-19). */
  said?: Record<string, string[]>;
  /** The enemies seen beaten while at quarters (a victory lifts her people once for each). */
  beaten?: string[];
  /** The shocks she has had; `by`, the vessel that dealt it, where one did (a boarding). */
  shocks: { t: number; kind: ShockKind; by?: string }[];
}

/** What can break a crew at a stroke (the research's section 4): each preceded a collapse in at least two actions. */
/** "gun-struck": a gun of the group dismounted by a ball, with men struck about it. */
export type ShockKind = "captain-down" | "officers-down" | "raked" | "gun-struck" | "gun-burst" | "fire" | "boarded" | "board-ordered";

/** The groups that have nerve at quarters: those who could leave their work for the hatchways. */
export const NERVE_KINDS: readonly GroupKind[] = ["gun-crew", "sail-trimmers", "marines"];

/** Below this nerve a group flags: its guns served slower and laid worse (ESTIMATE). */
export const FLAGGING = 0.45;
/** A flagging, breaking or broken crew's skill at its guns against its own (ESTIMATE): slower, and laid worse. */
export const FLAG_SKILL = 0.8;
/** A breaking group's men go below over this long (s, ESTIMATE): "most of the men went below together". */
export const BREAKING_S = 60;
/**
 * The share of a broken group that fights on (ESTIMATE): the research's core of 8 to 20 men in a ship of 100 to 300
 * (morale-in-action.md, section 6). Below half a gun's crew its guns fall silent (gun-drill.ts, crewPace).
 */
export const CORE = 0.2;

/** The share of a group's men at their work: all but as it breaks, a guard at the hatchways holding its share of those going. */
export function workShare(g: GroupNerve, t: number, guard = 0): number {
  if (g.state === "holding" || g.state === "flagging") return 1;
  const going = (1 - CORE) * (1 - Math.min(1, Math.max(0, guard)));
  const gone = g.state === "broken" ? 1 : Math.min(1, Math.max(0, (t - g.since) / BREAKING_S));
  return 1 - going * gone;
}

/** A group's skill at its guns against its own: lower once it flags (K2). 1 with no nerve aboard. */
export function nerveSkill(n: NerveState | undefined, group: string): number {
  const g = n?.groups[group];
  return !g || g.state === "holding" ? 1 : FLAG_SKILL;
}

/** The share of a group's men at their work (K2's step keeps it); 1 with no nerve aboard. */
export function nerveWork(n: NerveState | undefined, group: string): number {
  return n?.groups[group]?.work ?? 1;
}
