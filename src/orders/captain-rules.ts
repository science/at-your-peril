/**
 * The coded rules: the captain's questions answered by rule on the same facts Jev is given
 * (the-opposing-captain.md, "The coded rules"). They decide offline, in tests and in par, and stand
 * in when no answer has come. Written for any ship with her own guns and people, not for the Circe
 * by name: commanding the Apollo with a skilled crew and 18-pounders, they choose to stand off.
 *
 * They read a plain record of the facts (`RuleFacts`, made from his look by `ruleFactsOf`), so that a
 * labelled decision can be kept with its facts and the rules scored against it whatever becomes of
 * the game it came from (captain-by-the-labels.md, L1).
 */
import { CABLE } from "../core/units.ts";
import { HEAVY, harmOf, type Answer, type Belief, type Decision, type Look, type PlanKind, type Strategy, type Why } from "./captain.ts";
import { broadsideAt, reachOf, type Gauge, type RangeBand } from "./tactics.ts";

/** How well he takes the other ship's people to lay their guns, by what he believes of them (ESTIMATES). */
export const BELIEVED_GUNNERY: Record<Belief, number> = { smart: 0.7, raw: 0.15, unknown: 0.5 };
/** Ranges he weighs for "at long range" and "close in" (m). */
const LONG_AT = 900, CLOSE_AT = 250;

/** Everything the coded rules read, for one decision: a plain record, kept as JSON with a labelled situation. */
export interface RuleFacts {
  about: Decision["about"];
  why: Why;
  options: string[];
  /** The plan in hand, and his strategy, if any yet. */
  held: PlanKind | null;
  strategy: Strategy | null;
  temperament: "eager" | "careful";
  range: number;
  band: RangeBand;
  gauge: Gauge;
  /** Our closest approach on our present courses: in how long (s), and how near (m). */
  cpa: { inSeconds: number; distance: number };
  iRake: boolean;
  iWillRake: boolean;
  sheRakes: boolean;
  sheWillRake: boolean;
  /**
   * His broadside against hers, each weighed by the guns that carry and how well its people lay
   * them (his own, and what he believes of hers): at long range (900 m) and close in (250 m). Far off
   * a raw crew misses much more than a skilled one; close in nearly anyone hits (ESTIMATES).
   */
  odds: { long: number; close: number };
  /** His long guns' reach (m). */
  reach: number;
  /** The share of each company ruled out of action. */
  out: { mine: number; hers: number };
}

/** His odds at long range and close in, from his look (`RuleFacts.odds`). */
export function oddsOf(l: Look): RuleFacts["odds"] {
  const mine = l.skill.gunnery ?? l.skill.training, hers = BELIEVED_GUNNERY[l.c.believes];
  return {
    long: (broadsideAt(l.v.cls, LONG_AT) * (0.2 + mine)) / Math.max(1, broadsideAt(l.enemy.cls, LONG_AT) * (0.2 + hers)),
    close: (broadsideAt(l.v.cls, CLOSE_AT) * (0.6 + 0.4 * mine)) / Math.max(1, broadsideAt(l.enemy.cls, CLOSE_AT) * (0.6 + 0.4 * hers)),
  };
}

/** The record of the facts the rules read for a decision, from his look. */
export function ruleFactsOf(l: Look, d: Pick<Decision, "about" | "why" | "options">): RuleFacts {
  const { f, c } = l;
  return {
    about: d.about, why: d.why, options: [...d.options], held: c.plan?.kind ?? null, strategy: c.strategy, temperament: c.temperament,
    range: f.range, band: f.band, gauge: f.gauge, cpa: { inSeconds: f.cpa.inSeconds, distance: f.cpa.distance },
    iRake: !!f.iRake, iWillRake: !!f.iWillRake, sheRakes: !!f.sheRakes, sheWillRake: !!f.sheWillRake,
    odds: oddsOf(l), reach: reachOf(l.v.cls).long,
    out: { mine: harmOf(l.v).men / l.v.cls.complement, hers: harmOf(l.enemy).men / l.enemy.cls.complement },
  };
}

type Wants = Pick<RuleFacts, "odds">;
type Ranging = Pick<RuleFacts, "odds" | "temperament" | "reach">;

/** Whether his guns do better close in than at long range, against hers. */
export const closes = (r: Wants): boolean => r.odds.close > r.odds.long;
export const wantsClose = (l: Look): boolean => closes({ odds: oddsOf(l) });

/** The range he means to fight at (m): close in for a captain who wants it (nearer if eager), or long, within his long guns' reach. */
export function rangeFor(r: Ranging): number {
  if (closes(r)) return r.temperament === "eager" ? 1.75 * CABLE : 3 * CABLE;
  return Math.min(5 * CABLE, 0.85 * r.reach);
}
export const bestRange = (l: Look): number => rangeFor({ odds: oddsOf(l), temperament: l.c.temperament, reach: reachOf(l.v.cls).long });

/** Worse hurt than her by this much, as shares of each company out of action (ESTIMATE). */
const WORSE_HURT = 1.5;

/** The umpires have ruled him worse hurt than her: a heavy share of his people out, and half again hers. */
export const worseHurt = (r: Pick<RuleFacts, "out">): boolean => r.out.mine >= HEAVY.men && r.out.mine >= WORSE_HURT * r.out.hers;

export function strategyOn(r: RuleFacts): Strategy {
  if (!closes(r)) return "leeward";
  return r.temperament === "eager" ? "close" : "weather-gauge";
}

export function planOn(r: RuleFacts): PlanKind {
  const pick = (p: PlanKind): PlanKind | null => (r.options.includes(p) ? p : null);
  const close = closes(r), R = rangeFor(r);
  const cpaClosing = r.cpa.inSeconds > 0 && r.cpa.inSeconds < 60 && r.cpa.distance < 0.75 * CABLE;
  if (r.band === "too-close" || cpaClosing) return pick("haul-off") ?? "haul-off";
  if (r.sheRakes || r.sheWillRake) return pick("bring-to-bear") ?? pick("haul-off") ?? "engage-abeam";
  if (r.iRake || r.iWillRake) return pick("rake") ?? "engage-abeam";
  // Worse hurt than she is, a careful captain stands off to his long guns' range; an eager one presses on (P11).
  if (r.temperament === "careful" && worseHurt(r)) { const p = pick("stand-off"); if (p) return p; }
  if (r.strategy === "weather-gauge" && r.gauge !== "mine" && r.range > 2.5 * CABLE) { const p = pick("weather-gauge"); if (p) return p; }
  if (r.range > R * 1.4) return (close ? pick("close") : null) ?? "engage-abeam";
  if (!close) return pick("stand-off") ?? "engage-abeam";
  return "engage-abeam";
}

export const codedStrategy = (l: Look): Strategy => strategyOn(ruleFactsOf(l, { about: "strategy", why: "start", options: [] }));
export const codedPlan = (l: Look, options: readonly string[]): PlanKind => planOn(ruleFactsOf(l, { about: "plan", why: "review", options: [...options] }));

/** The coded rules' answer on a record of the facts: all the weight on one option. */
export function rulesAnswer(r: RuleFacts): Answer {
  const chosen = r.about === "strategy" ? strategyOn(r) : planOn(r);
  return { probs: Object.fromEntries(r.options.map((o) => [o, o === chosen ? 1 : 0])), by: "rules" };
}

/** The coded rules' answer to a decision, from his look. */
export const codedAnswer = (l: Look, d: Decision): Answer => rulesAnswer(ruleFactsOf(l, d));
