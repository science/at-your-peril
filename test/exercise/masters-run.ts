/**
 * The master's own run of windward and leeward at a seed, given the orders the user gave in their run at seed 5
 * ("make all the sail she will bear", then "sail the course"), to the finish (ticket T64): what he does before the
 * gate and how near he comes to its buoys.
 */
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";

export interface MastersRun {
  finished: boolean;
  /** Tacks and wears begun before she passed the gate going up. */
  turnsToGate: number;
  /** Her nearest approach to each gate buoy, centre to buoy (m). */
  nearest: { g1: number; g2: number };
  touches: string[];
  warnings: string[];
}

export function mastersRun(seed: number): MastersRun {
  const s = createSession(SCENARIOS["windward-leeward"]!.create(seed, { par: false }));
  const w = s.clock.world, ex = w.exercise!;
  if (ex.kind !== "course") throw new Error("a course trial");
  const log: string[] = [];
  const say = (line: string) => log.push(...execute(s, line));
  say("make all the sail she will bear");
  say("sail the course");
  const buoys = { g1: w.objects.find((o) => o.id === "g1")!, g2: w.objects.find((o) => o.id === "g2")! };
  const nearest = { g1: Infinity, g2: Infinity };
  let turnsToGate = 0, last: string | undefined;
  for (let i = 0; i < 4000 && !ex.progress.finished; i++) {
    say("next 0.05");
    const o = ours(w), kind = o.crew.manoeuvre?.kind;
    if (kind && kind !== last && ex.progress.leg < 1) turnsToGate++;
    last = kind;
    for (const id of ["g1", "g2"] as const) nearest[id] = Math.min(nearest[id], Math.hypot(o.ship.x - buoys[id].x, o.ship.y - buoys[id].y));
  }
  return {
    finished: ex.progress.finished,
    turnsToGate,
    nearest,
    touches: log.filter((l) => /(struck|touched) the (left|right) gate buoy/.test(l)),
    warnings: log.filter((l) => /Officer of the watch: The (left|right) gate buoy close aboard/.test(l)),
  };
}

/** Every seed of a range passes the gate both ways with no touch and no warning of its buoys. */
export function cleanAtTheGate(seeds: number[]): { seed: number; touches: string[]; warnings: string[]; nearest: number }[] {
  return seeds.map((seed) => {
    const run = mastersRun(seed);
    if (!run.finished) throw new Error(`seed ${seed}: the master did not finish`);
    return { seed, touches: run.touches, warnings: run.warnings, nearest: Math.round(Math.min(run.nearest.g1, run.nearest.g2)) };
  }).filter((r) => r.touches.length || r.warnings.length);
}

/**
 * The master's run at a seed from the orders to two minutes past the start line (ticket T69): every line that warns
 * of the mark boat or the pin buoy at its ends, or says she touched one.
 */
export function startWarnings(seed: number): { seed: number; lines: string[] } {
  const s = createSession(SCENARIOS["windward-leeward"]!.create(seed, { par: false }));
  const w = s.clock.world, ex = w.exercise!;
  if (ex.kind !== "course") throw new Error("a course trial");
  const log: string[] = [];
  const say = (line: string) => log.push(...execute(s, line));
  say("make all the sail she will bear");
  say("sail the course");
  for (let i = 0; i < 1200 && (ex.progress.startT === null || w.t - ex.progress.startT < 120); i++) say("next 0.05");
  if (ex.progress.startT === null) throw new Error(`seed ${seed}: she never crossed the start line`);
  return { seed, lines: log.filter((l) => /(the mark boat|the pin buoy)/i.test(l) && /(close aboard|touch|struck|run on board)/i.test(l)) };
}
