/**
 * The career's opening, before a career level (the-first-command.md, K): with no career saved, the
 * captain is asked his name and the career is begun and saved; then the narrative pages are read one
 * at a time, Enter for the next, "skip" to go straight to sea. A plain state machine, so that the
 * terminal loop (main.ts) only passes it lines and prints what it returns.
 */
import { DEFAULT_NAME, newCareer, type Career } from "../exercise/career.ts";
import { introPages, type IntroPage } from "../exercise/intro.ts";
import type { CareerStore } from "./saves.ts";

export interface Pager {
  stage: "name" | "pages" | "done";
  career: Career | null;
  pages: IntroPage[];
  page: number;
  store: CareerStore | null;
}

const NEXT = "(Enter for the next page; skip to go to sea.)";
const LAST = "(Enter to go on deck.)";
const NAME_Q = `Your name, sir, as it stands on your commission? (Enter for ${DEFAULT_NAME})`;

function pageLines(p: Pager): string[] {
  const pg = p.pages[p.page]!;
  const last = p.page === p.pages.length - 1;
  return ["", `${pg.title.toUpperCase()}  (${p.page + 1} of ${p.pages.length})`, "", ...pg.lines, "", last ? LAST : NEXT];
}

function toPages(p: Pager, career: Career): string[] {
  p.career = career;
  p.pages = introPages(career);
  p.stage = "pages";
  p.page = 0;
  return pageLines(p);
}

/** Open the opening: the name asked if no career is saved, else the first page of the career saved. */
export function openPager(store: CareerStore | null): { pager: Pager; lines: string[] } {
  const pager: Pager = { stage: "name", career: null, pages: [], page: 0, store };
  const saved = store?.load() ?? null;
  if (saved) return { pager, lines: [`The career of ${saved.name}, commander.`, ...toPages(pager, saved)] };
  return { pager, lines: ["", NAME_Q] };
}

/** One line typed during the opening: what to print, and whether the level may now begin. */
export function pagerLine(p: Pager, line: string): { lines: string[]; done: boolean } {
  const said = line.trim();
  if (p.stage === "name") {
    const name = said.replace(/\s+/g, " ") || DEFAULT_NAME;
    const career = newCareer(name);
    p.store?.save(career);
    return { lines: toPages(p, career), done: false };
  }
  if (p.stage === "pages" && said.toLowerCase() !== "skip" && p.page < p.pages.length - 1) {
    p.page++;
    return { lines: pageLines(p), done: false };
  }
  p.stage = "done";
  return { lines: [], done: true };
}
