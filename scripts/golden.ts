/**
 * The golden-hash check: proof that a change which must not alter the game did not.
 *
 * Every scenario is played through a fixed list of orders at a fixed seed. The god-view frame and
 * the captain's view are hashed every 10 s of game time and at every event, with every line
 * printed. One hash per scenario comes out. Save them before a change, check them after:
 *
 *   ./scripts/test.sh golden save     play every scenario and keep the result as the baseline
 *   ./scripts/test.sh golden check    play them again; fail and say where a scenario differs
 *   ./scripts/test.sh golden          only print the hashes
 *
 * Beside the scenarios, two whole nights on the coast are played to their end, and the first command in a flat calm (PLAYED below).
 * Scenario names after the mode play only those; `-v` prints every line; `--no-names` prints the officers by
 * their posts alone, as before they were named (T49), so a baseline saved before then checks the rest. The baseline
 * (`.golden/baseline.json`, gitignored) belongs to the checkout it was saved in. A hash that
 * changes is not a fault by itself: a change meant to alter the game alters them, and the check
 * says which scenarios it reached and the first printed line that differs.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { SCENARIOS } from "../src/cli/scenarios.ts";
import { createSession, execute } from "../src/cli/session.ts";
import { snapshot } from "../src/inspect/frame.ts";
import { perceive } from "../src/present/view.ts";
import { flatCalm } from "../src/weather/wind.ts";
import { doAsTold } from "./plain-captain.ts";

/** One scenario played through: where the clock ended, the hash, and every line typed and printed. */
export interface GoldenRun { name: string; t: number; hash: string; lines: string[] }

/** Orders that work every sail and manoeuvre a scenario shares. */
const COMMON = ["make sail plain sail", "wait 3", "steer W", "wait 3", "tack", "wait 4", "heave to", "wait 3",
  "make sail topsails", "wear", "wait 5", "make more sail", "wait 3", "shorten sail", "wait 3", "spill the sails", "wait 1",
  "fill the sails", "wait 2", "clew up the topgallants", "wait 2", "set the topgallants", "wait 2", "status", "sails"];
/** A buoy trial: the master sails the course, then the common orders. */
const TRIAL = ["make sail plain sail", "sail the course", "wait 45", "status"];
/** Scenarios with their own lists. A new scenario with orders of its own is added here. */
const SCRIPTS: Record<string, string[]> = {
  demo: COMMON,
  "sail-drill": COMMON,
  "working-up": ["board", "begin out and back", "make sail plain sail", "sail the course", "wait 40", "wait 40", "wait 30", "board",
    "that will do for today", "tomorrow", "wait 3", "board"],
  anchorage: ["have the cables bent", "wait 12", "anchor in nine fathoms", "wait 30", "how is she riding?", "wait 30", "status"],
  hoy: ["beat to quarters", "make sail plain sail", "sail the course", "wait 6", "lay her aboard", "wait 25", "grapple her", "wait 3",
    "boarders away", "wait 5", "cast off", "wait 2", "beat the retreat", "status"],
};

/**
 * Whole nights on the coast, beside the scenarios: the landing and the pickup played to their end by a captain who does
 * as his officers tell him (plain-captain.ts). The fixed orders above leave the master's pilotage, the lead, the boats
 * and the lantern mostly unplayed; these use all of them. And a scenario in a flat calm, by orders of its own: under
 * sweeps, where the master judges his sail by the calm's table (trials/sail-table.ts).
 */
export const PLAYED: Record<string, { scenario: string; seed: number; night?: number; calm?: string[] }> = {
  "landing-played": { scenario: "landing", seed: 1, night: 29 },
  "pickup-played": { scenario: "pickup", seed: 2 },
  "first-command-calm": { scenario: "first-command", seed: 1, calm: ["make sail plain sail", "wait 10", "out sweeps", "wait 10", "steer W", "wait 5",
    "steer SE", "wait 5", "make two knots", "wait 5", "beat to quarters", "wait 5", "close the Vigilante", "wait 20", "in sweeps", "wait 5", "status", "sails"] },
};

/** The frame is hashed on every twentieth half-second step, and on any step with an event. */
const HASH_EVERY_STEPS = 20;
const STEP_S = 0.5;
/** The most times one wait is taken up again after a report stopped the clock. */
const MAX_WAITS = 12;

/** Play one scenario through its list of orders. Par is not measured: it is not part of play. */
export function goldenRun(name: string, seed = 1, o: { names?: boolean; hash?: boolean } = {}): GoldenRun {
  const played = PLAYED[name], scenario = SCENARIOS[played?.scenario ?? name];
  if (!scenario) throw new Error(`No scenario "${name}". There are: ${[...Object.keys(SCENARIOS), ...Object.keys(PLAYED)].join(", ")}.`);
  if (played) seed = played.seed;
  const session = createSession(scenario.create(seed, { par: false, ...(played?.night ? { night: played.night } : {}) }), { scenario: played?.scenario ?? name, seed, ...(played?.night ? { night: played.night } : {}) });
  if (played?.calm) flatCalm(session.clock.world);
  if (o.names === false) session.naming = null;
  const hash = createHash("sha1");
  // The frames hashed: what the golden check compares, and the costliest part of a run; a test of the printed lines alone leaves it out.
  if (o.hash !== false) session.observers.push((world, events) => {
    if (Math.round(world.t / STEP_S) % HASH_EVERY_STEPS === 0 || events.length) {
      hash.update(`${world.t} ${JSON.stringify(snapshot(world, events))} ${JSON.stringify(perceive(world))}\n`);
    }
  });
  const lines: string[] = [];
  const type = (line: string): string[] => {
    let printed: string[];
    try { printed = execute(session, line); } catch (e) { printed = [`THROWN ${(e as Error).message}`]; }
    lines.push(`> ${line}`, ...printed);
    hash.update(printed.join("\n"));
    return printed;
  };
  // A question from an officer would stop every wait after it: answer no, and go on.
  const answer = (printed: string[]): void => { if (printed.some((x) => x.startsWith("⚑") && x.includes("yes; no"))) type("no"); };
  if (played && !played.calm) doAsTold(session, (line) => type(line).join("\n"));
  else for (const line of played?.calm ?? SCRIPTS[name] ?? [...TRIAL, ...COMMON]) {
    const minutes = /^wait (\d+)$/.exec(line);
    if (!minutes) { answer(type(line)); continue; }
    // A wait is cut short by every report that stops the clock: wait again until the time is served.
    const until = session.clock.world.t + Number(minutes[1]) * 60;
    for (let tries = 0; tries < MAX_WAITS; tries++) {
      const left = Math.round((until - session.clock.world.t) / 60);
      if (left < 1) break;
      const before = session.clock.world.t;
      answer(type(`wait ${left}`));
      if (session.clock.world.t === before) break; // the game has ended, or is waiting on the captain
    }
  }
  return { name, t: session.clock.world.t, hash: hash.digest("hex"), lines };
}

/** What differs between a baseline and the runs now, one line of text for each scenario; none when they agree. */
export function compareGolden(before: GoldenRun[], after: GoldenRun[]): string[] {
  const out: string[] = [];
  const was = new Map(before.map((r) => [r.name, r]));
  for (const now of after) {
    const old = was.get(now.name);
    was.delete(now.name);
    if (!old) { out.push(`${now.name}: not in the baseline (a new scenario, or one not saved).`); continue; }
    if (old.hash === now.hash) continue;
    const n = Math.max(old.lines.length, now.lines.length);
    let i = 0;
    while (i < n && old.lines[i] === now.lines[i]) i++;
    const clock = old.t === now.t ? `ends at ${now.t} s as before` : `ended at ${old.t} s, now ${now.t} s`;
    out.push(i === n
      ? `${now.name}: CHANGED (${clock}). The printed lines agree; only the frames differ.`
      : `${now.name}: CHANGED (${clock}). First difference at line ${i + 1}:\n    was: ${old.lines[i] ?? "(nothing more)"}\n    now: ${now.lines[i] ?? "(nothing more)"}`);
  }
  for (const name of was.keys()) out.push(`${name}: in the baseline but no longer played.`);
  return out;
}

const BASELINE = join(import.meta.dirname, "..", ".golden", "baseline.json");

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const verbose = args.includes("-v"), named = !args.includes("--no-names");
  const words = args.filter((a) => a !== "-v" && a !== "--no-names");
  const mode = words[0] === "save" || words[0] === "check" ? words.shift() : "print";
  const names = words.length ? words : [...Object.keys(SCENARIOS), ...Object.keys(PLAYED)];
  const runs = names.map((name) => {
    const r = goldenRun(name, 1, { names: named });
    console.log(`${r.name} t=${r.t} ${r.hash}`);
    if (verbose) console.log(r.lines.join("\n"));
    return r;
  });
  if (mode === "save") {
    mkdirSync(dirname(BASELINE), { recursive: true });
    writeFileSync(BASELINE, JSON.stringify(runs));
    console.log(`Baseline saved: ${runs.length} scenarios.`);
  } else if (mode === "check") {
    if (!existsSync(BASELINE)) {
      console.error("No baseline. Run `./scripts/test.sh golden save` before the change.");
      process.exit(2);
    }
    const saved = (JSON.parse(readFileSync(BASELINE, "utf8")) as GoldenRun[]).filter((r) => names.includes(r.name) || !words.length);
    const differences = compareGolden(saved, runs);
    if (differences.length) {
      console.error(differences.join("\n"));
      process.exit(1);
    }
    console.log(`Golden check: ${runs.length} scenarios unchanged.`);
  }
}
