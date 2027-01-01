/**
 * The opposing captain (docs/design/the-opposing-captain.md): one agent for the Circe's captain,
 * master and crew, a commander under the five rules of `commander.ts`.
 *
 * Three levels:
 *
 * 1. **The plan,** chosen seldom from a closed list (`PLANS`): close her, engage abeam, stand off,
 *    take the weather gauge, rake her, bring the broadside to bear, haul off. And above it his
 *    **strategy**, asked as doctrine: the weather gauge, to leeward at long range, or close.
 * 2. **The routine** (`routines.ts`): each plan carried out by code, every few seconds, through the
 *    order system, with its own test of success and of the assumptions it rests on.
 * 3. **The tripwires:** reflexes, coded and at once (inside the half-cable limit, or about to be);
 *    alarms (about to be raked, a raking chance, she alters course, the plan failed or done), each
 *    raising a decision; and a review every three minutes.
 *
 * **A decision** is raised at a moment and falls due a fixed time later, his time to think: 10 s
 * for an alarm, 30 for a review or his strategy (ESTIMATES, to be measured). Whoever answers
 * (Jev or Claude, through a provider in the cli layer, which puts the answer on the record before
 * it falls due) gives a probability for each option; the choice is drawn with his own dice when it
 * falls due. Unanswered when due, the coded rules answer (`codedAnswer`): in tests, offline, in par.
 * So history depends only on the game time, never on how fast an answer came: the clock waits for
 * a live provider (`awaitingAnswer`, read by src/time).
 */
import * as Maths from "../core/maths.ts";
import { norm180 } from "../core/angles.ts";
import { bearingTo, rangeTo, windwardOf } from "../core/relative.ts";
import { CABLE, KNOT, NAUTICAL_MILE, toKnots } from "../core/units.ts";
import type { Env } from "../sailing/step.ts";
import type { GunSide } from "../ship/guns.ts";
import type { CrewSkill } from "../ship/types.ts";
import type { Said } from "./boat-officer.ts";
import { CHASE_WINDOW, DOCTRINE, EXCHANGE_WINDOW, exchangeMark, givesUpChase, planOn, pressesHome, relieving, winning, rulesAnswer, ruleFactsOf, weighedAnswer, type Leaning } from "./captain-rules.ts";
import { Rng } from "../core/rng.ts";
import { ensureGuns } from "./guns.ts";
import { ceaseFiring } from "./firing.ts";
import { issueOrder, issueOrders } from "./orders.ts";
import { beatRetreat } from "./quarters.ts";
import { pressing } from "./pressing.ts";
import { hasStruck } from "./strike.ts";
import { refitWanted } from "./refit.ts";
import { BRACED, menOut } from "./rulings.ts";
import { captainDice, LIGHT_WAY_KN, chaseSail, fightingSail, runRoutine, runWindward, sailable, sailOrders, workGuns, type RoutineStatus } from "./routines.ts";
import { sightOf } from "./sight.ts";
import { windwardChoice, windwardFacts, type WindwardHow } from "./windward-fight.ts";
import { GATHER_ON } from "./convoy.ts";
import { CLOSE, factsOf, FORESEE_S, reachOf, TOO_CLOSE, type Facts, type ShipSeen } from "./tactics.ts";
import { answersHer, type BoardMind } from "./boarding-mind.ts";
import { openEnemy } from "./laying-on.ts";
import { runsPast } from "./picket.ts";
import { DT, rngOf, seedFor, type Vessel, type World } from "./world.ts";
import { captainSweeps, inSweeps, sweepsOut } from "./sweeps.ts";

export const PLANS = ["close", "engage-abeam", "stand-off", "weather-gauge", "rake", "bring-to-bear", "haul-off"] as const;
export type PlanKind = (typeof PLANS)[number];
/** An escort's part under the commodore's orders (T71): the brig holds the enemy's broadside, the lugger rakes her. */
export interface Consort {
  role: "hold" | "rake";
  with: string;
  /** The raker: recalled by the holder's signal to close him, until he signals her to her station again (T71, E5). */
  recalled?: boolean;
  /** The holder: the last signal he made her, and since when what would change it has held (s). */
  signalled?: "recall" | "station";
  since?: number;
  /** The raker: the holder's hoist she is reading and when she will have read it, and those she has answered. */
  reading?: { serial: number; lookAt: number };
  answered?: number[];
  /** The raker, coming down to draw the enemy off her consort (T171, 4): this time of it told, and when our first lieutenant last told one. */
  down?: { now?: true; told?: number };
}
export const STRATEGIES = ["weather-gauge", "leeward", "close"] as const;
export type Strategy = (typeof STRATEGIES)[number];

/** Why a decision was raised. */
export type Why = "start" | "review" | "raked" | "rake-chance" | "she-altered" | "assumption" | "succeeded" | "reflex" | "ruling";
export const ALARMS: readonly Why[] = ["raked", "rake-chance", "she-altered", "assumption", "succeeded", "ruling"];

/** His time to think (s): an alarm, and a review or his strategy (ESTIMATES, the user's "worth using as a guess"). */
export const THINK_ALARM = 10;
export const THINK_REVIEW = 30;
/** How often he reviews his plan with nothing else to prompt it (s). */
export const REVIEW_EVERY = 180;
/** How often he looks about him and works his routine (s). */
export const LOOK_EVERY = 2;
/** She has altered course by this much since his plan began (deg). */
export const ALTERED = 45;
/** An alarm of one kind is not raised again within this long (s), save being raked: he does not dither. */
export const ALARM_QUIET = 60;

export interface Plan {
  kind: PlanKind;
  since: number;
  /** Her beam he keeps (90 her starboard beam, -90 her larboard), when the plan keeps one. */
  beam?: number;
  /** The range he means to hold or reach (m). */
  range?: number;
  /** Raking: across her bow or her stern, and whether he has come to his raking course. */
  rake?: "bow" | "stern";
  crossing?: boolean;
  /** What he saw as the plan began: her heading, the range, how far to windward of her (m). */
  herHeading: number;
  range0: number;
  windward0: number;
  /** The holder, making all sail to come up with the raker, threatened (T205, consort.ts): until he is within reach. */
  comingUp?: true;
  /** The orders he gave for it last, by a key, so they are not given again each look. */
  issued?: string;
  /** A slow captain's change wanted within the plan (the-imperfect-captain.md): when his delay is up (s). */
  wanting?: number;
  /** Light airs: since when he has stood on for way rather than tack (routines.ts, `standsOnForWay`). */
  standingOn?: number;
  /** A range the rules have given him other than the plan's, and since when, until it has held long enough (`settledRange`). */
  rangeWanted?: { m: number; since: number };
  /** Since when its success has held (s), for those that must hold a while. */
  holding?: number;
  /** Since when his broadside has not borne on her, within reach, while he engages (s): he turns it to her (routines.ts). */
  unborne?: number;
  /** Passing her on a counter-course within reach, he keeps his broadside on her until he has come round to her course (routines.ts). */
  passing?: boolean;
  /** A buoy or boat he is bearing away to pass clear of, until it is abaft his beam (routines.ts, `clearHeading`). */
  clear?: string;
  /** The canvas he set for a plan he steers himself, by a key. */
  sail?: string;
  /** His courses hauled up for the fight with that canvas (T125; routines.ts, `sailOrders`). */
  coursesUp?: true;
  /** His harm as ruled when the plan began or was last reconsidered: a heavy ruling since raises an alarm. */
  harm0?: Harm;
  /** He took in canvas for this plan because his heel held his guns from her (routines.ts, `fightingSail`). */
  shortened?: boolean;
  /** The coded rules' choice when he took it or last kept it (V3): while they choose the same, he has no cause to change. */
  then?: string;
  /** An escort gone too far from the merchants in his care, steering back to them (routines.ts, `coverGuard`). */
  guarding?: boolean;
}

/** A probability for each option, and who gave them. */
export interface Answer {
  probs: Record<string, number>;
  by: "jev" | "claude" | "rules";
  /** Jev's confidence in its answer, when Jev gave it. */
  confidence?: number;
  /** Wall time the provider took (ms). */
  ms?: number;
}

export interface Decision {
  id: number;
  about: "strategy" | "plan";
  why: Why;
  raised: number;
  due: number;
  options: string[];
  facts: Facts;
  answer?: Answer;
}

/** A decision taken: what was chosen, and by whom. */
export interface Decided extends Decision {
  chosen: string;
  by: Answer["by"];
}

/** What he believes of the other ship's people: the rumour he heard, if any (the-opposing-captain.md, "What he believes"). */
export type Belief = "smart" | "raw" | "unknown";

export interface Captain {
  kind: "captain";
  /**
   * Struck down and carried below (T139 part 4, with --nerve and real damage; wounded.ts): his second has the deck and
   * fights her by the same rules. Absent, he stands.
   */
  down?: { t: number; by: string };
  /** The ship he fights (id). */
  enemy: string;
  temperament: "eager" | "careful";
  believes: Belief;
  /** He fights only once told to (the exercise's start); until then he lies as he is. */
  fighting: boolean;
  strategy: Strategy | null;
  plan: Plan | null;
  pending: Decision | null;
  decided: Decided[];
  /** His character, if he varies (V4); none for par's Apollo, who takes the rules' choice plainly. */
  character?: Character;
  /** What he has learned of the player this fight (V5). */
  learnt: Learnt;
  /** What his strategy was chosen on, to know a great change (V3). */
  basis?: Basis;
  nextLook: number;
  nextReview: number;
  /** The alarms whose condition held at his last look: one is raised as it comes on, not while it lasts. */
  alarmed: Partial<Record<Why, boolean>>;
  /** When each kind of alarm was last raised (s). */
  lastRaised: Partial<Record<Why, number>>;
  /** He presses a beaten or slack enemy, closing whatever his odds (press.ts, the-convoy-orders.md, 8). */
  pressing?: boolean;
  /** What he keeps in his head about boarding and being boarded (boarding-mind.ts): only where a ship may be laid aboard while she fights. */
  mind?: BoardMind;
  /** An escort making for a prize of ours to retake her (retake.ts); and done with it, to think again. */
  /** He lays his beaten enemy aboard to take her (press.ts, ticket T22): his plans and the fight's reflexes are put by. */
  boarding?: boolean;
  retaking?: string;
  retakeDone?: boolean;
  /** What his routine reported at his last look. */
  status?: RoutineStatus;
  /**
   * Her lost to sight (fog-for-every-ship.md, model 4): since when he has searched, and where he
   * stands for, where she would be by her last course and speed when he lost her. Absent while she is seen.
   */
  search?: {
    since: number; x: number; y: number;
    /** What he heard that set him searching again, having given up (the-convoy-orders.md, 9). */
    heard?: "gun" | "bell";
    /** Eager, sweeping across her last course: the leg and when it ends. */
    sweep?: { leg: number; until: number };
    /** Given up: when, the half hour last struck, and whether he has come to his duty. */
    gaveUp?: number; bell?: number; atDuty?: boolean;
  };
  /** Where he first looked about him: the exercise's start, his duty when he gives up a search. */
  home?: { x: number; y: number };
  /** Hauling off to refit (C7): he has handed the ship to his master until she is refitted or he is pressed. */
  refit?: true;
  /**
   * Closing on her beyond his long reach (T66): since when, the range every CHASE_MARK s over the last
   * CHASE_WINDOW, and since when he has crowded sail to press home. Absent when he is not chasing.
   */
  chase?: { since: number; marks: { t: number; range: number }[]; crowded?: number; drawing?: number };
  /** When he gave up a chase that did not gain (T66): he lies to, refitting what he can, until she comes within his reach. */
  gaveUp?: number;
  /** The exchange (T67): each side's men out and rounds fired every CHASE_MARK s over the last two EXCHANGE_WINDOWs. */
  exchange?: { marks: { t: number; mine: number; hers: number; myShots: number; herShots: number }[] };
  /** He has gone in to finish her, winning the exchange (T67): held until he loses it or his own people are no longer in hand. */
  goingIn?: boolean;
  /**
   * A haul-off of his has failed to open the range (docs/review/vigilante-fight-analysis.md, item 4): hauling off
   * again he crowds sail to open it, as in a chase, until one succeeds.
   */
  crowdToOpen?: boolean;
  /**
   * The commodore's orders before the action (T71, the-escorts-together.md; only under `--escorts coordinated`): his
   * part, to hold the enemy's broadside at long shot or to rake her from her quarter, and the consort he fights with.
   * Held in his own mind: what he knows of the consort in the fight is his own sight of her, and her signals.
   */
  consort?: Consort;
  /** The weatherly escort (T171, windward-fight.ts): she runs to windward, or alone keeps the weather gauge, since when, and whether our officers have told it. */
  windward?: { how: WindwardHow; since: number; told?: true };
  /** His judgement of the range (the-imperfect-captain.md): his error, a share of the range, and when he made it. */
  judged?: { e: number; t: number };
  /** How many orders he has given, and how often he has been inside the half-cable limit (looks). */
  orders: number;
  fouls: number;
  nextId: number;
}

export function createCaptain(enemy: string, opts: { temperament?: Captain["temperament"]; believes?: Belief; fighting?: boolean; character?: Character } = {}): Captain {
  return {
    kind: "captain", enemy, temperament: opts.temperament ?? "eager", believes: opts.believes ?? "unknown", fighting: opts.fighting ?? true,
    strategy: null, plan: null, pending: null, decided: [], nextLook: 0, nextReview: Infinity, alarmed: {}, lastRaised: {}, orders: 0, fouls: 0, nextId: 1,
    ...(opts.character ? { character: opts.character } : {}), learnt: { crossings: 0, standing: false, raked: { bow: -Infinity, stern: -Infinity } },
  };
}

/** The captain commanding a vessel, if she has one. */
export function captainOf(v: Vessel | undefined | null): Captain | null {
  const c = v?.officer;
  return c?.kind === "captain" ? c : null;
}

/** Everything his routines and rules work from at one look. */
export interface Look {
  world: World;
  v: Vessel;
  c: Captain;
  enemy: Vessel;
  me: ShipSeen;
  her: ShipSeen;
  f: Facts;
  skill: CrewSkill;
  /** The range in `f` as he judges it, a share of the truth (the-imperfect-captain.md); unset, the truth. */
  judge?: number;
}

export function lookOf(world: World, v: Vessel, c: Captain): Look | null {
  const enemy = world.ships.find((s) => s.id === c.enemy);
  if (!enemy) return null;
  const me = sightOf(world, v, v)!, her = sightOf(world, v, enemy);
  if (!her) return null; // his people have never seen her
  const f = factsOf(me, her, { from: world.wind.meanDir, kn: toKnots(world.wind.meanSpeed) }, world.t, foreseeOf(c, world.t));
  // A rake he must turn for, with too little way to come round in time, is no chance to him (`turnsToRake`).
  if (f.iWillRake && !turnsToRake(f, toKnots(Maths.hypot(me.east, me.north)))) f.iWillRake = null;
  return { world, v, c, enemy, me, her, f, skill: v.ship.crew };
}

/**
 * With less way than this (kn) he does not turn for a rake he foresees (docs/review/vigilante-fight-analysis.md, item
 * 3): in the user's fight, force 2, he chose to rake making under a knot and lay turning with his broadside off her.
 * Close aboard (tactics.ts, CLOSE) he still does; a rake that bears already needs no turn. ESTIMATE.
 */
export const RAKE_WAY = LIGHT_WAY_KN;
export const turnsToRake = (f: Pick<Facts, "range">, wayKn: number): boolean => wayKn >= RAKE_WAY || f.range <= CLOSE;

/** The options open to him for a plan, from what he sees: a closed list, the plans that make no sense now left out. */
export function planOptions(f: Facts, relieving = false): PlanKind[] {
  return PLANS.filter((p) => {
    switch (p) {
      case "rake": return relieving || !!(f.iRake || f.iWillRake);
      case "bring-to-bear": return !f.mySide || !!f.sheRakes || !!f.sheWillRake;
      case "close": return f.range > 2 * CABLE;
      case "stand-off": return f.band !== "beyond";
      case "weather-gauge": return f.gauge !== "mine";
      default: return true;
    }
  });
}

/** The options open to him now. The raker who sees her consort pressed (T171) may stand to rake the sloop from wherever she lies. */
const optionsNow = (l: Look): PlanKind[] => planOptions(l.f, relieves(l));
const relieves = (l: Look): boolean => relieving(ruleFactsOf(l, { about: "plan", why: "review", options: [] }));

/** Begin a plan. */
/** What the umpires have ruled against a ship: men out of action, guns dismounted, and spars (a mast, the wheel, a set of braces). */
export interface Harm { men: number; guns: number; spars: number }

export function harmOf(v: Vessel): Harm {
  const r = v.rulings;
  if (!r) return { men: 0, guns: 0, spars: 0 };
  return { men: menOut(v), guns: r.dismounted.length, spars: r.log.filter((x) => x.mast || x.wheel || (x.cut && BRACED.has(x.cut))).length };
}

/**
 * A heavy ruling against him (the-opposing-captain.md, the alarms; P11): since `before`, a spar (a mast,
 * the wheel, a set of braces), this many guns dismounted, or this share of his company out of action:
 * ESTIMATES.
 */
export const HEAVY = { guns: 2, men: 0.08 } as const;

export function heavyRuling(v: Vessel, before: Harm): boolean {
  const now = harmOf(v);
  return now.spars > before.spars || now.guns - before.guns >= HEAVY.guns || now.men - before.men >= HEAVY.men * v.cls.complement;
}

export function startPlan(l: Look, kind: PlanKind): Plan {
  const plan: Plan = {
    kind, since: l.world.t, herHeading: l.her.heading, range0: l.f.range, windward0: windwardOf(l.me, l.her, l.f.wind.from), harm0: harmOf(l.v),
  };
  l.c.plan = plan;
  return plan;
}

function raise(l: Look, about: Decision["about"], why: Why, options: string[], think: number): void {
  const c = l.c;
  c.pending = { id: c.nextId++, about, why, raised: l.world.t, due: l.world.t + think * (c.character?.think ?? 1), options, facts: l.f };
}

/**
 * His character, drawn for each game (captain-by-the-labels.md, V4): a captain who varies has one; par's
 * Apollo, and the captains of most tests, have none and take the rules' choice plainly.
 */
export interface Character {
  /** The weight on the rules' choice of strategy and plan (V2). */
  doctrine: number;
  /** The range he likes to fight at: a figure on the rules' range. */
  range: number;
  /** How far ahead he takes alarm at a ship standing to cross his bow or stern (s). */
  alarm: number;
  /** How long he thinks: a figure on the time to think. */
  think: number;
  /** How strongly the plan in hand holds him on a routine review (V3): its extra weight. */
  hold: number;
  /**
   * How well he judges the range by eye (the-imperfect-captain.md): the spread of his error, a share of the range.
   * Unset, he judges it exactly (captains made before it, and par's).
   */
  eye?: number;
  /** How slow he is to act on a change he wants within the plan he has: the mean of his delay (s). Unset, at once. */
  react?: number;
}

/** The bounds his figures are drawn within (the plan: a quarter either way; 40 to 90 s; half as long to half as long again). */
export const CHARACTER_BOUNDS = { range: [0.75, 1.25], alarm: [40, 90], think: [0.5, 1.5], hold: [2, 4], eye: [0.05, 0.2], react: [5, 30] } as const;

/** His character, drawn evenly within its bounds. */
export function drawCharacter(rng: Rng): Character {
  const between = ([a, b]: readonly [number, number]) => a + (b - a) * rng.next();
  const ch: Character = { doctrine: DOCTRINE, range: between(CHARACTER_BOUNDS.range), alarm: Math.round(between(CHARACTER_BOUNDS.alarm)), think: between(CHARACTER_BOUNDS.think), hold: between(CHARACTER_BOUNDS.hold) };
  // Drawn after the others, so that each captain's earlier figures are as they were.
  return { ...ch, eye: between(CHARACTER_BOUNDS.eye), react: between(CHARACTER_BOUNDS.react) };
}

/**
 * He judges the range again this often (s), his error drifting with this time constant (s): a captain looks at his
 * enemy, takes her masthead's angle or her look by eye, and holds to what he made of it. ESTIMATES.
 */
export const JUDGE_EVERY = 30, JUDGE_TAU = 180;

/**
 * The range as he judges it, as a share of the truth (the-imperfect-captain.md): 1 for a captain who judges exactly;
 * for one with an eye, an error about his figure that drifts as he looks again, from his own dice.
 */
export function rangeJudgement(world: World, v: Vessel, c: Captain): number {
  const eye = c.character?.eye;
  if (!eye) return 1;
  const z = () => Math.max(-2.5, Math.min(2.5, captainDice(world, v).normal()));
  if (!c.judged) c.judged = { e: eye * z(), t: world.t };
  else if (world.t - c.judged.t >= JUDGE_EVERY - 1e-9) {
    const rho = Maths.exp(-(world.t - c.judged.t) / JUDGE_TAU);
    c.judged = { e: rho * c.judged.e + eye * Math.sqrt(1 - rho * rho) * z(), t: world.t };
  }
  return Math.max(0.5, 1 + c.judged.e);
}

/** His look with the range as he judges it, and the judgement kept for the station he gives (routines.ts). */
function judgedLook(l: Look): Look {
  const k = rangeJudgement(l.world, l.v, l.c);
  return k === 1 ? l : { ...l, f: { ...l.f, range: l.f.range * k }, judge: k };
}

/** What he has learned of the player this fight (V5). */
export interface Learnt {
  /** How often she has stood to cross his bow or stern, and whether she was doing so at his last look. */
  crossings: number;
  standing: boolean;
  /** When she last raked him at his bow and at his stern (s). */
  raked: { bow: number; stern: number };
}

/** Each time she has stood to cross him, he looks this much further ahead for it (s), up to FORESEE_MAX; raked within RAKED_MEMORY (s), he looks as far as he can. ESTIMATES. */
export const CROSSING_ALARM = 15, FORESEE_MAX = 120, RAKED_MEMORY = 600;

/** How far ahead he looks for her standing to cross his bow or stern (s): his figure, lengthened by what he has learned (V4, V5). */
export function foreseeOf(c: Pick<Captain, "character" | "learnt">, t: number): number {
  const ch = c.character;
  if (!ch) return FORESEE_S;
  const lately = Math.max(c.learnt.raked.bow, c.learnt.raked.stern);
  if (t - lately < RAKED_MEMORY) return FORESEE_MAX;
  return Math.min(FORESEE_MAX, ch.alarm + CROSSING_ALARM * c.learnt.crossings);
}

/** What bends his answer from the rules' plain choice now (V2, V3, V5). */
function leaningOf(c: Captain, ch: Character, t: number): Leaning {
  return {
    doctrine: ch.doctrine, hold: ch.hold, crossings: c.learnt.crossings, raked: { bow: t - c.learnt.raked.bow < RAKED_MEMORY, stern: t - c.learnt.raked.stern < RAKED_MEMORY },
    ...(c.plan?.then !== undefined ? { then: c.plan.then } : {}),
  };
}

/** The answer a decision is drawn from: the live one given, or the coded rules', with weights if he has a character. */
export function answerFor(l: Look, d: Decision): Answer {
  if (d.answer && Object.values(d.answer.probs).some((p) => p > 0)) return d.answer;
  const r = ruleFactsOf(l, d);
  return l.c.character ? weighedAnswer(r, leaningOf(l.c, l.c.character, l.world.t)) : rulesAnswer(r);
}

/** He counts her standing to cross him, once each time it comes on, and the end she rakes (V5). */
function learn(l: Look): void {
  const k = l.c.learnt, standing = !!(l.f.sheWillRake || l.f.sheRakes);
  if (standing && !k.standing) k.crossings++;
  k.standing = standing;
  if (l.f.sheRakes) k.raked[l.f.sheRakes] = l.world.t;
}

/** What his strategy was chosen on: who held the gauge, his share out of action, whether half his powder was gone (V3); since when the gauge has been the other's. */
interface Basis { gauge: Facts["gauge"]; out: number; halfSpent: boolean; flipped?: number }

/** The gauge counts as won or lost once it has changed hands for this long (s): ships abeam pass it back and forth. ESTIMATE. */
export const GAUGE_HELD = 120;

function basisOf(l: Look): Basis {
  const p = ensureGuns(l.v).powder;
  return { gauge: l.f.gauge, out: harmOf(l.v).men / l.v.cls.complement, halfSpent: !!p && p.left <= p.issued / 2 };
}

/** A great change since his strategy was chosen: the gauge won or lost, a heavy part of his people out, half his powder gone (V3). */
function greatChange(l: Look, b: Basis): boolean {
  const now = basisOf(l);
  const flipped = (b.gauge === "mine" && now.gauge === "hers") || (b.gauge === "hers" && now.gauge === "mine");
  if (flipped) b.flipped ??= l.world.t; else delete b.flipped;
  const gauge = b.flipped !== undefined && l.world.t - b.flipped >= GAUGE_HELD;
  return gauge || now.out - b.out >= HEAVY.men || (now.halfSpent && !b.halfSpent);
}

/** Draw the choice from the answer's probabilities, with his own dice. */
export function drawChoice(world: World, v: Vessel, d: Decision, a: Answer): string {
  const weights = d.options.map((o) => Math.max(0, a.probs[o] ?? 0));
  const total = weights.reduce((s, w) => s + w, 0);
  const i = total > 0 ? rngOf(world, v).weighted(weights) : 0;
  return d.options[i]!;
}

/** Resolve the decision due: the answer given, or the coded rules'; drawn; acted on. */
function resolve(l: Look): void {
  const c = l.c, d = c.pending!;
  const answer = answerFor(l, d);
  const chosen = drawChoice(l.world, l.v, d, answer);
  c.decided.push({ ...d, answer, chosen, by: answer.by });
  c.pending = null;
  if (d.about === "strategy") {
    c.strategy = chosen as Strategy;
    c.basis = basisOf(l);
    // A strategy thought over again (V3) leaves the plan in hand: it chooses the beam of the plans to come.
    if (!c.plan) raise(l, "plan", "start", optionsNow(l), THINK_ALARM);
    return;
  }
  // Still the plan in hand: it goes on as it was, its clock of success and assumptions started again.
  if (c.plan && c.plan.kind === chosen) {
    c.plan.herHeading = l.her.heading;
    c.plan.range0 = l.f.range;
    c.plan.windward0 = windwardOf(l.me, l.her, l.f.wind.from);
    c.plan.since = l.world.t;
    c.plan.harm0 = harmOf(l.v);
  } else startPlan(l, chosen as PlanKind);
  if (c.character) c.plan!.then = planOn(ruleFactsOf(l, d));
  c.nextReview = l.world.t + REVIEW_EVERY;
}

/** The alarms that hold now, from what he sees and his routine's report. */
export function alarmsOf(l: Look, status: RoutineStatus | undefined): Partial<Record<Why, boolean>> {
  const { f, c } = l, plan = c.plan;
  const kind = plan?.kind;
  return {
    raked: !!(f.sheRakes || f.sheWillRake) && kind !== "bring-to-bear" && kind !== "haul-off",
    "rake-chance": !!(f.iRake || f.iWillRake) && kind !== "rake",
    // A rake and a broadside brought to bear follow her round and end by their own test: her turning is no cause to
    // think again in mid-turn (T57: one change of plan in six was this, each asking about a hundred degrees of turn).
    "she-altered": !!plan && kind !== "rake" && kind !== "bring-to-bear" && Math.abs(norm180(l.her.heading - plan.herHeading)) > ALTERED,
    // Or the raker sees her consort newly pressed (T171): she thinks again at once.
    assumption: status === "failed" || (!!plan && kind !== "rake" && relieves(l)),
    succeeded: status === "succeeded",
    ruling: !!plan && heavyRuling(l.v, plan.harm0 ?? { men: 0, guns: 0, spars: 0 }),
  };
}

/**
 * The fight is over for him (struck, won, or the exercise ended): he ceases firing, beats the retreat,
 * and heaves to where he is, his plan and any question put away.
 */
export function standDown(world: World, v: Vessel): void {
  const c = captainOf(v);
  if (!c?.fighting) return;
  c.fighting = false;
  c.plan = null;
  c.pending = null;
  ceaseFiring(world, v);
  beatRetreat(world, v);
  issueOrder(world, { kind: "heave-to" }, v);
  if (sweepsOut(v)) inSweeps(world, v);
}

/** One step of his command, before his ship is stepped. He says nothing to our captain. */
/**
 * The chance that a tack of his is mishandled (the-imperfect-captain.md, step 3): the spanker boom not hauled
 * amidships as the helm goes down, so that a brig or a lugger hangs in stays and falls back onto her old tack. A
 * ship-rigged vessel's spanker is too small to hold her. ESTIMATE: a French crew of 1796, short of seamen.
 */
export const STAYS_MISHANDLED = 0.15;

/**
 * Whether her hands mishandle the tack just begun, drawn once a tack while they go to their stations for stays, from
 * dice of his own kept apart from his others, so that a tack drawn does not move his other choices.
 */
export function judgeHands(world: World, v: Vessel): void {
  const m = v.crew.manoeuvre;
  if (!m || m.kind !== "tack" || m.boat || m.handsJudged || world.forecast) return;
  m.handsJudged = true;
  if (m.phase !== "ready about") return;
  world.umpires ??= {};
  const dice = (world.umpires[`stays:${v.id}`] ??= new Rng(seedFor(world.rng, `stays:${v.id}`)));
  // A drawn French crew's own share, by its training (french-crews.md, T98); else every captain's.
  if (dice.next() < (v.ship.crew.stays ?? STAYS_MISHANDLED)) m.spankerLeft = true;
}

export function commandShip(world: World, v: Vessel, _env: Env): Said[] {
  const c = captainOf(v)!;
  judgeHands(world, v);
  if (c.boarding && !world.forecast) { boardEnemy(world, v, c); return []; }
  if (!c.fighting || world.forecast) return [];
  // Either ship ruled beaten: he strikes, or he has won. He fights no more (gunnery.md, model 6). Struck to us
  // (her rulings lifted when we beat the retreat), likewise: she stays struck (T54).
  const enemy = world.ships.find((x) => x.id === c.enemy);
  if (v.rulings?.beaten || enemy?.rulings?.beaten || hasStruck(world, v)) { standDown(world, v); return []; }
  if (world.t + 1e-9 < c.nextLook && !(c.pending && world.t + 1e-9 >= c.pending.due)) return [];
  const l = lookOf(world, v, c);
  if (!l) return [];
  c.nextLook = world.t + LOOK_EVERY - DT / 2;
  c.home ??= { x: v.ship.x, y: v.ship.y };
  // For getting back to her friends past us, and not for fighting us (picket.ts).
  if (world.picket?.her === v.id && runsPast(l)) return [];
  // Running to windward (T171), she stands on when the sloop is lost to sight: she looks for nobody.
  if (l.her.lost !== undefined) { if (c.windward?.how === "run") ceaseFiring(world, v); else searchFor(l); return []; }
  if (c.search) {
    // Sighted again: he thinks again at once, the grounds of any plan gone.
    delete c.search;
    c.alarmed = {};
    raise(l, "plan", "assumption", optionsNow(l), THINK_ALARM);
  }
  const windward = weighWindward(l);
  if (windward === "run") { fightWindward(l, windward); return []; }
  if (retakingPrize(l)) return [];
  if (lyingBy(l)) return [];
  if (refitting(l)) return [];
  if (windward) { fightWindward(l, windward); return []; }
  learn(l);
  if (l.f.range <= 0.5 * CABLE) c.fouls++;
  // Reflex: inside the limit, or about to be. He hauls off at once, and thinks again after.
  // Where he may be laid aboard he weighs it first: he may let her come, or have no way of getting from her (boarding-mind.ts).
  const answers = c.mind && openEnemy(world, c.enemy) ? answersHer(l) : null, holds = answers === "lets" || answers === "stands";
  if (answers === "stands" && c.plan?.kind === "haul-off") { startPlan(l, "bring-to-bear"); c.pending = null; c.nextReview = world.t + 60; }
  const closing = l.f.cpa.inSeconds > 0 && l.f.cpa.inSeconds < 60 && l.f.cpa.distance < TOO_CLOSE;
  if ((l.f.range < TOO_CLOSE || closing || answers === "hauls") && c.plan?.kind !== "haul-off" && !holds) {
    startPlan(l, "haul-off");
    c.decided.push({
      id: c.nextId++, about: "plan", why: "reflex", raised: world.t, due: world.t, options: ["haul-off"], facts: l.f,
      answer: { probs: { "haul-off": 1 }, by: "rules" }, chosen: "haul-off", by: "rules",
    });
    c.pending = null;
    c.nextReview = world.t + 60;
  }
  if (c.pending && world.t + 1e-9 >= c.pending.due) resolve(l);
  if (!c.pending) {
    if (!c.strategy) raise(l, "strategy", "start", [...STRATEGIES], THINK_REVIEW);
    // A captain who varies thinks his strategy over again on a great change (V3); a plain one keeps it.
    else if (c.character && c.basis && greatChange(l, c.basis)) { c.basis = basisOf(l); raise(l, "strategy", "assumption", [...STRATEGIES], THINK_REVIEW); }
    else {
      const now = alarmsOf(l, c.status);
      const quiet = (w: Why) => w !== "raked" && world.t - (c.lastRaised[w] ?? -Infinity) < ALARM_QUIET;
      const rising = ALARMS.find((w) => now[w] && !c.alarmed[w] && !quiet(w));
      c.alarmed = now;
      if (rising) { c.lastRaised[rising] = world.t; raise(l, "plan", rising, optionsNow(l), THINK_ALARM); }
      else if (world.t + 1e-9 >= c.nextReview) raise(l, "plan", "review", optionsNow(l), THINK_REVIEW);
    }
  }
  weighExchange(l);
  if (chasing(l)) return [];
  // His routine and his guns go by the range as he judges it; his reflexes above by what is before his eyes.
  const seen = judgedLook(l);
  if (c.plan) c.status = runRoutine(seen);
  captainSweeps(world, v);
  workGuns(seen);
  return [];
}

/**
 * The weatherly escort weighs, each look, whether to run to windward or keep the weather gauge there (T171,
 * windward-fight.ts). Taking either up, his plan and any question in hand are put by; given up, he thinks again at once.
 */
function weighWindward(l: Look): WindwardHow | null {
  const { world, c } = l, facts = windwardFacts(l), how = facts && windwardChoice(facts);
  if (how && c.windward?.how !== how) {
    // One spell, told once: from keeping the gauge to running is the same hauling of her wind, seen from our deck.
    c.windward = { ...c.windward, how, since: world.t };
    c.plan = null;
    delete c.chase;
    if (how === "run") { delete c.retaking; delete c.gaveUp; delete c.refit; }
  } else if (!how && c.windward) {
    delete c.windward;
    c.plan = null;
    c.alarmed = {};
    raise(l, "plan", "assumption", optionsNow(l), THINK_ALARM);
  }
  return how;
}

/** One look of it: the ship worked to windward and her guns served, under a haul-off plan that keeps the orders he has given. */
function fightWindward(l: Look, how: WindwardHow): void {
  const { c } = l;
  if (c.plan?.kind !== "haul-off") startPlan(l, "haul-off");
  c.pending = null;
  const seen = judgedLook(l);
  c.status = runWindward(seen, how);
  captainSweeps(l.world, l.v);
  workGuns(seen);
}

/**
 * He hauls off to refit (balance-and-spares.md, C7; the user's answer to Q14), as our first lieutenant
 * would have our captain do: his rig badly cut (`refitWanted`) and nobody pressing him, he puts away his
 * plan and any question in hand and hands the ship to his master, who stands away, heaves to clear of
 * the enemy's reach and puts the rig right (refit.ts). His guns still fire as they bear. Pressed again
 * before she is refitted, he belays it and fights; refitted, he looks at once for a plan.
 */
/** Laying her aboard: from beyond BOARD_FROM he chases her under all sail; nearer, he closes her side to BOARD_CLOSE. */
export const BOARD_FROM = 3 * CABLE, BOARD_CLOSE = 0.4 * CABLE;

/**
 * He boards his beaten enemy (press.ts, ticket T22): the fight's plans, its haul-off reflex and standing down for a
 * ruled-beaten enemy are put by. Far off he chases her by intercept under all sail; within BOARD_FROM he lays
 * himself close alongside her, and his people board once he has lain within a cable a minute (press.ts).
 */
function boardEnemy(world: World, v: Vessel, c: Captain): void {
  const her = world.ships.find((x) => x.id === c.enemy);
  if (!her) return;
  const o = v.order, active = o?.status === "active";
  // Where a ship that still fights may be laid aboard he does it in earnest: his master runs her side in against ours (laying-on.ts).
  if (openEnemy(world, her.id)) {
    const l = lookOf(world, v, c);
    if (l) workGuns(l);
    if (v.crew.task?.kind === "alongside") return;
    issueOrder(world, { kind: "make-sail", preset: "plain sail" }, v);
    issueOrder(world, { kind: "lay-aboard", target: her.id, name: her.ship.name }, v);
    c.plan = null; c.pending = null; c.status = undefined; c.orders++;
    return;
  }
  const far = Maths.hypot(her.ship.x - v.ship.x, her.ship.y - v.ship.y) > BOARD_FROM;
  if (far) {
    if (active && o!.spec.kind === "chase" && o!.spec.target === her.id) return;
    issueOrder(world, { kind: "make-sail", preset: "lugs" in v.cls.presets ? "lugs" : v.cls.sailLadder[0]! }, v);
    issueOrder(world, { kind: "chase", target: her.id, name: her.ship.name, how: "intercept" }, v);
  } else {
    if (active && o!.spec.kind === "keep-station" && o!.spec.target === her.id && o!.spec.mode === "close") return;
    issueOrder(world, { kind: "keep-station", target: her.id, name: her.ship.name, mode: "close", until: BOARD_CLOSE }, v);
  }
  c.plan = null;
  c.pending = null;
  c.status = undefined;
  c.orders++;
}

function retakingPrize(l: Look): boolean {
  const { world, v, c } = l;
  if (c.retakeDone) {
    // Retaken, or given up: back to the fight, thinking again at once.
    delete c.retakeDone;
    if (v.order?.spec.kind === "chase" && v.order.status === "active") v.order.status = "belayed";
    c.alarmed = {};
    raise(l, "plan", "assumption", optionsNow(l), THINK_ALARM);
    return false;
  }
  if (!c.retaking) return false;
  const p = world.ships.find((x) => x.id === c.retaking);
  if (!p) return false;
  const o = v.order;
  if (!(o?.spec.kind === "chase" && o.spec.target === p.id && o.status === "active")) {
    issueOrder(world, { kind: "make-sail", preset: "lugs" in v.cls.presets ? "lugs" : v.cls.sailLadder[0]! }, v);
    issueOrder(world, { kind: "chase", target: p.id, name: p.ship.name, how: "intercept" }, v);
    c.plan = null;
    c.pending = null;
    c.status = undefined;
    c.orders++;
  }
  workGuns(l);
  return true;
}

function refitting(l: Look): boolean {
  const { world, v, c } = l;
  const o = v.order;
  let active = o?.spec.kind === "refit" && o.status === "active";
  if (active && pressing(world, v)) { o!.status = "belayed"; active = false; }
  // Refitted, or pressed again: the grounds of any plan are gone, and he thinks again at once.
  if (!active && c.refit) {
    delete c.refit;
    c.alarmed = {};
    raise(l, "plan", "assumption", optionsNow(l), THINK_ALARM);
    return false;
  }
  // Nor while he presses a beaten or slack enemy himself, closing to board her (press.ts; the-convoy-orders.md, 8).
  if (!active && (pressing(world, v) || c.pressing || !refitWanted(world, v))) return false;
  if (!active) {
    issueOrder(world, { kind: "refit" }, v);
    c.plan = null;
    c.pending = null;
    c.status = undefined;
    c.orders++;
    c.refit = true;
  }
  workGuns(l);
  return true;
}

/** How often he notes the range on a chase (s). */
export const CHASE_MARK = 30;
/** Having given up a chase, he lies by at least this long before he takes it up again, unless she comes within his reach (s): ESTIMATE. */
export const LIE_BY_S = 30 * 60;

/**
 * A chase that does not gain (ticket T66; the rules are `pressesHome` and `givesUpChase` in captain-rules.ts).
 * Engaging or closing her beyond his long reach while she runs from him, he keeps the range every CHASE_MARK s
 * (two ships manoeuvring for position just beyond reach is no chase: in the matches both crowded sail). Long
 * chasing and not gaining, he crowds sail to press home (routines.ts steers to cut her off under it); crowding and
 * still not gaining, he gives it up: he shortens to his fighting canvas and hands the ship to his master to refit what he
 * can, who hauls his wind away from her, heaves to clear of her reach and puts right what there is (refit.ts).
 * True when he has given it up, this look.
 */
function chasing(l: Look): boolean {
  const { world, c, f } = l, kind = c.plan?.kind;
  if (!(kind === "close" || kind === "engage-abeam") || f.range <= reachOf(l.v.cls).long || !running(l)) { delete c.chase; return false; }
  const ch = (c.chase ??= { since: world.t, marks: [] });
  const last = ch.marks.at(-1);
  if (!last || world.t - last.t >= CHASE_MARK - 1e-6) ch.marks.push({ t: world.t, range: f.range });
  while (ch.marks.length > 1 && ch.marks[1]!.t <= world.t - CHASE_WINDOW + 1e-6) ch.marks.shift();
  const r = ruleFactsOf(l, { about: "plan", why: "review", options: [] });
  if (pressesHome(r)) { ch.crowded = world.t; return false; }
  // The time he gives it runs from when his people have it set and drawing.
  if (ch.crowded !== undefined && ch.drawing === undefined && setAll(l.v, chaseSail(l))) ch.drawing = world.t;
  if (!givesUpChase(r)) return false;
  delete c.chase;
  c.gaveUp = world.t;
  for (const o of sailOrders(l, null, fightingSail(l))) issueOrder(world, o, l.v);
  issueOrder(world, { kind: "refit" }, l.v);
  c.plan = null;
  c.pending = null;
  c.status = undefined;
  c.orders++;
  workGuns(l);
  return true;
}

/**
 * The exchange (T67; the rules are `winning` and `losing` in captain-rules.ts): every CHASE_MARK s he notes each
 * side's men out and rounds fired, keeping two EXCHANGE_WINDOWs; whether he is going in to finish her is
 * weighed each look, and holds until the rules say otherwise.
 */
function weighExchange(l: Look): void {
  const { world, c } = l;
  const ex = (c.exchange ??= { marks: [] }), last = ex.marks.at(-1);
  if (!last || world.t - last.t >= CHASE_MARK - 1e-6) ex.marks.push(exchangeMark(l));
  while (ex.marks.length > 1 && ex.marks[1]!.t <= world.t - 2 * EXCHANGE_WINDOW + 1e-6) ex.marks.shift();
  const r = ruleFactsOf(l, { about: "plan", why: "review", options: [] });
  if (winning(r)) c.goingIn = true;
  else delete c.goingIn;
}

/** She runs from him: her course within RUNNING_OFF of straight away from him, at a knot and more. */
export const RUNNING_OFF = 60;
function running(l: Look): boolean {
  const { me, her } = l, speed = Maths.hypot(her.east, her.north), d = Maths.hypot(her.x - me.x, her.y - me.y);
  if (speed < KNOT || d === 0) return false;
  return (her.east * (her.x - me.x) + her.north * (her.y - me.y)) / (speed * d) >= Maths.cos((RUNNING_OFF * Math.PI) / 180);
}

/** Every sail of a plan on her ladder set, save those lost or split. */
function setAll(v: Vessel, preset: string): boolean {
  return (v.cls.presets[preset] ?? []).every((e) => { const s = v.ship.sails[e.sail]; return !s || s.lost || s.split || s.stage === "set"; });
}

/**
 * Having given up a chase (T66), he lies by, refitting what he can, his guns still firing as they bear. He takes
 * the fight up again once she comes within his reach or presses him; else once LIE_BY_S has passed and his master
 * has put right what there was.
 */
function lyingBy(l: Look): boolean {
  const { world, v, c } = l;
  if (c.gaveUp === undefined) return false;
  const refit = v.order?.spec.kind === "refit" && v.order.status === "active";
  const near = l.f.range <= reachOf(v.cls).long || pressing(world, v);
  if (!near && (world.t - c.gaveUp < LIE_BY_S || refit)) { workGuns(l); return true; }
  delete c.gaveUp;
  if (refit) v.order!.status = "belayed";
  c.alarmed = {};
  raise(l, "plan", "assumption", optionsNow(l), THINK_ALARM);
  return false;
}

/**
 * Her lost to sight (fog-for-every-ship.md, model 4): once, as she is lost, he puts away his plan and
 * any question in hand, ceases firing, and stands for where she would be now by her course and speed
 * when last seen, a guess of his own; then he holds that course until she is seen again.
 */
/** How far ahead he looks for where she would be, searching (s): as his station routine does. */
export const SEARCH_AHEAD = 600;

/**
 * Searching by character (the-convoy-orders.md, 9; the user, 2026-12-11): eager, he searches SEARCH_S.eager
 * and, come to where she would be, sweeps across her last course on legs SWEEP_ANGLE either side; careful, he
 * searches SEARCH_S.careful and gives up when he comes there. Given up, he goes back to his duty (an escort to
 * her station on the brig, or lies to if she is the brig; in the sham fight the exercise's start, lying to
 * there) and listens: our gun within HEARD, or our bell at the half hour within BELL_HEARD, sets him searching
 * again towards it. ESTIMATES.
 */
export const SEARCH_S = { eager: 45 * 60, careful: 15 * 60 } as const;
export const SWEEP_ANGLE = 60, SWEEP_LEG = 300, SEARCH_THERE = 2 * CABLE;
export const BELL_EVERY = 1800, BELL_HEARD = NAUTICAL_MILE, GUN_HEARD = 5 * NAUTICAL_MILE;

function searchFor(l: Look): void {
  const { world, c } = l;
  const s = c.search;
  if (!s) { beginSearch(l); return; }
  if (s.gaveUp !== undefined) { listen(l, s); return; }
  if (world.t - s.since >= SEARCH_S[c.temperament]) { giveUpSearch(l, s); return; }
  // Come there, or as long as a careful man would have searched: the careful one gives up, the eager one sweeps.
  if (!s.sweep && (rangeTo(l.me, s) <= SEARCH_THERE || world.t - s.since >= SEARCH_S.careful)) {
    if (c.temperament === "careful") { giveUpSearch(l, s); return; }
    s.sweep = { leg: 0, until: world.t };
  }
  if (s.sweep && world.t >= s.sweep.until) {
    // Across her last course, one side then the other, each leg a little longer: wider as he goes.
    const her = l.her, course = Maths.hypot(her.east, her.north) > 0.2 ? Maths.atan2(her.east, her.north) * 180 / Math.PI : l.v.ship.heading;
    s.sweep.leg++;
    steerFor(l, course + (s.sweep.leg % 2 ? SWEEP_ANGLE : -SWEEP_ANGLE));
    s.sweep.until = world.t + SWEEP_LEG * (1 + s.sweep.leg / 4);
  }
}

/** Given up: back to his duty, to lie to and listen. */
function giveUpSearch(l: Look, s: NonNullable<Captain["search"]>): void {
  const { world, v } = l;
  s.gaveUp = world.t;
  s.bell = Math.floor(world.t / BELL_EVERY);
  delete s.sweep;
  const cv = world.convoy?.vessels.find((x) => x.id === v.id);
  const brig = cv?.role === "escort" && v.id !== GATHER_ON ? world.ships.find((x) => x.id === GATHER_ON && !x.rulings?.beaten) : undefined;
  if (brig) {
    issueOrder(world, { kind: "keep-station", target: brig.id, name: brig.ship.name, mode: "station", at: { bearing: 180, range: 2 * CABLE } }, v);
    s.atDuty = true;
  } else if (cv || !l.c.home) { issueOrder(world, { kind: "heave-to" }, v); s.atDuty = true; }
  l.c.orders++;
}

/** Given up, at or making for his duty, he listens for her guns and her bell. */
function listen(l: Look, s: NonNullable<Captain["search"]>): void {
  const { world, v, c } = l;
  const us = world.ships[0]!;
  const gun = world.lastGun && world.lastGun.t > s.gaveUp! && rangeTo(l.me, world.lastGun) <= GUN_HEARD ? world.lastGun : undefined;
  const half = Math.floor(world.t / BELL_EVERY);
  const bell = half > (s.bell ?? half) && rangeTo(l.me, us.ship) <= BELL_HEARD ? { x: us.ship.x, y: us.ship.y } : undefined;
  s.bell = half;
  const heard = gun ? "gun" : bell ? "bell" : undefined;
  if (heard) {
    const at = gun ?? bell!;
    c.search = { since: world.t, x: at.x, y: at.y, heard };
    steerFor(l, bearingTo(l.me, at));
    c.orders++;
    return;
  }
  // The sham fight: back to the exercise's start, and lie to there.
  if (!s.atDuty && c.home) {
    if (rangeTo(l.me, c.home) <= 3 * CABLE) { issueOrder(world, { kind: "heave-to" }, v); s.atDuty = true; c.orders++; }
    // The master beats back to it as to any point (bearing and distance), again if he stops short.
    else if (!(v.order?.spec.kind === "beat-to" && v.order.status === "active")) {
      issueOrder(world, { kind: "beat-to", bearing: Math.round(bearingTo(l.me, c.home)), distanceNm: rangeTo(l.me, c.home) / NAUTICAL_MILE }, v);
      c.orders++;
    }
  }
}

/** Steer for a heading she can sail, tacking first if the shorter way round is through the wind. */
function steerFor(l: Look, want: number): void {
  const { world, v } = l;
  if (v.crew.manoeuvre && !v.crew.manoeuvre.done) return;
  const h = Math.round(sailable(l, ((want % 360) + 360) % 360)) % 360;
  const now = v.ship.heading, turn = norm180(h - now), eye = norm180(l.f.wind.from - now);
  const throughWind = Math.sign(eye) === Math.sign(turn) && Math.abs(eye) < Math.abs(turn);
  if (throughWind) issueOrders(world, [{ kind: "tack" }, { kind: "steer", heading: h }], v);
  else issueOrder(world, { kind: "steer", heading: h }, v);
}

function beginSearch(l: Look): void {
  const { world, v, c, her } = l;
  // Where she would be by the time he could come up with her there, at his present speed: no more than ten minutes ahead.
  const speed = Math.max(1, Maths.hypot(l.me.east, l.me.north));
  const lead = (s: number) => { const dt = Math.min(world.t - her.lost! + s, world.t - her.lost! + SEARCH_AHEAD); return { x: her.x + her.east * dt, y: her.y + her.north * dt }; };
  const first = lead(0);
  const at = lead(rangeTo(l.me, lead(rangeTo(l.me, first) / speed)) / speed);
  c.search = { since: world.t, ...at };
  delete c.chase;
  delete c.gaveUp;
  c.plan = null;
  c.pending = null;
  delete c.status;
  ceaseFiring(world, v);
  if (v.crew.manoeuvre && !v.crew.manoeuvre.done) return;
  steerFor(l, bearingTo(l.me, at));
  c.orders++;
}

/** A decision raised and not yet answered, falling due within the next step: the clock waits for it when a live provider answers. */
export function awaitingAnswer(world: World): Decision | null {
  for (const v of world.ships) {
    const d = captainOf(v)?.pending;
    if (d && !d.answer && world.t + DT + 1e-9 >= d.due) return d;
  }
  return null;
}

/**
 * Put an answer on a decision still pending (a provider's, or a command log's in a replay). False
 * if that decision is no longer pending: it fell due and was taken by the rules.
 */
export function answerDecision(world: World, vessel: string, id: number, answer: Answer): boolean {
  const d = captainOf(world.ships.find((v) => v.id === vessel))?.pending;
  if (!d || d.id !== id || d.answer) return false;
  d.answer = answer;
  return true;
}

/** The decisions raised and not yet answered, for a provider to answer: each with its ship. */
export function openDecisions(world: World): { vessel: Vessel; captain: Captain; decision: Decision }[] {
  const out: { vessel: Vessel; captain: Captain; decision: Decision }[] = [];
  for (const v of world.ships) {
    const c = captainOf(v);
    if (c?.pending && !c.pending.answer) out.push({ vessel: v, captain: c, decision: c.pending });
  }
  return out;
}

/** The side of his that bears on her now, or would were she brought abeam. */
export function engagedSide(l: Look): GunSide {
  return l.f.mySide ?? (l.f.herBearing >= 0 ? "starboard" : "larboard");
}

export const rangeOf = (l: Look): number => rangeTo(l.me, l.her);
