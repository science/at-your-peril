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
 *
 * The constants are his skill's hooks for later (`ships-company.md`).
 */
import { toKnots } from "../core/units.ts";
import { floggingLimit } from "../sailing/canvas.ts";
import type { Env } from "../sailing/step.ts";
import { nextPlan, type SailMap } from "../ship/plans.ts";
import type { ShipClass, ShipState, TrimGroupId } from "../ship/types.ts";
import type { CrewEvent } from "./events.ts";
import type { CrewState } from "./master.ts";
import { orderSailPlan } from "./sail-handling.ts";

export interface SpillStep { group: TrimGroupId; mode: "luff" | "aback" }
/** The rungs, finest first; a later step for the same group overrides an earlier one. */
export const STATION_LADDER: readonly SpillStep[] = [
  { group: "mizzen", mode: "luff" }, { group: "mizzen", mode: "aback" }, { group: "main", mode: "luff" },
  { group: "spanker", mode: "luff" }, { group: "fore", mode: "luff" },
];
const GROUPS: readonly TrimGroupId[] = ["fore", "main", "mizzen", "spanker"];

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
/** Seconds her speed must be right before he will say again that he cannot make it. */
const RIGHT_AGAIN = 120;
const SLACK_KN = 0.15; // close enough
const STEP_KN = 0.5; // about what one rung changes her speed
const ACCEL_TAU = 20; // s: smoothing of her change of speed, against the sea's surging

export interface KeepLimits {
  /** The most sail he will set: the plan he judges she can carry. */
  ceiling: string;
  /** The least sail he will carry to keep a speed. */
  floor: string;
  /** The wind (kn): now, and at the top of the present force, for canvas he may shiver. */
  windKn: number;
  topKn: number;
}

export interface SpeedKeeper {
  ladder: readonly SpillStep[];
  /** Seconds to man the braces, and to wait after a change before judging it (HANDS_TO_BRACES, SETTLE unless stationed ready). */
  hands: number;
  settle: number;
  /** Rungs in force (0: every sail drawing). */
  rung: number;
  /** A change given but not yet at the braces. */
  pending: { rung: number; at: number } | null;
  /** When the last change reached the braces, or the sail plan last changed (s). */
  changedAt: number;
  /** Since when the fine ladder has been at an end with her still off the speed. */
  pinnedSince: number | null;
  /** What he has said he cannot do, until her speed has been right for a while. */
  cannot: "heels" | "overrun" | null;
  rightSince: number | null;
  /** What each rung gave her last time it was tried (m/s, where her speed was going), and when: he knows what each sail is worth. */
  seen: Record<number, { speed: number; t: number }>;
  /** Her speed through the water last step (m/s), and its rate of change, smoothed (m/s²). */
  lastU: number | null;
  accel: number;
  t: number;
}

/** Ranging up alongside, the hands stand by the braces and the master watches her closely. */
export const READY = { hands: 3, settle: 20 };

export function createKeeper(ladder: readonly SpillStep[] = STATION_LADDER, timing: { hands: number; settle: number } = { hands: HANDS_TO_BRACES, settle: SETTLE }): SpeedKeeper {
  return { ladder, ...timing, rung: 0, pending: null, changedAt: -timing.settle, pinnedSince: null, cannot: null, rightSince: null, seen: {}, lastU: null, accel: 0, t: 0 };
}

/** Where her speed is going (m/s): what he judges her by. */
export function headingFor(k: SpeedKeeper, u: number): number {
  return u + ANSWER * k.accel;
}

/**
 * One step: hold her speed through the water at `want` (m/s). Without `limits` (and the class) he
 * only spills and fills, never changing the sail plan: laying her aboard, the sail is the captain's.
 */
export function keepSpeed(k: SpeedKeeper, crew: CrewState, ship: ShipState, cls: ShipClass | null, env: Env, want: number, dt: number, limits: KeepLimits | null): CrewEvent[] {
  k.t += dt;
  if (k.lastU !== null) k.accel += ((ship.u - k.lastU) / dt - k.accel) * Math.min(1, dt / ACCEL_TAU);
  k.lastU = ship.u;
  if (k.pending && k.t >= k.pending.at) {
    setRung(ship, k, k.pending.rung);
    k.pending = null;
  }
  if (k.pending || k.t - k.changedAt < k.settle) return [];
  const going = headingFor(k, ship.u), errKn = toKnots(going - want);
  const most = cls && limits ? safeRungs(k, ship, cls, limits) : k.ladder.length;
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
    // Between two rungs: he stays on the nearer, if he knows the other is no nearer.
    const there = k.seen[to];
    if (there && k.t - there.t < REMEMBER && Math.abs(there.speed - want) >= Math.abs(going - want)) return [];
    k.seen[k.rung] = { speed: going, t: k.t };
    give(k, to);
    return [];
  }
  // The fine ladder is at its end: after a while, the sail plan.
  k.pinnedSince ??= k.t;
  if (!cls || !limits || k.t - k.pinnedSince < PINNED || crew.sails.plan) return [];
  const change = errKn > 0 ? "less" : "more";
  const next = nextPlan(cls, sailMap(ship), change);
  const ladder = cls.sailLadder;
  const beyond = !("preset" in next)
    || (change === "more" && ladder.includes(limits.ceiling) && ladder.indexOf(next.preset) < ladder.indexOf(limits.ceiling))
    || (change === "less" && ladder.includes(limits.floor) && ladder.includes(next.preset) && ladder.indexOf(next.preset) > ladder.indexOf(limits.floor));
  if (beyond) {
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

/** He gives the word for `rung`: it reaches the braces once they are manned. */
function give(k: SpeedKeeper, rung: number): void {
  k.pending = { rung, at: k.t + k.hands };
}

/** Put `n` rungs in force: those sails spilled or aback, the rest drawing. */
export function setRung(ship: ShipState, k: SpeedKeeper, n: number): void {
  k.rung = n;
  k.changedAt = k.t;
  for (const g of GROUPS) ship.trim[g].mode = "auto";
  for (const x of k.ladder.slice(0, n)) ship.trim[x.group].mode = x.mode;
}

/** Fill every sail he spilled (his work done, or another order). */
export function release(ship: ShipState, k: SpeedKeeper): void {
  k.pending = null;
  setRung(ship, k, 0);
}

/** How many rungs he may use: up to the first that would shiver canvas past its limit at the top of the force. */
function safeRungs(k: SpeedKeeper, ship: ShipState, cls: ShipClass, limits: KeepLimits): number {
  for (let i = 0; i < k.ladder.length; i++) {
    const x = k.ladder[i]!;
    if (x.mode !== "luff") continue;
    for (const spec of cls.sails) {
      const st = ship.sails[spec.id]!;
      if (spec.trim !== x.group || st.stage !== "set" || st.split || st.lost) continue;
      const atSail = limits.topKn * Math.pow(Math.max(spec.ceZ, 1) / 10, 1 / 7) + toKnots(Math.max(0, ship.u));
      if (atSail >= floggingLimit(spec, cls, "shivering", ship.crew)) return i;
    }
  }
  return k.ladder.length;
}

function sailMap(ship: ShipState): SailMap {
  const m: SailMap = {};
  for (const [id, s] of Object.entries(ship.sails)) m[id] = { set: s.stage === "set" || s.stage === "flying", reef: s.reef };
  return m;
}
