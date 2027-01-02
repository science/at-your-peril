/**
 * Working-up progress on disk (docs/design/working-up.md): `saves/<name>.json` in the repo,
 * gitignored like the journal. The game reads the save once, when the session starts, and writes
 * it after each result and at the end of the day, so quitting never loses an exercise finished.
 * A replay never writes: it starts from the progress kept in the command log's header.
 */
import { strandedAt } from "../orders/landing.ts";
import { toldTomorrow } from "../orders/night-signal.ts";
import { channelNight } from "./channel-night.ts";
import { anchorageEnded, channelNightEnded, landingEnded, lookEnded, pickupEnded, raidEnded } from "../exercise/service.ts";
import { isPickup } from "./career-day.ts";
import { anchorageResult } from "./anchorage-level.ts";
import { lookResult } from "./look-in-level.ts";
import { raidResult } from "../orders/raid-ashore.ts";
import type { RaidPlayed } from "../exercise/week-day.ts";

/** The raid level's end as the week reads it (J3): null if no party was ever sent. */
export function raidPlayedOf(w: World, ended: RaidPlayed["ended"]): RaidPlayed | null {
  const r = raidResult(w);
  if (!r) return null;
  const seen = (r as { seen?: boolean }).seen;
  return { ended, state: r.state, killed: r.killed, wounded: r.wounded, missing: r.missing, ...(seen === undefined ? {} : { seen }), lost: r.lost };
}
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { migrateProgress, type Progress } from "../exercise/progress.ts";
import { progressNow } from "../exercise/board.ts";
import type { Session } from "./session.ts";
import type { CommandLog } from "./record.ts";
import type { World } from "../orders/world.ts";
import type { MenuSection } from "../present/reading.ts";
import { menuLines, menuSections, migrateLevelRecord, newLevelRecord, recordResult, type LevelRecord } from "./levels.ts";
import { SCENARIOS } from "./scenarios.ts";
import { nextCareerSeed, DEFAULT_NAME, migrateCareer, newCareer, broughtBack, withAskTold, type Career } from "../exercise/career.ts";
import { drawSeed, gameSeed } from "./args.ts";
import { eveningKept, startEvening, theDay } from "../exercise/evening.ts";
import { firstCommandLetter, firstCommandOutcome, firstCommandTreatment, heavyLoss, recordFirstCommand, sloopFought } from "../exercise/first-command.ts";
import { recordAttempt, recordOutcome } from "../exercise/standing.ts";
import { withDay } from "../exercise/day-log.ts";
import { writeWhole } from "./write-whole.ts";

/** `saves/` in the project; AYP_SAVES names another, so that a test which starts the game itself writes none of the player's. */
export const SAVES_DIR = process.env.AYP_SAVES || join(import.meta.dirname, "..", "..", "saves");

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
      writeWhole(where, JSON.stringify(v, null, 2) + "\n");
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
  /** The careers put by when another was begun; none, for a store in memory. */
  shelf?: CareerShelf;
}

/** A career put by: the save it is kept as, and the day (as "2026-12-31") it was put there. */
export interface CareerPutBy { save: string; on: string; career: Career }
/**
 * Careers put by when a new one is begun, and taken up again (docs/player/career.md, "A new career"). Each is a career's save like any other beside the one that stands,
 * `<save>-put-by-<day>-<captain>.career.json`, so that it goes with the rest into the site's file of saves, and may be opened by its own name with --save. None is ever deleted: one
 * taken up is moved into the place of the one that stands, and that one is put by.
 */
export interface CareerShelf {
  /** The newest first; one that cannot be read is left where it is, and not listed. */
  list(): CareerPutBy[];
  /** The career that stands copied to the shelf; nothing, if none does. */
  putBy(now: Date): void;
  takeUp(save: string, now: Date): void;
}

export function careerStore(name: string, dir = SAVES_DIR): CareerStore {
  const own = jsonFile(name, ".career.json", dir, migrateCareer);
  return { ...own, shelf: careerShelf(name, dir, own) };
}

function careerShelf(name: string, dir: string, own: CareerStore): CareerShelf {
  const file = (save: string) => join(dir, `${save}.career.json`), lead = `${name}-put-by-`;
  const putBy = (now: Date): void => {
    if (!existsSync(own.where)) return;
    let text = readFileSync(own.where, "utf8"), whose = "unread";
    // One that cannot be read is kept all the same, as a string within a file that can.
    try { whose = own.load()!.name; } catch { text = `${JSON.stringify({ unread: text })}\n`; }
    const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
    const captain = whose.normalize("NFKD").toLowerCase().replace(/[^a-z0-9 -]/g, "").trim().replace(/[ -]+/g, "-").slice(0, 40) || "captain";
    let save = `${lead}${day}-${captain}`;
    for (let n = 2; existsSync(file(save)); n++) save = `${lead}${day}-${captain}-${n}`;
    writeWhole(file(save), text);
  };
  return {
    putBy,
    list: () => (existsSync(dir) ? readdirSync(dir) : []).filter((f) => f.startsWith(lead) && f.endsWith(".career.json")).sort().reverse().flatMap((f) => {
      const save = f.slice(0, -".career.json".length);
      try { return [{ save, on: save.slice(lead.length, lead.length + 10), career: careerStore(save, dir).load()! }]; } catch { return []; }
    }),
    takeUp(save, now) {
      const text = readFileSync(file(save), "utf8");
      putBy(now);
      writeWhole(own.where, text);
      rmSync(file(save)); // it is where the career stands now, whole
    },
  };
}

/**
 * The seed of a level the career hands over (J6's UAT: a run plays again whole from the career's seed). The first
 * takes `given` or one drawn, and the career keeps it; later ones are derived from it (`nextCareerSeed`), unless
 * `given` names one for this level. With no career saved, `given` or one drawn. `drawn`: the seed is to be told.
 */
export function careerLevelSeed(store: CareerStore | null, given: number | null, draw: () => number = drawSeed): { seed: number; drawn: boolean } {
  const c = store?.load();
  if (!store || !c) return gameSeed(given, draw);
  let first = { seed: 0, drawn: false };
  const r = nextCareerSeed(c, () => (first = gameSeed(given, draw)).seed);
  store.save(r.career);
  if (c.seed === undefined) return first;
  return given !== null ? { seed: given, drawn: false } : { seed: r.seed, drawn: true };
}

/** Whether this career has been told already that his officers may be asked what to do (T262); told now if not, and written in it. With none begun, no. */
export function askTold(store: CareerStore | null): boolean {
  const c = store?.load();
  if (!store || !c) return false;
  if (c.taught?.includes("ask")) return true;
  store.save(withAskTold(c));
  return false;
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

/** A lesson done, or passed over by one who knows it (learning-the-ropes.md): marked, with nothing said of how. */
export function keepLesson(store: LevelStore, level: string): void {
  const r = store.load(), was = r.levels[level];
  store.save({ ...r, levels: { ...r.levels, [level]: { accomplished: true, grade: null, total: null, attempts: (was?.attempts ?? 0) + 1 } } });
}

/** Game time (s) a mission must be played before it is quit for the game to count as an honest attempt (the-career-frame.md, "Decided here" 1). */
export const HONEST_S = 30 * 60;

/** The career's part in a career level: whether it is only practice, and what quitting the level writes. */
export interface CareerKeeper {
  practice: boolean;
  /** A night of mission 2, not the first command's day (mission-2-joined.md). */
  service?: true;
  /**
   * The level quit: "written" if its day ended and was written; "counted" if it was played long enough to be an
   * honest attempt, which is written now; "not-counted" if not; "practice" if the career had gone past it.
   */
  quit(): "written" | "counted" | "not-counted" | "practice";
}

/**
 * The career kept by a career level (the-first-command.md, K; the-career-frame.md, CF2 and CF3). When the
 * career stands at the first command (or none is begun), the career as it stood is kept as the checkpoint, and
 * when the convoy's day ends what was done is written into it as the mission's outcome. Once the career has
 * gone past the level, or ended, the level is practice and writes nothing.
 */
export function keepCareer(s: Session, store: CareerStore): CareerKeeper {
  if (!beginCareerDay(store)) return { practice: true, quit: () => "practice" };
  s.ownLetter = true;
  const t0 = s.clock.world.t;
  let written = false;
  s.observers.push((w) => {
    if (written || !w.convoy?.ended) return;
    written = true;
    writeCareerDay(store, w);
  });
  return {
    practice: false,
    quit() {
      if (written) return "written";
      written = true;
      return countCareerAttempt(store, s.clock.world.t - t0);
    },
  };
}

/**
 * A part of mission 2 played from the career (mission-2-joined.md, J1): the landing night's end written when it
 * comes (landed, the week begins; not landed by daylight, an honest attempt). Quit before it ends, nothing is written
 * and the career stays at the night.
 */
export function keepService(s: Session, store: CareerStore, seed: number, level = "landing"): CareerKeeper {
  let written = false;
  // The channel's night is written as he leaves it, with what the boats have brought by then (the-night-joined.md, J2).
  if (level === "pilots-channel") return { practice: false, service: true, quit: () => {
    const night = channelNight(s), c = store.load();
    if (!night || !c) return "not-counted";
    if (!written) store.save(broughtBack(channelNightEnded(c, night, seed), s.clock.world));
    written = true; return "written";
  } };
  s.observers.push((w) => {
    if (written) return;
    // The raid from the week (J3): its end, and what the party did.
    if (level === "raid" || level === "raid-night") {
      const ended = w.raidLevel?.ended;
      if (!ended) return;
      written = true;
      const c = store.load();
      if (c) store.save(broughtBack(raidEnded(c, raidPlayedOf(w, ended), strandedAt(w)), w));
      return;
    }
    // The anchorage from the week (J4): its day ends at midnight, by the convoy's clock.
    if (level === "anchorage") {
      if (!w.convoy?.ended) return;
      written = true;
      const c = store.load();
      if (c) store.save(broughtBack(anchorageEnded(c, anchorageResult(w)), w));
      return;
    }
    // A harbour looked into from the week (T312): what he made out.
    if (w.look) {
      if (!w.look.ended) return;
      written = true;
      const c = store.load(); if (c) store.save(broughtBack(lookEnded(c, lookResult(w), strandedAt(w)), w));
      return;
    }
    const ended = w.service?.ended;
    if (!ended) return;
    written = true;
    const c = store.load();
    // How she lies as the night ends (J7 1): aground, it costs the career, or the night is played again.
    const stranded = strandedAt(w);
    if (c) store.save(broughtBack(isPickup(level) ? pickupEnded(c, ended, stranded, { told: toldTomorrow(w) }) : landingEnded(c, ended, seed, stranded, { goldLost: !!w.service?.goldLost, unsignalled: !!w.service?.unsignalled, nephewKilled: w.service?.beach === "fight" }), w));
  });
  return { practice: false, service: true, quit: () => (written ? "written" : "not-counted") };
}

/**
 * A career day begun (the career level's start, `keepCareer`; and the career's play harness, play-career.ts): false
 * if the career has gone past the first command or ended, when the day is practice; else true, the career as it
 * stood kept as the checkpoint the reload goes back to.
 */
export function beginCareerDay(store: CareerStore): boolean {
  const at = store.load();
  if (at && (at.ended !== undefined || at.path[0] !== "first-command")) return false;
  if (at && at.checkpoint?.path[0] !== "first-command") {
    const { checkpoint: _old, ...now } = at;
    store.save({ ...at, checkpoint: now });
  }
  return true;
}

/**
 * The convoy's day ended: what was done written into the career as the first command's outcome. The evening is then to be played, in which he writes his
 * letter to the admiral (T200, W4); with the sloop taken he has no cabin to write it in, and the clerk's letter stands.
 */
export function writeCareerDay(store: CareerStore, w: World): void {
  const lost = w.convoy!.ended === "taken", known = theDay(w)!, day = lost ? null : known, outcome = firstCommandOutcome(w), kept = recordFirstCommand(store.load() ?? newCareer(DEFAULT_NAME), w);
  // The day's events before what came of them (T214, E2). A day with nothing struck or taken is played again, and leaves none.
  const c = outcome === "empty" ? kept : withDay(kept, known, lost ? { fought: sloopFought(w) } : undefined);
  const out = recordOutcome(c, "first-command", outcome, { ...(day ? {} : { letter: firstCommandLetter(c, w) }), heavyLoss: heavyLoss(w), people: firstCommandTreatment(w) });
  store.save(day ? eveningKept(startEvening(out, day)) : out);
}

/** The day quit before it ended, after `played` seconds of it: an honest attempt written if long enough. */
export function countCareerAttempt(store: CareerStore, played: number): "counted" | "not-counted" {
  if (played < HONEST_S) return "not-counted";
  store.save(recordAttempt(store.load() ?? newCareer(DEFAULT_NAME), "first-command"));
  return "counted";
}

/**
 * The level menu's lines for the save called `save` (null for --no-save: nothing read), from the
 * record of levels and the working-up save. A file that cannot be read counts as empty, and is
 * named in `problems` so the player can see why.
 */
export function readMenu(save: string | null, dir = SAVES_DIR): { lines: string[]; problems: string[]; sections: MenuSection[] } {
  const problems: string[] = [];
  let record = newLevelRecord(), progress: Progress | null = null;
  if (save !== null) {
    try { record = levelStore(save, dir).load(); } catch (err) { problems.push((err as Error).message); }
    try { progress = fileStore(save, dir).load(); } catch (err) { problems.push((err as Error).message); }
  }
  return { lines: menuLines(record, progress), problems, sections: menuSections(record, progress) };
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
