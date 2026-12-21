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
 * The ladders are about an hour of one processor's work for the frigate; the work is shared among
 * as many of the machine's processors as the gate has room for (scripts/gate.sh; SAIL_TABLE_JOBS
 * sets the most). A table whose class fingerprint no longer matches is ignored (the judgement measures live, and the keeper falls back on his fixed
 * ladder), and test/trials/sail-table.test.ts compares sample cells with live trials, so a stale
 * table fails a test.
 */
import { fork } from "node:child_process";
import { writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import { POINT } from "../core/angles.ts";
import { grantedWorkers, throughGate } from "../core/gate.ts";
import type { SpillState } from "../crew/speed-keeper.ts";
import { SHIP_CLASSES } from "../ship/classes/index.ts";
import type { ShipClass } from "../ship/types.ts";
import { BEAUFORT } from "../weather/beaufort.ts";
import { measureSteady } from "./sea-trials.ts";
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
 * A short hash of everything in the class that bears on her sailing: hull, rig, sails, presets.
 * The sail ladder (the steps of "shorten sail"), the boats she carries, her guns and chase guns, her anchors and
 * cables, her sweeps and her captain's cabin are left out: they change no speed or strain. So is a mast's share of its strength from ahead (`fromAhead`): the
 * table's strains are of plans with every sail drawing, and its ladders hold speeds and helm.
 */
export function classFingerprint(cls: ShipClass): string {
  const { sailLadder: _, boats: __, armament: ___, cabin: ____, chasers: _____, spillLadder: ______, answers: _______, lanes: ________, locker: _________, groundTackle: __________, sweeps: ___________, ...sailing } = cls;
  const s = JSON.stringify({ ...sailing, sections: cls.sections.map(({ fromAhead: _ahead, ...sec }) => sec) });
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
/** One force's cells: every plan on every point of sail. */
function forceCells(cls: ShipClass, presets: string[], force: number): [number, number][][] {
  return TABLE_TWAS.map((twa) => presets.map((p) => measurePlan(cls, p, twa, BEAUFORT[force]!.maxKn).map(r3) as [number, number]));
}

export function generateSailTable(cls: ShipClass, log: (s: string) => void = () => {}): SailTable {
  const presets = Object.keys(cls.presets);
  const cells = TABLE_FORCES.map((force) => {
    log(`force ${force}`);
    return forceCells(cls, presets, force);
  });
  return { cls: cls.id, fingerprint: classFingerprint(cls), presets, forces: TABLE_FORCES, twas: TABLE_TWAS, cells, ladders: [] };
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
    return forceCells(cls, t.presets, force);
  });
  return { ...t, cells };
}

/** One cell's ladder to measure: where it goes in the table, and the trial. */
interface LadderTask { f: number; a: number; p: number; preset: string; twa: number; windKn: number; fullKn: number }

/** The ladders a table of plans wants, one task a cell. */
export function ladderTasks(cls: ShipClass, t: SailTable): LadderTask[] {
  const tasks: LadderTask[] = [];
  t.forces.forEach((force, f) => t.twas.forEach((twa, a) => t.presets.forEach((preset, p) => {
    const [fullKn, stress] = t.cells[f]![a]![p]!;
    if (wantsLadder(cls, preset, stress)) tasks.push({ f, a, p, preset, twa, windKn: BEAUFORT[force]!.maxKn, fullKn });
  })));
  return tasks;
}

const measureTask = (cls: ShipClass, k: LadderTask): Spilled[] => measureStates(cls, k.preset, k.windKn, { twa: k.twa, fullKn: k.fullKn });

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
  for (const k of ladderTasks(cls, t)) states.set(`${k.f},${k.a},${k.p}`, measureTask(cls, k));
  return pickLadders(cls, t, states);
}

/** The same, the cells shared among `jobs` processes: each is this file run again as a worker. */
async function generateLaddersShared(cls: ShipClass, t: SailTable, jobs: number, log: (s: string) => void): Promise<string[][][]> {
  const states = new Map<string, Spilled[]>();
  const tasks = ladderTasks(cls, t);
  let done = 0;
  await Promise.all(Array.from({ length: jobs }, (_, j) => new Promise<void>((resolve, reject) => {
    const mine = tasks.filter((_, i) => i % jobs === j);
    const child = fork(fileURLToPath(import.meta.url), ["--worker"]);
    child.on("message", (m: { f: number; a: number; p: number; states: Spilled[] }) => {
      states.set(`${m.f},${m.a},${m.p}`, m.states);
      if (++done % 100 === 0 || done === tasks.length) log(`${cls.id}: ${done} of ${tasks.length} ladders`);
    });
    child.on("error", reject);
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`a worker ended with code ${code}`))));
    child.send({ cls: cls.id, tasks: mine });
  })));
  return pickLadders(cls, t, states);
}

function writeTable(t: SailTable): string {
  const file = new URL(`./sail-tables/${t.cls}.ts`, import.meta.url);
  writeFileSync(file, [
    "// Generated by `npx tsx src/trials/sail-table.ts`: do not edit. See src/trials/sail-table.ts.",
    'import type { SailTable } from "../sail-table.ts";',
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
    // A worker: measure the cells it is sent, answer each, and end.
    process.on("message", (m: { cls: string; tasks: LadderTask[] }) => {
      const cls = SHIP_CLASSES.find((c) => c.id === m.cls)!;
      for (const k of m.tasks) process.send!({ f: k.f, a: k.a, p: k.p, states: measureTask(cls, k) });
      process.disconnect();
    });
  } else {
    const light = process.argv.includes("--light");
    const named = process.argv.slice(2).filter((a) => a !== "--light");
    const classes = SHIP_CLASSES.filter((c) => !named.length || named.includes(c.id));
    if (!classes.length) throw new Error(`no such class: ${named.join(", ")} (there are ${SHIP_CLASSES.map((c) => c.id).join(", ")})`);
    // Through the gate (scripts/gate.sh, T173 part 1): this process measures the cells, then waits while its workers
    // measure the ladders. It takes as many workers as the machine has room for just now, up to SAIL_TABLE_JOBS or
    // all the processors but one. The figures are the Apollo's measured peak, 1.1 GB with three workers.
    const most = Math.max(1, Number(process.env.SAIL_TABLE_JOBS) || availableParallelism() - 1);
    const label = `sail tables (${classes.map((c) => c.id).join(", ")}${light ? ", the light airs" : ""})`;
    await throughGate(light ? { mb: 500, label } : { mb: 400, cores: 0, workers: [1, most], mbEach: 300, background: true, label });
    const jobs = light ? 1 : grantedWorkers(most);
    for (const cls of classes) {
      const began = Date.now();
      if (light) {
        // Only the light airs' cells (T136, part 1): `npx tsx src/trials/sail-table.ts --light <class id...>`.
        const t = lightCellsAgain(cls, SAIL_TABLES[cls.id]!, (s) => console.log(`${cls.id}: ${s}`));
        console.log(`wrote ${writeTable(t)} in ${Math.round((Date.now() - began) / 1000)} s`);
        continue;
      }
      const t = generateSailTable(cls, (s) => console.log(`${cls.id}: ${s}`));
      t.ladders = await generateLaddersShared(cls, t, jobs, (s) => console.log(s));
      console.log(`wrote ${writeTable(t)} in ${Math.round((Date.now() - began) / 1000)} s`);
    }
    // Every class that has a table file, the ones just written included.
    writeIndex([...new Set([...Object.keys(SAIL_TABLES), ...classes.map((c) => c.id)])].sort());
  }
}
