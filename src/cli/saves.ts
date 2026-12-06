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

export const SAVES_DIR = join(import.meta.dirname, "..", "..", "saves");

export interface ProgressStore {
  /** Where it is kept, for messages. */
  where: string;
  load(): Progress | null;
  save(p: Progress): void;
}

/** The save called `name` (letters, digits, - and _), in `dir`. */
export function fileStore(name: string, dir = SAVES_DIR): ProgressStore {
  if (!/^[A-Za-z0-9_-]+$/.test(name)) throw new Error(`A save's name takes letters, digits, - and _ only: "${name}"`);
  const where = join(dir, `${name}.json`);
  return {
    where,
    load() {
      if (!existsSync(where)) return null;
      try {
        return migrateProgress(JSON.parse(readFileSync(where, "utf8")));
      } catch (err) {
        throw new Error(`${where}: ${(err as Error).message}`);
      }
    },
    save(p) {
      mkdirSync(dirname(where), { recursive: true });
      writeFileSync(where, JSON.stringify(p, null, 2) + "\n");
    },
  };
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
