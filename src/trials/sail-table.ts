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
 *   npx tsx src/trials/sail-table.ts --light <class id...> (only force 1 and 2: their plans and their ladders)
 *   npx tsx src/trials/sail-table.ts --out <folder> [class id...] (written there and not into the game: to compare)
 * The ladders are about twenty minutes of one processor's work for the frigate, and nearly all of a
 * table's time; the table of plans and the ladders are both shared among as many worker processes
 * as the gate has room for (scripts/gate.sh; SAIL_TABLE_JOBS sets the most): three and a half
 * minutes for the frigate on seven workers, four seconds for the cutter. A table whose class fingerprint no longer matches is ignored (the judgement measures live, and the keeper falls back on his fixed
 * ladder), and test/trials/sail-table.test.ts compares sample cells with live trials, so a stale
 * table fails a test.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { POINT } from "../core/angles.ts";
import { grantedWorkers, throughGate } from "../core/gate.ts";
import { isWorker, serveTasks, shareTasks, WORKER_MB, type ShareOptions } from "../core/workers.ts";
import type { SpillState } from "../crew/speed-keeper.ts";
import { SHIP_CLASSES } from "../ship/classes/index.ts";
import type { ShipClass } from "../ship/types.ts";
import { BEAUFORT } from "../weather/beaufort.ts";
import { measureSettled, measureSteady } from "./sea-trials.ts";
import { CALM_TABLES } from "./sail-tables/calm.ts";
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

/**
 * Every plan in force 0, on each point of sail: plans[twa index][preset index] = [speed kn, max stress]. Kept apart from
 * the table and to the last figure, not to the third place: until 2026-12-25 the game sailed these trials itself, each
 * time a becalmed ship's head swung half a point, and stood still for two to six seconds while it did. So the master's
 * judgement in a calm is to the bit what it was. Read by `judgeSail` alone (`calmPlan`).
 */
export interface CalmTable { fingerprint: string; presets: string[]; twas: number[]; plans: [number, number][][] }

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
export const ENGINE_VERSION = 2;

/**
 * A short hash of the engine's version and of everything in the class that bears on her sailing: hull, rig, sails, presets.
 * The sail ladder (the steps of "shorten sail"), the boats she carries, her guns and chase guns, her anchors and
 * cables, her sweeps and her captain's cabin are left out: they change no speed or strain. So is a mast's share of its strength from ahead (`fromAhead`): the
 * table's strains are of plans with every sail drawing, and its ladders hold speeds and helm.
 */
export function classFingerprint(cls: ShipClass, engine: number = ENGINE_VERSION): string {
  const { sailLadder: _, boats: __, armament: ___, cabin: ____, chasers: _____, spillLadder: ______, answers: _______, lanes: ________, locker: _________, groundTackle: __________, sweeps: ___________, fullAndBy: ____________, ...sailing } = cls;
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

/** The plan in a flat calm (force 0) on this point of sail, as `measurePlan` gives it, if it is tabled for the class as she is. */
export function calmPlan(cls: ShipClass, preset: string, twa: number): [number, number] | null {
  const t = CALM_TABLES[cls.id];
  if (!t || t.fingerprint !== currentFingerprint(cls)) return null;
  return t.plans[t.twas.indexOf(twa)]?.[t.presets.indexOf(preset)] ?? null;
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

/** One task's cells: every plan's speed and strain, as the table keeps them; in force 0, as `measurePlan` gives them. */
export function measureCellTask(cls: ShipClass, k: CellTask): [number, number][] {
  if (k.force === 0) return Object.keys(cls.presets).map((p) => measurePlan(cls, p, k.twa, BEAUFORT[0]!.maxKn));
  return Object.keys(cls.presets).map((p) => quickPlan(cls, p, k.twa, BEAUFORT[k.force]!.maxKn).map(r3) as [number, number]);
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
async function generateSailTableShared(cls: ShipClass, jobs: number, log: (s: string) => void, forces: number[] = TABLE_FORCES): Promise<SailTable> {
  const t = emptyTable(cls, { forces }), tasks = cellTasks(cls, forces);
  let done = 0;
  await shareAmong(cls, "cell", tasks, jobs, (i, cells) => {
    t.cells[tasks[i]!.f]![tasks[i]!.a] = cells as [number, number][];
    if (++done % 50 === 0 || done === tasks.length) log(`${cls.id}: ${done} of ${tasks.length} rows of the table of plans`);
  });
  return t;
}

/** A class's plans in a flat calm, the points of sail shared among `jobs` processes. */
async function generateCalm(cls: ShipClass, jobs: number): Promise<CalmTable> {
  const plans: [number, number][][] = [], tasks = cellTasks(cls, [0]);
  await shareAmong(cls, "cell", tasks, jobs, (i, cells) => { plans[tasks[i]!.a] = cells as [number, number][]; });
  return { fingerprint: classFingerprint(cls), presets: Object.keys(cls.presets), twas: TABLE_TWAS, plans };
}

/** The light airs, forces 1 and 2: where a plan is measured by the long trial (`trialFor`). */
const LIGHT_FORCES = TABLE_FORCES.filter((force) => trialFor(BEAUFORT[force]!.maxKn).initialKn !== undefined);

/**
 * A current table with its light airs, forces 1 and 2, taken from `light` (a table of those forces alone), plans and
 * ladders both, and everything from force 3 up kept (T136 part 1; T172 item 4: the ladders had been kept, though a
 * ladder's trials start from its plan's speed, and so the game held ladders the engine would not make). For a class
 * whose hull, rig or plans have changed, regenerate the whole table instead.
 */
export function lightAirsAgain(cls: ShipClass, t: SailTable, light: SailTable): SailTable {
  if (t.fingerprint !== classFingerprint(cls)) throw new Error(`${cls.id}'s table is stale: regenerate it whole`);
  const from = <T>(kept: T[], made: T[]): T[] => t.forces.map((force, f) => made[light.forces.indexOf(force)] ?? kept[f]!);
  return { ...t, cells: from(t.cells, light.cells), ladders: from(t.ladders, light.ladders) };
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
 * A table's tasks shared among `jobs` worker processes, each this file run again with `--worker` (`shareTasks` in
 * core/workers.ts: one task at a time to each worker). `done` is called with each task's index and
 * result, in whatever order they come back; every trial starts from its own fixed seed, so the order changes nothing.
 */
export function shareAmong(cls: ShipClass, kind: "cell" | "ladder", tasks: readonly (CellTask | LadderTask)[], jobs: number, done: (i: number, result: unknown) => void, opts: ShareOptions = {}): Promise<void> {
  return shareTasks(fileURLToPath(import.meta.url), tasks, jobs, done, { ...opts, init: { cls: cls.id, kind } });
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

/** Write the calm's tables, every class's in one file. */
function writeCalm(tables: Record<string, CalmTable>): void {
  writeFileSync(new URL("./sail-tables/calm.ts", import.meta.url), [
    "/** Every plan in a flat calm, by class id (src/trials/sail-table.ts writes this file: do not edit). */",
    'import type { CalmTable } from "../sail-table.ts";',
    "",
    "export const CALM_TABLES: Record<string, CalmTable> = {",
    ...Object.keys(tables).sort().map((id) => `  ${JSON.stringify(id)}: ${JSON.stringify(tables[id])},`),
    "};",
    "",
  ].join("\n"));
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
  if (isWorker()) {
    // A worker: measure each task it is sent and answer it; it ends when the parent has no more.
    serveTasks<CellTask | LadderTask, unknown>((task, init) => {
      const { cls: id, kind } = init as { cls: string; kind: "cell" | "ladder" };
      const cls = SHIP_CLASSES.find((c) => c.id === id)!;
      return kind === "cell" ? measureCellTask(cls, task as CellTask) : measureLadderTask(cls, task as LadderTask);
    });
  } else {
    const args = process.argv.slice(2);
    const light = args.includes("--light");
    if (light) args.splice(args.indexOf("--light"), 1);
    // The flat calm alone (force 0); a whole table or the light airs made again make it too.
    const calm = args.includes("--calm");
    if (calm) args.splice(args.indexOf("--calm"), 1);
    const out = args.includes("--out") ? args.splice(args.indexOf("--out"), 2)[1] : undefined;
    const named = args;
    const classes = SHIP_CLASSES.filter((c) => !named.length || named.includes(c.id));
    if (!classes.length) throw new Error(`no such class: ${named.join(", ")} (there are ${SHIP_CLASSES.map((c) => c.id).join(", ")})`);
    // Through the gate (scripts/gate.sh, T173 part 1): this process only waits while its workers measure the table
    // of plans and then the ladders. It takes as many workers as the machine has room for just now, up to
    // SAIL_TABLE_JOBS or all the processors but one, and as background work, which leaves room for the suite.
    const most = Math.max(1, Number(process.env.SAIL_TABLE_JOBS) || availableParallelism() - 1);
    const label = `sail tables (${classes.map((c) => c.id).join(", ")}${light ? ", the light airs" : calm ? ", the calm" : ""})`;
    await throughGate({ mb: 400, cores: 0, workers: [1, most], mbEach: WORKER_MB, background: true, label });
    const jobs = grantedWorkers(most);
    const calms = { ...CALM_TABLES };
    for (const cls of classes) {
      if (!out) calms[cls.id] = await generateCalm(cls, jobs);
      if (calm) continue;
      const began = Date.now();
      // Of a stale table the light airs alone cannot be made again: say so before the work, not after.
      if (light) lightAirsAgain(cls, SAIL_TABLES[cls.id]!, SAIL_TABLES[cls.id]!);
      let t = await generateSailTableShared(cls, jobs, (s) => console.log(s), light ? LIGHT_FORCES : TABLE_FORCES);
      t.ladders = await generateLaddersShared(cls, t, jobs, (s) => console.log(s));
      if (light) t = lightAirsAgain(cls, SAIL_TABLES[cls.id]!, t);
      console.log(`wrote ${writeTable(t, out)} in ${Math.round((Date.now() - began) / 1000)} s on ${jobs} worker${jobs === 1 ? "" : "s"}`);
    }
    // Every class that has a table file, the ones just written included.
    if (!out) writeCalm(calms);
    if (!out && !calm) writeIndex([...new Set([...Object.keys(SAIL_TABLES), ...classes.map((c) => c.id)])].sort());
  }
}
