/**
 * The coded rules: the captain's questions answered by rule on the same facts Jev is given
 * (the-opposing-captain.md, "The coded rules"). They decide offline, in tests and in par, and stand
 * in when no answer has come. Written for any ship with her own guns and people, not for the Circe
 * by name: commanding the Apollo with a skilled crew and 18-pounders, they choose to stand off.
 */
import { CABLE } from "../core/units.ts";
import { HEAVY, harmOf, type Answer, type Belief, type Decision, type Look, type PlanKind, type Strategy } from "./captain.ts";
import { broadsideAt, reachOf } from "./tactics.ts";

/** How well he takes the other ship's people to lay their guns, by what he believes of them (ESTIMATES). */
export const BELIEVED_GUNNERY: Record<Belief, number> = { smart: 0.7, raw: 0.15, unknown: 0.5 };
/** Ranges he weighs for "at long range" and "close in" (m). */
const LONG_AT = 900, CLOSE_AT = 250;

/**
 * Whether his guns do better close in than at long range, against hers: each broadside weighed by
 * the guns that carry, and by how well its people lay them. Far off a raw crew misses much more
 * than a skilled one; close in nearly anyone hits (ESTIMATES).
 */
export function wantsClose(l: Look): boolean {
  const mine = l.skill.gunnery ?? l.skill.training, hers = BELIEVED_GUNNERY[l.c.believes];
  const atLong = (broadsideAt(l.v.cls, LONG_AT) * (0.2 + mine)) / Math.max(1, broadsideAt(l.enemy.cls, LONG_AT) * (0.2 + hers));
  const atClose = (broadsideAt(l.v.cls, CLOSE_AT) * (0.6 + 0.4 * mine)) / Math.max(1, broadsideAt(l.enemy.cls, CLOSE_AT) * (0.6 + 0.4 * hers));
  return atClose > atLong;
}

/** The range he means to fight at (m): close in for a captain who wants it (nearer if eager), or long, within his long guns' reach. */
export function bestRange(l: Look): number {
  if (wantsClose(l)) return l.c.temperament === "eager" ? 1.75 * CABLE : 3 * CABLE;
  return Math.min(5 * CABLE, 0.85 * reachOf(l.v.cls).long);
}

/** Worse hurt than her by this much, as shares of each company out of action (ESTIMATE). */
const WORSE_HURT = 1.5;

/** The umpires have ruled him worse hurt than her: a heavy share of his people out, and half again hers. */
export function worseHurt(l: Look): boolean {
  const mine = harmOf(l.v).men / l.v.cls.complement, hers = harmOf(l.enemy).men / l.enemy.cls.complement;
  return mine >= HEAVY.men && mine >= WORSE_HURT * hers;
}

export function codedStrategy(l: Look): Strategy {
  if (!wantsClose(l)) return "leeward";
  return l.c.temperament === "eager" ? "close" : "weather-gauge";
}

export function codedPlan(l: Look, options: readonly string[]): PlanKind {
  const { f, c } = l;
  const pick = (p: PlanKind): PlanKind | null => (options.includes(p) ? p : null);
  const close = wantsClose(l), R = bestRange(l);
  const cpaClosing = f.cpa.inSeconds > 0 && f.cpa.inSeconds < 60 && f.cpa.distance < 0.75 * CABLE;
  if (f.band === "too-close" || cpaClosing) return pick("haul-off") ?? "haul-off";
  if (f.sheRakes || f.sheWillRake) return pick("bring-to-bear") ?? pick("haul-off") ?? "engage-abeam";
  if (f.iRake || f.iWillRake) return pick("rake") ?? "engage-abeam";
  // Worse hurt than she is, a careful captain stands off to his long guns' range; an eager one presses on (P11).
  if (c.temperament === "careful" && worseHurt(l)) { const p = pick("stand-off"); if (p) return p; }
  if (c.strategy === "weather-gauge" && f.gauge !== "mine" && f.range > 2.5 * CABLE) { const p = pick("weather-gauge"); if (p) return p; }
  if (f.range > R * 1.4) return (close ? pick("close") : null) ?? "engage-abeam";
  if (!close) return pick("stand-off") ?? "engage-abeam";
  return "engage-abeam";
}

/** The coded rules' answer to a decision: all the weight on one option. */
export function codedAnswer(l: Look, d: Decision): Answer {
  const chosen = d.about === "strategy" ? codedStrategy(l) : codedPlan(l, d.options);
  return { probs: Object.fromEntries(d.options.map((o) => [o, o === chosen ? 1 : 0])), by: "rules" };
}
