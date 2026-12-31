/**
 * A long reading and how it is set on paper (docs/design/all-on-the-page.md, P2): help, letters, his papers, a report, how a level ended. The text game
 * prints it a line at a time, wrapped for a terminal, with its columns made of spaces; the page lays it on a sheet of paper, and sets it in paragraphs.
 * Which lines are a reading is said where they are written (`Session.readings`), and not guessed at here.
 */

/** A button at the foot of the sheet: its words, and the line it sends, as if typed. */
export interface PaperButton { words: string; line: string; /** The paper is put away as it is pressed: nothing comes in its place. */ shuts?: true }

export interface Reading {
  title: string;
  /** Its lines just as they are printed. */
  lines: string[];
  /** A painting drawn above the words, by its name among the scenes' stills (docs/design/night-pictures.md, "Where they are shown"). One that is not made yet is not drawn. */
  shows?: string;
  /** The help topics it names, each to be opened by a click. */
  topics?: string[];
  buttons?: PaperButton[];
  /** What the button says that puts it away; "Close", if nothing is said. */
  shut?: string;
  /** Its numbered things are choices: the line a click on one sends is this and the number ("directions 2"; at the menu and in the career, the number alone). */
  choose?: string;
  /** The level menu, drawn: its levels under their headings. Lines before `menuAt` are told above it. */
  menu?: MenuSection[];
  menuAt?: number;
  /** He is asked for words of his own: a field for them, its button, and what stands if he writes nothing. They are sent as they are. */
  field?: { label: string; words: string; empty: string };
  /** Nobody asked for it (a letter come aboard, the end of a level): opened on the page whoever typed last. */
  unasked?: true;
}

/** A heading of the level menu, and its levels: each by its number, its name, what it is and what is done of it (`done` absent where nothing is counted). */
export interface MenuSection { heading: string; kind: string; levels: MenuLevel[]; /** A line under the heading (the players' edition). */ says?: string }
export interface MenuLevel { n: number; name: string; about?: string; done?: boolean; how?: string; /** The one he would do well to take next: drawn plainer to see. */ next?: true }

export type Block =
  | { kind: "head"; text: string }
  | { kind: "para"; text: string }
  /** Set in from the margin. */
  | { kind: "item"; text: string }
  /** A numbered thing: a clause of an order, or, where he is asked, a choice. */
  | { kind: "choice"; n: number; text: string }
  /** Something to type or a name, and what is said of it. */
  | { kind: "row"; term: string; text: string };

/** A line this long, with the word that begins the next, was broken by the terminal's edge and not by the writer. */
const FULL = 78;
const HEAD = /^[^a-z(]*[A-Z][^a-z(]*(\s\([^()]*\))?$/;

/** The block being filled: where its first line stood, the last line put in it, and whether any was set in under the first. */
interface Open { block: Block; indent: number; last: string; hangs?: boolean }

/** The lines set as paragraphs, headings, columns and choices. Every word of them is kept, in its order. `topics`: names that may stand at the head of a row with one space after them. */
export function blocksOf(lines: readonly string[], topics: readonly string[] = []): Block[] {
  const out: Block[] = [], names = new Set(topics);
  let cur: Open | null = null;
  const begin = (block: Block, indent: number, last: string) => { out.push(block); cur = { block, indent, last }; };
  for (const line of lines.flatMap((l) => l.split("\n"))) {
    const text = line.trim(), indent = line.length - line.trimStart().length;
    if (!text) { cur = null; continue; }
    const was = cur as Open | null;
    if (was && was.block.kind !== "head" && carriesOn(was, line, indent)) {
      was.block.text += ` ${tidy(text)}`;
      was.last = line;
      was.hangs ||= indent > was.indent;
      continue;
    }
    const choice = /^(\d+)\.\s+(.*)$/.exec(text), row = /^(\S.*?)\s{2,}(\S.*)$/.exec(text), first = text.split(" ")[0]!;
    if (choice) begin({ kind: "choice", n: Number(choice[1]), text: tidy(choice[2]!) }, indent, line);
    else if (!indent && HEAD.test(text) && /[A-Z]{3}/.test(text)) begin({ kind: "head", text: text.replace(/\s+/g, " ") }, indent, line);
    else if (row) begin({ kind: "row", term: row[1]!, text: tidy(row[2]!) }, indent, line);
    else if (indent && names.has(first) && first !== text) begin({ kind: "row", term: first, text: tidy(text.slice(first.length)) }, indent, line);
    else begin(indent ? { kind: "item", text: tidy(text) } : { kind: "para", text: tidy(text) }, indent, line);
  }
  return out;
}

/** The spaces between two things in a column, told by a dot. */
const tidy = (s: string) => s.trim().replace(/\s{2,}/g, "  ·  ").replace(/\s+/g, " ");

/** Whether a line goes on from the one before it: set in under it, or broken off by the terminal's edge. */
function carriesOn(was: Open, line: string, indent: number): boolean {
  if (was.block.kind === "row") return indent > was.indent + 2;
  if (indent > was.indent && was.block.kind === "para") return false;
  if (indent < was.indent || /^(?:\d+\.|-)\s/.test(line.trim())) return false;
  // Its later lines are set in under it, and this one is back at its margin: another thing (the people in the papers ran together, 2026-12-30).
  if (was.hangs && indent <= was.indent) return false;
  const broken = was.last.length + 1 + line.trim().split(" ")[0]!.length > FULL || !/[.?!:;)"”’\]]$/.test(was.last);
  // A line set in further belongs to what it is under, unless that was a heading of its own ("6 July, from him to you:").
  return indent > was.indent ? !was.last.endsWith(":") : broken && !/\S\s{3,}\S/.test(line);
}

/** What stands in the officers' words in place of a reading that is on the paper: short ones are said there as well. */
export const FOLD_LINES = 4;
export const FOLD_CHARS = 420;
export function folds(lines: readonly string[]): boolean {
  const said = lines.flatMap((l) => l.split("\n")).filter((l) => l.trim());
  return said.length > FOLD_LINES || said.join(" ").length > FOLD_CHARS;
}

/** Where a reading stands among the lines printed: the index of its first; null if it is not there whole. */
export function placeIn(lines: readonly string[], of: readonly string[]): number | null {
  if (!of.length) return null;
  for (let i = 0; i + of.length <= lines.length; i++) if (of.every((l, k) => lines[i + k] === l)) return i;
  return null;
}
