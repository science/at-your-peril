/**
 * Working-up progress on disk (docs/design/working-up.md): `saves/<name>.json` in the repo,
 * gitignored like the journal. The game reads the save once, when the session starts, and writes
 * it after each result and at the end of the day, so quitting never loses an exercise finished.
 * A replay never writes: it starts from the progress kept in the command log's header.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { migrateProgress, type Progress } from "../exercise/progress.ts";
import { progressNow } from "../exercise/board.ts";
import type { Session } from "./session.ts";
import type { CommandLog } from "./record.ts";
import { menuLines, migrateLevelRecord, newLevelRecord, recordResult, type LevelRecord } from "./levels.ts";
import { SCENARIOS } from "./scenarios.ts";
import { DEFAULT_NAME, migrateCareer, newCareer, type Career } from "../exercise/career.ts";
import { recordFirstCommand } from "../exercise/first-command.ts";

export const SAVES_DIR = join(import.meta.dirname, "..", "..", "saves");

export interface ProgressStore {
  /** Where it is kept, for messages. */
  where: string;
  load(): Progress | null;
  save(p: Progress): void;
}

/** A JSON file under `dir` for the save called `name`: read through `migrate`, null when it does not exist. */
function jsonFile<T>(name: string, suffix: string, dir: string, migrate: (raw: unknown) => T): { where: string; load(): T | null; save(v: T): void } {
  if (!/^[A-Za-z0-9_-]+$/.test(name)) throw new Error(`A save's name takes letters, digits, - and _ only: "${name}"`);
  const where = join(dir, `${name}${suffix}`);
  return {
    where,
    load() {
      if (!existsSync(where)) return null;
      try {
        return migrate(JSON.parse(readFileSync(where, "utf8")));
      } catch (err) {
        throw new Error(`${where}: ${(err as Error).message}`);
      }
    },
    save(v) {
      mkdirSync(dirname(where), { recursive: true });
      writeFileSync(where, JSON.stringify(v, null, 2) + "\n");
    },
  };
}

/** The save called `name` (letters, digits, - and _), in `dir`. */
export function fileStore(name: string, dir = SAVES_DIR): ProgressStore {
  return jsonFile(name, ".json", dir, migrateProgress);
}

/** Where the record of trials played on their own is kept (docs/design/level-menu.md). */
export interface LevelStore {
  where: string;
  /** The record; a new one when nothing has been saved yet. */
  load(): LevelRecord;
  save(r: LevelRecord): void;
}

/**
 * The record of levels for the save called `name`: `<name>.levels.json` beside the working-up
 * save `<name>.json`. A save's own name has no dot, so the two can never be confused.
 */
export function levelStore(name: string, dir = SAVES_DIR): LevelStore {
  const f = jsonFile(name, ".levels.json", dir, migrateLevelRecord);
  return { where: f.where, load: () => f.load() ?? newLevelRecord(), save: f.save };
}

/** The career (the-first-command.md, K): `<name>.career.json` beside the other saves; null until one is begun. */
export interface CareerStore {
  where: string;
  load(): Career | null;
  save(c: Career): void;
}

export function careerStore(name: string, dir = SAVES_DIR): CareerStore {
  return jsonFile(name, ".career.json", dir, migrateCareer);
}

/** A record of levels in memory, for tests: every save is kept in `saved`. */
export function memoryLevelStore(initial: LevelRecord = newLevelRecord()): LevelStore & { saved: LevelRecord[] } {
  const saved: LevelRecord[] = [];
  return {
    where: "(memory)", saved,
    load: () => structuredClone(saved.at(-1) ?? initial),
    save: (r) => { saved.push(structuredClone(r)); },
  };
}

/**
 * Record each result of a trial played on its own, as it comes. Working up keeps its own save
 * (keepProgress), and free sailing has nothing to record, so neither is watched. The record is
 * read again before each write, so two games under one save never undo each other's results.
 */
export function keepLevelRecord(s: Session, scenario: string, store: LevelStore): void {
  if (SCENARIOS[scenario]?.kind !== "trial") return;
  let seen = s.clock.world.exercise?.result ?? null;
  s.observers.push((w) => {
    const r = w.exercise?.result ?? null;
    if (!r || r === seen) return;
    seen = r;
    store.save(recordResult(store.load(), r));
  });
}

/**
 * The career kept by a career level (the-first-command.md, K): when the convoy's day ends, what was
 * done is written into it (recordFirstCommand), the career begun first if the opening did not begin one.
 */
export function keepCareer(s: Session, store: CareerStore): void {
  let written = false;
  s.observers.push((w) => {
    if (written || !w.convoy?.ended) return;
    written = true;
    store.save(recordFirstCommand(store.load() ?? newCareer(DEFAULT_NAME), w));
  });
}

/**
 * The level menu's lines for the save called `save` (null for --no-save: nothing read), from the
 * record of levels and the working-up save. A file that cannot be read counts as empty, and is
 * named in `problems` so the player can see why.
 */
export function readMenu(save: string | null, dir = SAVES_DIR): { lines: string[]; problems: string[] } {
  const problems: string[] = [];
  let record = newLevelRecord(), progress: Progress | null = null;
  if (save !== null) {
    try { record = levelStore(save, dir).load(); } catch (err) { problems.push((err as Error).message); }
    try { progress = fileStore(save, dir).load(); } catch (err) { problems.push((err as Error).message); }
  }
  return { lines: menuLines(record, progress), problems };
}

/** A store in memory, for tests: every save is kept in `saved`. */
export function memoryStore(initial: Progress | null = null): ProgressStore & { saved: Progress[] } {
  const saved: Progress[] = [];
  return {
    where: "(memory)", saved,
    load: () => structuredClone(saved.at(-1) ?? initial),
    save: (p) => { saved.push(structuredClone(p)); },
  };
}

/**
 * Save the board's progress whenever the day's results change, and at the close of the day (the
 * letters). A day with nothing saved does not count, so the next session sails the same day again.
 * The session may sail on to a new day, with a new world: the count starts again from it.
 */
export function keepProgress(s: Session, store: ProgressStore): void {
  if (!s.clock.world.board) return;
  let world = s.clock.world, seen = world.board!.results.length;
  s.saveProgress = () => store.save(progressNow(s.clock.world));
  s.observers.push((w) => {
    const b = w.board;
    if (!b) return;
    if (w !== world) { world = w; seen = 0; } // a new day: its board began with no results
    if (b.results.length === seen) return;
    seen = b.results.length;
    store.save(progressNow(w));
  });
}

/**
 * The progress a session starts from, and the store it saves to. Only working up keeps progress.
 * A replay starts from its header's progress and saves nothing, so replaying never changes a save.
 */
export function progressSource(scenario: string, save: string | null, replay: CommandLog | null, dir = SAVES_DIR):
  { progress: Progress | undefined; store: ProgressStore | null } {
  if (scenario !== "working-up") return { progress: undefined, store: null };
  if (replay) return { progress: replay.header.progress, store: null };
  if (save === null) return { progress: undefined, store: null };
  const store = fileStore(save, dir);
  return { progress: store.load() ?? undefined, store };
}
