/**
 * Keeping a damaged ship balanced (docs/design/balance-and-spares.md, B2).
 *
 * A ship's sails turn her as well as drive her. She pivots about the centre of her hull's lateral
 * resistance (`hull.clrX`): sail forward of it pays her head off, sail abaft it brings her to the wind.
 * Lose a sail and the rest are out of balance: the helmsman carries rudder against them, and at the
 * rudder's stop she is no longer held on her course. Too much sail forward gives lee helm, too much
 * aft weather helm.
 *
 * The master trims for balance as a seaman does, by the helm she carries. Steady on her course with more
 * than BALANCE_ON degrees of helm one way, smoothed, for HOLD_S, he takes sail off the side that is
 * overpowering her, one step at a time, waiting SETTLE_S after each is done. The steps come from where
 * each sail stands, never from a list written for a class:
 * - with lee helm: the fore-and-aft sails forward of her pivot, the farthest forward first (flying
 *   jib, jib, fore topmast staysail), then the light sails of her foremost square-rigged mast from the
 *   top (studding sails, royal, topgallant);
 * - with weather helm: the fore-and-aft sails abaft her pivot, the farthest aft first, a reefable one
 *   reefed a band at a time before it is handed (a brig's boom mainsail); then, in a ship of three
 *   square-rigged masts, the sails of her aftmost mast above its course, from the top;
 * - never a course or a topsail of the foremost or middle mast, nor the largest sail of any mast but the
 *   aftmost (a lugger's fore and main lugs): those are her drive.
 * He undoes nothing while the damage and her point of sail stand; when either changes he sets again
 * what he took in, and works it out afresh. He acts only with damage aloft (a sail split or carried
 * away, a spar lost): a sound ship is left as her plan has her.
 */
import { reefBands } from "../ship/ship.ts";
import { norm180 } from "../core/angles.ts";
import { toKnots } from "../core/units.ts";
import type { Env } from "../sailing/step.ts";
import type { SailSpec, ShipClass, ShipState } from "../ship/types.ts";
import { orderSailWork, sailsInHand, type SailHandling } from "./sail-handling.ts";

/** Degrees of helm one way, smoothed, at which he takes a step. */
export const BALANCE_ON = 15;
/** For this long (s) before he acts. */
export const HOLD_S = 60;
/** After a step's work is done, he lets her settle this long (s) before judging again. */
export const SETTLE_S = 60;
/** The helm is smoothed over this (s): longer than a yaw, shorter than his patience. */
const SMOOTHING_S = 20;
/** Running, the helm's side tells nothing of her balance (deg off the wind). */
const RUNNING = 150;
/** In this much wind (kn, force 7) or more he sets nothing more for balance: he only takes in. */
const SET_BELOW_KN = 28;
/** A fore-and-aft sail within this share of her length of her pivot is not taken in for balance. */
const NEAR_PIVOT = 0.1;
/** A change of her course to the wind by this much (deg) is a new point of sail: he works it out afresh. */
const NEW_POINT = 22.5;

export type BalanceSide = "fore" | "aft";

/**
 * One step: a sail handed, reefed a band, brailed up (clewed up into its gear, the quick way with a
 * fore-and-aft sail), or a fore-and-aft sail set on the other side in place of the one lost.
 */
export interface BalanceStep {
  kind: "hand" | "reef" | "brail" | "set";
  sail: string;
  /** The side it is taken from: forward of her pivot (for lee helm) or abaft it (for weather helm). */
  side: BalanceSide;
  /** For a reef: the reef it leaves the sail at. */
  reef?: number;
  /** The sail's name, for the words. */
  label: string;
}

export interface BalanceState {
  /** The steps he has taken, in order, to undo when things change. */
  taken: BalanceStep[];
  /** Lee helm (+) smoothed, degrees. */
  helm: number | null;
  /** Seconds the smoothed helm has been over BALANCE_ON one way. */
  overFor: number;
  /** He judges again no sooner than this (s). */
  waitUntil: number;
  /** The damage and her course to the wind when he began; null until he first judges. */
  damage: string | null;
  twa: number | null;
  /** The step he would take now and has not (he asks the captain first): what the officers propose. */
  pending: BalanceStep | null;
  /** Seconds the helm has been hard over; whether his last step was taken for a helm hard over. */
  hardFor?: number;
  lastHard?: boolean;
  /** A step overshot and was undone: he takes no more until things change. */
  locked?: boolean;
}

export function createBalance(): BalanceState {
  return { taken: [], helm: null, overFor: 0, waitUntil: -Infinity, damage: null, twa: null, pending: null };
}

/** Her damage aloft, as a key: the sails split or carried away and the spars lost. Empty for a sound ship. */
export function damageAloft(ship: ShipState): string {
  if (!soundAloft(ship)) return damageAloftKey(ship);
  return "";
}

/** Nothing split, lost or carried away: asked each step, and nearly always so. */
function soundAloft(ship: ShipState): boolean {
  for (const id in ship.sails) { const s = ship.sails[id]!; if (s.split || s.lost) return false; }
  for (const id in ship.sectionsLost) if (ship.sectionsLost[id]) return false;
  return true;
}

function damageAloftKey(ship: ShipState): string {
  const sails = Object.entries(ship.sails).filter(([, s]) => s.split || s.lost).map(([id, s]) => `${id}${s.lost ? "!" : ""}`);
  const spars = Object.entries(ship.sectionsLost).filter(([, lost]) => lost).map(([id]) => `#${id}`);
  return [...sails, ...spars].sort().join(",");
}

const drawing = (ship: ShipState, id: string) => { const s = ship.sails[id]; return !!s && !s.split && !s.lost && (s.stage === "set" || s.stage === "flying"); };

/** The masts carrying square sails, foremost first (by where their sails stand). */
function squareMasts(cls: ShipClass): string[] {
  const at = new Map<string, number>();
  for (const s of cls.sails) if (s.kind === "square" && !at.has(s.mast)) at.set(s.mast, s.ceX);
  return [...at.entries()].sort((a, b) => b[1] - a[1]).map(([m]) => m);
}

/** A sail that is her drive, never taken in for balance (see the module's note). */
function isDrive(cls: ShipClass, spec: SailSpec, masts: string[]): boolean {
  if (spec.mast === "bowsprit") return false;
  const level = cls.sections.find((x) => x.id === spec.section)?.level ?? 0;
  const aftmost = masts[masts.length - 1];
  if (spec.kind === "square") return !spec.studding && level <= 1 && spec.mast !== aftmost;
  if (spec.mast === aftmost || (masts.length === 0 && spec.mast === lastMast(cls))) return false;
  const largest = Math.max(...cls.sails.filter((x) => x.mast === spec.mast && !x.studding).map((x) => x.area));
  return spec.area >= largest;
}

/** The aftmost mast of all (for a vessel with no square sails). */
function lastMast(cls: ShipClass): string {
  const at = new Map<string, number>();
  for (const s of cls.sails) if (s.mast !== "bowsprit") at.set(s.mast, Math.min(at.get(s.mast) ?? Infinity, s.ceX));
  return [...at.entries()].sort((a, b) => a[1] - b[1])[0]?.[0] ?? "";
}

/**
 * The next step he would take on this side, from the sails as they stand now, or null if there is none
 * left to take. A sail being taken in already counts as gone.
 */
export function nextStep(cls: ShipClass, ship: ShipState, side: BalanceSide, sails?: SailHandling, hard = false, windKn = 0): BalanceStep | null {
  const masts = squareMasts(cls), pivot = cls.hull.clrX;
  const going = (id: string) => { const aim = sails?.plan?.[id]; return !!aim && aim.stage !== "set"; };
  const coming = (id: string) => sails?.plan?.[id]?.stage === "set";
  const live = cls.sails.filter((s) => drawing(ship, s.id) && !going(s.id) && !isDrive(cls, s, masts));
  // A sail standing near her pivot turns her little for the drive it gives: it is left (a brig's main staysails).
  const near = NEAR_PIVOT * cls.hull.lwl;
  // First, a fore-and-aft sail on the other side, whole and not set, is set in place of the one lost
  // (Luce: the jib split, "set the fore topmast staysail"; Lever: the mizen staysail hoisted before the
  // split sail comes in). Not in a gale, nor flying up: there is no time.
  if (!hard && windKn < SET_BELOW_KN) {
    const spare = cls.sails.filter((s) => {
      const st = ship.sails[s.id]!;
      return s.kind === "fore-aft" && !s.studding && !st.split && !st.lost && st.stage !== "set" && !coming(s.id) && (side === "fore" ? s.ceX < pivot - near : s.ceX > pivot + near);
    }).sort((a, b) => (side === "fore" ? a.ceX - b.ceX : b.ceX - a.ceX))[0];
    if (spare) return { kind: "set", sail: spare.id, side, label: spare.name };
  }
  const foreAft = live.filter((s) => s.kind === "fore-aft" && (side === "fore" ? s.ceX > pivot + near : s.ceX < pivot - near))
    .sort((a, b) => (side === "fore" ? b.ceX - a.ceX : a.ceX - b.ceX));
  const first = foreAft[0];
  if (first) {
    const reef = ship.sails[first.id]!.reef, bands = reefBands(first);
    // Hard over and flying up, the quick thing: brail it up. Otherwise a band at a time.
    if (side === "aft" && hard) return { kind: "brail", sail: first.id, side, label: first.name };
    if (side === "aft" && bands > 0 && reef < bands) return { kind: "reef", sail: first.id, side, reef: reef + 1, label: first.name };
    return { kind: "hand", sail: first.id, side, label: first.name };
  }
  const mast = side === "fore" ? masts[0] : masts.length >= 3 ? masts[masts.length - 1] : undefined;
  if (!mast) return null;
  const level = (s: SailSpec) => cls.sections.find((x) => x.id === s.section)?.level ?? 0;
  const square = live.filter((s) => s.kind === "square" && s.mast === mast && (side === "aft" ? level(s) >= 1 : s.studding || level(s) >= 2))
    .sort((a, b) => Number(!!b.studding) - Number(!!a.studding) || b.ceZ - a.ceZ);
  const s = square[0];
  return s ? { kind: "hand", sail: s.id, side, label: s.name } : null;
}

/** Take the step: the hands are set to work on the sail. */
export function takeStep(state: BalanceState, step: BalanceStep, ship: ShipState, cls: ShipClass, sails: SailHandling, windKn: number): void {
  const target = sailsInHand(sails, ship, cls);
  const now = target[step.sail]!;
  target[step.sail] = step.kind === "hand" ? { stage: "furled", reef: now.reef } : step.kind === "brail" ? { stage: "gear", reef: now.reef }
    : step.kind === "set" ? { stage: "set", reef: now.reef } : { stage: "set", reef: step.reef! };
  orderSailWork(sails, ship, cls, target, windKn);
  state.taken.push(step);
  state.pending = null;
}

/** Set again what he took in, last first; the record is cleared. */
export function undoBalance(state: BalanceState, ship: ShipState, cls: ShipClass, sails: SailHandling, windKn: number): void {
  if (!state.taken.length) return;
  const target = sailsInHand(sails, ship, cls);
  for (const step of [...state.taken].reverse()) {
    const s = ship.sails[step.sail];
    if (!s || s.split || s.lost) continue;
    target[step.sail] = step.kind === "reef" ? { stage: "set", reef: Math.max(0, step.reef! - 1) } : step.kind === "set" ? { stage: "furled", reef: target[step.sail]!.reef } : { stage: "set", reef: target[step.sail]!.reef };
  }
  orderSailWork(sails, ship, cls, target, windKn);
  state.taken = [];
}

/** The sails he holds in for balance: left out of any plan he orders until he sets them again. */
export function heldIn(state: BalanceState | null | undefined): Map<string, BalanceStep> {
  const out = new Map<string, BalanceStep>();
  for (const s of state?.taken ?? []) out.set(s.sail, s);
  return out;
}

export interface BalanceContext {
  ship: ShipState;
  cls: ShipClass;
  sails: SailHandling;
  env: Env;
  dt: number;
  t: number;
  /** Steady on her course, no manoeuvre in hand: the helm she carries means her balance. */
  steady: boolean;
  /** He asks before each step (the captain's sails): the step is left in `pending`. Otherwise he takes it. */
  ask?: boolean;
  /** Her course to the wind as ordered (deg, + wind on the starboard side); left out, her heading's. */
  twa?: number;
}

/** She carries her helm hard over (deg): he does not wait out HOLD_S, she is flying up or paying off now. */
export const HARD_HELM = 28;
/** Hard over this long (s), he acts; and lets her settle this long after (s). */
const HARD_HOLD_S = 5, HARD_SETTLE_S = 20;
/** Under this much way (m/s), or with the wind this near ahead (deg), the helm tells nothing of her balance. */
const WAY = 0.5, IRONS = 35;

/** Undo one step: the sail set again, or the reef shaken out. */
function undoStep(step: BalanceStep, ship: ShipState, cls: ShipClass, sails: SailHandling, windKn: number): void {
  const target = sailsInHand(sails, ship, cls);
  const s = ship.sails[step.sail];
  if (!s || s.split || s.lost) return;
  target[step.sail] = step.kind === "reef" ? { stage: "set", reef: Math.max(0, step.reef! - 1) } : step.kind === "set" ? { stage: "furled", reef: target[step.sail]!.reef } : { stage: "set", reef: target[step.sail]!.reef };
  orderSailWork(sails, ship, cls, target, windKn);
}

/**
 * One step of his watch on her balance. Returns the step he took (with his own sails), or null. With
 * `ask`, a step he would take is left in `state.pending` for the officers to propose.
 *
 * A step that has turned her helm the other way (too much taken from one side) is undone, and he takes
 * no more until things change: the helm between the two is the best her sails allow.
 */
export function stepBalance(state: BalanceState, c: BalanceContext): BalanceStep | null {
  const { ship, cls, sails, env, dt, t } = c;
  const heading = norm180(env.wind.dir - ship.heading);
  const twa = c.twa ?? heading, side = twa >= 0 ? 1 : -1;
  const lee = ship.rudder * side;
  state.helm = state.helm === null ? lee : state.helm + (lee - state.helm) * Math.min(1, dt / SMOOTHING_S);
  const damage = damageAloft(ship);
  const windKn = toKnots(env.wind.speed);
  // Things have changed: what he took in is set again, and he works it out afresh.
  const changed = state.damage !== null && (damage !== state.damage || (c.steady && state.twa !== null && Math.abs(Math.abs(twa) - Math.abs(state.twa)) >= NEW_POINT));
  if (state.damage === null || changed) {
    if (changed && !c.ask) undoBalance(state, ship, cls, sails, windKn);
    state.damage = damage;
    state.twa = twa;
    state.overFor = 0;
    state.hardFor = 0;
    state.locked = false;
    state.pending = null;
    if (changed) state.waitUntil = t + HARD_SETTLE_S;
  }
  const reading = ship.u > WAY && Math.abs(heading) > IRONS;
  if (!damage || !c.steady || Math.abs(twa) > RUNNING || sails.plan !== null || !reading) {
    state.overFor = 0;
    state.hardFor = 0;
    if (sails.plan !== null) state.waitUntil = Math.max(state.waitUntil, t + (state.lastHard ? HARD_SETTLE_S : SETTLE_S));
    state.pending = null;
    return null;
  }
  const h = state.helm;
  state.overFor = Math.abs(h) > BALANCE_ON ? state.overFor + dt : 0;
  state.hardFor = Math.abs(lee) >= HARD_HELM ? (state.hardFor ?? 0) + dt : 0;
  const hard = state.hardFor >= HARD_HOLD_S;
  if ((!hard && state.overFor < HOLD_S) || t < state.waitUntil || state.locked) {
    if (Math.abs(h) <= BALANCE_ON) state.pending = null;
    return null;
  }
  const want: BalanceSide = (hard ? lee : h) > 0 ? "fore" : "aft";
  const last = state.taken[state.taken.length - 1];
  if (last && last.side !== want && !c.ask) {
    state.taken.pop();
    // Brailed up hard over, and now she pays off: the sail is set again close-reefed, not whole, and he judges
    // on from there (found with the rudder's drag: the brig with her fore topsail and jib split).
    const spec = cls.sails.find((s) => s.id === last.sail), bands = spec ? reefBands(spec) : 0, st = ship.sails[last.sail];
    if (last.kind === "brail" && bands > 0 && st && !st.split && !st.lost) {
      takeStep(state, { kind: "reef", sail: last.sail, side: last.side, reef: bands, label: last.label }, ship, cls, sails, windKn);
      state.overFor = 0;
      state.hardFor = 0;
      state.lastHard = false;
      state.waitUntil = t + SETTLE_S;
      return null;
    }
    // Too much taken from the other side: undo the last step, and leave her as she then is.
    undoStep(last, ship, cls, sails, windKn);
    state.locked = true;
    return null;
  }
  const step = nextStep(cls, ship, want, sails, hard, windKn);
  if (!step) { state.pending = null; return null; }
  if (c.ask) { state.pending = step; return null; }
  takeStep(state, step, ship, cls, sails, windKn);
  state.overFor = 0;
  state.hardFor = 0;
  state.lastHard = hard;
  state.waitUntil = t + (hard ? HARD_SETTLE_S : SETTLE_S);
  return step;
}
