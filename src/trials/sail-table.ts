/**
 * The master's knowledge of his ship, worked out ahead of time: for each Beaufort force and point
 * of sail, the speed and the busiest spar's stress under every sail plan, at the top of the force.
 * The master's judgement of sail (orders/judgement.ts) reads it instead of running a dozen steady
 * trials whenever the wind or course changes, which took most of a second each time.
 *
 * With it, for every plan she can carry in each force on each point of sail, a ladder of spilled
 * sails (trials/spill.ts; docs/design/the-con.md, K2): the sets of sails shivering or aback by
 * which the master holds a speed under that plan, each with the speed it gives and the helm it
 * costs. The speed keeper reads them through the world (orders/judgement.ts).
 *
 * Every class that sails has her tables before she is put into service (the user, 2026-12-07).
 * Regenerate after any change to a ship class or the sailing model:
 *   npx tsx src/trials/sail-table.ts [class id...]        (every class in ship/classes/index.ts, or those named)
 *   npx tsx src/trials/sail-table.ts --light <class id...> (only force 1 and 2's cells, the ladders kept)
 *   npx tsx src/trials/sail-table.ts --out <folder> [class id...] (written there and not into the game: to compare)
 * The ladders are about twenty minutes of one processor's work for the frigate, and nearly all of a
 * table's time; the table of plans and the ladders are both shared among as many worker processes
 * as the gate has room for (scripts/gate.sh; SAIL_TABLE_JOBS sets the most): three and a half
 * minutes for the frigate on seven workers, four seconds for the cutter. A table whose class fingerprint no longer matches is ignored (the judgement measures live, and the keeper falls back on his fixed
 * ladder), and test/trials/sail-table.test.ts compares sample cells with live trials, so a stale
 * table fails a test.
 */
import { fork } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { POINT } from "../core/angles.ts";
import { grantedWorkers, throughGate } from "../core/gate.ts";
import type { SpillState } from "../crew/speed-keeper.ts";
import { SHIP_CLASSES } from "../ship/classes/index.ts";
import type { ShipClass } from "../ship/types.ts";
import { BEAUFORT } from "../weather/beaufort.ts";
import { measureSettled, measureSteady } from "./sea-trials.ts";
import { SAIL_TABLES } from "./sail-tables/index.ts";
import { decodeLadder, encodeLadder, measureStates, pickLadder, spillCombos, type LadderCell, type Spilled } from "./spill.ts";

export interface SailTable {
  cls: string;
  fingerprint: string;
  presets: string[];
  forces: number[];
  /** True wind angles (deg), each a whole number of half points. */
  twas: number[];
  /** cells[force index][twa index][preset index] = [speed kn, max stress]. */
  cells: [number, number][][][];
  /**
   * ladders[force index][twa index][preset index]: the plan's ladder of spilled sails at the top of
   * the force, as `encodeLadder` writes it; "" for a plan she cannot carry there (a spar past its
   * rating) or with no sail to spill.
   */
  ladders: string[][][];
}

/** Seconds of steady sailing per plan measured: enough for her speed to settle. */
export const TRIAL_SECONDS = 300;
/**
 * In force 1 and 2 she settles so slowly that five minutes from six knots read a knot or more high (21's audit, handoff
 * "Audit of the found-and-not-mended list", item 5a; T136): two hours from half a knot, which agree with four hours
 * from either end to within 0.03 kn (topsails abeam in force 1: 2.68 kn in five minutes, 1.43 settled).
 */
export const LIGHT_SECONDS = 7200;
/** The trial for a plan at this wind: a long one from little way in light airs, else five minutes from six knots. */
export function trialFor(windKn: number): { seconds: number; initialKn?: number } {
  return windKn <= BEAUFORT[2]!.maxKn + 1e-9 ? { seconds: LIGHT_SECONDS, initialKn: 0.5 } : { seconds: TRIAL_SECONDS };
}
export const TABLE_FORCES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
/** From four points off the wind to dead before it, by half points. */
export const TABLE_TWAS = Array.from({ length: 25 }, (_, i) => (8 + i) * (POINT / 2));

/**
 * The version of the engine the tables are made with (T172 item 3, T173 part 3). A table is a recording of how the
 * step sails each class, and the class's own figures are only half of what it depends on: a change to the step itself
 * (T50's rudder drag, T136's light-air trials) left every table reading current while it was not. So: **a landing that
 * changes how a ship sails bumps this number by hand, regenerates every class's table in the same landing, and names
 * the bump in its handoff entry.** The bump and the tables travel together, because a stale table fails
 * test/trials/sail-table.test.ts and is no longer read by the game. A hash of the engine's source would do this of
 * itself, but too eagerly: every refactor would make all the tables stale.
 */
export const ENGINE_VERSION = 1;

/**
 * A short hash of the engine's version and of everything in the class that bears on her sailing: hull, rig, sails, presets.
 * The sail ladder (the steps of "shorten sail"), the boats she carries, her guns and chase guns, her anchors and
 * cables, her sweeps and her captain's cabin are left out: they change no speed or strain. So is a mast's share of its strength from ahead (`fromAhead`): the
 * table's strains are of plans with every sail drawing, and its ladders hold speeds and helm.
 */
export function classFingerprint(cls: ShipClass, engine: number = ENGINE_VERSION): string {
  const { sailLadder: _, boats: __, armament: ___, cabin: ____, chasers: _____, spillLadder: ______, answers: _______, lanes: ________, locker: _________, groundTackle: __________, sweeps: ___________, ...sailing } = cls;
  const s = JSON.stringify({ engine, ...sailing, sections: cls.sections.map(({ fromAhead: _ahead, ...sec }) => sec) });
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/** One plan's steady speed and stress at the top of a force, on a point of sail. */
export function measurePlan(cls: ShipClass, preset: string, twa: number, windKn: number): [number, number] {
  const r = measureSteady(cls, { preset, twa, windKn, ...trialFor(windKn) });
  return [r.speedKn, r.maxStress];
}

/**
 * The same for a cell of a table being made (T173 part 3). In forces 1 and 2 it is the quick trial, `measureSettled`,
 * which reaches her steady speed by fast-forward in a twentieth of the steps; if she will not come still that way,
 * and from force 3 up, it is `measurePlan`. The game itself never calls this: where it has no table it measures by
 * `measurePlan`, as before.
 */
export function quickPlan(cls: ShipClass, preset: string, twa: number, windKn: number, o: { mostSteps?: number } = {}): [number, number] {
  const trial = trialFor(windKn);
  if (trial.initialKn === undefined) return measurePlan(cls, preset, twa, windKn);
  const quick = measureSettled(cls, { preset, twa, windKn, initialKn: trial.initialKn, ...o });
  return quick ? [quick.speedKn, quick.maxStress] : measurePlan(cls, preset, twa, windKn);
}

/** The table's entry for this plan, force and point of sail, if there is a table and it is current. */
export function tabledPlan(cls: ShipClass, preset: string, force: number, twa: number): [number, number] | null {
  const t = SAIL_TABLES[cls.id];
  if (!t || t.fingerprint !== currentFingerprint(cls)) return null;
  const f = t.forces.indexOf(force), a = t.twas.findIndex((x) => Math.abs(x - twa) < 1e-6), p = t.presets.indexOf(preset);
  if (f < 0 || a < 0 || p < 0) return null;
  return t.cells[f]![a]![p]!;
}

/**
 * The plan's ladder of spilled sails at the top of this force on this point of sail, fastest first
 * (every sail drawing), if there is a current table with one. Null otherwise.
 */
export function tabledLadder(cls: ShipClass, preset: string, force: number, twa: number): SpillState[] | null {
  const t = SAIL_TABLES[cls.id];
  if (!t || t.fingerprint !== currentFingerprint(cls)) return null;
  const f = t.forces.indexOf(force), a = t.twas.findIndex((x) => Math.abs(x - twa) < 1e-6), p = t.presets.indexOf(preset);
  const text = f < 0 || a < 0 || p < 0 ? undefined : t.ladders[f]?.[a]?.[p];
  if (!text) return null;
  let read = decoded.get(t);
  if (!read) decoded.set(t, (read = new Map()));
  let ladder = read.get(text);
  if (!ladder) read.set(text, (ladder = decodeLadder(text)));
  return ladder;
}
/** Ladders read from a table's text, kept by the table (the object) and the text. */
const decoded = new WeakMap<SailTable, Map<string, SpillState[]>>();

/** Whether a cell of the table of plans gets a ladder: she can carry the plan there, and it sets a sail to spill. */
export const wantsLadder = (cls: ShipClass, preset: string, stress: number): boolean => stress <= 1 && spillCombos(cls, preset).length > 1;

const fingerprints = new WeakMap<ShipClass, string>();
function currentFingerprint(cls: ShipClass): string {
  let f = fingerprints.get(cls);
  if (f === undefined) {
    f = classFingerprint(cls);
    fingerprints.set(cls, f);
  }
  return f;
}

const r3 = (x: number) => Math.round(x * 1000) / 1000;
/** A piece of the table of plans to measure: every plan in one force on one point of sail, and where it goes. */
export interface CellTask { f: number; a: number; force: number; twa: number }

/** The table of plans as tasks, one for each force and point of sail. */
export function cellTasks(cls: ShipClass, forces: readonly number[] = TABLE_FORCES, twas: readonly number[] = TABLE_TWAS): CellTask[] {
  void cls;
  return forces.flatMap((force, f) => twas.map((twa, a) => ({ f, a, force, twa })));
}

/** One task's cells: every plan's speed and strain, as the table keeps them. */
export function measureCellTask(cls: ShipClass, k: CellTask): [number, number][] {
  return Object.keys(cls.presets).map((p) => quickPlan(cls, p, k.twa, BEAUFORT[k.force]!.maxKn).map(r3) as [number, number]);
}

/** One force's cells: every plan on every point of sail. */
function forceCells(cls: ShipClass, force: number): [number, number][][] {
  return TABLE_TWAS.map((twa) => measureCellTask(cls, { f: 0, a: 0, force, twa }));
}

/** A table of plans with no cell measured yet, for all the forces and points of sail or those named. */
function emptyTable(cls: ShipClass, only: { forces?: number[]; twas?: number[] } = {}): SailTable {
  const forces = only.forces ?? TABLE_FORCES, twas = only.twas ?? TABLE_TWAS;
  return { cls: cls.id, fingerprint: classFingerprint(cls), presets: Object.keys(cls.presets), forces, twas, cells: forces.map(() => twas.map(() => [])), ladders: [] };
}

/** The table of plans, measured here in this process (a test, or a few cells: `only`). */
export function generateSailTable(cls: ShipClass, log: (s: string) => void = () => {}, only: { forces?: number[]; twas?: number[] } = {}): SailTable {
  const t = emptyTable(cls, only);
  let force = 0;
  for (const k of cellTasks(cls, t.forces, t.twas)) {
    if (k.force !== force) log(`force ${(force = k.force)}`);
    t.cells[k.f]![k.a] = measureCellTask(cls, k);
  }
  return t;
}

/** The same, the cells shared among `jobs` processes. */
async function generateSailTableShared(cls: ShipClass, jobs: number, log: (s: string) => void): Promise<SailTable> {
  const t = emptyTable(cls), tasks = cellTasks(cls);
  let done = 0;
  await shareAmong(cls, "cell", tasks, jobs, (i, cells) => {
    t.cells[tasks[i]!.f]![tasks[i]!.a] = cells as [number, number][];
    if (++done % 50 === 0 || done === tasks.length) log(`${cls.id}: ${done} of ${tasks.length} rows of the table of plans`);
  });
  return t;
}

/**
 * A current table with its light airs' cells measured again (`trialFor`) and everything else kept, the ladders
 * included: their tops were honest there (T136, part 1). For a class whose hull, rig or plans have changed, regenerate
 * the whole table instead.
 */
export function lightCellsAgain(cls: ShipClass, t: SailTable, log: (s: string) => void = () => {}): SailTable {
  if (t.fingerprint !== classFingerprint(cls)) throw new Error(`${cls.id}'s table is stale: regenerate it whole`);
  const cells = t.cells.map((byTwa, f) => {
    const force = t.forces[f]!;
    if (BEAUFORT[force]!.maxKn > BEAUFORT[2]!.maxKn) return byTwa;
    log(`force ${force}`);
    return forceCells(cls, force);
  });
  return { ...t, cells };
}

/** One cell's ladder to measure: where it goes in the table, and the trial. */
export interface LadderTask { f: number; a: number; p: number; preset: string; twa: number; windKn: number; fullKn: number }

/** The ladders a table of plans wants, one task a cell. */
export function ladderTasks(cls: ShipClass, t: SailTable): LadderTask[] {
  const tasks: LadderTask[] = [];
  t.forces.forEach((force, f) => t.twas.forEach((twa, a) => t.presets.forEach((preset, p) => {
    const [fullKn, stress] = t.cells[f]![a]![p]!;
    if (wantsLadder(cls, preset, stress)) tasks.push({ f, a, p, preset, twa, windKn: BEAUFORT[force]!.maxKn, fullKn });
  })));
  return tasks;
}

/** One cell's states, every way of spilling the plan's sails: the ladder is picked from them. */
export const measureLadderTask = (cls: ShipClass, k: LadderTask): Spilled[] => measureStates(cls, k.preset, k.windKn, { twa: k.twa, fullKn: k.fullKn });

/**
 * The points of sail beside a cell of the table whose states its ladder is checked against: the
 * next half point closer to the wind and the next freer, where the table has them and she can
 * carry the plan there.
 */
export function besideCells(cls: ShipClass, t: SailTable, f: number, a: number, p: number): LadderCell[] {
  return [a - 1, a + 1].filter((b) => b >= 0 && b < t.twas.length && wantsLadder(cls, t.presets[p]!, t.cells[f]![b]![p]![1]))
    .map((b) => ({ twa: t.twas[b]!, fullKn: t.cells[f]![b]![p]![0] }));
}

/** Every cell's states measured: the ladders picked, each against the cells beside it, and written as text. */
function pickLadders(cls: ShipClass, t: SailTable, states: Map<string, Spilled[]>): string[][][] {
  const ladders = t.forces.map(() => t.twas.map(() => t.presets.map(() => "")));
  for (const k of ladderTasks(cls, t)) {
    const beside = [k.a - 1, k.a + 1].map((b) => states.get(`${k.f},${b},${k.p}`)).filter((x) => x !== undefined);
    ladders[k.f]![k.a]![k.p] = encodeLadder(pickLadder(states.get(`${k.f},${k.a},${k.p}`)!, beside));
  }
  return ladders;
}

/** The table's ladders, measured here in this process (a small class, or a test). */
export function generateLadders(cls: ShipClass, t: SailTable): string[][][] {
  const states = new Map<string, Spilled[]>();
  for (const k of ladderTasks(cls, t)) states.set(`${k.f},${k.a},${k.p}`, measureLadderTask(cls, k));
  return pickLadders(cls, t, states);
}

/** The same, the cells shared among `jobs` processes. */
async function generateLaddersShared(cls: ShipClass, t: SailTable, jobs: number, log: (s: string) => void): Promise<string[][][]> {
  const states = new Map<string, Spilled[]>();
  const tasks = ladderTasks(cls, t);
  let done = 0;
  await shareAmong(cls, "ladder", tasks, jobs, (i, result) => {
    const k = tasks[i]!;
    states.set(`${k.f},${k.a},${k.p}`, result as Spilled[]);
    if (++done % 100 === 0 || done === tasks.length) log(`${cls.id}: ${done} of ${tasks.length} ladders`);
  });
  return pickLadders(cls, t, states);
}

/**
 * A worker's heap, capped as a test worker's is (vitest.config.ts; T173 part 2): a worker measuring trials holds
 * little live data, and uncapped it keeps garbage resident that V8 has not troubled to collect.
 */
const WORKER_HEAP = ["--max-old-space-size=384", "--max-semi-space-size=16"];
/** What the gate is asked for each worker, in megabytes: the largest measured was 172 MB (the Apollo, seven workers). */
const WORKER_MB = 200;

/**
 * A table's tasks shared among `jobs` worker processes, each this file run again with `--worker`. A worker is given
 * one task at a time and the next when it answers, so that none is left idle while another still has a long list
 * (the tasks differ a hundredfold in what they cost). `done` is called with each task's index and result, in whatever
 * order they come back; every trial starts from its own fixed seed, so the order changes nothing. `execArgv` is how
 * node is told to run TypeScript: the parent's own way by default (tsx), named by a test that runs under vitest.
 * `silent` keeps what the workers print to themselves (a test of a worker that fails).
 */
export async function shareAmong(cls: ShipClass, kind: "cell" | "ladder", tasks: readonly (CellTask | LadderTask)[], jobs: number, done: (i: number, result: unknown) => void, opts: { execArgv?: string[]; silent?: boolean } = {}): Promise<void> {
  let next = 0;
  const children = Array.from({ length: Math.max(1, Math.min(jobs, tasks.length)) }, () => fork(fileURLToPath(import.meta.url), ["--worker"], { execArgv: [...(opts.execArgv ?? process.execArgv), ...WORKER_HEAP], silent: opts.silent ?? false }));
  try {
    await Promise.all(children.map((child) => new Promise<void>((resolve, reject) => {
      const give = () => {
        if (next >= tasks.length) { child.disconnect(); return; }
        const i = next++;
        child.send({ cls: cls.id, kind, i, task: tasks[i] });
      };
      child.on("message", (m: { i: number; result: unknown }) => { done(m.i, m.result); give(); });
      child.on("error", reject);
      child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`a sail table worker ended with code ${code}`))));
      give();
    })));
  } finally {
    // One worker failed: the others are not left working for a table that will not be written.
    for (const child of children) if (child.exitCode === null) child.kill();
  }
}

/** Write a table: into the game, or into `folder` to be compared and not used (`--out`). */
function writeTable(t: SailTable, folder?: string): string {
  if (folder) mkdirSync(folder, { recursive: true });
  const file = folder ? pathToFileURL(resolve(folder, `${t.cls}.ts`)) : new URL(`./sail-tables/${t.cls}.ts`, import.meta.url);
  writeFileSync(file, [
    "// Generated by `npx tsx src/trials/sail-table.ts`: do not edit. See src/trials/sail-table.ts.",
    folder ? `import type { SailTable } from ${JSON.stringify(fileURLToPath(import.meta.url))};` : 'import type { SailTable } from "../sail-table.ts";',
    "",
    `export const TABLE: SailTable = ${JSON.stringify({ ...t, cells: [], ladders: [] })};`,
    `TABLE.cells = ${JSON.stringify(t.cells)};`,
    `TABLE.ladders = ${JSON.stringify(t.ladders)};`,
    "",
  ].join("\n"));
  return file.pathname;
}

/** The list of tables, one import a class, so that a class newly given a table is found. */
function writeIndex(ids: string[]): void {
  const name = (id: string) => `${id.toUpperCase().replace(/[^A-Z0-9]/g, "_")}_TABLE`;
  writeFileSync(new URL("./sail-tables/index.ts", import.meta.url), [
    "/** The generated sail tables, by class id (src/trials/sail-table.ts writes this file: do not edit). */",
    'import type { SailTable } from "../sail-table.ts";',
    ...ids.map((id) => `import { TABLE as ${name(id)} } from "./${id}.ts";`),
    "",
    `export const SAIL_TABLES: Record<string, SailTable> = { ${ids.map((id) => `[${name(id)}.cls]: ${name(id)}`).join(", ")} };`,
    "",
  ].join("\n"));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (process.argv[2] === "--worker") {
    // A worker: measure each task it is sent and answer it; it ends when the parent has no more (the channel closes).
    process.on("message", (m: { cls: string; kind: "cell" | "ladder"; i: number; task: CellTask | LadderTask }) => {
      const cls = SHIP_CLASSES.find((c) => c.id === m.cls)!;
      process.send!({ i: m.i, result: m.kind === "cell" ? measureCellTask(cls, m.task as CellTask) : measureLadderTask(cls, m.task as LadderTask) });
    });
  } else {
    const args = process.argv.slice(2);
    const light = args.includes("--light");
    if (light) args.splice(args.indexOf("--light"), 1);
    const out = args.includes("--out") ? args.splice(args.indexOf("--out"), 2)[1] : undefined;
    const named = args;
    const classes = SHIP_CLASSES.filter((c) => !named.length || named.includes(c.id));
    if (!classes.length) throw new Error(`no such class: ${named.join(", ")} (there are ${SHIP_CLASSES.map((c) => c.id).join(", ")})`);
    // Through the gate (scripts/gate.sh, T173 part 1): this process only waits while its workers measure the table
    // of plans and then the ladders. It takes as many workers as the machine has room for just now, up to
    // SAIL_TABLE_JOBS or all the processors but one, and as background work, which leaves room for the suite.
    const most = Math.max(1, Number(process.env.SAIL_TABLE_JOBS) || availableParallelism() - 1);
    const label = `sail tables (${classes.map((c) => c.id).join(", ")}${light ? ", the light airs" : ""})`;
    await throughGate(light ? { mb: 500, label } : { mb: 400, cores: 0, workers: [1, most], mbEach: WORKER_MB, background: true, label });
    const jobs = light ? 1 : grantedWorkers(most);
    for (const cls of classes) {
      const began = Date.now();
      if (light) {
        // Only the light airs' cells (T136, part 1): `npx tsx src/trials/sail-table.ts --light <class id...>`.
        const t = lightCellsAgain(cls, SAIL_TABLES[cls.id]!, (s) => console.log(`${cls.id}: ${s}`));
        console.log(`wrote ${writeTable(t, out)} in ${Math.round((Date.now() - began) / 1000)} s`);
        continue;
      }
      const t = await generateSailTableShared(cls, jobs, (s) => console.log(s));
      t.ladders = await generateLaddersShared(cls, t, jobs, (s) => console.log(s));
      console.log(`wrote ${writeTable(t, out)} in ${Math.round((Date.now() - began) / 1000)} s on ${jobs} worker${jobs === 1 ? "" : "s"}`);
    }
    // Every class that has a table file, the ones just written included.
    if (!out) writeIndex([...new Set([...Object.keys(SAIL_TABLES), ...classes.map((c) => c.id)])].sort());
  }
}
