/**
 * The level menu (docs/design/level-menu.md): every scenario as a level, the record of the
 * trials completed when played on their own, and reading the player's choice. Plain data and
 * words, so the menu can be tested without a terminal; the record's file is kept by saves.ts.
 *
 * A trial counts as completed when it has been accomplished on its own (this record) or on the
 * working-up board (the working-up save): the user's decision, 2026-12-06. The record never
 * changes the board.
 */
import { SCENARIOS, type ScenarioKind } from "./scenarios.ts";
import { BOARD_STATIONS } from "../exercise/parts.ts";
import type { Progress } from "../exercise/progress.ts";
import { betterGrade, type Grade, type TaskResult } from "../exercise/result.ts";
import { duration } from "../present/text.ts";
import type { MenuLevel, MenuSection } from "../present/reading.ts";

export interface Level { name: string; title: string; kind: ScenarioKind }

const KIND_ORDER: readonly ScenarioKind[] = ["sailing", "trial", "working-up", "career"];
const HEADINGS: Record<ScenarioKind, string> = { sailing: "Free sailing", trial: "Sea trials", "working-up": "Working up", career: "The career", lesson: "Learn the ropes" };

/** The menu's entry that continues the career from where it stands (the-career-frame.md, "The menu"): not a scenario. */
export const CAREER_ENTRY = "career";

/**
 * Every scenario, in the menu's order: free sailing, the sea trials, working up, the career; within each, as
 * SCENARIOS lists them. Last, "Your career", so that no level's number moves.
 */
export const LEVELS: readonly Level[] = [
  ...KIND_ORDER.flatMap((kind) =>
    Object.entries(SCENARIOS).filter(([, s]) => s.kind === kind && !s.hidden).map(([name, s]) => ({ name, title: s.title, kind }))),
  { name: CAREER_ENTRY, title: "Your career: where it stands, and what comes next", kind: "career" },
];

/** Raised whenever the record's shape changes; `migrateLevelRecord` brings older files up to it. */
export const LEVEL_RECORD_VERSION = 1;

export interface LevelEntry {
  accomplished: boolean;
  /** The best accomplished result: its grade and its time, penalties included. */
  grade: Grade | null;
  total: number | null;
  attempts: number;
}

/** The trials played on their own, by scenario name. */
export interface LevelRecord { version: number; levels: Record<string, LevelEntry> }

export function newLevelRecord(): LevelRecord {
  return { version: LEVEL_RECORD_VERSION, levels: {} };
}

/** Whether (grade, total) beats `than`: a better grade, or the same grade in less time. */
function beats(grade: Grade | null, total: number | null, than: { grade: Grade | null; total: number | null } | null): boolean {
  if (!than) return true;
  if (grade !== than.grade) return betterGrade(grade, than.grade) === grade;
  return total! < than.total!;
}

/** The record with one more result of a trial played on its own; `rec` is left as it was. */
export function recordResult(rec: LevelRecord, r: TaskResult): LevelRecord {
  const out = structuredClone(rec);
  const e = out.levels[r.trial] ??= { accomplished: false, grade: null, total: null, attempts: 0 };
  e.attempts++;
  if (r.accomplished && beats(r.grade, r.total, e.accomplished ? e : null)) Object.assign(e, { accomplished: true, grade: r.grade, total: r.total });
  return out;
}

/** A record read from disk, brought up to this version; throws if it is not one, or is newer than the game. */
export function migrateLevelRecord(raw: unknown): LevelRecord {
  const o = raw as Partial<LevelRecord> | null;
  if (!o || typeof o !== "object" || typeof o.version !== "number" || typeof o.levels !== "object" || o.levels === null) {
    throw new Error("This is not a record of levels.");
  }
  if (o.version > LEVEL_RECORD_VERSION) throw new Error(`This record is from a newer game (version ${o.version}; this game reads up to ${LEVEL_RECORD_VERSION}).`);
  return o as LevelRecord;
}

export interface LevelStatus {
  done: boolean;
  /** A trial's best grade and time. */
  grade: Grade | null;
  total: number | null;
  /** Working up: how far it has gone. */
  note?: string;
}

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** How a level stands, from the record of trials played alone and the working-up save (null when there is none). */
export function levelStatus(level: Level, record: LevelRecord, progress: Progress | null): LevelStatus {
  if (level.kind === "sailing" || level.kind === "career") return { done: false, grade: null, total: null };
  if (level.kind === "working-up") {
    if (!progress) return { done: false, grade: null, total: null, note: undefined };
    if (progress.complete) return { done: true, grade: null, total: null, note: "complete: the Admiralty has written" };
    const performed = BOARD_STATIONS.filter((s) => progress.tasks[s.trial]?.accomplished).length;
    const note = progress.day > 0 ? `${performed} of ${plural(BOARD_STATIONS.length, "exercise")} performed, ${plural(progress.day, "day")} sailed` : undefined;
    return { done: false, grade: null, total: null, note };
  }
  const alone = record.levels[level.name], board = progress?.tasks[level.name];
  let best: { grade: Grade | null; total: number | null } | null = null;
  for (const e of [alone, board]) if (e?.accomplished && beats(e.grade, e.total, best)) best = { grade: e.grade, total: e.total };
  return best ? { done: true, ...best } : { done: false, grade: null, total: null };
}

/** The menu: every level numbered under its heading, with what is done of the trials and of working up. */
export function menuSections(record: LevelRecord, progress: Progress | null): MenuSection[] {
  const out: MenuSection[] = [];
  for (const [i, level] of LEVELS.entries()) {
    if (out.at(-1)?.kind !== level.kind) out.push({ heading: HEADINGS[level.kind], kind: level.kind, levels: [] });
    const [, name, about] = /^(.*?)(?:: (.*))?$/.exec(level.title)!, counted = level.kind !== "sailing" && level.name !== CAREER_ENTRY;
    const st = levelStatus(level, record, progress), how = st.grade ? `${st.grade} (${duration(st.total!)})` : st.note;
    out.at(-1)!.levels.push({ n: i + 1, name: name!, ...(about ? { about } : {}), ...(counted ? { done: st.done } : {}), ...(how ? { how } : {}) });
  }
  return out;
}

/** The menu in lines: trials and working up marked [x] when done. */
export function menuLines(record: LevelRecord, progress: Progress | null): string[] {
  const width = String(LEVELS.length).length + 2;
  const row = (l: MenuLevel): string => `${String(l.n).padStart(width)}. ${l.done === undefined ? "" : l.done ? "[x] " : "[ ] "}${LEVELS[l.n - 1]!.title}${!l.how ? "" : l.how.endsWith(")") && l.done ? `: ${l.how}` : ` (${l.how})`}`;
  const out = menuSections(record, progress).flatMap((s) => [s.heading, ...s.levels.map(row)]);
  out.push("", "Choose a level: a number or a name (narrows), or quit.");
  return out;
}

const norm = (s: string) => s.trim().toLowerCase().replace(/[-\s]+/g, " ").replace(/^the /, "");

/** A level by its name, its title, or the part of its title before the colon ("sail drill", "the narrows"); null if none. */
export function findLevel(name: string): Level | null {
  const key = norm(name);
  return LEVELS.find((l) => [l.name, l.title, l.title.split(":")[0]!].some((x) => norm(x) === key)) ?? null;
}

/** The player's line at the menu: a level, quit, his papers, or why it is none of them (null for a blank line, which needs no answer). */
export function chooseLevel(line: string): { level: Level } | { quit: true } | { papers: true } | { error: string | null } {
  const text = line.trim();
  if (!text) return { error: null };
  if (/^(quit|exit|q)$/i.test(text)) return { quit: true };
  if (/^papers$/i.test(text)) return { papers: true };
  if (/^\d+$/.test(text)) {
    const level = LEVELS[Number(text) - 1];
    return level ? { level } : { error: `There is no level ${text}: choose 1 to ${LEVELS.length}.` };
  }
  const level = findLevel(text);
  return level ? { level } : { error: `There is no level "${text}". Type its number, or a name such as narrows.` };
}
