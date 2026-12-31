/**
 * The step benchmark: what one half-second step of the world costs, and how long the master's own
 * run of a trial (par) takes. Nearly all the test suite's time is the world step, reached from a
 * few hundred long simulations, so this is the number to look at before and after a change to
 * the engine (docs/design/decisions.md, 2026-12-06).
 *
 *   ./scripts/test.sh bench            every case, and par for four trials
 *   ./scripts/test.sh bench narrows    only the cases named
 *
 * Each case prints its microseconds a step and a hash of where she went and what happened. The
 * hash is the same on every run of the same code: if it changes, the change altered the game
 * (`./scripts/test.sh golden` says where). The times are of this machine as it is now: compare
 * runs made one after the other, on a quiet machine. On dev-1 on 2026-12-06 a step cost about 30
 * microseconds in `course`, 60 in `watched` and 20 in `narrows` (126, 157 and 116 before the trim
 * search and the contacts were mended).
 */
import { createHash } from "node:crypto";
import { performance } from "node:perf_hooks";
import { computePar } from "../src/exercise/par.ts";
import { createTrial } from "../src/exercise/trials.ts";
import { falseLightsLevel } from "../src/cli/false-lights-level.ts";
import { issueOrder } from "../src/orders/orders.ts";
import { addVessel, createWorld, ours, stepWorld, type World } from "../src/orders/world.ts";
import { ALBATROSS } from "../src/ship/classes/albatross.ts";

/** A case: a world to step, and for how long (s of game time). */
export interface Bench { describe: string; seconds: number; world: () => World }

/** The master sailing a trial's course under plain sail, with or without the officers watching. */
function onTheCourse(trial: string, officers: boolean): World {
  const w = createTrial(trial, 1, { par: false });
  w.officers.enabled = officers;
  issueOrder(w, { kind: "make-sail", preset: "plain sail" });
  issueOrder(w, { kind: "sail-course" });
  return w;
}

export const BENCHES: Record<string, Bench> = {
  watched: { describe: "windward and leeward, the officers watching (their reckoning runs ahead)", seconds: 3600, world: () => onTheCourse("windward-leeward", true) },
  course: { describe: "windward and leeward, the master alone", seconds: 3600, world: () => onTheCourse("windward-leeward", false) },
  narrows: { describe: "the narrows, the master alone (the most buoys)", seconds: 1800, world: () => onTheCourse("narrows", false) },
  "false-lights": { describe: "the false lights: our own ship and twelve French, each with her captain's mind (the most ships)", seconds: 1800, world: () => falseLightsLevel(1) },
  "false-lights-solid": { describe: "the same with --boarding: every pair of ships near each other tried by their outlines", seconds: 1800, world: () => { const w = falseLightsLevel(1); w.boarding = true; return w; } },
  "two-brigs": { describe: "two brigs lying side to side in a breeze, kept apart by the old rule", seconds: 1800, world: () => twoBrigs(false) },
  "two-brigs-solid": { describe: "the same with --boarding: touching at every step", seconds: 1800, world: () => twoBrigs(true) },
};

/** Two brigs under bare poles, the weather one driving down on the other. */
function twoBrigs(boarding: boolean): World {
  const weatherliness = { closeHauledTwa: 65, madeGoodTwa: 75 };
  const w = createWorld({ cls: ALBATROSS, name: "Pelican", preset: "bare poles", heading: 0, speedKn: 0, wind: { from: 270, kn: 16 }, seed: 1, weatherliness });
  if (boarding) w.boarding = true;
  addVessel(w, { id: "brig", cls: ALBATROSS, name: "Vigilante", preset: "bare poles", heading: 2, speedKn: 0, x: 9.5, y: 0, weatherliness });
  return w;
}

export interface BenchResult { name: string; steps: number; ms: number; usPerStep: number; hash: string }

/** Step one case for its time (or `seconds`), and say what a step cost. */
export function runBench(name: string, seconds?: number): BenchResult {
  const b = BENCHES[name];
  if (!b) throw new Error(`no benchmark "${name}" (there are: ${Object.keys(BENCHES).join(", ")})`);
  const w = b.world();
  const h = createHash("sha1");
  let steps = 0;
  const t0 = performance.now();
  for (const end = w.t + (seconds ?? b.seconds); w.t < end - 1e-9; steps++) {
    const events = stepWorld(w), s = ours(w).ship;
    h.update(`${s.x},${s.y},${s.heading},${s.u},${s.v},${s.heel},${events.map((e) => e.type).join()};`);
  }
  const ms = performance.now() - t0;
  return { name, steps, ms, usPerStep: (1000 * ms) / steps, hash: h.digest("hex").slice(0, 12) };
}

/** Time the master's own run of a trial: what a player waits for when the trial is laid. */
export function benchPar(trial: string): { trial: string; ms: number; par: number | null } {
  const w = createTrial(trial, 1, { par: false });
  const t0 = performance.now();
  const par = computePar(w).time;
  return { trial, ms: performance.now() - t0, par };
}

const PAR_TRIALS = ["windward-leeward", "narrows", "hoy", "boat"];

if (import.meta.url === `file://${process.argv[1]}`) {
  const names = process.argv.slice(2);
  runBench("course", 600); // the ship's polar measured, the engine compiled
  for (const name of names.length ? names : Object.keys(BENCHES)) {
    const r = runBench(name);
    console.log(`${r.name.padEnd(8)} ${r.usPerStep.toFixed(1).padStart(6)} us a step  (${r.steps} steps in ${r.ms.toFixed(0)} ms)  ${r.hash}  ${BENCHES[name]!.describe}`);
  }
  if (!names.length) {
    for (const trial of PAR_TRIALS) {
      const r = benchPar(trial);
      console.log(`par      ${r.ms.toFixed(0).padStart(6)} ms         ${trial}: the master's run, ${r.par === null ? "not finished" : `${Math.round(r.par / 60)} minutes of the game`}`);
    }
  }
}
