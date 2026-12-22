/**
 * The ladders of spilled sails in the master's table (docs/design/the-con.md, K2).
 *
 * To hold a speed under a sail plan the master spills wind: he shivers a topsail, lays one aback,
 * lets a sheet fly. Each such state of the sails gives the ship a speed, and costs her some helm,
 * because the sails that still draw no longer balance about her pivot. Some states cost so much
 * helm that she cannot be steered. This module measures a state in a steady trial with a helmsman
 * at the wheel, lists the states a plan allows, and picks from them a ladder: every sail drawing
 * first, then slower by steps, never with more than ten degrees of helm carried. A step must also
 * leave her steerable with the wind half a point further forward or further aft (no more than
 * fifteen degrees of helm there, and on her course): balance can be lost within a few degrees, and
 * the wind does not stand still. (Found in the build: under topsails with the wind at 144 degrees
 * one state carried seven degrees of helm; at 138 it carried thirty and she fell off her course.)
 *
 * The ladders are worked out ahead of time for every class, force, point of sail and plan
 * (trials/sail-table.ts) and kept with the table of plans. Nothing here is run during play.
 */
import { Rng } from "../core/rng.ts";
import { norm180 } from "../core/angles.ts";
import { knots, toKnots } from "../core/units.ts";
import { createHelm, steer } from "../crew/helmsman.ts";
import type { SpillState, SpillTrim } from "../crew/speed-keeper.ts";
import { stepShip } from "../sailing/step.ts";
import { createShip, presetPlan } from "../ship/ship.ts";
import { TRIM_GROUPS, type ShipClass } from "../ship/types.ts";
import { probableWaveHeight } from "../weather/beaufort.ts";

/** A state of the sails as a trial found it: its speed, the helm it costs, and whether she could hold her course at all. */
export interface Spilled extends SpillState {
  /** She ended more than five degrees off the course steered: no helm holds her in this state. */
  offCourse?: boolean;
}

/** The most helm (deg) a step of a ladder may carry, and the least speed (kn) it may leave her. */
export const MOST_HELM = 10;
export const LEAST_KN = 1;
/** The most helm (deg) a step may carry with the wind half a point further forward or aft. */
export const MOST_HELM_BESIDE = 15;
/** A step of the ladder is this much slower than the one before (kn). */
export const STEP_MIN_KN = 0.3, STEP_MAX_KN = 0.7;

const DT = 0.5;
const BLOCK = 60; // s: her speed is averaged over blocks this long
const LEAST_SECONDS = 240, MOST_SECONDS = 900;
const SETTLED_KN = 0.03; // two blocks running within this: she has settled
const OFF_COURSE = 5; // deg

/**
 * One state of the sails, sailed steadily with the helmsman steering the course: her speed and the
 * rudder he carries, averaged over the last minute, once her speed has stopped changing.
 */
export function measureSpilled(cls: ShipClass, trial: { preset: string; twa: number; windKn: number; trim: SpillTrim; initialKn?: number }): Spilled {
  const env = { wind: { dir: trial.twa, speed: knots(trial.windKn) }, waveHeight: probableWaveHeight(trial.windKn), current: { east: 0, north: 0 } };
  const ship = createShip(cls, { name: "trial", preset: trial.preset, heading: 0, speed: knots(trial.initialKn ?? 4) });
  for (const g of TRIM_GROUPS) ship.trim[g].mode = trial.trim[g] ?? "auto";
  const helm = createHelm({ kind: "course", heading: 0 });
  const rng = new Rng(1);
  let last = NaN, speed = 0, rudder = 0, off = 0;
  for (let t = 0; t < MOST_SECONDS; t += BLOCK) {
    let n = 0, sp = 0, rud = 0, err = 0;
    for (let s = 0; s < BLOCK; s += DT) {
      steer(helm, ship, env, DT, rng);
      stepShip(ship, cls, env, DT, rng);
      n++; sp += toKnots(ship.u); rud += ship.rudder; err += Math.abs(norm180(ship.heading));
    }
    speed = sp / n; rudder = rud / n; off = err / n;
    if (t + BLOCK >= LEAST_SECONDS && Math.abs(speed - last) < SETTLED_KN) break;
    last = speed;
  }
  const offCourse = off > OFF_COURSE || Math.abs(norm180(ship.heading)) > OFF_COURSE;
  return { trim: { ...trial.trim }, speedKn: speed, helm: rudder, ...(offCourse ? { offCourse: true } : {}) };
}

/**
 * Every state of the sails to try under a plan: each group of sails the plan sets either drawing
 * or spilled (shivering, or its sheets let fly), and the square sails of every mast but the
 * foremost laid aback as well. (The foremast's sails aback box her head off the wind, which is a
 * manoeuvre and not a way of holding a speed.) The first is every sail drawing.
 */
export function spillCombos(cls: ShipClass, preset: string): SpillTrim[] {
  const plan = presetPlan(cls, preset);
  let combos: SpillTrim[] = [{}];
  for (const g of TRIM_GROUPS) {
    const set = cls.sails.filter((s) => s.trim === g && plan[s.id]?.set);
    if (!set.length) continue;
    const modes: ("luff" | "aback")[] = set.every((s) => s.kind === "square") && g !== "fore" ? ["luff", "aback"] : ["luff"];
    combos = combos.flatMap((c) => [c, ...modes.map((m) => ({ ...c, [g]: m }))]);
  }
  return combos;
}

const changed = (a: SpillTrim, b: SpillTrim) => TRIM_GROUPS.filter((g) => a[g] !== b[g]).length;

/**
 * The ladder picked from every state measured. Every sail drawing is its first step, whatever
 * helm that carries. Then, from the states with no more than ten degrees of helm that leave her a
 * knot or more: each step is 0.3 to 0.7 knots slower than the last, and of the states in that
 * reach it is the one that changes the fewest sails from the step before (of those, the least
 * helm; of those, the faster). With none in reach, the next slower state.
 *
 * `beside`: the same states measured with the wind half a point further forward and further aft
 * (one list each). A state is a step only if in each of them she kept her course with no more
 * than fifteen degrees of helm. A list in which she could not keep her course even with every sail
 * drawing is left out: that is closer to the wind than she lies, and she will not be sailed there.
 *
 * No ladder at all where she cannot keep her own course with every sail drawing (T136): she falls off to one she can lie,
 * and the speeds are of that. The master has the table of plans there, measured with her head held.
 */
export function pickLadder(all: readonly Spilled[], beside: readonly (readonly Spilled[])[] = []): Spilled[] {
  const first = all.find((s) => Object.keys(s.trim).length === 0);
  if (!first || first.offCourse) return [];
  const sailed = beside.filter((list) => list.some((x) => Object.keys(x.trim).length === 0 && !x.offCourse));
  const handyBeside = (s: Spilled) => sailed.every((list) => {
    const there = list.find((x) => changed(x.trim, s.trim) === 0);
    return there !== undefined && !there.offCourse && Math.abs(there.helm) <= MOST_HELM_BESIDE;
  });
  const ok = all.filter((s) => s !== first && !s.offCourse && Math.abs(s.helm) <= MOST_HELM && s.speedKn >= LEAST_KN && handyBeside(s)).sort((a, b) => b.speedKn - a.speedKn);
  const ladder = [first];
  for (;;) {
    const prev = ladder[ladder.length - 1]!;
    const reach = ok.filter((s) => s.speedKn <= prev.speedKn - STEP_MIN_KN + 1e-9 && s.speedKn >= prev.speedKn - STEP_MAX_KN - 1e-9);
    reach.sort((a, b) => changed(prev.trim, a.trim) - changed(prev.trim, b.trim) || Math.abs(a.helm) - Math.abs(b.helm) || b.speedKn - a.speedKn);
    const next = reach[0] ?? ok.find((s) => s.speedKn < prev.speedKn - STEP_MIN_KN);
    if (!next) return ladder;
    ladder.push(next);
  }
}

/** A point of sail to measure a plan's states on: the wind angle, and the plan's speed there with every sail drawing (kn), which sets the speed the trials start from. */
export interface LadderCell { twa: number; fullKn?: number }

/** Every state a plan allows, measured on one point of sail; none when the plan sets no sail to spill. */
export function measureStates(cls: ShipClass, preset: string, windKn: number, at: LadderCell): Spilled[] {
  const combos = spillCombos(cls, preset);
  if (combos.length < 2) return [];
  const initialKn = at.fullKn === undefined ? 4 : Math.max(1, 0.75 * at.fullKn);
  return combos.map((trim) => measureSpilled(cls, { preset, twa: at.twa, windKn, trim, initialKn }));
}

/** A plan's ladder on one point of sail: its states measured there and on the points `beside` it, and the ladder picked. */
export function measureLadder(cls: ShipClass, preset: string, windKn: number, at: LadderCell, beside: readonly LadderCell[] = []): Spilled[] {
  return pickLadder(measureStates(cls, preset, windKn, at), beside.map((b) => measureStates(cls, preset, windKn, b)));
}

const LETTER = { luff: "l", aback: "b" } as const;

/**
 * A ladder as one short string, a step to a word: the six groups of sails in the order of
 * `TRIM_GROUPS`, each `a` (drawing), `l` (shivering or let fly) or `b` (aback); her speed in knots
 * to a hundredth; and after a stroke the helm carried, in whole degrees. "aabaaa5.82/-3" is the
 * mizzen topsail aback, 5.82 knots, three degrees of larboard helm.
 */
export function encodeLadder(ladder: readonly SpillState[]): string {
  return ladder.map((s) => `${TRIM_GROUPS.map((g) => (s.trim[g] ? LETTER[s.trim[g]!] : "a")).join("")}${Math.round(s.speedKn * 100) / 100}/${Math.round(s.helm) || 0}`).join(" ");
}

export function decodeLadder(text: string): SpillState[] {
  if (!text) return [];
  return text.split(" ").map((word) => {
    const n = TRIM_GROUPS.length, [speed, helm] = word.slice(n).split("/");
    const trim: SpillTrim = {};
    TRIM_GROUPS.forEach((g, i) => { const c = word[i]; if (c === "l") trim[g] = "luff"; else if (c === "b") trim[g] = "aback"; });
    return { trim, speedKn: Number(speed), helm: Number(helm) };
  });
}
