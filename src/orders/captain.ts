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
import { norm180 } from "../core/angles.ts";
import { rangeTo, windwardOf } from "../core/relative.ts";
import { CABLE, toKnots } from "../core/units.ts";
import type { Env } from "../sailing/step.ts";
import type { GunSide } from "../ship/guns.ts";
import type { CrewSkill } from "../ship/types.ts";
import type { Said } from "./boat-officer.ts";
import { codedAnswer } from "./captain-rules.ts";
import { ceaseFiring } from "./firing.ts";
import { issueOrder } from "./orders.ts";
import { beatRetreat } from "./quarters.ts";
import { BRACED, menOut } from "./rulings.ts";
import { runRoutine, workGuns, type RoutineStatus } from "./routines.ts";
import { sightOf } from "./sight.ts";
import { factsOf, TOO_CLOSE, type Facts, type ShipSeen } from "./tactics.ts";
import { DT, rngOf, type Vessel, type World } from "./world.ts";

export const PLANS = ["close", "engage-abeam", "stand-off", "weather-gauge", "rake", "bring-to-bear", "haul-off"] as const;
export type PlanKind = (typeof PLANS)[number];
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
  /** The orders he gave for it last, by a key, so they are not given again each look. */
  issued?: string;
  /** Since when its success has held (s), for those that must hold a while. */
  holding?: number;
  /** Since when his broadside has not borne on her, within reach, while he engages (s): he turns it to her (routines.ts). */
  unborne?: number;
  /** A buoy or boat he is bearing away to pass clear of, until it is abaft his beam (routines.ts, `clearHeading`). */
  clear?: string;
  /** The canvas he set for a plan he steers himself, by a key. */
  sail?: string;
  /** His harm as ruled when the plan began or was last reconsidered: a heavy ruling since raises an alarm. */
  harm0?: Harm;
  /** He took in canvas for this plan because his heel held his guns from her (routines.ts, `fightingSail`). */
  shortened?: boolean;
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
  nextLook: number;
  nextReview: number;
  /** The alarms whose condition held at his last look: one is raised as it comes on, not while it lasts. */
  alarmed: Partial<Record<Why, boolean>>;
  /** When each kind of alarm was last raised (s). */
  lastRaised: Partial<Record<Why, number>>;
  /** What his routine reported at his last look. */
  status?: RoutineStatus;
  /** How many orders he has given, and how often he has been inside the half-cable limit (looks). */
  orders: number;
  fouls: number;
  nextId: number;
}

export function createCaptain(enemy: string, opts: { temperament?: Captain["temperament"]; believes?: Belief; fighting?: boolean } = {}): Captain {
  return {
    kind: "captain", enemy, temperament: opts.temperament ?? "eager", believes: opts.believes ?? "unknown", fighting: opts.fighting ?? true,
    strategy: null, plan: null, pending: null, decided: [], nextLook: 0, nextReview: Infinity, alarmed: {}, lastRaised: {}, orders: 0, fouls: 0, nextId: 1,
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
}

export function lookOf(world: World, v: Vessel, c: Captain): Look | null {
  const enemy = world.ships.find((s) => s.id === c.enemy);
  if (!enemy) return null;
  const me = sightOf(world, v, v), her = sightOf(world, v, enemy);
  const f = factsOf(me, her, { from: world.wind.meanDir, kn: toKnots(world.wind.meanSpeed) }, world.t);
  return { world, v, c, enemy, me, her, f, skill: v.ship.crew };
}

/** The options open to him for a plan, from what he sees: a closed list, the plans that make no sense now left out. */
export function planOptions(f: Facts): PlanKind[] {
  return PLANS.filter((p) => {
    switch (p) {
      case "rake": return !!(f.iRake || f.iWillRake);
      case "bring-to-bear": return !f.mySide || !!f.sheRakes || !!f.sheWillRake;
      case "close": return f.range > 2 * CABLE;
      case "stand-off": return f.band !== "beyond";
      case "weather-gauge": return f.gauge !== "mine";
      default: return true;
    }
  });
}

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
  c.pending = { id: c.nextId++, about, why, raised: l.world.t, due: l.world.t + think, options, facts: l.f };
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
  const answer = d.answer && Object.values(d.answer.probs).some((p) => p > 0) ? d.answer : codedAnswer(l, d);
  const chosen = drawChoice(l.world, l.v, d, answer);
  c.decided.push({ ...d, answer, chosen, by: answer.by });
  c.pending = null;
  if (d.about === "strategy") {
    c.strategy = chosen as Strategy;
    raise(l, "plan", "start", planOptions(l.f), THINK_ALARM);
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
  c.nextReview = l.world.t + REVIEW_EVERY;
}

/** The alarms that hold now, from what he sees and his routine's report. */
export function alarmsOf(l: Look, status: RoutineStatus | undefined): Partial<Record<Why, boolean>> {
  const { f, c } = l, plan = c.plan;
  const kind = plan?.kind;
  return {
    raked: !!(f.sheRakes || f.sheWillRake) && kind !== "bring-to-bear" && kind !== "haul-off",
    "rake-chance": !!(f.iRake || f.iWillRake) && kind !== "rake",
    "she-altered": !!plan && Math.abs(norm180(l.her.heading - plan.herHeading)) > ALTERED,
    assumption: status === "failed",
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
}

/** One step of his command, before his ship is stepped. He says nothing to our captain. */
export function commandShip(world: World, v: Vessel, _env: Env): Said[] {
  const c = captainOf(v)!;
  if (!c.fighting || world.forecast) return [];
  // Either ship ruled beaten: he strikes, or he has won. He fights no more (gunnery.md, model 6).
  const enemy = world.ships.find((x) => x.id === c.enemy);
  if (v.rulings?.beaten || enemy?.rulings?.beaten) { standDown(world, v); return []; }
  if (world.t + 1e-9 < c.nextLook && !(c.pending && world.t + 1e-9 >= c.pending.due)) return [];
  const l = lookOf(world, v, c);
  if (!l) return [];
  c.nextLook = world.t + LOOK_EVERY - DT / 2;
  if (l.f.range <= 0.5 * CABLE) c.fouls++;
  // Reflex: inside the limit, or about to be. He hauls off at once, and thinks again after.
  const closing = l.f.cpa.inSeconds > 0 && l.f.cpa.inSeconds < 60 && l.f.cpa.distance < TOO_CLOSE;
  if ((l.f.range < TOO_CLOSE || closing) && c.plan?.kind !== "haul-off") {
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
    else {
      const now = alarmsOf(l, c.status);
      const quiet = (w: Why) => w !== "raked" && world.t - (c.lastRaised[w] ?? -Infinity) < ALARM_QUIET;
      const rising = ALARMS.find((w) => now[w] && !c.alarmed[w] && !quiet(w));
      c.alarmed = now;
      if (rising) { c.lastRaised[rising] = world.t; raise(l, "plan", rising, planOptions(l.f), THINK_ALARM); }
      else if (world.t + 1e-9 >= c.nextReview) raise(l, "plan", "review", planOptions(l.f), THINK_REVIEW);
    }
  }
  if (c.plan) c.status = runRoutine(l);
  workGuns(l);
  return [];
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
