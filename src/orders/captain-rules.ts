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
    out: outOf(l),
  };
}

type Wants = Pick<RuleFacts, "odds">;
type Ranging = Pick<RuleFacts, "odds" | "temperament" | "reach"> & Partial<Pick<RuleFacts, "out">>;

/** She has this share of her people out of action, and this many times his share: she is clearly the worse hurt. */
export const FINISH_SHARE = 0.1, FINISH_RATIO = 2;

/**
 * He goes in to finish her (the user's choice, 2026-12-08): a ship that keeps the range closes once
 * the enemy is clearly the worse hurt, her planking taking the worst of it (principle 3). Without it
 * the coded Apollo, keeping the range, lost one fight in twenty and fired away all her blank in two;
 * with it she won twenty of twenty, in 58 minutes on average.
 */
export const finishing = (r: Partial<Pick<RuleFacts, "out">>): boolean => !!r.out && r.out.hers >= FINISH_SHARE && r.out.hers >= FINISH_RATIO * r.out.mine;

/**
 * Whether he means to fight close, by the odds at long range alone (captain-by-the-labels.md, L2):
 * the worse off there closes, to reduce his disadvantage; the better off, or the equal, keeps the
 * range and his advantage with it (the user's principles 1, 1b and 2).
 */
export const closes = (r: Wants): boolean => r.odds.long < 1;
export const wantsClose = (l: Look): boolean => closes({ odds: oddsOf(l) });

/**
 * An eager captain who keeps the range engages abeam just outside carronade range (m): near enough
 * to hit with his long guns, far enough that he need not haul off (L5: at five cables the coded Apollo
 * fired away all her blank before the Circe was beaten): ESTIMATE.
 */
export const ENGAGE_OUTSIDE = 3.5 * CABLE;

/** The range he means to fight at (m): close in for a captain who wants it (nearer if eager), or long, within his long guns' reach. */
export function rangeFor(r: Ranging): number {
  if (closes(r)) return r.temperament === "eager" ? 1.75 * CABLE : 3 * CABLE;
  if (finishing(r)) return 1.75 * CABLE;
  return r.temperament === "eager" ? ENGAGE_OUTSIDE : Math.min(5 * CABLE, 0.85 * r.reach);
}
export const bestRange = (l: Look): number => rangeFor({ odds: oddsOf(l), temperament: l.c.temperament, reach: reachOf(l.v.cls).long, out: outOf(l) });

/** The share of each company ruled out of action (`RuleFacts.out`). */
function outOf(l: Look): RuleFacts["out"] {
  return { mine: harmOf(l.v).men / l.v.cls.complement, hers: harmOf(l.enemy).men / l.enemy.cls.complement };
}

/**
 * His strategy (L3): close, if he means to fight close. Otherwise he keeps the weather gauge if he
 * holds it, for the control of the engagement it gives (principle 2), and fights from leeward if he
 * does not. Temperament does not decide it: a raw crew closes whether its captain is eager or careful.
 */
export function strategyOn(r: RuleFacts): Strategy {
  if (closes(r)) return "close";
  return r.gauge === "mine" ? "weather-gauge" : "leeward";
}

/** "A great part" of a company out of action, as the brief says it (a fifth); under HEAVY.men (8%) is "a few". */
export const GREAT_PART = 0.2;

/**
 * His plan, by the seven rules of captain-by-the-labels.md (L4); the first that applies decides.
 * 1 to 3 are his reflexes, the same for every captain (V2): too close, he hauls off; a raking chance,
 * he takes it; raked, he brings his broadside to bear. Rule 4 is `closes`; 5 and 6 follow from it.
 * The weather-gauge plan is never chosen: he keeps the gauge he holds by his strategy's beam.
 */
export function planOn(r: RuleFacts): PlanKind {
  const pick = (...ps: PlanKind[]): PlanKind | null => ps.find((p) => r.options.includes(p)) ?? null;
  const cpaClosing = r.cpa.inSeconds > 0 && r.cpa.inSeconds < 60 && r.cpa.distance < 0.75 * CABLE;
  // 1. Inside the half-cable limit, or about to be.
  if (r.band === "too-close" || cpaClosing) return pick("haul-off") ?? "haul-off";
  // 2. A raking chance, by what he sees or by why he was asked.
  if (r.iRake || r.iWillRake || r.why === "rake-chance") { const p = pick("rake"); if (p) return p; }
  // 3. She rakes him, or will within the minute.
  if (r.sheRakes || r.sheWillRake || r.why === "raked") return pick("bring-to-bear", "haul-off") ?? "engage-abeam";
  const within = r.band === "carronade" || r.band === "close";
  // 5. He closes: unless badly hurt with her hardly touched, when he hauls off rather than be beaten.
  if (closes(r)) {
    if (r.out.mine >= GREAT_PART && r.out.hers < HEAVY.men) return pick("haul-off", "engage-abeam") ?? "engage-abeam";
    return (within ? pick("engage-abeam", "close") : pick("close", "engage-abeam")) ?? "engage-abeam";
  }
  // 6. He keeps the range, until she is clearly the worse hurt and he goes in to finish her; inside carronade
  // range he opens it, unless she is nearly beaten.
  if (finishing(r)) return (within ? pick("engage-abeam", "close") : pick("close", "engage-abeam")) ?? "engage-abeam";
  if (within) return (r.out.hers >= GREAT_PART ? pick("engage-abeam", "close") : pick("haul-off", "stand-off")) ?? "engage-abeam";
  return (r.temperament === "eager" ? pick("engage-abeam", "stand-off") : pick("stand-off", "engage-abeam")) ?? "engage-abeam";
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
