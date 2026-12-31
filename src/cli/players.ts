/**
 * The edition for players (docs/design/learning-the-ropes.md, "The edition for players"; `npm start -- --players`, and the public site): the opening menu with
 * its three ways on, learn the ropes, sail a trial, or take command. Everything else that is built, the prototypes and what is there for testing, is not offered
 * and does not begin by its name. What a player reads in it says nothing of a terminal, of files or of options (players-help.ts).
 */
import { careerStore, levelStore, SAVES_DIR } from "./saves.ts";
import { CAREER_ENTRY, newLevelRecord, type Level, type LevelRecord } from "./levels.ts";
import { LESSONS, lessonLevel } from "../learn/lessons.ts";
import { TRIALS } from "../exercise/trials.ts";
import { SCENARIOS } from "./scenarios.ts";
import type { Career } from "../exercise/career.ts";
import type { MenuSection, PaperButton, Reading } from "../present/reading.ts";

/** The trials as they are met here: the easier first. What each asks of him, in a landsman's words. */
const TRIALS_OFFERED: readonly [name: string, about: string][] = [
  ["out-and-back", "A mile out to a buoy with the wind on her side, round it, and home."],
  ["windward-leeward", "A buoy straight up the wind, where no ship can point. Then home before it."],
  ["triangle", "Three buoys, and the wind from a new side at each."],
  ["narrows", "In and out between four buoys in a row, three cables apart."],
  ["bring-to", "Bring her up beside the mark boat, and stop her there."],
  ["out-and-back-tide", "The same mile, with a tide that carries her sideways."],
  ["hoy", "A small craft gets away from you. Catch her, and board her."],
  ["boat", "Send your cutter ahead, follow where she leads, and hoist her in again."],
  ["great-guns", "A cask with a square of canvas on it, and four rounds for every gun."],
  ["sham-fight", "Another frigate, blank powder, and an umpire in each ship."],
];
const titleOf = (name: string): string => SCENARIOS[name]!.title;

/** All that may be begun, in the menu's order; the number typed for one is its place here, from 1. */
export const PLAYERS_LEVELS: readonly Level[] = [
  ...LESSONS.map((l) => ({ name: lessonLevel(l.id), title: l.title, kind: "lesson" as const })),
  ...TRIALS_OFFERED.map(([name]) => ({ name, title: titleOf(name), kind: "trial" as const })),
  { name: CAREER_ENTRY, title: "Take command", kind: "career" },
];
for (const [name] of TRIALS_OFFERED) if (!TRIALS[name]) throw new Error(`no trial ${name}`);

const CAREER_ABOUT = "HMS Pelican, 18 guns, in the autumn of 1796. You have your first ship, a French convoy is somewhere in the fog ahead, and after that there is other work. Nobody is at your elbow here.";

/** The lesson he would do well to take next: the first not yet done; null when all are. */
export const nextLesson = (record: LevelRecord): string | null => LESSONS.find((l) => !record.levels[lessonLevel(l.id)]?.accomplished)?.id ?? null;

/** The menu's sections: each level with its number, what it is and whether he has done it; never how well. */
export function playersSections(record: LevelRecord, career: Career | null): MenuSection[] {
  const n = (name: string) => PLAYERS_LEVELS.findIndex((l) => l.name === name) + 1, done = (name: string) => !!record.levels[name]?.accomplished;
  const next = nextLesson(record), begun = !!career && (career.path.length > 0 || !!career.ended);
  return [
    ...(LESSONS.length ? [{ heading: "Learn the ropes", kind: "lesson", says: "A few minutes each, in any order. The book tells you what to do, if you open it.",
      levels: LESSONS.map((l) => ({ n: n(lessonLevel(l.id)), name: l.title, about: l.about, done: done(lessonLevel(l.id)), ...(l.id === next ? { next: true as const } : {}) })) }] : []),
    { heading: "Sail a trial", kind: "trial", says: "Something to be done in a frigate off Plymouth. The book lies there as well.", levels: TRIALS_OFFERED.map(([name, about]) => ({ n: n(name), name: titleOf(name), about, done: done(name) })) },
    { heading: "Take command", kind: "career", says: CAREER_ABOUT, levels: [{ n: n(CAREER_ENTRY), name: begun ? "Go on with your career" : "Read your commission", ...(next ? {} : { next: true as const }) }] },
  ];
}

export const PLAYERS_TITLE = "At Your Peril";
export const PLAYERS_ASK = "Learn, sail a trial, or take command.";

/** The menu in words, for whoever plays this edition without the page. */
export function playersLines(sections: readonly MenuSection[]): string[] {
  const row = (l: MenuSection["levels"][number]) => `${String(l.n).padStart(4)}. ${l.done === undefined ? "" : l.done ? "[x] " : "[ ] "}${l.name}${l.about ? `: ${l.about}` : ""}`;
  return [PLAYERS_ASK, ...sections.flatMap((s) => ["", s.heading.toUpperCase(), ...s.levels.map(row)]), "", "Choose one by its number."];
}

/** The menu for the save called `save`: its lines, and the paper that it is on the page. A save that cannot be read counts as empty; `lost` says so. */
export function playersMenu(save: string | null, dir = SAVES_DIR): { lines: string[]; paper: Partial<Reading>; lost: string[] } {
  let record = newLevelRecord(), career: Career | null = null;
  let unread = false, put = false;
  const lost: string[] = [];
  if (save !== null) {
    try { record = levelStore(save, dir).load(); } catch { lost.push("(What you had learnt could not be read, and is begun afresh.)"); }
    try { career = careerStore(save, dir).load(); } catch { unread = true; lost.push("(Your career could not be read.)"); }
    try { put = careerStore(save, dir).shelf!.list().length > 0; } catch { /* a name no save can have */ }
  }
  const sections = playersSections(record, career);
  const buttons: PaperButton[] = [...(career ? [{ words: "Your papers", line: "papers" }] : []), ...(career || unread ? [{ words: "Begin a new career", line: "new career" }] : []), ...(put ? [{ words: "Careers put by", line: "careers put by" }] : [])];
  return { lines: [...playersLines(sections), ...(buttons.length ? [`(Or type ${buttons.map((b) => b.line).join(", or ")}.)`] : [])], lost, paper: { title: PLAYERS_TITLE, choose: "", menu: sections, menuAt: lost.length, buttons } };
}

const norm = (s: string) => s.trim().toLowerCase().replace(/[-\s]+/g, " ").replace(/[.!?]+$/, "").replace(/^the /, "");
/** His line at the menu: one of these levels, his papers, the menu again, or why it is none of them. */
export function playersChoice(line: string): { level: Level } | { menu: true } | { papers: true } | { shelf: "new" | "old" } | { error: string } {
  const said = norm(line);
  if (!said || /^(?:quit|exit|q|menu|levels|back)$/.test(said)) return { menu: true };
  if (said === "papers") return { papers: true };
  // With no career to put by, "new career" is the first one: main.ts begins it.
  if (/^(?:(?:begin|start) )?(?:a )?new (?:career|game|captain)$|^(?:begin|start|try)(?: (?:it|my career|the career|career))? (?:again|over|afresh)$|^restart$/.test(said)) return { shelf: "new" };
  if (/^(?:my |old )?careers(?: put by)?$|^old career$/.test(said)) return { shelf: "old" };
  if (/^(?:take command|career|your career|commission)$/.test(said)) return { level: PLAYERS_LEVELS.at(-1)! };
  const level = /^\d+$/.test(said) ? PLAYERS_LEVELS[Number(said) - 1] : PLAYERS_LEVELS.find((l) => norm(l.name) === said || norm(l.title) === said);
  return level ? { level } : { error: "(Choose one of these by its number, or press it.)" };
}
