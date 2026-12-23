/** Words turned over a page at a time, and the line that is sent back for what the captain says (tools/slides). Pure. */

export type Leaf = string[];

const even = (s: string) => (s.match(/["“”]/g) ?? []).length % 2 === 0;

/** A paragraph's sentences; `anywhere` breaks inside a speech too. */
function sentences(p: string, anywhere: boolean): string[] {
  const out: string[] = [];
  let held = "";
  for (const s of p.split(/(?<=[.!?]["”]?)\s+/)) {
    held = held ? `${held} ${s}` : s;
    if (anywhere || even(held)) { out.push(held); held = ""; }
  }
  if (held) out.push(held);
  return out;
}

/** The paragraphs on as few pages as hold them, broken between paragraphs, or at the end of a sentence if one is too long for any page. */
export function leaves(paragraphs: readonly string[], fits: (ps: readonly string[]) => boolean): Leaf[] {
  const out: Leaf[] = [];
  let page: string[] = [];
  const turn = () => { if (page.length) out.push(page); page = []; };
  const broken = (p: string, anywhere: boolean) => {
    let held = "";
    for (const s of sentences(p, anywhere)) {
      const next = held ? `${held} ${s}` : s;
      if (fits([...page, next])) { held = next; continue; }
      if (held) page.push(held);
      turn();
      held = "";
      if (fits([s]) || anywhere) held = s; else { broken(s, true); if (page.length) held = page.pop()!; }
    }
    if (held) page.push(held);
  };
  for (const p of paragraphs.filter(Boolean)) {
    if (fits([...page, p])) { page.push(p); continue; }
    turn();
    if (fits([p])) page.push(p); else broken(p, false);
  }
  turn();
  return out;
}

/** The most the server takes of his own words, in letters. */
export const MOST = 1200;
export const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();

/** Something done and not said, "(Look out of the window.)": it goes at once. */
export const isAct = (choice: string): boolean => /^\(.*\)$/.test(choice.trim());

/** The line for these words: a wording's number if it was left as it was given, or `=` and the words. */
export function answerLine(words: string, choices: readonly string[], insist = false): string {
  const said = oneLine(words).slice(0, MOST), n = choices.findIndex((c) => oneLine(c) === said);
  return n >= 0 && !insist ? String(n + 1) : `=${said}`;
}

/** Straight marks of speech made round ones: opened at the beginning and after a space, a dash or a bracket, closed anywhere else. */
export const curly = (s: string): string =>
  s.replace(/(^|[\s([\u2013\u2014-]|[“‘])"/g, "$1“").replace(/"/g, "”").replace(/(^|[\s([\u2013\u2014-]|“)'/g, "$1‘").replace(/'/g, "’");

export interface Told { who: string; words: string }
/** What is new in a frame of the talk, in the order it is told, and what came of it all, which is told after that. */
export function inOrder(f: { beat: string; lines: string[]; said?: string[]; told?: Told[] }): { now: string[]; after: string[] } {
  const said = f.said ?? [];
  if (f.beat === "done" && said.length) return { now: f.told ? f.told.map((l) => l.words) : said, after: f.lines.filter((l) => !f.told?.some((t) => t.words === l)) };
  return { now: f.told ? f.told.map((l) => l.words) : [...f.lines, ...said], after: [] };
}

/** The sides of a letter with the last of them not left nearly empty: it takes paragraphs from the side before until it is two fifths full, if it may. */
export function evened<P>(sides: readonly P[][], long: (ps: readonly P[]) => number, room: number): P[][] {
  const out = sides.map((s) => [...s]), last = out.at(-1), before = out.at(-2);
  while (last && before && before.length > 1 && long(last) < room * 0.4) {
    const p = before.at(-1)!;
    if (long([p, ...last]) > room || long(before.slice(0, -1)) < long([p, ...last])) break;
    last.unshift(before.pop()!);
  }
  return out;
}
