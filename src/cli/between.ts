/**
 * What is told between levels, as a paper for the page (docs/design/all-on-the-page.md, P2): the level menu, his papers, the pages and scenes of the
 * career, the evening's report, the mornings of the week. There is no ship and nobody speaking aboard, so all of it is read; and where he is asked
 * something, each number offered is a button that sends the number, and Enter is one that sends an empty line. What is typed stays what is kept.
 */
import { DEFAULT_NAME } from "../exercise/career.ts";
import type { PaperButton, Reading } from "../present/reading.ts";

const CHOICE = /^\s*\d+\.\s/;
/** What the terminal says in brackets may be typed, with the button for each: only the words that the career's prompts and the menu use. */
const TYPED: readonly [RegExp, (m: RegExpExecArray) => PaperButton][] = [
  [/^\(Enter for the next page/m, () => ({ words: "The next page", line: "" })],
  [/^\(Enter to go on deck/m, () => ({ words: "Go on deck", line: "" })],
  [/^\(Enter to go on[.;]/m, () => ({ words: "Go on", line: "" })],
  [/\(Enter for (?!the next page)([^)]+)\)/, (m) => ({ words: m[1]!, line: "" })],
  [/\bskip to go to sea/, () => ({ words: "Go to sea", line: "skip" })],
  [/\bcouncil to call the officers/, () => ({ words: "Call the officers", line: "council" })],
  [/\bback for the chart\b/, () => ({ words: "Back to the chart", line: "back" })],
  [/\bpapers to read your\s+papers/, () => ({ words: "Your papers", line: "papers" })],
];

/** Lines told between levels as a paper; undefined for a word or two in brackets ("(Choose 1 to 3.)"), which leaves the paper before them lying. `picture`: the one that belongs to the page with that heading. */
export function betweenPaper(lines: readonly string[], picture?: { title: string; shows: string } | null): Omit<Reading, "lines"> | undefined {
  const said = lines.flatMap((l) => l.split("\n")).filter((l) => l.trim());
  if (!said.length || said.every((l) => /^\(.*\)$/.test(l.trim())) || (said.length === 1 && !said[0]!.includes("?"))) return undefined;
  const text = said.join("\n"), menu = said.some((l) => l.startsWith("Choose a level:"));
  const head = said.find((l) => /^[^a-z(]*[A-Z]{3}[^a-z(]*(\s*\(.*\))?$/.test(l))?.replace(/\s*\(.*\)$/, "").trim();
  const buttons = TYPED.flatMap(([re, make]) => { const m = re.exec(text); return m ? [make(m)] : []; });
  // His name is asked for in words of his own: the field has the name that stands if he gives none, and Enter needs no button beside it.
  const field = /^Your name, sir/m.test(text) ? { words: "That is my name", label: "Your name", empty: DEFAULT_NAME } : undefined;
  if (field) return { title: "Your name", choose: "", field };
  if (menu) buttons.push({ words: "Your papers", line: "papers" }, { words: "Leave the game", line: "quit" });
  return {
    title: menu ? "The levels" : !head ? "Your career" : /^THE PAPERS OF/.test(head) ? "Your papers" : head,
    ...(said.some((l) => CHOICE.test(l)) || buttons.length || said.at(-1)!.includes("?") ? { choose: "" } : {}),
    ...(buttons.length ? { buttons } : {}),
    ...(picture && picture.title === head ? { shows: picture.shows } : {}),
  };
}
