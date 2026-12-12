/**
 * The engine under the V8 profiler: which functions the time goes to, as text a session can read.
 *
 *   ./scripts/test.sh profile                    every case, one after the other
 *   ./scripts/test.sh profile first-command      only the cases named
 *   ./scripts/test.sh profile course --top 40 --interval 200 --save /tmp/x.cpuprofile
 *   ./scripts/test.sh profile course --no-inline
 *   ./scripts/test.sh profile first-command --callers structuredClone
 *   ./scripts/test.sh profile --time 5          no profiler: each case's median time of five runs
 *
 * Each case is run once to warm the engine (the polar measured, the code compiled), then again
 * with the profiler sampling the stack every `--interval` microseconds (100). Three lists come out:
 *
 *   - by own time: the time spent in a function's own body, not in what it calls. The places to
 *     make quicker are near the top of this list.
 *   - by total time: the time a function was on the stack, with all it calls (a recursive call is
 *     counted once). The parts of the engine worth looking into are near the top of this one.
 *   - what they call: for the heaviest by total time, each callee's share of it.
 *
 * V8 inlines small functions into their callers, and their time is then counted as the caller's own:
 * a large own share in a function that does little itself (`stepWorld`, `stepShip`) is mostly that.
 * `--no-inline` turns inlining off, so each function's own time is its own, at the price of a
 * slower engine whose shares are not quite those of the game.
 *
 * Shares are of the whole profile, which includes the profiler's own "(program)" and the garbage
 * collector. `--save` writes the raw profile, which Chrome's DevTools open (Performance, load).
 * Like the bench (scripts/bench.ts), it measures this machine as it is: other sessions' suites
 * slow everything, but shares move much less than times. docs/design/handoff.md, T16, has the
 * readings before and after the engine was made quicker.
 */
import { writeFileSync } from "node:fs";
import { Session as Inspector } from "node:inspector/promises";
import { findSourceMap } from "node:module";
import { performance } from "node:perf_hooks";
import { setFlagsFromString } from "node:v8";
import { fileURLToPath } from "node:url";
import { startLevel } from "../src/cli/game.ts";
import { SCENARIOS } from "../src/cli/scenarios.ts";
import { createSession, execute, type Session } from "../src/cli/session.ts";
import { computePar } from "../src/exercise/par.ts";
import { createTrial } from "../src/exercise/trials.ts";
import type { World } from "../src/orders/world.ts";
import { APOLLO } from "../src/ship/classes/apollo.ts";
import { measureLadder } from "../src/trials/spill.ts";
import { BENCHES, runBench } from "./bench.ts";

/** A case: work to profile. `prepare` is not profiled; the function it returns is. */
export interface ProfileCase { describe: string; prepare: () => () => void }

const say = (s: Session, line: string): string[] => execute(s, line);
/** Give an order a minute at a time until `done`, or `limit` minutes of the game. */
const until = (s: Session, done: (w: World) => boolean, limit: number): void => {
  const end = s.clock.world.t + limit * 60;
  while (!done(s.clock.world) && s.clock.world.t < end) say(s, "wait 1");
};

/**
 * The first command's demo script to the Furet beaten (test/cli/first-command-real.test.ts): the
 * convoy and its escorts, the most ships in one world, with the ruse, a prize taken by boat and the
 * fight with the escorts.
 */
function firstCommand(damage: "umpires" | "real"): () => () => void {
  return () => {
    const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null });
    if ("error" in r) throw new Error(r.error);
    const s = r.session;
    s.clock.world.damage = damage;
    const state = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!.state;
    const beaten = (w: World, id: string) => !!w.ships.find((v) => v.id === id)?.rulings?.beaten;
    const range = (w: World, id: string) => {
      const a = w.ships[0]!.ship, b = w.ships.find((v) => v.id === id)!.ship;
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    return () => {
      for (const line of ["hoist French colours", "beat to quarters", "close the Marie-Jeanne", "next 20", "run out the guns",
        "keep station on the Marie-Jeanne's larboard beam, half a cable off"]) say(s, line);
      until(s, (w) => state(w, "marie-jeanne") === "struck", 60);
      say(s, "yes");
      say(s, "send the cutter to take possession of the Marie-Jeanne");
      until(s, (w) => state(w, "marie-jeanne") === "taken", 30);
      say(s, "close the Vigilante");
      until(s, (w) => range(w, "vigilante") < 600, 90);
      for (const line of ["run out the starboard guns", "run out the larboard guns", "fire at the Vigilante as they bear",
        "keep station on the Vigilante's larboard beam, half a cable off"]) say(s, line);
      until(s, (w) => beaten(w, "vigilante"), 150);
      say(s, "fire at the Furet as they bear");
      say(s, "keep station on the Furet's larboard beam, half a cable off");
      until(s, (w) => beaten(w, "furet"), 150);
    };
  };
}

/** The sham fight's demo script (test/cli/sham-fight-demo.test.ts): two frigates at quarters, the guns and the umpires. */
function shamFight(): () => void {
  const s = createSession(SCENARIOS["sham-fight"]!.create(1), { autoPause: "off" });
  const ex = s.clock.world.exercise!;
  if (ex.kind !== "engage") throw new Error("a sham fight");
  return () => {
    say(s, "beat to quarters");
    for (let i = 0; i < 20 && !ex.progress.started; i++) say(s, "next 1");
    say(s, "keep station on her beam, two cables off");
    say(s, "wait 6");
    say(s, "run out your guns");
    say(s, "fire as they bear");
    for (let i = 0; i < 200 && !(ex.result !== null || ex.progress.finished); i++) {
      if (say(s, "wait 1").some((l) => /Shall we alter course/.test(l))) say(s, "yes");
    }
  };
}

/** A bench case stepped for its whole time. */
const bench = (name: string): ProfileCase => ({ describe: BENCHES[name]!.describe, prepare: () => () => { runBench(name); } });

export const CASES: Record<string, ProfileCase> = {
  watched: bench("watched"),
  course: bench("course"),
  narrows: bench("narrows"),
  par: { describe: "par for windward and leeward: the master's own run, made when a trial is laid", prepare: () => {
    const w = createTrial("windward-leeward", 1, { par: false });
    return () => { computePar(w); };
  } },
  "first-command": { describe: "the first command's demo script to the Furet beaten, the umpires' damage", prepare: firstCommand("umpires") },
  "first-command-real": { describe: "the same in real damage", prepare: firstCommand("real") },
  "sham-fight": { describe: "the sham fight's demo script, to the Circe struck", prepare: shamFight },
  ladder: { describe: "a sail-table ladder: the Apollo's plain sail spilled every way, beam reach, 12 kn of wind", prepare: () =>
    () => { measureLadder(APOLLO, "plain sail", 12, { twa: 90, fullKn: 9 }); } },
};

// --- the profile, read ---

interface CallFrame { functionName: string; url: string; lineNumber: number; columnNumber: number }
interface ProfileNode { id: number; callFrame: CallFrame; hitCount?: number; children?: number[] }
export interface CpuProfile { nodes: ProfileNode[]; startTime: number; endTime: number; samples?: number[]; timeDeltas?: number[] }

/** One function's line in a report: its own samples, its samples on the stack, and its callees'. */
export interface FunctionCost { key: string; self: number; total: number; callees: Map<string, number>; callers: Map<string, number> }

const ROOT = fileURLToPath(new URL("..", import.meta.url));

/** Where a function is, as `name file:line`, the line of the TypeScript source where the source map says. */
function frameKey(f: CallFrame): string {
  const name = f.functionName || "(anonymous)";
  // V8's own built-in code (a Math function, a property lookup): its label is often a stray name.
  if (!f.url) return /^\(.*\)$/.test(name) ? name : `(native: ${name})`;
  let file = f.url, line = f.lineNumber + 1;
  try {
    const map = f.url.startsWith("file:") ? findSourceMap(fileURLToPath(f.url)) : undefined;
    const entry = map?.findEntry(f.lineNumber, f.columnNumber);
    if (entry && "originalSource" in entry && entry.originalSource) { file = entry.originalSource; line = entry.originalLine + 1; }
  } catch { /* no map: the generated line */ }
  if (file.startsWith("file:")) file = fileURLToPath(file);
  if (file.startsWith(ROOT)) file = file.slice(ROOT.length);
  file = file.replace(/^.*node_modules\//, "node_modules/");
  return `${name} ${file}:${line}`;
}

/** Each function's own and total samples, and what its callees cost under it. Pure: tested in test/scripts. */
export function costs(profile: CpuProfile, key: (f: CallFrame) => string = frameKey): { all: number; fns: Map<string, FunctionCost> } {
  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const keyOf = new Map(profile.nodes.map((n) => [n.id, key(n.callFrame)]));
  const fns = new Map<string, FunctionCost>();
  const fn = (k: string) => { let c = fns.get(k); if (!c) fns.set(k, c = { key: k, self: 0, total: 0, callees: new Map(), callers: new Map() }); return c; };
  // Samples under each node, itself included.
  const under = new Map<number, number>();
  const sum = (id: number): number => {
    const n = byId.get(id)!;
    let s = n.hitCount ?? 0;
    for (const c of n.children ?? []) s += sum(c);
    under.set(id, s);
    return s;
  };
  const root = profile.nodes[0]!;
  const all = sum(root.id);
  // Down the tree with the functions on the stack: a function's total counts a node's own hits once however deep it recurses.
  const walk = (id: number, onStack: Map<string, number>): void => {
    const n = byId.get(id)!, k = keyOf.get(id)!, hits = n.hitCount ?? 0;
    fn(k).self += hits;
    onStack.set(k, (onStack.get(k) ?? 0) + 1);
    for (const s of onStack.keys()) fn(s).total += hits;
    for (const c of n.children ?? []) {
      const ck = keyOf.get(c)!;
      if (ck !== k && !onStack.has(ck)) {
        fn(k).callees.set(ck, (fn(k).callees.get(ck) ?? 0) + under.get(c)!);
        fn(ck).callers.set(k, (fn(ck).callers.get(k) ?? 0) + under.get(c)!);
      }
      walk(c, onStack);
    }
    const left = onStack.get(k)! - 1;
    if (left) onStack.set(k, left); else onStack.delete(k);
  };
  walk(root.id, new Map());
  return { all, fns };
}

/** The report's lines: own time, total time, and what the heaviest call. */
export function report(profile: CpuProfile, top = 25, calleesOf = 12, key?: (f: CallFrame) => string): string[] {
  const { all, fns } = costs(profile, key);
  const ms = (profile.endTime - profile.startTime) / 1000;
  const pct = (n: number) => `${((100 * n) / Math.max(1, all)).toFixed(1).padStart(5)}%`;
  const list = [...fns.values()];
  const lines = [`${all} samples over ${ms.toFixed(0)} ms`, "", "by own time:"];
  for (const c of list.sort((a, b) => b.self - a.self).slice(0, top)) lines.push(`  ${pct(c.self)}  ${c.key}`);
  lines.push("", "by total time (with what it calls):");
  // The profiler's own frames and this script's wrappers are on every stack: not worth a line.
  const skip = /^\((root|program|garbage collector|idle)\)| scripts\/profile\.ts:/;
  const heavy = list.filter((c) => !skip.test(c.key)).sort((a, b) => b.total - a.total);
  for (const c of heavy.slice(0, top)) lines.push(`  ${pct(c.total)}  ${pct(c.self)} own  ${c.key}`);
  lines.push("", "what they call (the heaviest by total time, each callee's share of the whole):");
  // A function that only passes the time down to one callee is left out: its callee says the same.
  const passes = (c: FunctionCost) => c.self * 50 < c.total && [...c.callees.values()].some((n) => n * 50 >= c.total * 49);
  for (const c of heavy.filter((x) => !passes(x)).slice(0, calleesOf)) {
    lines.push(`  ${pct(c.total)}  ${c.key}`);
    for (const [k, n] of [...c.callees].sort((a, b) => b[1] - a[1]).slice(0, 8)) {
      if (n * 200 < all) break; // under half a percent
      lines.push(`      ${pct(n)}  ${k}`);
    }
  }
  return lines;
}

/** Who calls the functions whose line contains `name`, with the share of the whole each call brought. */
export function callersReport(profile: CpuProfile, name: string, key?: (f: CallFrame) => string): string[] {
  const { all, fns } = costs(profile, key);
  const pct = (n: number) => `${((100 * n) / Math.max(1, all)).toFixed(1).padStart(5)}%`;
  const lines = [`who calls "${name}":`];
  for (const c of [...fns.values()].filter((x) => x.key.includes(name)).sort((a, b) => b.total - a.total)) {
    lines.push(`  ${pct(c.total)}  ${c.key}`);
    for (const [k, n] of [...c.callers].sort((a, b) => b[1] - a[1]).slice(0, 8)) lines.push(`      ${pct(n)}  ${k}`);
  }
  return lines;
}

/** Run `work` under the profiler. */
export async function profile(work: () => void, intervalUs = 100): Promise<{ profile: CpuProfile; ms: number }> {
  const inspector = new Inspector();
  inspector.connect();
  await inspector.post("Profiler.enable");
  await inspector.post("Profiler.setSamplingInterval", { interval: intervalUs });
  await inspector.post("Profiler.start");
  const t0 = performance.now();
  work();
  const ms = performance.now() - t0;
  const { profile } = await inspector.post("Profiler.stop") as { profile: CpuProfile };
  inspector.disconnect();
  return { profile, ms };
}

function option(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  if (i < 0) return undefined;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const top = Number(option(args, "--top") ?? 25);
  const interval = Number(option(args, "--interval") ?? 100);
  const save = option(args, "--save");
  const callersOf = option(args, "--callers");
  const times = Number(option(args, "--time") ?? 0);
  const noInline = args.indexOf("--no-inline");
  if (noInline >= 0) { args.splice(noInline, 1); setFlagsFromString("--no-turbo-inlining"); setFlagsFromString("--no-maglev-inlining"); }
  const names = args.length ? args : Object.keys(CASES);
  for (const n of names) if (!CASES[n]) throw new Error(`no case "${n}" (there are: ${Object.keys(CASES).join(", ")})`);
  if (times > 0) {
    // No profiler: each case run `times` times after a warming run, and the median and spread of its time.
    for (const name of names) {
      const c = CASES[name]!;
      c.prepare()();
      const ms: number[] = [];
      for (let i = 0; i < times; i++) { const run = c.prepare(), t0 = performance.now(); run(); ms.push(performance.now() - t0); }
      ms.sort((a, b) => a - b);
      console.log(`${name.padEnd(20)} median ${ms[Math.floor(ms.length / 2)]!.toFixed(0).padStart(6)} ms  (${ms.map((x) => x.toFixed(0)).join(", ")})`);
    }
    process.exit(0);
  }
  for (const name of names) {
    const c = CASES[name]!;
    c.prepare()(); // warm: the polar measured, the code compiled
    const run = c.prepare();
    const { profile: p, ms } = await profile(run, interval);
    console.log(`=== ${name}: ${c.describe} (${ms.toFixed(0)} ms)`);
    for (const line of callersOf ? callersReport(p, callersOf) : report(p, top)) console.log(line);
    console.log("");
    if (save) writeFileSync(names.length > 1 ? save.replace(/(\.cpuprofile)?$/, `.${name}.cpuprofile`) : save, JSON.stringify(p));
  }
}
