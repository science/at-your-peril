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
import { consortFacts } from "./consort.ts";
import { SHY_RANGE } from "./boarding-mind.ts";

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
  /** He presses a beaten or slack enemy (the convoy's escorts only: press.ts): he closes, whatever his odds. */
  pressing?: boolean;
  /**
   * Closing on her beyond his long reach (T66): for how long (s), the range gained in the last CHASE_WINDOW
   * (m; null until he has chased so long), and for how long the sail he crowded to press home has been set and
   * drawing (s; 0 while his people set it, null if he has not crowded sail). Absent when he is not chasing, and in the labelled situations, which were kept before it.
   */
  chase?: { seconds: number; gained: number | null; crowded: number | null };
  /**
   * The exchange lately (T67): the share of each company put out of action in the last EXCHANGE_WINDOW, and her
   * fire in it against the window before (null unless she fired FIRE_MIN rounds then and he has fired since).
   * Absent until he has fought so long, and in the labelled situations.
   */
  exchange?: { mine: number; hers: number; herFire: number | null };
  /**
   * The commodore's orders (T71, the-escorts-together.md; only under `--escorts coordinated`): his part, to hold her
   * broadside or to rake her; whether her broadside is turned on him, and on his consort, as he sees them both
   * (consort.ts, `threatens`). Absent when he fights alone (as now, or his consort beaten), and in the labelled situations.
   */
  consort?: { role: "hold" | "rake"; onMe: boolean; onConsort: boolean;
    /** The raker (T171): she sees the enemy press him, close aboard or raking him within her carronades' reach (consort.ts, `presses`). */
    pressed?: true };
  /** He has gone in to finish her, and nothing has told against it since (T67). */
  goingIn?: boolean;
  /** She may come as near as she likes: he would fight her on deck, or can't get away (boarding-mind.ts). */
  lets?: true;
}

/** His odds at long range and close in, from his look (`RuleFacts.odds`). */
export function oddsOf(l: Look): RuleFacts["odds"] {
  const mine = l.skill.gunnery ?? l.skill.training, hers = BELIEVED_GUNNERY[l.c.believes];
  return {
    long: (broadsideAt(l.v.cls, LONG_AT) * (0.2 + mine)) / Math.max(1, broadsideAt(l.enemy.cls, LONG_AT) * (0.2 + hers)),
    close: (broadsideAt(l.v.cls, CLOSE_AT) * (0.6 + 0.4 * mine)) / Math.max(1, broadsideAt(l.enemy.cls, CLOSE_AT) * (0.6 + 0.4 * hers)),
  };
}

/** The chase in hand as the rules read it (`RuleFacts.chase`; T66). */
export function chaseOf(l: Look): RuleFacts["chase"] {
  const ch = l.c.chase;
  if (!ch) return undefined;
  const t = l.world.t, back = ch.marks[0];
  const gained = back && t - back.t >= CHASE_WINDOW - 1e-6 ? back.range - l.f.range : null;
  return { seconds: t - ch.since, gained, crowded: ch.crowded === undefined ? null : ch.drawing === undefined ? 0 : t - ch.drawing };
}

/** Each side's men out of action and rounds fired now: a mark of the exchange (T67). */
export function exchangeMark(l: Look): { t: number; mine: number; hers: number; myShots: number; herShots: number } {
  const fired = (v: Look["v"]) => { const p = v.guns?.powder; return p ? p.issued - p.left : 0; };
  return { t: l.world.t, mine: harmOf(l.v).men, hers: harmOf(l.enemy).men, myShots: fired(l.v), herShots: fired(l.enemy) };
}

/** The exchange lately as the rules read it (`RuleFacts.exchange`; T67): undefined until he has a mark EXCHANGE_WINDOW old. */
export function exchangeOf(l: Look): RuleFacts["exchange"] {
  const marks = l.c.exchange?.marks;
  if (!marks?.length) return undefined;
  const now = exchangeMark(l);
  const at = (back: number) => { let m; for (const x of marks) if (x.t <= now.t - back + 1e-6) m = x; return m; };
  const a = at(EXCHANGE_WINDOW);
  if (!a) return undefined;
  const b = at(2 * EXCHANGE_WINDOW);
  const before = b ? a.herShots - b.herShots : 0;
  const herFire = b && before >= FIRE_MIN && now.myShots > a.myShots ? (now.herShots - a.herShots) / before : null;
  return { mine: (now.mine - a.mine) / l.v.cls.complement, hers: (now.hers - a.hers) / l.enemy.cls.complement, herFire };
}

/** The record of the facts the rules read for a decision, from his look. */
export function ruleFactsOf(l: Look, d: Pick<Decision, "about" | "why" | "options">): RuleFacts {
  const { f, c } = l;
  return {
    about: d.about, why: d.why, options: [...d.options], held: c.plan?.kind ?? null, strategy: c.strategy, temperament: c.temperament,
    range: f.range, band: f.band, gauge: f.gauge, cpa: { inSeconds: f.cpa.inSeconds, distance: f.cpa.distance },
    iRake: !!f.iRake, iWillRake: !!f.iWillRake, sheRakes: !!f.sheRakes, sheWillRake: !!f.sheWillRake,
    odds: oddsOf(l), reach: reachOf(l.v.cls).long,
    out: outOf(l), ...(c.pressing ? { pressing: true } : {}), ...(c.chase ? { chase: chaseOf(l) } : {}),
    ...(c.exchange ? { exchange: exchangeOf(l) } : {}), ...(c.goingIn ? { goingIn: true } : {}),
    ...(c.mind?.lets || c.mind?.stands ? { lets: true } : {}), ...withConsort(l),
  };
}

type Wants = Pick<RuleFacts, "odds">;
type Ranging = Pick<RuleFacts, "odds" | "temperament" | "reach"> & Partial<Pick<RuleFacts, "out" | "pressing" | "exchange" | "goingIn" | "consort">>;
const withConsort = (l: Look): Pick<RuleFacts, "consort"> => {
  const consort = consortFacts(l);
  return consort ? { consort } : {};
};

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
 * The exchange (ticket T67; the user, 2026-12-15: "a good upgrade to the captains"). He weighs the last
 * EXCHANGE_WINDOW: losing it is his own company taking EXCHANGE_SHARE and more, twice what hers took. Winning
 * it, with his own people in hand (under GREAT_PART out) and not losing it, is any of: she is clearly the worse
 * hurt over the fight (`finishing`); she took EXCHANGE_SHARE and twice his share lately; her fire has slackened to
 * SLACKENED of what it was while she takes harm lately, he no more than she; or he has gone in already and she is
 * still the worse hurt over the fight.
 * Winning, he goes in to GRAPE_RANGE to finish her, a closer too; losing, he does not (seed 16: the Apollo,
 * finishing by the harm from 45 minutes, kept three cables, and the fight ran on two hours more). ESTIMATES.
 */
export const EXCHANGE_WINDOW = 10 * 60, EXCHANGE_SHARE = 0.03, SLACKENED = 0.5, FIRE_MIN = 10;
/** Inside a cable and a half, where grape is loaded (tactics.ts, `CLOSE`), half a cable outside the too-close margin. */
export const GRAPE_RANGE = 1.25 * CABLE;
export const losing = (r: Partial<Pick<RuleFacts, "exchange">>): boolean =>
  !!r.exchange && r.exchange.mine >= EXCHANGE_SHARE && r.exchange.mine >= 2 * r.exchange.hers;
export function winning(r: Partial<Pick<RuleFacts, "out" | "exchange" | "goingIn">>): boolean {
  if ((r.out?.mine ?? 0) >= GREAT_PART || losing(r)) return false;
  const x = r.exchange;
  const taking = !!x && x.hers >= EXCHANGE_SHARE && x.hers >= 2 * x.mine;
  // Her fire falling while she takes harm lately, more than he: not while neither is touched (out of reach, or her guns not bearing).
  const slackened = !!x && x.herFire !== null && x.herFire <= SLACKENED && x.hers > 0 && x.mine <= x.hers;
  // Gone in, he holds to it while she is still the worse hurt over the fight.
  const holding = !!r.goingIn && (r.out?.hers ?? 0) >= (r.out?.mine ?? 0);
  return holding || finishing(r) || taking || slackened;
}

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

/**
 * The escorts together (T71, the-escorts-together.md): long shot, outside the sloop's carronades (about three cables)
 * and inside the long sixes' reach (about five), the range long guns favour against carronades (Douglas: "at long
 * ranges they are no match for long guns"). The holder keeps it on her beam, the raker on her quarter; the holder
 * closes to DRAW_RANGE, inside her carronades, to draw her broadside back when it is turned on the raker. ESTIMATES.
 */
export const HOLD_RANGE = 4 * CABLE, RAKE_RANGE = 4 * CABLE, DRAW_RANGE = 2 * CABLE;
const consortRange = (c: NonNullable<RuleFacts["consort"]>): number => c.role === "rake" ? RAKE_RANGE : c.onConsort ? DRAW_RANGE : HOLD_RANGE;

/** The range he means to fight at (m): grape range winning (T67); under the commodore's orders, his part's (T71); close in for a captain who wants it (nearer if eager), or long, within his long guns' reach. */
export function rangeFor(r: Ranging): number {
  if (r.pressing) return 1.75 * CABLE;
  if (winning(r)) return GRAPE_RANGE;
  if (r.consort) return Math.min(consortRange(r.consort), 0.85 * r.reach);
  if (closes(r)) return r.temperament === "eager" ? 1.75 * CABLE : 3 * CABLE;
  return r.temperament === "eager" ? ENGAGE_OUTSIDE : Math.min(5 * CABLE, 0.85 * r.reach);
}
/** The range he means to fight at: the rules', by the figure of his character (V4). */
export const bestRange = (l: Look): number => {
  const R =
    rangeFor({ odds: oddsOf(l), temperament: l.c.temperament, reach: reachOf(l.v.cls).long, out: outOf(l), ...(l.c.pressing ? { pressing: true } : {}), exchange: exchangeOf(l), goingIn: !!l.c.goingIn, ...withConsort(l) }) *
    (l.c.character?.range ?? 1);
  // Her people are too many for his: he keeps them at a distance (boarding-mind.ts).
  return l.c.mind?.shy ? Math.max(R, SHY_RANGE) : R;
};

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
  if (r.pressing || closes(r)) return "close";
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
/** Rule 1's condition: inside the half-cable limit, or about to be. */
const tooClose = (r: RuleFacts): boolean => !r.lets && (r.band === "too-close" || (r.cpa.inSeconds > 0 && r.cpa.inSeconds < 60 && r.cpa.distance < 0.75 * CABLE));
/** Rule 2's: a raking chance, by what he sees or by why he was asked, with raking among his options. */
const rakeChance = (r: RuleFacts): boolean => (r.iRake || r.iWillRake || r.why === "rake-chance") && r.options.includes("rake");
/** Rule 3's: she rakes him, or will within the minute. */
const beingRaked = (r: RuleFacts): boolean => r.sheRakes || r.sheWillRake || r.why === "raked";

/**
 * A chase that does not gain (ticket T66; the user, 2026-12-15: "a good upgrade to the captains"). At seed 18 of
 * the coded matches the Circe held "close" for 98 minutes at seven cables on a refitting Apollo, just beyond her
 * reach and so never pressing her, and never gained. A stern chase is a long chase: he gives it CHASE_LONG. Then,
 * having gained less than CHASE_GAIN in the last CHASE_WINDOW, he presses home under all the sail he can carry and
 * steers to cut her off; ten minutes more under it without gaining, he gives it up, hauls his wind and lies to,
 * refitting what he can, until she comes within his reach again (captain.ts). Not while he presses a beaten enemy:
 * that is his duty (press.ts). ESTIMATES: a cable in ten minutes is closing at about six tenths of a knot.
 */
export const CHASE_LONG = 10 * 60, CHASE_WINDOW = 10 * 60, CHASE_GAIN = CABLE;
const notGaining = (c: NonNullable<RuleFacts["chase"]>): boolean => c.gained !== null && c.gained < CHASE_GAIN;
export const pressesHome = (r: Pick<RuleFacts, "chase">): boolean => !!r.chase && r.chase.crowded === null && r.chase.seconds >= CHASE_LONG && notGaining(r.chase);
export const givesUpChase = (r: Pick<RuleFacts, "chase" | "pressing">): boolean =>
  !!r.chase && !r.pressing && r.chase.crowded !== null && r.chase.crowded >= CHASE_WINDOW && notGaining(r.chase);

/** Whether one of rules 1 to 3, his reflexes, decides: certain for every captain (the user, 2026-12-08). */
export const reflexOn = (r: RuleFacts): boolean => r.about === "plan" && (tooClose(r) || rakeChance(r) || beingRaked(r));

/** The raker comes down to draw the enemy off her consort, pressed (T171): his survival is her aim, until a great part of her own people are out. */
export const relieving = (r: Pick<RuleFacts, "consort" | "out" | "pressing">): boolean =>
  r.consort?.role === "rake" && !!r.consort.pressed && !r.pressing && r.out.mine < GREAT_PART;

export function planOn(r: RuleFacts): PlanKind {
  const pick = (...ps: PlanKind[]): PlanKind | null => ps.find((p) => r.options.includes(p)) ?? null;
  // 1. Inside the half-cable limit, or about to be.
  if (tooClose(r)) return pick("haul-off") ?? "haul-off";
  // 2. A raking chance.
  if (rakeChance(r)) return "rake";
  // 3. She rakes him, or will within the minute.
  if (beingRaked(r)) return pick("bring-to-bear", "haul-off") ?? "engage-abeam";
  // The commodore's orders (T71): the raker hauls off when the broadside is turned on her, unless she presses a beaten
  // sloop; winning, either goes in as any captain does (rule 6); else each takes his station, the holder on her beam
  // and the raker on her quarter (routines.ts, the beam he keeps).
  if (r.consort) {
    // Her consort pressed, she crosses the enemy's bows or stern, though the broadside is turned on her: that is to draw it (T171).
    if (relieving(r) && r.options.includes("rake")) return "rake";
    if (r.consort.role === "rake" && r.consort.onMe && !r.pressing) return pick("haul-off") ?? "haul-off";
    if (!winning(r)) return pick("engage-abeam") ?? "engage-abeam";
  }
  const within = r.band === "carronade" || r.band === "close";
  // 5. He closes: unless badly hurt with her hardly touched, when he hauls off rather than be beaten.
  if (closes(r)) {
    if (r.out.mine >= GREAT_PART && r.out.hers < HEAVY.men) return pick("haul-off", "engage-abeam") ?? "engage-abeam";
    return (within ? pick("engage-abeam", "close") : pick("close", "engage-abeam")) ?? "engage-abeam";
  }
  // 6. He keeps the range, until he is winning (she clearly the worse hurt, or the exchange his: T67) and he goes in
  // to finish her; inside carronade range he opens it, unless she is nearly beaten.
  if (winning(r)) return (within ? pick("engage-abeam", "close") : pick("close", "engage-abeam")) ?? "engage-abeam";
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

/** The weight on the rules' choice of strategy and plan, for a captain who varies (V2; the user: "about three in four, as a start"). */
export const DOCTRINE = 0.75;
/** How much more each time she has stood to cross him he leans to keeping his broadside on her (V5): ESTIMATE. */
export const CROSSING_LEAN = 0.5;

/** What bends a varying captain's answer from the rules' plain choice (V2, V3, V5). */
export interface Leaning {
  /** The weight on the rules' choice. */
  doctrine: number;
  /** The extra weight of the plan in hand, on a routine review (V3). */
  hold: number;
  /** How often she has stood to cross his bow or stern this fight (V5). */
  crossings: number;
  /** Raked lately at his bow or his stern (V5): he does not offer the same end by choice. */
  raked: { bow: boolean; stern: boolean };
  /** The rules' choice when the plan in hand was taken: while they still choose it, nothing has changed, and the plan holds (V3). */
  then?: string;
}

/**
 * The plans that are sound in the situation besides the rules' choice: closing or engaging abeam, and
 * standing off only for a ship that keeps the range (a raw crew can hardly hit at long range: standing
 * off, the Circe dragged fights past the time allowed); hauling off only with cause (hurt, or a ship
 * that keeps the range within her carronades). Raking and bringing the broadside to bear belong to
 * the reflexes; the weather-gauge plan is never chosen.
 */
function soundPlans(r: RuleFacts): string[] {
  // Under the commodore's orders he does not close, stand off or haul off by whim: his part is his station (T71).
  if (r.consort) return [];
  const within = r.band === "carronade" || r.band === "close";
  const sound = closes(r) ? ["close", "engage-abeam"] : ["close", "engage-abeam", "stand-off"];
  if (r.out.mine >= HEAVY.men || (!closes(r) && within)) sound.push("haul-off");
  return sound.filter((o) => r.options.includes(o));
}

/**
 * The coded rules' answer, with weights, for a captain who varies (captain-by-the-labels.md, V2): the
 * rules' choice carries `doctrine`, the other sound options share the rest, more of it to keeping his
 * broadside on her the more often she has stood to cross him (V5), none to turning to her an end she
 * raked lately (V5). The reflexes stay certain. On a routine review the plan in hand gains `hold` (V3),
 * unless the rules have come to choose otherwise since it was taken: that is cause to change it.
 */
export function weighedAnswer(r: RuleFacts, k: Leaning): Answer {
  const plain = rulesAnswer(r);
  if (reflexOn(r)) return plain;
  const chosen = r.about === "strategy" ? strategyOn(r) : planOn(r);
  const barred = (o: string) => (k.raked.stern && (o === "haul-off" || o === "stand-off")) || (k.raked.bow && o === "close");
  const others = (r.about === "strategy" ? r.options : soundPlans(r)).filter((o) => o !== chosen && !barred(o));
  const lean = (o: string) => (o === "engage-abeam" ? 1 + CROSSING_LEAN * k.crossings : 1);
  const spread = others.reduce((t, o) => t + lean(o), 0);
  const probs: Record<string, number> = Object.fromEntries(r.options.map((o) => [o, 0]));
  probs[chosen] = others.length ? k.doctrine : 1;
  for (const o of others) probs[o] = ((1 - k.doctrine) * lean(o)) / spread;
  const unchanged = k.then === undefined || k.then === chosen;
  if (r.about === "plan" && r.why === "review" && unchanged && r.held && r.options.includes(r.held)) probs[r.held] = (probs[r.held] ?? 0) + k.hold;
  const total = Object.values(probs).reduce((t, p) => t + p, 0);
  for (const o of Object.keys(probs)) probs[o] = probs[o]! / total;
  return { probs, by: "rules" };
}
