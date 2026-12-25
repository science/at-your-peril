/**
 * The speed keeper (docs/design/keeping-station.md, section 4; research
 * `docs/references/station-keeping.md`, section 3): the master holds the speed he is asked for.
 *
 * - **Fine: spilling and backing.** A ladder of sails spilled, each rung one more: the mizzen
 *   topsail shivered, then laid aback (Totten ¶671: a fast ship "will sometimes keep her station
 *   for hours, with her mizzen topsail aback"), then the main topsail shivered, the spanker, the
 *   fore topsail. A change reaches the braces after the hands have manned them, and the yard comes
 *   round at the rig's rate (sailing/step.ts).
 * - **He waits for her to answer,** judging not her speed but where it is going: her speed plus
 *   her time to answer times how fast it is changing. So he neither waits minutes nor hunts.
 * - **Coarse: the sail plan.** When the fine ladder has been at one end for a while and she is
 *   still off the speed, he shortens or makes sail a step along the class's ladder, which the
 *   hands do in their own time, never past what he judges she can carry, nor below the least sail
 *   he will carry.
 * - **He never shivers canvas past its limit:** a rung that would is not used, so in strong winds
 *   he shortens sail sooner.
 * - **When he cannot,** he says so once: she has the heels of us, or we shall overrun her.
 * - **Too fast with his spilling at an end** (T55), he weighs the sail work against the excess: a
 *   reef in one topsail, a reef in all, or the next plan down, by how far off the speed she would
 *   be while the hands are at it and for a quarter of an hour after (`shedding`). A few tenths
 *   over, that is one reef in the topsail drawing, or nothing; never the three close-reefed.
 * - **By his table** (docs/design/alongside-by-hand.md, A1), when he has one for this wind and
 *   course (`KeepLimits.plans`): he chooses the plan the speed needs and does not feel his way a
 *   step at a time. It is the least plan that gives the speed and a knot over, the knot being what
 *   he spills to hold her speed exactly. He takes whole sails in or sets them, and does not reef
 *   while that will do: a reef takes the topmen a quarter of an hour with the sail spilled. He
 *   chooses when first given the speed (taking over any sail work in hand), when his spilling is
 *   at an end, and when three rungs or more have been spilled for three minutes. He says what he
 *   sets, and says at once when the most he may carry will not give the speed.
 * - **By his table's ladders** (docs/design/the-con.md, K2 to K4), when the plan in hand has one
 *   (`PlanSpeed.states`): he does not feel his way a rung at a time. Each step of the ladder is a
 *   set of sails spilled, with the speed it gives and the helm it costs, none more than ten
 *   degrees. Asked a speed he goes straight to the step that gives it, as many sails at one word
 *   as that takes. He keeps one number of his own, how she compares with his table, and moves it
 *   only from what she does when she is steady (no sail work in hand, little helm on, his last
 *   change well past): so a turn or a change of sail does not enter his judgement. Far from the
 *   speed he overdoes it and eases back. The sail plan suits while its ladder has a step for the
 *   speed: canvas shaking is his fine control, and no reason to shorten sail. Laying a vessel aboard he
 *   keeps the ladder and the timing of that work (crew/alongside.ts), and this does not apply.
 *
 * The constants are his skill's hooks for later (`ships-company.md`).
 */
import { norm180, POINT } from "../core/angles.ts";
import { KNOT, toKnots } from "../core/units.ts";
import { floggingLimit } from "../sailing/canvas.ts";
import type { Env } from "../sailing/step.ts";
import { isTopsail, nextPlan, reefStep, type SailMap } from "../ship/plans.ts";
import { planSailArea, presetArea, presetPlan, type PresetPlan } from "../ship/ship.ts";
import { TRIM_GROUPS, type ShipClass, type ShipState, type TrimGroupId } from "../ship/types.ts";
import type { CrewEvent } from "./events.ts";
import type { CrewState } from "./master.ts";
import { orderSailPlan, orderSailWork, planSailWork, presetTarget, sailsInHand, sailsInHandToRead, type SailTarget } from "./sail-handling.ts";

export interface SpillStep { group: TrimGroupId; mode: "luff" | "aback" }
/** The rungs, finest first; a later step for the same group overrides an earlier one. */
export const STATION_LADDER: readonly SpillStep[] = [
  { group: "mizzen", mode: "luff" }, { group: "mizzen", mode: "aback" }, { group: "main", mode: "luff" },
  { group: "spanker", mode: "luff" }, { group: "fore", mode: "luff" },
  // With every topsail spilled the staysails and headsails still drive her: their sheets are let fly last (as laying aboard, alongside.ts).
  { group: "stay", mode: "luff" }, { group: "head", mode: "luff" },
];

/** The trim groups a class has sails in, kept by the class. */
const GROUPS = new WeakMap<ShipClass, Set<TrimGroupId>>();
function groupsOf(cls: ShipClass): Set<TrimGroupId> {
  let g = GROUPS.get(cls);
  if (!g) GROUPS.set(cls, (g = new Set(cls.sails.map((x) => x.trim))));
  return g;
}

/** Seconds for the hands to man the braces once he gives the word. */
export const HANDS_TO_BRACES = 10;
/** Seconds after a change before he judges it again. */
export const SETTLE = 30;
/** Seconds: his feel for how long she takes to answer (research: about 90 s at 4 to 6 knots). */
export const ANSWER = 90;
/** Seconds the fine ladder is at an end, with her still off the speed, before he changes the sail plan. */
export const PINNED = 150;
/** Seconds he trusts what a rung gave her (the wind and her course change). */
export const REMEMBER = 300;
/** By his table: the knot over the speed wanted that the plan he chooses must give, which he spills to hold her speed exactly. */
export const OVER_KN = 1;
/** By his table: more than this off the speed (kn) at the end of his spilling, he waits only `PINNED_FAR` before changing the sail. */
const FAR_OFF_KN = 1;
export const PINNED_FAR = 30;
/**
 * By his table: about this many rungs spilled for about this long (s) is too much canvas shaking, and he
 * shortens sail. He goes by the rungs spilled, smoothed over `DEEP_TAU`, so that neither a rung filled
 * for a moment nor her speed passing through the right figure starts his count again: three rungs held
 * come to it in three minutes, five in a little over one.
 */
export const DEEP_RUNGS = 3;
export const DEEP_FOR = 180;
const DEEP_AT = DEEP_RUNGS - 0.5;
const DEEP_TAU = DEEP_FOR / Math.log(DEEP_RUNGS / (DEEP_RUNGS - DEEP_AT));
/** Seconds her speed must be right before he will say again that he cannot make it. */
const RIGHT_AGAIN = 120;
const SLACK_KN = 0.15; // close enough
const STEP_KN = 0.5; // about what one rung changes her speed
const ACCEL_TAU = 20; // s: smoothing of her change of speed, against the sea's surging

// By his table's ladders (the-con.md, K3 and K4).
/** Degrees of helm beyond which she is not steady: turning, or out of balance. What she does then is no guide to him. */
export const MUCH_HELM = 15;
/** Past his table, or by eye (spilling by his fixed ladder to save a reef), he bears this much helm (deg) before he gives a rung up. */
const PAST_HELM = 25;
/** A ladder of his table with fewer steps than this (below every sail drawing) is none to work by: he works by eye. */
const FEW_STEPS = 3;
/** Seconds after his last change reached the braces before what she does counts toward his number. */
const QUIET = 25;
/** Seconds over which the wind he feels is averaged: about the time she takes to answer a change of it. */
const FELT_TAU = 30;
/** Her speed under a set of sails goes as the wind to this power (the tables: 1.6 times the wind gives 1.5 times the speed). */
const WIND_POWER = 0.85;
/** His number moves only when she is within this of settling (kn, by her acceleration over `ANSWER` seconds). */
const NEARLY_KN = 0.5;
/** Seconds over which his number follows what he sees. */
const RHO_TAU = 30;
/** His number is never taken to be outside these: beyond them something is wrong that the table cannot tell him. */
const RHO_MIN = 0.6, RHO_MAX = 1.5;
/** Seconds ahead he looks, by her acceleration, when she is steady. */
const LEAD = 40;
/** Far from the speed he overdoes the change by as much as she is off, up to this (kn of his table's speed). */
const BOOST_KN = 1.5;
/** He changes the sails when another step of the ladder would be nearer the speed by this much (kn). */
const NEARER_KN = 0.15;
/** More than this off the speed (kn) he does not wait out the pause after his last change. */
const FAR_KN = 1.5;
/** The plan suits a speed while some step of its ladder gives it within this (kn): then he does not change the sail plan to hold it. */
const SUITS_KN = 0.4;
/** And while its ladder goes this far under the speed (kn): room to slow her by spilling alone. */
const ROOM_UNDER_KN = 0.5;
/** Seconds the speed wanted may lie in a gap of the ladder before he changes the sail plan for it. */
const GAP_FOR = 60;
/** On his fixed ladder: a rung at which she carries much helm for this long (s), on a steady course, is given up. */
const HELM_FOR = 20;
/** Seconds after a change at the braces before the helm she carries is held against the sails: the yards take that long to come round, and the helmsman to meet her. */
const HELM_AFTER = 10;
const STEADY_YAW = 0.25 * (Math.PI / 180); // rad/s: under this she is not turning

export interface KeepLimits {
  /** The most sail he will set: the plan he judges she can carry. */
  ceiling: string;
  /** The least sail he will carry to keep a speed. */
  floor: string;
  /** The wind (kn): now, and at the top of the present force, for canvas he may shiver. */
  windKn: number;
  topKn: number;
  /**
   * His table for the present wind and the course steered: every plan he may carry (within the
   * ceiling and the floor) and the speed it gives her (kn). Absent when he has no table: then he
   * steps along the class's ladder, a plan at a time.
   */
  plans?: readonly PlanSpeed[];
  /** The least speed he holds (kn), whatever is wanted: keeping station in action, her steerage way (T80). */
  leastKn?: number;
  /** Our own master's station on a vessel that is no armed enemy: too slow for him, he heaves to and lets her draw ahead (T177). */
  letsDraw?: true;
  /** Sail shortened to sound her way in (T206): he takes sail in to come down to the speed, and makes none to come up to it (T218). */
  neverMore?: true;
}

export interface PlanSpeed {
  preset: string;
  speedKn: number;
  /**
   * The plan's ladder of spilled sails for the present wind and course (the-con.md, K2), fastest
   * first, the first with every sail drawing. Absent when his table has none for it.
   */
  states?: readonly SpillState[];
}

/** Sails spilled to hold a speed, by the group braced or sheeted together: shivering (or its sheets let fly), or laid aback. A group not named draws. */
export type SpillTrim = Partial<Record<TrimGroupId, "luff" | "aback">>;
/**
 * One step of a ladder of spilled sails from the master's table (the-con.md, K2): the sails spilled,
 * the speed she makes so (kn), and the helm she carries to hold her course (deg, + to starboard).
 */
export interface SpillState { trim: SpillTrim; speedKn: number; helm: number }

export interface SpeedKeeper {
  ladder: readonly SpillStep[];
  /**
   * The ladder is the stock one (`STATION_LADDER`), to be swapped for her class's own at his next step. Kept as data
   * and not asked of the ladder by identity: a game kept by the play harness is a copy, in which no ladder is the
   * stock one by identity (T78).
   */
  stock: boolean;
  /** Seconds to man the braces, and to wait after a change before judging it (HANDS_TO_BRACES, SETTLE unless stationed ready). */
  hands: number;
  settle: number;
  /** Her time to answer against the frigate's (`ShipClass.answers` over `ANSWER`): his waits and his look ahead go by it (S6 step 4). */
  pace: number;
  /** Rungs in force (0: every sail drawing). */
  rung: number;
  /** A change given but not yet at the braces (`state`: a step of his table's ladder). */
  pending: { rung: number; at: number; state?: SpillState } | null;
  /** He works by his table's ladders where the plan in hand has one (not laying a vessel aboard, which keeps its own ladder). */
  tabled: boolean;
  /** By his table: the step of the ladder in force, and how many steps the ladder has below every sail drawing (null: he is on his fixed ladder). */
  state: SpillState | null;
  steps: number;
  /** His number: how she compares with his table (the speed she settles to, over the table's speed for the sails as they are). */
  rho: number;
  /** On his fixed ladder: how long she has carried much helm at this rung (s), and the rung given up for it with the point of sail (deg) it was given up on. */
  helmFor: number;
  barred: { rung: number; twa: number } | null;
  /** The master is steering her himself (a station he cons): the helm she carries is his own manoeuvring, and no step is given up for it. */
  steering: boolean;
  /** The wind he has felt over the last half minute, as a share of the mean wind his table is read for. */
  felt: number;
  /**
   * By eye: his table's ladder for the plan in hand has fewer than `FEW_STEPS` steps on this point of sail (`twa`, deg,
   * where it was last so), and he works his fixed ladder, as he did before he had a table. Until her head is a point
   * and more from there on a point of sail with a ladder to work by.
   */
  byEye: { twa: number } | null;
  /**
   * Past his table: its ladder for this plan and point of sail (deg) is at its slow end, only a reef would go slower,
   * and he is spilling what the table's last step leaves drawing, at the cost of helm. `ladder` is then that last step
   * (its first `base` rungs) and after it his fixed ladder's rungs for the sails still drawing. Until the speed wanted
   * is over what the table's last step gives, or she has been too slow on that step for the full wait, or the plan or
   * the point of sail changes. `since`: when he went past it, by his clock;
   * `leastKn`: the speed of the table's last step, by his number.
   */
  past: { preset: string; twa: number; base: number; since: number; leastKn: number } | null;
  /** By his table: since when the speed wanted has lain in a gap of the ladder, with no step within reach of it (s). */
  gapSince: number | null;
  /** By his table: the steps given up because she carried much helm on them ("fore luff,mizzen aback"), with the point of sail (deg) they were given up on. */
  shunned: { steps: string[]; twa: number } | null;
  /** When the last change reached the braces, or the sail plan last changed (s). */
  changedAt: number;
  /** Since when the fine ladder has been at an end with her still off the speed. */
  pinnedSince: number | null;
  /** What he has said he cannot do, until her speed has been right for a while. */
  cannot: "heels" | "overrun" | "handy" | null;
  rightSince: number | null;
  /** What each rung gave her last time it was tried (m/s, where her speed was going), and when: he knows what each sail is worth. */
  seen: Record<number, { speed: number; t: number }>;
  /** By his table: he has looked at the sail once for this speed (the first time, he takes over any sail work in hand). */
  took: boolean;
  /** The rungs spilled, smoothed: how much of his canvas has been shaking of late. */
  deep: number;
  /** The hands were making or taking in sail last step: what a rung gave her meanwhile is no guide. */
  working: boolean;
  /** Her speed through the water last step (m/s), and its rate of change, smoothed (m/s²). */
  lastU: number | null;
  accel: number;
  t: number;
}

/** Ranging up alongside, the hands stand by the braces and the master watches her closely. */
export const READY = { hands: 3, settle: 20 };

export function createKeeper(ladder: readonly SpillStep[] = STATION_LADDER, timing: { hands: number; settle: number } = { hands: HANDS_TO_BRACES, settle: SETTLE }): SpeedKeeper {
  return { ladder, stock: ladder === STATION_LADDER, ...timing, pace: 1, rung: 0, pending: null, tabled: ladder === STATION_LADDER, state: null, steps: 0, rho: 1, helmFor: 0, barred: null, shunned: null, steering: false, felt: 1, byEye: null, past: null, gapSince: null,
    changedAt: -timing.settle, pinnedSince: null, cannot: null, rightSince: null, seen: {}, took: false, deep: 0, working: false, lastU: null, accel: 0, t: 0 };
}

/**
 * Another speed is asked of him (docs/design/the-watch-on-vessels.md, V4): he goes on from the
 * sails as he has them and judges the new speed at once. The pause after a change of sail is for
 * judging that change; a new order is a new question. A change he had given and the hands had not
 * yet made was for the old speed, and is dropped. He looks once more at whether the sail suits.
 */
export function askAnew(k: SpeedKeeper): void {
  k.pending = null;
  k.changedAt = Math.min(k.changedAt, k.t - k.settle * k.pace);
  k.took = false;
  k.pinnedSince = null;
  k.rightSince = null;
  k.cannot = null;
}

/** Where her speed is going (m/s): what he judges her by. */
export function headingFor(k: SpeedKeeper, u: number): number {
  return u + ANSWER * k.pace * k.accel;
}

/**
 * One step: hold her speed through the water at `want` (m/s). Without `limits` (and the class) he
 * only spills and fills, never changing the sail plan. `planFor` (m/s) is the speed he chooses the
 * sail plan for, when it is not the speed wanted this moment: ranging up on a vessel he wants more
 * than her speed for a few minutes, but the sail is chosen for holding her speed alongside.
 */
export function keepSpeed(k: SpeedKeeper, crew: CrewState, ship: ShipState, cls: ShipClass | null, env: Env, want: number, dt: number, limits: KeepLimits | null, planFor: number = want): CrewEvent[] {
  k.t += dt;
  if (limits?.leastKn) { want = Math.max(want, limits.leastKn * KNOT); planFor = Math.max(planFor, limits.leastKn * KNOT); }
  // Her class's own ladder in place of the frigate's; and a rung of a group she has no sail in spills nothing: it is
  // no rung (the-first-command.md, S6 step 3).
  if (cls) {
    k.pace = (cls.answers ?? ANSWER) / ANSWER;
    if (k.stock && cls.spillLadder) { k.ladder = cls.spillLadder; k.stock = false; }
    const groups = groupsOf(cls);
    if (k.ladder.some((x) => !groups.has(x.group))) k.ladder = k.ladder.filter((x) => groups.has(x.group));
  }
  if (k.lastU !== null) k.accel += ((ship.u - k.lastU) / dt - k.accel) * Math.min(1, dt / ACCEL_TAU);
  k.lastU = ship.u;
  if (k.pending && k.t >= k.pending.at) {
    if (k.pending.state) setState(ship, k, k.pending.state, k.pending.rung);
    else setRung(ship, k, k.pending.rung);
    k.pending = null;
  }
  // While sail is being made or taken in, her speed is the sail's doing, not the rung's: he forgets what the rungs gave.
  const working = crew.sails.plan !== null;
  if (working || k.working) k.seen = {};
  if (k.working && !working) k.changedAt = k.t; // the sail is as he ordered: he lets her answer before he judges her
  k.working = working;
  const table = cls && limits?.plans?.length ? limits.plans : null;
  // The ladder of the plan in hand, by his table: the steps he may use (none that shivers canvas past its limit).
  const plan = table && k.tabled ? planInHand(crew, ship, cls!, table) : null;
  const shivers = shiverable(ship, cls!, limits!); // the same for every step of the ladder: each group asked once
  const every = plan?.states?.length ? plan.states.filter((st, i) => i === 0 || TRIM_GROUPS.every((g) => st.trim[g] !== "luff" || shivers(g))) : null;
  const twa = norm180(env.wind.dir - ship.heading);
  // Past his table, and the sail or the course is another, or the speed wanted is one his table's ladder reaches: back to his table.
  if (k.past && (!every || plan!.preset !== k.past.preset || Math.abs(norm180(twa - k.past.twa)) >= POINT || toKnots(want) > k.past.leastKn + SLACK_KN)) backToTable(k);
  // A ladder of a step or two is no ladder to work by (close-hauled, mostly): there he works by eye, and keeps to it
  // while her head wanders within a point, for the next half point's ladder may be long and the one after short again.
  if (every && every.length - 1 < FEW_STEPS) k.byEye = { twa };
  else if (k.byEye && (!every || Math.abs(norm180(twa - k.byEye.twa)) >= POINT)) k.byEye = null;
  if (k.byEye && k.past) backToTable(k);
  const states = k.past || k.byEye ? null : every;
  if (table && !k.took) {
    // Given the speed, he looks at the sail first, whatever the hands are at: too little for it, or more than spilling can take off.
    k.took = true;
    // The plan suits while its ladder has a step for the speed (K4): then spilled canvas is no reason to shorten sail.
    // Not so while the hands are still making that sail: he does not have canvas set to shiver it, and takes the work
    // over for the plan the speed needs.
    const first = firstChoice(k, crew, ship, cls!, limits!, table, toKnots(planFor), working || !(states !== null && suits(k, states, toKnots(planFor))));
    if (first.length) return first;
  }
  if (states) return byLadder(k, crew, ship, cls!, limits!, table!, states, want, planFor, dt, working, twa, limits!.windKn > 0 ? toKnots(env.wind.speed) / limits!.windKn : 1, plan!.preset);
  if (k.state && !k.past) {
    // From a step of his table to his fixed ladder (he takes to his eye, or the sail in hand has no ladder): the rung
    // that spills about as much canvas as that step did. The step's number in its ladder says nothing of that.
    const n = Math.min(k.ladder.length, Object.keys(k.state.trim).length);
    k.rung = n;
    k.pending = { rung: n, at: k.t + k.hands };
    k.seen = {};
  }
  k.state = null;
  k.deep += (k.rung - k.deep) * Math.min(1, dt / DEEP_TAU);
  if (k.past && table && !crew.sails.plan && k.t - k.past.since >= DEEP_FOR) {
    // Three minutes past his table, and whole sails could now come in for a plan whose ladder has a step for the speed
    // (the speed wanted has changed since he went past it): that plan.
    const less = slowerPlan(k, cls!, ship, table.filter((p) => noReefing(cls!, ship, p.preset)), toKnots(planFor), k.past.leastKn, canvas(sailsInHandToRead(crew.sails, ship, cls!), cls!));
    k.past.since = k.t;
    if (less) { backToTable(k); return shift(k, crew, ship, cls!, limits!, less.preset, false); }
  }
  if (table && k.deep >= DEEP_AT && !crew.sails.plan && !k.past) {
    // Half his canvas shaking, these three minutes: less sail, if less will give the speed.
    k.deep = 0;
    const c = choose(cls!, ship, table, toKnots(planFor));
    if (c.enough && presetArea(cls!, c.preset) < canvas(sailsInHandToRead(crew.sails, ship, cls!), cls!)) return shift(k, crew, ship, cls!, limits!, c.preset, false);
  }
  let most = cls && limits ? safeRungs(k, ship, cls, limits) : k.ladder.length;
  if (k.past || (k.tabled && k.shunned)) {
    // No set of sails that he gave up on his table for the helm it cost, whether he is past his table or on his fixed
    // ladder while a sail plan is in hand (T50); and if the wind has risen until the table's last step may not be
    // shivered, his table again.
    for (let n = (k.past?.base ?? 0) + 1; n <= most; n++) if (k.shunned?.steps.includes(spilledKey(trimOf(k.ladder, n)))) { most = n - 1; break; }
    if (k.past && most < k.past.base) { backToTable(k); return []; }
  }
  if (k.tabled) {
    // His fixed ladder knows nothing of her balance (the-con.md, K2): a rung at which she carries much helm on a steady
    // course is given up, and not used again until the wind or the course has changed by a point. Past his table, or
    // by eye where it has no ladder to speak of, he bears more helm as the price of not reefing: but not most of what
    // she has.
    if (k.barred && Math.abs(norm180(twa - k.barred.twa)) >= POINT) k.barred = null;
    k.helmFor = k.rung > 0 && carriesMuchHelm(k, ship, working, k.past || k.byEye ? PAST_HELM : MUCH_HELM) ? k.helmFor + dt : 0;
    if (k.helmFor >= HELM_FOR) { k.barred = { rung: k.rung, twa }; k.helmFor = 0; }
    if (k.barred) most = Math.min(most, k.barred.rung - 1);
    if (k.barred && k.rung > most && !k.pending) { give(k, most); return []; }
  }
  if (k.pending || k.t - k.changedAt < k.settle * k.pace) return [];
  const going = headingFor(k, ship.u), errKn = toKnots(going - want);
  if (k.rung > most) { give(k, most); return []; } // the wind has risen: fill what may not shiver
  if (Math.abs(errKn) <= SLACK_KN) {
    k.pinnedSince = null;
    k.rightSince ??= k.t;
    if (k.t - k.rightSince >= RIGHT_AGAIN) k.cannot = null; // the matter has changed: he may say it again
    return [];
  }
  k.rightSince = null;
  const steps = Math.max(1, Math.round(Math.abs(errKn) / STEP_KN));
  // Past his table he fills no further than its last step.
  const least = k.past ? k.past.base : 0;
  const to = errKn > 0 ? Math.min(most, k.rung + steps) : Math.max(least, k.rung - steps);
  if (k.past && errKn < 0 && k.rung <= least) {
    // Too slow on his table's last step, which by his table gives more than the speed wanted: his number is wrong.
    // If it lasts (she may only be gathering way again), back to his table, where his number is mended.
    k.pinnedSince ??= k.t;
    if (k.t - k.pinnedSince >= PINNED) backToTable(k);
    return [];
  }
  if (to !== k.rung) {
    k.pinnedSince = null;
    // He goes as far that way as he does not know to be worse than where he is: between two rungs, he stays on the nearer.
    const worse = (rung: number) => {
      const there = k.seen[rung];
      return there !== undefined && k.t - there.t < REMEMBER && Math.abs(there.speed - want) >= Math.abs(going - want);
    };
    let pick = to;
    while (pick !== k.rung && worse(pick)) pick -= Math.sign(to - k.rung);
    if (pick === k.rung) return [];
    if (!working) k.seen[k.rung] = { speed: going, t: k.t };
    give(k, pick);
    return [];
  }
  return sailAtAnEnd(k, crew, ship, cls, limits, table, errKn, going, want, planFor, null);
}

/**
 * By his table's ladder for the plan in hand (the-con.md, K3): the step that gives the speed, judged
 * from his table and his own number, and the sail plan when the ladder is at an end (K4).
 */
function byLadder(k: SpeedKeeper, crew: CrewState, ship: ShipState, cls: ShipClass, limits: KeepLimits, table: readonly PlanSpeed[], every: readonly SpillState[], want: number, planFor: number, dt: number, working: boolean, twa: number, puff: number, preset: string): CrewEvent[] {
  const uKn = toKnots(ship.u), wantKn = toKnots(want);
  // The wind he feels against the wind his table is read for, as she has had time to answer it. A gust or a lull is no
  // news of his table: she is fast or slow for the wind of the last half minute, and he allows for that.
  k.felt += (puff - k.felt) * Math.min(1, dt / FELT_TAU);
  // The step in force is the one the sails as they are make (none, if he has just come to this plan from another, or from his fixed ladder).
  const cur = every.find((st) => TRIM_GROUPS.every((g) => (st.trim[g] ?? "auto") === spillMode(ship, g))) ?? null;
  k.state = cur;
  k.steps = every.length - 1;
  if (cur) k.rung = every.indexOf(cur);
  k.barred = null;
  // His table is made in steady trials, and the sea is not steady: a step on which she carries much helm for twenty
  // seconds, on a steady course, is given up, and not used again until the wind or the course has changed by a point.
  if (k.shunned && Math.abs(norm180(twa - k.shunned.twa)) >= POINT) k.shunned = null;
  k.helmFor = cur !== null && cur !== every[0] && carriesMuchHelm(k, ship, working) ? k.helmFor + dt : 0;
  if (cur && k.helmFor >= HELM_FOR) {
    (k.shunned ??= { steps: [], twa }).steps.push(spilledKey(cur.trim));
    k.helmFor = 0;
  }
  const states = k.shunned ? every.filter((st, i) => i === 0 || !k.shunned!.steps.includes(spilledKey(st.trim))) : every;
  if (cur !== null && !states.includes(cur) && !k.pending) {
    // The step he is on is given up: first he fills sail, to the next step up that he may use. She answers her helm
    // better for the way it gives her, and from there he judges again.
    const at = every.indexOf(cur);
    const up = [...states].reverse().find((st) => every.indexOf(st) < at) ?? states[0]!;
    k.pending = { rung: every.indexOf(up), at: k.t + k.hands, state: up };
    k.pinnedSince = null;
    return [];
  }
  // His number moves only from what she does when steady: no sail work in hand, little helm on, his last change well past.
  const steady = !working && Math.abs(ship.rudder) < MUCH_HELM;
  // Nor while her speed is still changing fast: where she is going is then a guess, and a wrong number would have him
  // change the sail plan for a speed she was coming to anyway.
  if (cur && steady && !k.pending && k.t - k.changedAt > QUIET && Math.abs(toKnots(k.accel)) * ANSWER < NEARLY_KN) {
    const settling = toKnots(ship.u + ANSWER * k.accel) / Math.max(1, cur.speedKn * Math.pow(k.felt, WIND_POWER));
    k.rho = Math.max(RHO_MIN, Math.min(RHO_MAX, k.rho + (settling - k.rho) * Math.min(1, dt / RHO_TAU)));
  }
  if (k.pending) return [];
  // Where she will be in a little while, by her acceleration when steady; and far from the speed, more of a change than holding it needs.
  const soon = steady ? uKn + toKnots(k.accel) * LEAD : uKn;
  const aim = wantKn + Math.max(-BOOST_KN, Math.min(BOOST_KN, wantKn - soon));
  const off = (st: SpillState) => Math.abs(k.rho * st.speedKn - aim);
  let best = states[0]!;
  for (const st of states) if (off(st) < off(best) - 1e-9) best = st;
  const far = Math.abs(wantKn - soon) > FAR_KN;
  if (!cur || (best !== cur && off(best) < off(cur) - NEARER_KN && (far || k.t - k.changedAt >= k.settle))) {
    k.pending = { rung: every.indexOf(best), at: k.t + k.hands, state: best };
    k.pinnedSince = null;
    return [];
  }
  // The speed lies in a gap of the ladder (a big plan's ladder has wide ones low down): he would hold it only by going
  // from one step to the other for ever. After a minute of that, the plan his table gives for the speed, if that plan
  // has a step for it.
  const planKn = toKnots(planFor);
  if (hasStep(k, states, planKn) || planKn > k.rho * states[0]!.speedKn || planKn < k.rho * states[states.length - 1]!.speedKn) k.gapSince = null;
  else {
    k.gapSince ??= k.t;
    if (k.t - k.gapSince >= GAP_FOR && !crew.sails.plan) {
      k.gapSince = null;
      const c = choose(cls, ship, table, planKn), now = planInHand(crew, ship, cls, table);
      if (c.enough && c.preset !== now?.preset && c.states && hasStep(k, c.states, planKn)) return shift(k, crew, ship, cls, limits, c.preset, presetArea(cls, c.preset) > canvas(sailsInHandToRead(crew.sails, ship, cls), cls));
    }
  }
  // At an end of the ladder, with the speed not to be had there by his table and his number: the sail plan.
  const settledKn = k.rho * cur.speedKn - wantKn;
  const atEnd = (settledKn < 0 && cur === states[0]) || (settledKn > 0 && cur === states[states.length - 1]);
  if (!atEnd || Math.abs(settledKn) <= SLACK_KN + 0.1) {
    k.pinnedSince = null;
    if (Math.abs(uKn - wantKn) <= SLACK_KN + 0.1) {
      k.rightSince ??= k.t;
      if (k.t - k.rightSince >= RIGHT_AGAIN) k.cannot = null;
    } else k.rightSince = null;
    return [];
  }
  k.rightSince = null;
  return sailAtAnEnd(k, crew, ship, cls, limits, table, settledKn, (k.rho * cur.speedKn * want) / Math.max(1e-6, wantKn), want, planFor, { leastKn: k.rho * cur.speedKn, preset, twa, trim: cur.trim });
}

/**
 * His spilling is at an end and she is still off the speed by `errKn` (over, more than 0): after a
 * while, the sail plan. By his table, the plan the speed needs; without one (or when it has no
 * better), a reef shaken out or a step along the class's ladder. At the limit of what he may carry,
 * he says so once. `end`: he is at the slow end of his table's ladder for the plan `preset` on the
 * point of sail `twa`, with the sails `trim` spilled; `leastKn` is the slowest he can hold her
 * there with the helm in balance, which is what he says when only a reef would go slower.
 */
function sailAtAnEnd(k: SpeedKeeper, crew: CrewState, ship: ShipState, cls: ShipClass | null, limits: KeepLimits | null, table: readonly PlanSpeed[] | null, errKn: number, going: number, want: number, planFor: number, end: { leastKn: number; preset: string; twa: number; trim: SpillTrim } | null): CrewEvent[] {
  k.pinnedSince ??= k.t;
  if (!cls || !limits || crew.sails.plan) return [];
  // The sail is chosen for another speed than the one wanted this moment, and she makes that: he sets no more for the moment's sake.
  if (planFor !== want && errKn < 0 && toKnots(going - planFor) > -SLACK_KN) return [];
  const pinned = k.t - k.pinnedSince;
  const change = errKn > 0 ? "less" : "more";
  if (table && end && change === "less") {
    // By his table's ladders, at the slow end and still too fast: his table tells him at once what less sail would do.
    // If whole sails can come in (a minute or two's work), the plan whose ladder has a step for the speed, after half a
    // minute. (Tried and given up: spilling past his table for three minutes first, to spare the hands when the speed
    // wanted dips for a moment. Following the cutter he then carried too much sail to the end of her course, was still
    // shortening when she lay to, and could not lie by her.)
    const less = slowerPlan(k, cls, ship, table.filter((p) => noReefing(cls, ship, p.preset)), toKnots(planFor), end.leastKn, canvas(sailsInHandToRead(crew.sails, ship, cls), cls));
    // (More than a knot over with no whole sail to take in, he does not wait: by his table no step will do, and canvas
    // spilled is filled again in a moment.)
    if (pinned < PINNED_FAR && (less || errKn <= FAR_OFF_KN)) return [];
    if (less) return shift(k, crew, ship, cls, limits, less.preset, false);
    // Only a reef would go slower, or nothing he may carry. A reef is a quarter of an hour's work, in which the hands
    // can do nothing else, and as long again to shake out. He says how slow he can hold her and keep her handy, and
    // goes on past his table: the sails its last step leaves drawing, in his fixed ladder's order, at the cost of helm.
    // A reef comes only when that too is at an end, after the full wait (below, on a later call).
    const base: SpillStep[] = TRIM_GROUPS.filter((g) => end.trim[g]).map((g) => ({ group: g, mode: end.trim[g]! }));
    k.ladder = [...base, ...(cls.spillLadder ?? STATION_LADDER).filter((x) => end.trim[x.group] === undefined || (x.mode === "aback" && end.trim[x.group] === "luff"))];
    k.stock = false;
    k.past = { preset: end.preset, twa: end.twa, base: base.length, since: k.t, leastKn: end.leastKn };
    k.rung = base.length;
    k.state = null;
    k.seen = {};
    k.deep = 0;
    k.pinnedSince = null;
    if (k.cannot === "handy") return [];
    k.cannot = "handy";
    return [{ type: "SpeedBeyond", why: "handy", leastKn: end.leastKn }];
  }
  if (table && pinned >= (Math.abs(errKn) > FAR_OFF_KN ? PINNED_FAR : PINNED)) {
    // By his table: the plan the speed needs, if that is a change the right way from the sail she has. Far off the speed, he does not wait long.
    const c = choose(cls, ship, table, toKnots(planFor)), has = canvas(sailsInHandToRead(crew.sails, ship, cls), cls), area = presetArea(cls, c.preset);
    const said: CrewEvent[] = [];
    if (change === "more" && !c.enough && k.cannot !== "heels") { k.cannot = "heels"; said.push(heels(c.preset, limits)); }
    if (change === "more" ? area > has : area < has) return [...said, ...shift(k, crew, ship, cls, limits, c.preset, change === "more")];
    if (said.length) return said;
  }
  // His table has no better plan (or he has none): a step along the ladder, after the full wait.
  if (pinned < PINNED) return [];
  // Too slow under sails that are no plan on the ladder: one reef shaken out of the topsails, within what he may carry.
  // (Not the other way. He is here too fast only with every sail spilled, and a reef in a shivering topsail slows her
  // little: measured, she never came slow enough to lie by a vessel adrift. Then he goes by whole plans, as before.)
  const reef = change === "more" ? reefStep(cls, sailMap(ship), change) : null;
  if (reef) {
    const target = sailsInHand(crew.sails, ship, cls);
    for (const id of reef.sails) target[id] = { stage: "set", reef: target[id]!.reef + reef.by };
    const area = canvas(target, cls);
    if (change === "more" ? area <= presetArea(cls, limits.ceiling) : area >= presetArea(cls, limits.floor)) {
      orderSailWork(crew.sails, ship, cls, target, limits.windKn);
      k.seen = {};
      k.pinnedSince = null;
      k.changedAt = k.t;
      return [];
    }
  }
  const next = nextPlan(cls, sailMap(ship), change);
  const ladder = cls.sailLadder;
  const beyond = !("preset" in next)
    || (change === "more" && ladder.includes(limits.ceiling) && ladder.indexOf(next.preset) < ladder.indexOf(limits.ceiling))
    // A ceiling that is no plan on the class's ladder (fighting sail, the topsails: T137) is judged by its canvas.
    // (Another ship's ceiling may be a plan her class does not have, "all plain sail" of a lugger: no cap, as before.)
    || (change === "more" && !ladder.includes(limits.ceiling) && !!cls.presets[limits.ceiling] && presetArea(cls, next.preset) > presetArea(cls, limits.ceiling))
    || (change === "less" && ladder.includes(limits.floor) && ladder.includes(next.preset) && ladder.indexOf(next.preset) > ladder.indexOf(limits.floor));
  if (change === "less") {
    // Too fast with his spilling at an end (T55): the sail work worth its cost, a reef or the next plan down, or none.
    const plan = beyond || !("preset" in next) ? null : presetTarget(cls, next.preset);
    const work = shedding(ship, cls, crew, limits, errKn, toKnots(going), plan);
    if (work && work !== plan) {
      orderSailWork(crew.sails, ship, cls, work, limits.windKn);
      k.seen = {};
      k.pinnedSince = null;
      k.changedAt = k.t;
      return [];
    }
    if (!work && !beyond) {
      // Nothing is worth its cost: he bears the excess, and weighs it again after the full wait.
      k.pinnedSince = null;
      return [];
    }
  }
  if (beyond) {
    // By his table's ladder there is no slower step that leaves her handy: he says how slow he can hold her (K5).
    const why = change === "more" ? "heels" : "overrun";
    if (k.cannot === why) return [];
    k.cannot = why;
    return [{ type: "SpeedBeyond", why }];
  }
  orderSailPlan(crew.sails, ship, cls, next.preset, limits.windKn);
  k.seen = {}; // under other sail, every rung is worth something else
  k.pinnedSince = null;
  k.changedAt = k.t;
  return [];
}

/** Over how long he weighs what a change of sail would gain him, against what it costs while in hand (s): a quarter of an hour. */
export const WEIGH_FOR = 15 * 60;

/**
 * Too fast by `overKn`, at `uKn`, with his spilling at an end (T55): the sail work worth doing for
 * it. Each change is weighed against bearing the excess: the knots she would be off the speed
 * while the hands are at it, times the time it takes, and once done, over `WEIGH_FOR`. The changes:
 * one reef in one topsail, a reef in every topsail, or `plan`, the next plan down (null if he may
 * not go to one). Her speed under other canvas he reckons by the square root of the canvas drawing
 * (the drive goes as the canvas, her resistance as her speed squared). While a change is in hand he
 * fills what he has spilled as he needs to; after it, the sails he has spilled stay so. A reef in a
 * sail he has spilled sheds nothing. Returns the work chosen (`plan` itself, if that), or null:
 * none is worth its cost, and he bears the excess.
 */
function shedding(ship: ShipState, cls: ShipClass, crew: CrewState, limits: KeepLimits, overKn: number, uKn: number, plan: SailTarget | null): SailTarget | null {
  const now = sailsInHand(crew.sails, ship, cls);
  const drawing = (target: Readonly<SailTarget>, out: ReadonlySet<string>, spilled: boolean) =>
    cls.sails.reduce((sum, spec) => {
      const t = target[spec.id]!, s = ship.sails[spec.id]!;
      if (t.stage !== "set" || s.lost || s.split || out.has(spec.id) || (spilled && spillMode(ship, spec.trim) !== "auto")) return sum;
      return sum + planSailArea(spec, { set: true, reef: t.reef });
    }, 0);
  const D = drawing(now, new Set(), true);
  if (D <= 0) return plan;
  const wantKn = uKn - overKn;
  const at = (area: number) => uKn * Math.sqrt(area / D);
  // Off the speed under these sails: too fast with what he has spilled, or too slow with everything drawing.
  const off = (target: Readonly<SailTarget>, out: ReadonlySet<string>) => {
    const spilled = at(drawing(target, out, true));
    return spilled > wantKn ? spilled - wantKn : Math.max(0, wantKn - at(drawing(target, out, false)));
  };
  const choices: SailTarget[] = [];
  const reefed = (ids: string[]) => {
    const t = structuredClone(now);
    for (const id of ids) t[id] = { stage: "set", reef: t[id]!.reef + 1 };
    return t;
  };
  const topsails = cls.sails.filter((s) => isTopsail(cls, s.id) && now[s.id]!.stage === "set" && now[s.id]!.reef < s.reefFactors.length - 1).map((s) => s.id);
  for (const id of topsails) choices.push(reefed([id]));
  if (topsails.length > 1) choices.push(reefed(topsails));
  const floor = cls.presets[limits.floor] ? presetArea(cls, limits.floor) : 0;
  const allowed = choices.filter((t) => canvas(t, cls) >= floor);
  if (plan) allowed.push(plan);
  let best: SailTarget | null = null, saving = 0;
  for (const t of allowed) {
    const jobs = planSailWork(ship, cls, t, limits.windKn);
    const lanes: Record<string, number> = {};
    for (const a of jobs) lanes[a.lane] = (lanes[a.lane] ?? 0) + a.duration;
    const takes = Math.max(0, ...Object.values(lanes));
    const cost = off(now, new Set(jobs.map((a) => a.sail))) * takes + off(t, new Set()) * WEIGH_FOR;
    const gain = overKn * (takes + WEIGH_FOR) - cost;
    if (gain > saving + 1e-9) { best = t; saving = gain; }
  }
  return best;
}

/**
 * The plan his table gives for a speed: the least that gives it and a knot over. First among the
 * plans the hands reach by setting and taking in whole sails; if none of those will do, among them
 * all; and if none at all, the fastest (`enough`: it gives at least the speed wanted).
 */
function choose(cls: ShipClass, ship: ShipState, table: readonly PlanSpeed[], wantKn: number): PlanSpeed & { enough: boolean } {
  const least = (plans: readonly PlanSpeed[]) =>
    plans.filter((p) => p.speedKn >= wantKn + OVER_KN).sort((a, b) => presetArea(cls, a.preset) - presetArea(cls, b.preset))[0];
  const whole = table.filter((p) => noReefing(cls, ship, p.preset));
  const c = least(whole) ?? least(table);
  if (c) return { ...c, enough: true };
  const fastest = table.reduce((a, b) => (b.speedKn > a.speedKn ? b : a));
  return { ...fastest, enough: fastest.speedKn >= wantKn };
}

/**
 * Less sail to hold a speed (kn) that the ladder of the sail in hand does not go down to (`leastKn`
 * is its slow end, by his number). Of the plans in his table with less canvas whose ladders go
 * lower: one with a step for the speed, reached by taking in whole sails before one that needs a
 * reef, and of two such the one with more canvas (the smaller change); if none has a step for it,
 * the one that comes nearest. Null when no plan he may carry goes lower than he is.
 */
function slowerPlan(k: SpeedKeeper, cls: ShipClass, ship: ShipState, table: readonly PlanSpeed[], wantKn: number, leastKn: number, has: number): PlanSpeed | null {
  const lower = table.filter((p) => p.states?.length && presetArea(cls, p.preset) < has && k.rho * p.states[p.states.length - 1]!.speedKn < leastKn - LOWER_KN);
  const off = (p: PlanSpeed) => Math.min(...p.states!.map((st) => Math.abs(k.rho * st.speedKn - wantKn)));
  const stepped = lower.filter((p) => off(p) <= SUITS_KN);
  const whole = stepped.filter((p) => noReefing(cls, ship, p.preset));
  const byCanvas = (a: PlanSpeed, b: PlanSpeed) => presetArea(cls, b.preset) - presetArea(cls, a.preset);
  if (stepped.length) return [...(whole.length ? whole : stepped)].sort(byCanvas)[0]!;
  return [...lower].sort((a, b) => off(a) - off(b) || byCanvas(a, b))[0] ?? null;
}
/** A plan is worth shortening to for its slow end only when that is this much under the slow end he has (kn). */
const LOWER_KN = 0.3;

/** A plan the hands reach without reefing or shaking out: every sail it sets has the reefs that sail has now. */
function noReefing(cls: ShipClass, ship: ShipState, preset: string): boolean {
  return Object.entries(presetPlan(cls, preset)).every(([id, p]) => !p.set || p.reef === ship.sails[id]!.reef);
}

/** The canvas of the sails as they are to end (m²). */
function canvas(target: Readonly<SailTarget>, cls: ShipClass): number {
  return cls.sails.reduce((sum, spec) => sum + planSailArea(spec, { set: target[spec.id]!.stage === "set", reef: target[spec.id]!.reef }), 0);
}

/** The plan the sails in hand make, if it is one in his table. */
function planInHand(crew: CrewState, ship: ShipState, cls: ShipClass, table: readonly PlanSpeed[]): PlanSpeed | null {
  const target = sailsInHandToRead(crew.sails, ship, cls);
  return table.find((p) => isInHand(presetPlan(cls, p.preset), target)) ?? null;
}

/** Whether the sails in hand are this plan: each sail set or not as it says, with its reef. */
function isInHand(plan: PresetPlan, target: Readonly<SailTarget>): boolean {
  for (const id in plan) {
    const x = plan[id]!, t = target[id]!;
    if ((t.stage === "set") !== x.set || (x.set && t.reef !== x.reef)) return false;
  }
  return true;
}

/**
 * "She has the heels of us": under all the sail she'll bear, or, when the most that draws on this course is less than the
 * most she may carry (studding sails close-hauled), on this course (T83: said 13 minutes before he made all sail).
 */
function heels(most: string, limits: KeepLimits): CrewEvent {
  return most === limits.ceiling ? { type: "SpeedBeyond", why: "heels" } : { type: "SpeedBeyond", why: "heels", course: true };
}

/**
 * Given a speed, his first look at the sail: if the plan in hand gives too little for it, or so
 * much that half his canvas would be shaking to hold it, he orders the plan his table gives, at
 * once, in place of whatever the hands were at.
 */
function firstChoice(k: SpeedKeeper, crew: CrewState, ship: ShipState, cls: ShipClass, limits: KeepLimits, table: readonly PlanSpeed[], wantKn: number, shorten = true): CrewEvent[] {
  const c = choose(cls, ship, table, wantKn);
  const now = planInHand(crew, ship, cls, table);
  const has = canvas(sailsInHandToRead(crew.sails, ship, cls), cls), area = presetArea(cls, c.preset);
  // A plan not in his table (bare poles, or sails set by name): he goes by the canvas alone when it is less than the least he would carry.
  const fastest = table.reduce((a, b) => (b.speedKn > a.speedKn ? b : a)), slowest = table.reduce((a, b) => (b.speedKn < a.speedKn ? b : a));
  const gives = now?.speedKn ?? (has < presetArea(cls, slowest.preset) ? 0 : has > presetArea(cls, fastest.preset) ? Infinity : null);
  if (gives === null) return [];
  const said: CrewEvent[] = [];
  if (!c.enough && gives < wantKn && k.cannot !== "heels") { k.cannot = "heels"; said.push(heels(c.preset, limits)); }
  const tooLittle = gives < wantKn + SLACK_KN && area > has;
  // Too much: holding the speed under it would keep three rungs or more spilled, which he would not bear for long.
  const tooMuch = shorten && gives > wantKn + OVER_KN + STEP_KN * DEEP_RUNGS && area < has;
  if (!tooLittle && !tooMuch) return said;
  return [...said, ...shift(k, crew, ship, cls, limits, c.preset, tooLittle)];
}

/**
 * Chasing a vessel he means to lay aboard, with every sail drawing: the sail to come up with her at
 * `wantKn`. If the sail in hand gives too little he makes sail by his table at once. With `shorten`
 * (he is nearly up with her) he also shortens when it gives more than spilling could take off.
 * Without a table he leaves the sail alone.
 */
export function sailForChase(k: SpeedKeeper, crew: CrewState, ship: ShipState, cls: ShipClass, limits: KeepLimits, wantKn: number, shorten: boolean): CrewEvent[] {
  const table = limits.plans?.length ? limits.plans : null;
  if (!table || crew.sails.plan) return [];
  if (shorten) k.took = true; // his look at the sail as he comes up with her is this one
  return firstChoice(k, crew, ship, cls, limits, table, wantKn, shorten);
}

/**
 * Whether he is nearly up with a place he is making for, `dist` metres off and neared at `gaining`
 * (m/s): within `NEAR_AHEAD` seconds of it. From then on he chooses the sail for the speed he will
 * hold there, not for getting there, so that it is taken in before he arrives and not as he
 * arrives. Once near he stays so until it is `LOST` again. `was`: whether he was near already.
 */
export function nearlyUp(was: boolean, dist: number, gaining: number): boolean {
  if (dist < gaining * NEAR_AHEAD) return true;
  return was && dist < LOST;
}
const NEAR_AHEAD = 240, LOST = 1500;

/** He orders a plan, and says so. */
function shift(k: SpeedKeeper, crew: CrewState, ship: ShipState, cls: ShipClass, limits: KeepLimits, preset: string, more: boolean): CrewEvent[] {
  if (more && limits.neverMore) return [];
  orderSailPlan(crew.sails, ship, cls, preset, limits.windKn);
  k.seen = {}; // under other sail, every rung is worth something else
  k.pinnedSince = null;
  k.deep = 0;
  k.changedAt = k.t;
  return [{ type: "SailForSpeed", preset, more }];
}

/** From past his table (`SpeedKeeper.past`) back to it: his fixed ladder is whole again, and what its rungs gave is forgotten. */
function backToTable(k: SpeedKeeper): void {
  k.past = null;
  k.ladder = STATION_LADDER;
  k.stock = true;
  k.barred = null;
  k.seen = {};
  k.deep = 0;
  k.pinnedSince = null;
}

/** The sails spilled with `n` rungs of a ladder in force (a later rung for the same group overrides an earlier one). */
function trimOf(ladder: readonly SpillStep[], n: number): SpillTrim {
  const trim: SpillTrim = {};
  for (const x of ladder.slice(0, n)) trim[x.group] = x.mode;
  return trim;
}

/** He gives the word for `rung`: it reaches the braces once they are manned. */
function give(k: SpeedKeeper, rung: number): void {
  k.pending = { rung, at: k.t + k.hands };
}

/** Put `n` rungs in force: those sails spilled or aback, the rest drawing. */
export function setRung(ship: ShipState, k: SpeedKeeper, n: number): void {
  k.rung = n;
  k.state = null;
  k.changedAt = k.t;
  // Every sail his ladder works; and coming from a step of his table's ladder, every sail that worked.
  for (const g of k.tabled ? TRIM_GROUPS : k.ladder.map((x) => x.group)) ship.trim[g].mode = "auto";
  for (const x of k.ladder.slice(0, n)) ship.trim[x.group].mode = x.mode;
}

/** Put a step of his table's ladder in force (the `index`th of it): those sails spilled or aback, every other drawing. */
function setState(ship: ShipState, k: SpeedKeeper, state: SpillState, index: number): void {
  k.rung = index;
  k.state = state;
  k.changedAt = k.t;
  for (const g of TRIM_GROUPS) ship.trim[g].mode = state.trim[g] ?? "auto";
}

/**
 * The plan suits a speed (kn) when, by his number, some step of its ladder gives it within `SUITS_KN`
 * and the ladder goes on down to `ROOM_UNDER_KN` under it: he can hold the speed, and can slow her
 * from it without touching the sail plan.
 */
function suits(k: SpeedKeeper, states: readonly SpillState[], wantKn: number): boolean {
  return hasStep(k, states, wantKn) && k.rho * states[states.length - 1]!.speedKn <= wantKn - ROOM_UNDER_KN;
}
const hasStep = (k: SpeedKeeper, states: readonly SpillState[], wantKn: number): boolean => states.some((st) => Math.abs(k.rho * st.speedKn - wantKn) <= SUITS_KN);

/** She carries much helm on a steady course, with no change of his in hand: the sails as he has them are out of balance. */
function carriesMuchHelm(k: SpeedKeeper, ship: ShipState, working: boolean, much = MUCH_HELM): boolean {
  return !k.steering && !k.pending && !working && k.t - k.changedAt >= HELM_AFTER && Math.abs(ship.rudder) > much && Math.abs(ship.r) < STEADY_YAW;
}

/** A set of sails spilled, as one string: "fore luff,mizzen aback" (the groups in the order of `TRIM_GROUPS`). */
export const spilledKey = (trim: SpillTrim): string => TRIM_GROUPS.filter((g) => trim[g]).map((g) => `${g} ${trim[g]}`).join(",");

/** A group of sails as he may have it: shivering, aback, or drawing (however it is braced). */
const spillMode = (ship: ShipState, g: TrimGroupId): "luff" | "aback" | "auto" => {
  const m = ship.trim[g].mode;
  return m === "luff" || m === "aback" ? m : "auto";
};

/**
 * What the keeper has spilled, for the words and the god view: the sails, how many steps down his
 * ladder that is and of how many, and by his table the speed it gives and the helm it costs.
 */
export function spillOf(k: SpeedKeeper): { trim: SpillTrim; step: number; of: number; tabled?: { speedKn: number; helm: number; rho: number } } {
  if (k.state) return { trim: k.state.trim, step: k.rung, of: k.steps, tabled: { speedKn: k.state.speedKn, helm: k.state.helm, rho: k.rho } };
  return { trim: trimOf(k.ladder, k.rung), step: k.rung, of: k.ladder.length };
}

/** Fill every sail he spilled (his work done, or another order). */
export function release(ship: ShipState, k: SpeedKeeper): void {
  k.pending = null;
  if (k.past) backToTable(k);
  setRung(ship, k, 0);
}

/** Whether a group of sails may be shivered: none of its canvas would be past its limit at the top of the force. */
function groupMayShiver(group: TrimGroupId, ship: ShipState, cls: ShipClass, limits: KeepLimits): boolean {
  for (const spec of cls.sails) {
    const st = ship.sails[spec.id]!;
    if (spec.trim !== group || st.stage !== "set" || st.split || st.lost) continue;
    const atSail = limits.topKn * Math.pow(Math.max(spec.ceZ, 1) / 10, 1 / 7) + toKnots(Math.max(0, ship.u));
    if (atSail >= floggingLimit(spec, cls, "shivering", ship.crew)) return false;
  }
  return true;
}

/** How many rungs he may use: up to the first that would shiver canvas past its limit at the top of the force. */
function safeRungs(k: SpeedKeeper, ship: ShipState, cls: ShipClass, limits: KeepLimits): number {
  for (let i = 0; i < k.ladder.length; i++) {
    const x = k.ladder[i]!;
    if (x.mode === "luff" && !groupMayShiver(x.group, ship, cls, limits)) return i;
  }
  return k.ladder.length;
}

/** groupMayShiver for her as she is now, each group worked out once when first asked (T16). */
function shiverable(ship: ShipState, cls: ShipClass, limits: KeepLimits): (g: TrimGroupId) => boolean {
  const known: Partial<Record<TrimGroupId, boolean>> = {};
  return (g) => known[g] ??= groupMayShiver(g, ship, cls, limits);
}


function sailMap(ship: ShipState): SailMap {
  const m: SailMap = {};
  for (const [id, s] of Object.entries(ship.sails)) m[id] = { set: s.stage === "set" || s.stage === "flying", reef: s.reef };
  return m;
}
