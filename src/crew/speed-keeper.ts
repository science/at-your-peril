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
 * - **By his table** he holds the speed one of two ways (T222). Either way he goes straight to what gives the
 *   speed, keeps one number of his own, how she compares with his table or his rule, and moves it only from what she
 *   does when she is steady. Far from the speed he overdoes it and eases back.
 *   - *A ladder* (docs/design/the-con.md, K2 to K4), in a ship with a mizzen, where the plan in hand has one
 *     (`PlanSpeed.states`) with a step for the speed: each step is a set of whole sails spilled, with the speed it
 *     gives and the helm it costs. A step is in balance only at the speed it was tried at. Coming to it with less way
 *     than that, the rudder has less grip against the same pull, and her head may go from her course with the wheel
 *     hard over; so a step on which that happens is given up at once, and he eases her instead.
 *   - *Easing her*, everywhere else: every sail she has checked in or eased off by the same share of the way to
 *     lifting. What pays her head off and what brings her to the wind lose the same part of their pull, so the helm
 *     keeps its balance whatever her speed, and any speed down to about a third of her best can be had.
 *     A sail that would split if it shivered in this wind (the jib first) is eased only while it is asleep.
 *   He takes in sail for the speed when what is set gives far more than it (his first look), when she has been eased
 *   deep for three minutes in force 4 or more, or when she will go no slower; and then leaves the driver as it is, for without it she
 *   falls off. Laying a vessel aboard he keeps the ladder and the timing of that work (crew/alongside.ts).
 *
 * The constants are his skill's hooks for later (`ships-company.md`).
 */
import * as Maths from "../core/maths.ts";
import { norm180, POINT } from "../core/angles.ts";
import { KNOT, knots, toKnots } from "../core/units.ts";
import { floggingLimit } from "../sailing/canvas.ts";
import type { Env } from "../sailing/step.ts";
import { GROUP_KIND } from "../sailing/trim.ts";
import { isTopsail, nextPlan, reefStep, type SailMap } from "../ship/plans.ts";
import { planSailArea, presetArea, presetPlan, type PresetPlan } from "../ship/ship.ts";
import { TRIM_GROUPS, type ShipClass, type ShipState, type TrimGroupId } from "../ship/types.ts";
import type { CrewEvent } from "./events.ts";
import { desiredHeading } from "./helmsman.ts";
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
const DEEP_TAU = DEEP_FOR / Maths.log(DEEP_RUNGS / (DEEP_RUNGS - DEEP_AT));
/** Seconds her speed must be right before he will say again that he cannot make it. */
const RIGHT_AGAIN = 120;
const SLACK_KN = 0.15; // close enough
const STEP_KN = 0.5; // about what one rung changes her speed
const ACCEL_TAU = 20; // s: smoothing of her change of speed, against the sea's surging

// By his table's ladders (the-con.md, K3 and K4).
/** Degrees of helm beyond which she is not steady: turning, or out of balance. What she does then is no guide to him. */
export const MUCH_HELM = 15;
/** A ladder of his table with fewer steps than this (below every sail drawing) is none to work by: he eases her instead (T222). */
const FEW_STEPS = 3;
/** Seconds after his last change reached the braces before what she does counts toward his number. */
const QUIET = 25;
/** Seconds over which the wind he feels is averaged: about the time she takes to answer a change of it. */
const FELT_TAU = 30;
/** Her speed under a set of sails goes as the wind to this power (the tables: 1.6 times the wind gives 1.5 times the speed). */
const WIND_POWER = 0.85;
/** His number moves only when she is within this of settling (kn, by her acceleration over `ANSWER` seconds). */
const NEARLY_KN = 0.5;
/** And has been so for this long (s). */
const STUCK_FOR = 60;
/** So near the speed (kn) he does not trouble the captain with it. */
const SAY_KN = 0.5;
/** And she has settled when it is within this (kn): then he says what he cannot do. */
const SETTLED_KN = 0.6;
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

// Easing her (T222): every sail she has set checked in or eased off together, by the same share.
/**
 * What of the speed her sail gives is left with every sail eased by a share of the way to lifting: his rule of thumb,
 * the same for every sail plan and point of sail, near enough (measured: the brig-sloop under plain sail and topsails,
 * the wind 67 to 112 degrees from ahead, within a twentieth). His own number (`Easing.knack`) finds the rest.
 */
type EaseRule = readonly (readonly [share: number, left: number])[];
const EASED: EaseRule = [[0, 1], [0.2, 0.99], [0.3, 0.97], [0.4, 0.94], [0.5, 0.89], [0.6, 0.82], [0.7, 0.74], [0.8, 0.63], [0.9, 0.45], [0.95, 0.31]];
/** The same with the wind abaft the beam: the fore-and-aft sails, their sheets eased right out, still hold it. */
const EASED_ABAFT: EaseRule = [[0, 1], [0.2, 0.99], [0.4, 0.94], [0.6, 0.86], [0.8, 0.75], [0.95, 0.66]];
/** And of the yards alone, the fore-and-aft sheets let fly, of what is left then: the stops keep the yards from lifting the sails altogether. */
const EASED_FLOWN: EaseRule = [[0, 1], [0.2, 0.99], [0.4, 0.95], [0.6, 0.85], [0.7, 0.77], [0.8, 0.67], [0.9, 0.53], [0.95, 0.43], [0.99, 0.33]];
/** The furthest he eases her with the wind forward: past it nothing drives her, and she will not answer her helm. */
const EASE_MOST = 0.95;
/**
 * With the wind this far round (deg from ahead) or further, the boom and the clews can go no further than square off
 * and the sails still draw. Under about `FLY_UNDER` of her speed he lets the fore-and-aft sheets fly, which leaves
 * about `FLOWN` of it (less with the wind on the beam, `FLOWN_ABEAM`, where they do more of the work), and slows her further with the braces alone. He keeps to either way until the wind or the
 * speed asked is plainly on the other side.
 */
const ABAFT = 100, ABAFT_KEPT = 88, FLY_UNDER = 0.78, FILL_OVER = 0.88, FLOWN = 0.8, FLOWN_ABEAM = 0.6, FLOWN_BY = 113, EASE_MOST_FLOWN = 0.99;
/** Within this of the most he will ease her is as good as the most: he gives no word for the difference. */
const EASE_NEAR_MOST = 0.03;
/** And a sail that would split if it were left shivering in this wind (a jib, before the topsails): no further than this, where it is still asleep. */
const EASE_ASLEEP = 0.6;
/** Eased more than this for `DEEP_FOR` seconds, he takes in sail if whole sails can come in: they shake, and a small change of wind is then a large change of speed. */
const EASE_DEEP = 0.8;
/** But not in a wind under this (kn: force 4). Shaking in light airs does the canvas no harm, and she will want every sail of it to make way again. */
const EASE_DEEP_WIND = 11;
/** Near the speed he overdoes the easing by this much of what she is off it: more, and he hunts, for the hands and the ship both take their time. */
const EASE_BOOST = 0.5;
const FORE_AFT: readonly TrimGroupId[] = TRIM_GROUPS.filter((g) => GROUP_KIND[g] === "fore-aft");
/** His number for the easing follows what he sees when she is within this of settling (kn), over so long (s): quicker than his table's, for the rule is rougher. */
const EASED_NEARLY_KN = 1, KNACK_TAU = 15;
/** His number for the easing is never taken to be outside these. */
const KNACK_MIN = 0.5, KNACK_MAX = 2.5;
/** The ladder has had no step for the speed for this long (s): he eases her. */
const NO_STEP_FOR = 30;
/** She is out of hand: the wheel this far over (deg), her head this far off her course (deg) and still going from it, for this long (s). */
const HARD_OVER = 28, OFF_HER_COURSE = 3, OUT_OF_HAND_FOR = 4;

/** What share of her speed is left, eased so far, by a rule. */
function leftWhenEased(share: number, rule: EaseRule = EASED): number {
  for (let i = 1; i < rule.length; i++) {
    const [a, x] = rule[i - 1]!, [b, y] = rule[i]!;
    if (share <= b) return x + ((share - a) / (b - a)) * (y - x);
  }
  return rule[rule.length - 1]![1];
}
/** How far to ease her to be left with this share of her speed, by a rule. */
function easeFor(left: number, rule: EaseRule): number {
  for (let i = 1; i < rule.length; i++) {
    const [a, x] = rule[i - 1]!, [b, y] = rule[i]!;
    if (left >= y) return Math.max(0, a + ((x - left) / (x - y)) * (b - a));
  }
  return rule[rule.length - 1]![0];
}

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
  pending: { rung: number; at: number; state?: SpillState; share?: number } | null;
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
   * He is easing her (T222): every sail checked in or eased off by the same `share` of the way to lifting. `flown`: all
   * but the fore-and-aft sails, whose sheets he has let fly, the wind being abaft the beam. `knack`: how she compares
   * with his rule of thumb for it (`EASED`). `deepFor`: how long she has been eased so far that her canvas shakes (s).
   * `stuckFor`: how long she has been eased all she will go, settled, and still plainly too fast (s). `asleep`: the
   * groups with a sail that would split if it shivered, eased no further than `EASE_ASLEEP`. `lee`: the side her
   * sheets are on (1: to larboard). `flownGave`: the share of her speed she was making with the sheets flying and every
   * yard full, when that was found too little. Null: he works by his table's ladder, or his fixed one.
   */
  easing: { share: number; flown: boolean; knack: number; deepFor: number; stuckFor: number; asleep: TrimGroupId[]; lee: number; flownGave?: number } | null;
  /**
   * What he chose between his table's ladder and easing her for: the plan in hand (null: sails set by name) and the
   * point of sail (deg). He chooses again when either changes, and when another speed is asked. Null: not yet chosen.
   */
  chose: { preset: string | null; twa: number } | null;
  /** How long the helm has been hard over with her head still going from her course (s): she is out of hand. */
  outOfHand: number;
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
  return { ladder, stock: ladder === STATION_LADDER, ...timing, pace: 1, rung: 0, pending: null, tabled: ladder === STATION_LADDER, state: null, steps: 0, rho: 1, helmFor: 0, barred: null, shunned: null, steering: false, felt: 1, easing: null, chose: null, outOfHand: 0, gapSince: null,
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
  k.chose = null;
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
    if (k.pending.share !== undefined) setEase(ship, k, k.pending.share);
    else if (k.pending.state) setState(ship, k, k.pending.state, k.pending.rung);
    else setRung(ship, k, k.pending.rung);
    k.pending = null;
  }
  // While sail is being made or taken in, her speed is the sail's doing, not the rung's: he forgets what the rungs gave.
  const working = crew.sails.plan !== null;
  if (working || k.working) k.seen = {};
  if (k.working && !working) k.changedAt = k.t; // the sail is as he ordered: he lets her answer before he judges her
  k.working = working;
  const table = cls && limits?.plans?.length ? limits.plans : null;
  if (table && k.tabled) return byTable(k, crew, ship, cls!, env, limits!, table, want, planFor, dt, working);
  if (k.easing) release(ship, k); // his table is gone (the wind past it): he goes on by his fixed ladder, every sail drawing
  k.state = null;
  k.deep += (k.rung - k.deep) * Math.min(1, dt / DEEP_TAU);
  if (table && k.deep >= DEEP_AT && !crew.sails.plan) {
    // Half his canvas shaking, these three minutes: less sail, if less will give the speed.
    k.deep = 0;
    const c = choose(cls!, ship, table, toKnots(planFor));
    if (c.enough && presetArea(cls!, c.preset) < canvas(sailsInHandToRead(crew.sails, ship, cls!), cls!)) return shift(k, crew, ship, cls!, limits!, c.preset, false);
  }
  let most = cls && limits ? safeRungs(k, ship, cls, limits) : k.ladder.length;
  if (k.tabled) {
    // His fixed ladder knows nothing of her balance (the-con.md, K2): a rung at which she carries much helm on a steady
    // course is given up, and not used again until the wind or the course has changed by a point.
    const twa = norm180(env.wind.dir - ship.heading);
    if (k.barred && Math.abs(norm180(twa - k.barred.twa)) >= POINT) k.barred = null;
    k.helmFor = k.rung > 0 && carriesMuchHelm(k, ship, working) ? k.helmFor + dt : 0;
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
  const to = errKn > 0 ? Math.min(most, k.rung + steps) : Math.max(0, k.rung - steps);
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
 * By his table (T222 put the choice here): his first look at the sail; then his table's ladder for the plan in hand,
 * where it has a step for the speed; and where it has none, easing her.
 */
function byTable(k: SpeedKeeper, crew: CrewState, ship: ShipState, cls: ShipClass, env: Env, limits: KeepLimits, table: readonly PlanSpeed[], want: number, planFor: number, dt: number, working: boolean): CrewEvent[] {
  const plan = planInHand(crew, ship, cls, table);
  // The steps he may use: none that shivers canvas past its limit, and no mast laid aback with its course set.
  const shivers = shiverable(ship, cls, limits); // the same for every step of the ladder: each group asked once
  const meant = sailsInHandToRead(crew.sails, ship, cls);
  const states = plan?.states?.filter((st, i) => i === 0 || TRIM_GROUPS.every((g) => (st.trim[g] !== "luff" || shivers(g)) && (st.trim[g] !== "aback" || meant[`${g}-course`]?.stage !== "set"))) ?? [];
  // Only in a ship with a mizzen: its topsail is what he plays with, and the ladder's steps are fine. A brig has two
  // masts, and to spill either is to take away half her drive and all that balances the other (T222, measured: on such
  // a step, once she is slower than it holds her, her head goes from her course with the wheel hard over).
  const ladder = groupsOf(cls).has("mizzen") && states.length - 1 >= FEW_STEPS ? states : null;
  // The point of sail she is steered on, whatever her head does for the moment.
  const twa = norm180(env.wind.dir - desiredHeading(crew.helm.order, env, ship.heading)), wantKn = toKnots(want);
  if (!k.took) {
    // Given the speed, he looks at the sail first, whatever the hands are at: too little for it, or more than spilling can take off.
    k.took = true;
    // The plan suits while its ladder has a step for the speed (K4): then spilled canvas is no reason to shorten sail.
    // Not so while the hands are still making that sail: he does not have canvas set to shiver it, and takes the work
    // over for the plan the speed needs.
    const first = firstChoice(k, crew, ship, cls, limits, table, toKnots(planFor), working || !(ladder !== null && suits(k, ladder, toKnots(planFor))), limits.windKn >= EASE_DEEP_WIND);
    if (first.length) return first;
  }
  // The wind he feels against the wind his table is read for, as she has had time to answer it. A gust or a lull is no
  // news of his table: she is fast or slow for the wind of the last half minute, and he allows for that.
  k.felt += ((limits.windKn > 0 ? toKnots(env.wind.speed) / limits.windKn : 1) - k.felt) * Math.min(1, dt / FELT_TAU);
  k.barred = null;
  if (k.shunned && Math.abs(norm180(twa - k.shunned.twa)) >= POINT) k.shunned = null;
  if (goesFromHerCourse(crew, ship, env)) k.outOfHand += dt;
  else k.outOfHand = 0;
  const preset = plan?.preset ?? null;
  if (!k.chose || k.chose.preset !== preset || Math.abs(norm180(twa - k.chose.twa)) >= POINT) {
    k.chose = { preset, twa };
    k.gapSince = null;
    if (ladder && reaches(k, ladder, wantKn)) k.easing = null;
    else easeHer(k);
  }
  if (!k.easing && ladder) {
    // The sails as he has them do not hold her: the wheel is hard over, and her head goes on from her course. They are
    // given up for this point of sail, whatever way she still has, and every sail draws alike again.
    if (k.outOfHand >= OUT_OF_HAND_FOR && k.state && k.state !== ladder[0]) {
      shun(k, k.state.trim, twa);
      easeHer(k);
    } else if (reaches(k, ladder, wantKn)) k.gapSince = null;
    else if (k.t - (k.gapSince ??= k.t) >= NO_STEP_FOR) easeHer(k);
  } else if (!k.easing) easeHer(k);
  const puff = Maths.pow(k.felt, WIND_POWER);
  if (k.easing) return byEasing(k, k.easing, crew, ship, cls, limits, table, plan?.speedKn ?? speedUnder(cls, table, canvas(meant, cls)), want, planFor, dt, working, puff, twa, shivers);
  return byLadder(k, crew, ship, cls, limits, table, ladder!, want, planFor, dt, working, twa, puff);
}

/** Whether his table's ladder has the speed (kn): a step within reach of it, or more than every sail drawing gives. */
const reaches = (k: SpeedKeeper, ladder: readonly SpillState[], wantKn: number): boolean => wantKn >= k.rho * ladder[0]!.speedKn || hasStep(k, usable(k, ladder), wantKn);

/** The wheel is hard over to bring her back to her course, and her head still goes from it: the sails have the better of her helm. */
function goesFromHerCourse(crew: CrewState, ship: ShipState, env: Env): boolean {
  const order = crew.helm.order;
  if (Math.abs(ship.rudder) < HARD_OVER || (order.kind !== "course" && order.kind !== "wind")) return false;
  const off = norm180(desiredHeading(order, env, ship.heading) - ship.heading);
  return Math.abs(off) > OFF_HER_COURSE && off * ship.r < 0 && (ship.u < 0 || off * ship.rudder > 0);
}

/** He takes to easing her: at his next word every sail is eased alike, whatever was spilled. */
function easeHer(k: SpeedKeeper): void {
  if (k.easing) return;
  k.easing = { share: 0, flown: false, knack: Math.max(KNACK_MIN, Math.min(KNACK_MAX, k.rho)), deepFor: 0, stuckFor: 0, asleep: [], lee: 0 };
  k.pending = null;
  k.outOfHand = 0;
  k.gapSince = null;
  k.pinnedSince = null;
  k.changedAt = Math.min(k.changedAt, k.t - k.settle * k.pace);
}

/**
 * Easing her (T222): the yards checked in and the sheets eased together, every sail by the same share of the way from
 * where it draws best to where it lifts. So the sails that pay her head off and those that bring her to the wind lose
 * the same part of their pull, and she carries the helm she carried with every sail drawing. It gives any speed from
 * her best down to about a third of it, where his table's ladder has only the speeds of whole sails spilled.
 * He looks where her speed is going, as by the ladder (`byLadder`), and gives a word when it is worth one.
 */
function byEasing(k: SpeedKeeper, ease: NonNullable<SpeedKeeper["easing"]>, crew: CrewState, ship: ShipState, cls: ShipClass, limits: KeepLimits, table: readonly PlanSpeed[], fullKn: number, want: number, planFor: number, dt: number, working: boolean, puff: number, twa: number, shivers: (g: TrimGroupId) => boolean): CrewEvent[] {
  const uKn = toKnots(ship.u), wantKn = toKnots(want);
  k.state = null;
  k.steps = 0;
  k.rung = 0;
  ease.lee = Math.sign(twa);
  // The wind abaft the beam, and much way to be taken off her: the fore-and-aft sheets fly. (Not in a wind that would split them.)
  const left = wantKn / Math.max(0.1, ease.knack * fullKn), atMost = k.pinnedSince !== null && k.t - k.pinnedSince >= k.settle && ease.share >= EASE_MOST - EASE_NEAR_MOST;
  const abaft = Math.abs(twa) >= (ease.flown || atMost ? ABAFT_KEPT : ABAFT); // near the beam only when he has eased all he can and it will not do
  // Flying, they leave her no more than this of her speed with every yard full: asked for more, he takes the sheets in
  // again, and does not let them fly for that much another time.
  const flownLeaves = FLOWN_ABEAM + (FLOWN - FLOWN_ABEAM) * Math.max(0, Math.min(1, (Math.abs(twa) - 90) / (FLOWN_BY - 90)));
  if (ease.flown && !k.pending && wantKn > ease.knack * flownLeaves * fullKn + 2 * SLACK_KN) ease.flownGave = ease.knack * flownLeaves;
  const enough = wantKn < (ease.flownGave ?? Infinity) * fullKn;
  const fly = abaft && FORE_AFT.some(shivers) && enough && left < (ease.flown ? FILL_OVER : FLY_UNDER);
  const rule = fly ? EASED_FLOWN : abaft ? EASED_ABAFT : EASED;
  const most = !TRIM_GROUPS.some(shivers) ? EASE_ASLEEP : fly ? EASE_MOST_FLOWN : EASE_MOST, full = fullKn * (fly ? flownLeaves : 1);
  const gives = (share: number) => Math.max(0.1, ease.knack * full * leftWhenEased(share, rule));
  // Not turning. (Not judged by the helm alone, as by the ladder: eased too far she carries much of it for want of way, and that he must see.)
  const steady = Math.abs(ship.rudder) < MUCH_HELM || Math.abs(ship.r) < STEADY_YAW;
  const inForce = fly === ease.flown && easedSo(ship, ease, shivers) ? ease.share : null;
  if (steady && inForce !== null && !k.pending && k.t - k.changedAt > QUIET && Math.abs(toKnots(k.accel)) * ANSWER * k.pace < EASED_NEARLY_KN) {
    const settling = toKnots(headingFor(k, ship.u)) / Math.max(0.5, full * leftWhenEased(inForce, rule) * puff);
    ease.knack = Math.max(KNACK_MIN, Math.min(KNACK_MAX, ease.knack + (settling - ease.knack) * Math.min(1, dt / KNACK_TAU)));
  }
  ease.deepFor = working || ease.share <= EASE_DEEP || limits.windKn < EASE_DEEP_WIND ? 0 : ease.deepFor + dt;
  if (k.pending) return [];
  const soon = steady ? uKn + toKnots(k.accel) * LEAD * k.pace : uKn;
  const far = Math.abs(wantKn - soon) > FAR_KN;
  const aim = wantKn + Math.max(-BOOST_KN, Math.min(BOOST_KN, (far ? 1 : EASE_BOOST) * (wantKn - soon)));
  const share = Math.min(most, easeFor(aim / Math.max(0.1, ease.knack * full), rule));
  // (To fill them altogether is worth a word however little it gives: it is the end of his easing, and next he must make sail.)
  if (inForce === null || ease.share > most || (((share === 0 && ease.share > 0) || Math.abs(gives(share) - gives(ease.share)) > NEARER_KN) && (far || k.t - k.changedAt >= k.settle * k.pace))) {
    if (ease.flown !== fly) { ease.flown = fly; ease.knack = 1; } // what he had learned was of the other way
    ease.asleep = TRIM_GROUPS.filter((g) => !shivers(g));
    k.pending = { rung: 0, at: k.t + k.hands, share };
    return [];
  }
  if (ease.deepFor >= DEEP_FOR && !crew.sails.plan) {
    // Every sail shaking, these three minutes: less sail, if whole sails can come in and leave enough for the speed.
    ease.deepFor = 0;
    const less = slowerPlan(k, cls, ship, table.filter((p) => noReefing(cls, ship, p.preset, true)), toKnots(planFor), Infinity, canvasInHand(crew, ship, cls, table));
    if (less) return shift(k, crew, ship, cls, limits, less.preset, false);
  }
  // At the end of it: every sail drawing and too slow by his rule; or eased as far as he will ease her, and she is
  // settling to more than the speed by the log. (By the log: his rule is at its worst with the sails all but lifting.)
  const goingKn = Math.min(uKn, toKnots(headingFor(k, ship.u))), drawing = ease.share === 0, spent = ease.share >= most - EASE_NEAR_MOST;
  const settledKn = drawing ? gives(0) - wantKn : spent ? goingKn - wantKn : 0;
  // How long she has been plainly too fast so: a gust is no reason to tell the captain she cannot be slowed.
  // (Still gaining or losing way, he neither counts the time nor begins again: in a fresh breeze she is seldom steady a minute together.)
  if (!spent || settledKn < SAY_KN) ease.stuckFor = 0;
  else if (Math.abs(toKnots(k.accel)) * ANSWER * k.pace <= SETTLED_KN) ease.stuckFor += dt;
  if (drawing ? settledKn >= -(SLACK_KN + 0.1) : settledKn <= SLACK_KN + 0.1) {
    k.pinnedSince = null;
    rightFor(k, uKn - wantKn);
    return [];
  }
  k.rightSince = null;
  return sailAtAnEnd(k, crew, ship, cls, limits, table, settledKn, knots(goingKn), want, planFor, drawing ? null : { leastKn: goingKn, stuck: ease.stuckFor >= STUCK_FOR });
}

/** Her speed is right, by `errKn`, or it is not: right for a while, he may say again that he cannot make a speed. */
function rightFor(k: SpeedKeeper, errKn: number): void {
  if (Math.abs(errKn) > SLACK_KN + 0.1) { k.rightSince = null; return; }
  k.rightSince ??= k.t;
  if (k.t - k.rightSince >= RIGHT_AGAIN) k.cannot = null;
}

/** The speed (kn) the canvas set would give her, between the plans of his table with more and with less: for sails set by name. */
function speedUnder(cls: ShipClass, table: readonly PlanSpeed[], area: number): number {
  const at = table.map((p) => ({ area: presetArea(cls, p.preset), kn: p.speedKn })).sort((a, b) => a.area - b.area);
  const near = at.reduce((a, b) => (Math.abs(b.area - area) < Math.abs(a.area - area) ? b : a));
  return Math.max(1, near.kn * Math.sqrt(area / Math.max(1, near.area)));
}

/**
 * By his table's ladder for the plan in hand (the-con.md, K3): the step that gives the speed, judged
 * from his table and his own number, and the sail plan when the ladder is at an end (K4).
 */
function byLadder(k: SpeedKeeper, crew: CrewState, ship: ShipState, cls: ShipClass, limits: KeepLimits, table: readonly PlanSpeed[], every: readonly SpillState[], want: number, planFor: number, dt: number, working: boolean, twa: number, puff: number): CrewEvent[] {
  const uKn = toKnots(ship.u), wantKn = toKnots(want);
  // The step in force is the one the sails as they are make (none, if he has just come to this plan from another, or from his fixed ladder).
  const cur = every.find((st) => TRIM_GROUPS.every((g) => (st.trim[g] ?? "auto") === spillMode(ship, g))) ?? null;
  k.state = cur;
  k.steps = every.length - 1;
  if (cur) k.rung = every.indexOf(cur);
  // His table is made in steady trials, and the sea is not steady: a step on which she carries much helm for twenty
  // seconds, on a steady course, is given up, and not used again until the wind or the course has changed by a point.
  k.helmFor = cur !== null && cur !== every[0] && carriesMuchHelm(k, ship, working) ? k.helmFor + dt : 0;
  if (cur && k.helmFor >= HELM_FOR) {
    shun(k, cur.trim, twa);
    k.helmFor = 0;
  }
  const states = usable(k, every);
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
    const settling = toKnots(ship.u + ANSWER * k.accel) / Math.max(1, cur.speedKn * puff);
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
  // Every sail drawing and the speed not to be had, by his table and his number: more sail. (Under the ladder's slow
  // end, or in a gap of it, he eases her: `byTable`.)
  const settledKn = k.rho * cur.speedKn - wantKn;
  if (settledKn >= -(SLACK_KN + 0.1) || cur !== states[0]) {
    k.pinnedSince = null;
    rightFor(k, uKn - wantKn);
    return [];
  }
  k.rightSince = null;
  return sailAtAnEnd(k, crew, ship, cls, limits, table, settledKn, (k.rho * cur.speedKn * want) / Math.max(1e-6, wantKn), want, planFor, null);
}

/**
 * His spilling is at an end and she is still off the speed by `errKn` (over, more than 0): after a
 * while, the sail plan. By his table, the plan the speed needs; without one (or when it has no
 * better), a reef shaken out or a step along the class's ladder. At the limit of what he may carry,
 * he says so once. `end`: she is eased as far as he will ease her; `leastKn` is the slowest he can hold her
 * so and keep her under command, which is what he says when only a reef would go slower, once she has settled there (`stuck`).
 */
function sailAtAnEnd(k: SpeedKeeper, crew: CrewState, ship: ShipState, cls: ShipClass | null, limits: KeepLimits | null, table: readonly PlanSpeed[] | null, errKn: number, going: number, want: number, planFor: number, end: { leastKn: number; stuck: boolean } | null): CrewEvent[] {
  k.pinnedSince ??= k.t;
  if (!cls || !limits || crew.sails.plan) return [];
  // The sail is chosen for another speed than the one wanted this moment, and she makes that: he sets no more for the moment's sake.
  if (planFor !== want && errKn < 0 && toKnots(going - planFor) > -SLACK_KN) return [];
  const pinned = k.t - k.pinnedSince;
  const change = errKn > 0 ? "less" : "more";
  if (table && end && change === "less") {
    // Eased as far as he will ease her and still too fast. If whole sails can come in (a minute or two's work), the
    // plan that goes slower, after half a minute (in light airs after the full wait: she will want that sail again).
    const less = slowerPlan(k, cls, ship, table.filter((p) => noReefing(cls, ship, p.preset, true)), toKnots(planFor), end.leastKn, canvasInHand(crew, ship, cls, table));
    if (pinned < (limits.windKn < EASE_DEEP_WIND ? PINNED : PINNED_FAR)) return [];
    if (less) return shift(k, crew, ship, cls, limits, less.preset, false);
    // Only a reef would go slower, or nothing he may carry. A reef is a quarter of an hour's work, in which the hands
    // can do nothing else, and as long again to shake out. He says how slow he can hold her and keep her handy; a reef
    // comes only after the full wait (below, on a later call).
    // He says it only of what he has seen: she has had her time to answer, and has settled there.
    if (k.cannot !== "handy" && k.cannot !== "overrun") {
      if (pinned < PINNED || !end.stuck) return [];
      k.cannot = "handy";
      k.pinnedSince = k.t;
      return [{ type: "SpeedBeyond", why: "handy", leastKn: end.leastKn }];
    }
  }
  if (table && pinned >= (Math.abs(errKn) > FAR_OFF_KN ? PINNED_FAR : PINNED)) {
    // By his table: the plan the speed needs, if that is a change the right way from the sail she has. Far off the speed, he does not wait long.
    const c = choose(cls, ship, table, toKnots(planFor)), has = canvasInHand(crew, ship, cls, table), area = presetArea(cls, c.preset);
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
function choose(cls: ShipClass, ship: ShipState, table: readonly PlanSpeed[], wantKn: number, anyDriver = false): PlanSpeed & { enough: boolean } {
  const least = (plans: readonly PlanSpeed[]) =>
    plans.filter((p) => p.speedKn >= wantKn + OVER_KN).sort((a, b) => presetArea(cls, a.preset) - presetArea(cls, b.preset))[0];
  const whole = table.filter((p) => noReefing(cls, ship, p.preset, anyDriver));
  const c = least(whole) ?? least(table);
  if (c) return { ...c, enough: true };
  const fastest = table.reduce((a, b) => (b.speedKn > a.speedKn ? b : a));
  return { ...fastest, enough: fastest.speedKn >= wantKn };
}

/**
 * Less sail to hold a speed (kn) that the sail in hand does not go down to (`leastKn` is the slowest he
 * can hold her under it). Of the plans in his table with less canvas that he can ease slower: one that
 * gives the speed within its reach, reached by taking in whole sails before one that needs a reef, and
 * of two such the one with more canvas (the smaller change); if none has the speed, the one that comes
 * nearest. Null when no plan he may carry goes lower than he is.
 */
function slowerPlan(k: SpeedKeeper, cls: ShipClass, ship: ShipState, table: readonly PlanSpeed[], wantKn: number, leastKn: number, has: number): PlanSpeed | null {
  const slowest = (p: PlanSpeed) => k.rho * p.speedKn * leftWhenEased(EASE_MOST);
  const lower = table.filter((p) => presetArea(cls, p.preset) < has && slowest(p) < leastKn - LOWER_KN && k.rho * p.speedKn >= wantKn + SLACK_KN);
  const within = lower.filter((p) => k.rho * p.speedKn * leftWhenEased(EASE_DEEP) <= wantKn);
  const whole = within.filter((p) => noReefing(cls, ship, p.preset, true));
  const byCanvas = (a: PlanSpeed, b: PlanSpeed) => presetArea(cls, b.preset) - presetArea(cls, a.preset);
  if (within.length) return [...(whole.length ? whole : within)].sort(byCanvas)[0]!;
  return [...lower].sort((a, b) => slowest(a) - slowest(b) || byCanvas(a, b))[0] ?? null;
}
/** A plan is worth shortening to for its slow end only when that is this much under the slow end he has (kn). */
const LOWER_KN = 0.3;

/**
 * A plan the hands reach without reefing or shaking out: every sail it sets has the reefs that sail has now. With
 * `anyDriver` the driver's reef is not counted, for coming down to a speed he leaves that sail as it is (`shift`):
 * a brig's topsails go with a reef in her boom mainsail that her plain sail has not (T222).
 */
function noReefing(cls: ShipClass, ship: ShipState, preset: string, anyDriver = false): boolean {
  const plan = presetPlan(cls, preset);
  return cls.sails.every((x) => !plan[x.id]?.set || (anyDriver && x.trim === "spanker") || plan[x.id]!.reef === ship.sails[x.id]!.reef);
}

/** The canvas of the sails as they are to end (m²). */
function canvas(target: Readonly<SailTarget>, cls: ShipClass): number {
  return cls.sails.reduce((sum, spec) => sum + planSailArea(spec, { set: target[spec.id]!.stage === "set", reef: target[spec.id]!.reef }), 0);
}

/** The canvas in hand as his table reckons it (m²): that of the plan, if it is one, whatever reef the driver has. */
function canvasInHand(crew: CrewState, ship: ShipState, cls: ShipClass, table: readonly PlanSpeed[]): number {
  const plan = planInHand(crew, ship, cls, table);
  return plan ? presetArea(cls, plan.preset) : canvas(sailsInHandToRead(crew.sails, ship, cls), cls);
}

/** The plan the sails in hand make, if it is one in his table; the driver may have another reef than the plan's (`shift`). */
function planInHand(crew: CrewState, ship: ShipState, cls: ShipClass, table: readonly PlanSpeed[]): PlanSpeed | null {
  const target = sailsInHandToRead(crew.sails, ship, cls);
  const driver = cls.sails.find((x) => x.trim === "spanker")?.id;
  return table.find((p) => isInHand(presetPlan(cls, p.preset), target)) ?? table.find((p) => isInHand(presetPlan(cls, p.preset), target, driver)) ?? null;
}

/** Whether the sails in hand are this plan: each sail set or not as it says, with its reef. */
function isInHand(plan: PresetPlan, target: Readonly<SailTarget>, anyReef?: string): boolean {
  for (const id in plan) {
    const x = plan[id]!, t = target[id]!;
    if ((t.stage === "set") !== x.set || (x.set && t.reef !== x.reef && id !== anyReef)) return false;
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
 * once, in place of whatever the hands were at. `anyDriver`: to go slower he counts topsails as whole sails taken in,
 * whatever reef the driver has (`noReefing`); not in light airs nor in a chase, where a brig under topsails alone comes up slowly.
 */
function firstChoice(k: SpeedKeeper, crew: CrewState, ship: ShipState, cls: ShipClass, limits: KeepLimits, table: readonly PlanSpeed[], wantKn: number, shorten = true, anyDriver = false): CrewEvent[] {
  const c = choose(cls, ship, table, wantKn, anyDriver && shorten);
  const now = planInHand(crew, ship, cls, table);
  const has = canvasInHand(crew, ship, cls, table), area = presetArea(cls, c.preset);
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
  // Shortening sail to go slower, he leaves the driver as it is: to reef it takes it off her for minutes, and with nothing
  // abaft her masts she falls off with the wheel hard over (T222, measured in the brig).
  const target = presetTarget(cls, preset), driver = more ? undefined : cls.sails.find((x) => x.trim === "spanker")?.id;
  if (driver && target[driver]!.stage === "set" && ship.sails[driver]!.stage === "set") target[driver] = { stage: "set", reef: ship.sails[driver]!.reef };
  orderSailWork(crew.sails, ship, cls, target, limits.windKn, preset);
  k.seen = {}; // under other sail, every rung is worth something else
  k.pinnedSince = null;
  k.deep = 0;
  k.changedAt = k.t;
  return [{ type: "SailForSpeed", preset, more }];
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

/** Every sail she has eased alike, by this share of the way to lifting; none, and every sail draws. */
function setEase(ship: ShipState, k: SpeedKeeper, share: number): void {
  k.rung = 0;
  k.state = null;
  if (k.easing) k.easing.share = share;
  k.changedAt = k.t;
  gather(ship, k.easing?.lee ?? 0);
  for (const g of TRIM_GROUPS) {
    if (k.easing?.flown && FORE_AFT.includes(g) && !k.easing.asleep.includes(g)) ship.trim[g].mode = "luff";
    else if (share > 0) { ship.trim[g].mode = "eased"; ship.trim[g].ease = k.easing?.asleep.includes(g) ? Math.min(share, EASE_ASLEEP) : share; }
    else ship.trim[g].mode = "auto";
  }
}

/**
 * The sheets that fly are gathered in to leeward. A sail streaming with the wind abaft the beam lies the same whether its
 * chord is read from the one end or the other, and the reading may be on the weather side: from there the sheet would be
 * hauled across the ship through the wind, every sail of them aback on the way, and take all her way off her.
 */
function gather(ship: ShipState, lee: number): void {
  for (const g of FORE_AFT) {
    const t = ship.trim[g];
    if (t.mode === "luff" && lee * t.brace < 0) t.brace = 90 * lee;
  }
}

/**
 * Whether her sails are eased as he has them down to be, and as they may be in this wind (`shivers`): no hand has touched
 * them since, none would split, and none is held back that need not be now (with way on her the wind she feels is stronger).
 */
function easedSo(ship: ShipState, ease: NonNullable<SpeedKeeper["easing"]>, shivers: (g: TrimGroupId) => boolean): boolean {
  return TRIM_GROUPS.every((g) => {
    const t = ship.trim[g], flies = ease.flown && FORE_AFT.includes(g);
    if ((flies || ease.share > EASE_ASLEEP) && shivers(g) === ease.asleep.includes(g)) return false;
    if (flies && !ease.asleep.includes(g)) return t.mode === "luff";
    if (ease.share === 0) return t.mode === "auto";
    return t.mode === "eased" && t.ease === (ease.asleep.includes(g) ? Math.min(ease.share, EASE_ASLEEP) : ease.share);
  });
}

/** A set of sails spilled is given up on this point of sail (deg): she carried too much helm on it, or was out of hand. */
function shun(k: SpeedKeeper, trim: SpillTrim, twa: number): void {
  (k.shunned ??= { steps: [], twa }).steps.push(spilledKey(trim));
}
/** The steps of a ladder he has not given up. */
const usable = (k: SpeedKeeper, every: readonly SpillState[]): readonly SpillState[] => (k.shunned ? every.filter((st, i) => i === 0 || !k.shunned!.steps.includes(spilledKey(st.trim))) : every);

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
const spillMode = (ship: ShipState, g: TrimGroupId): "luff" | "aback" | "eased" | "auto" => {
  const m = ship.trim[g].mode;
  return m === "luff" || m === "aback" || m === "eased" ? m : "auto";
};

/**
 * What the keeper has spilled, for the words and the god view: the sails, how many steps down his
 * ladder that is and of how many, and by his table the speed it gives and the helm it costs. Easing her
 * (T222), `eased` is the share of the way to lifting, the steps tenths of it, and `flown` whether the fore-and-aft sheets fly.
 */
export function spillOf(k: SpeedKeeper): { trim: SpillTrim; step: number; of: number; eased?: number; flown?: boolean; tabled?: { speedKn: number; helm: number; rho: number } } {
  if (k.state) return { trim: k.state.trim, step: k.rung, of: k.steps, tabled: { speedKn: k.state.speedKn, helm: k.state.helm, rho: k.rho } };
  if (k.easing) return { trim: {}, step: Math.max(k.easing.flown ? 1 : 0, Math.round(10 * k.easing.share)), of: 10, eased: k.easing.share, flown: k.easing.flown };
  return { trim: trimOf(k.ladder, k.rung), step: k.rung, of: k.ladder.length };
}

/** Fill every sail he spilled (his work done, or another order). */
export function release(ship: ShipState, k: SpeedKeeper): void {
  k.pending = null;
  if (k.easing) gather(ship, k.easing.lee);
  k.easing = null;
  k.chose = null;
  setRung(ship, k, 0);
}

/** Whether a group of sails may be shivered: none of its canvas would be past its limit at the top of the force. */
function groupMayShiver(group: TrimGroupId, ship: ShipState, cls: ShipClass, limits: KeepLimits): boolean {
  for (const spec of cls.sails) {
    const st = ship.sails[spec.id]!;
    if (spec.trim !== group || st.stage !== "set" || st.split || st.lost) continue;
    const atSail = limits.topKn * Maths.pow(Math.max(spec.ceZ, 1) / 10, 1 / 7) + toKnots(Math.max(0, ship.u));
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
