/**
 * The player's own files, out of the browser and back (docs/design/the-public-site.md, "Saves"): his career with the day he has at sea, and the record of a game. Pure: the
 * store is keep.ts's, and the page's part is papers.ts.
 */
export const SAVE_KIND = "at-your-peril save", SAVE_VERSION = 1;
export interface SaveFile { kind: typeof SAVE_KIND; v: number; made: string; files: Record<string, string> }

/** A save's own name: under the folder, a plain file of the game's, and nothing else. */
const NAME = /^[A-Za-z0-9_-]+(\.(levels|career|day))?\.json$/;
/** More than any save has been, by a long way. */
export const MOST = 20 << 20;

export function saveFile(folder: string, files: readonly [string, string][], now: Date): string {
  return JSON.stringify({ kind: SAVE_KIND, v: SAVE_VERSION, made: now.toISOString(), files: Object.fromEntries(files.map(([p, t]) => [p.slice(folder.length), t])) } satisfies SaveFile, null, 1) + "\n";
}
/** The files in it, by their paths; or why it is not one that can be put back. */
export function readSaveFile(folder: string, text: string): { files: [string, string][] } | { error: string } {
  const no = (error: string) => ({ error });
  if (text.length > MOST) return no("That file is too large to be a save of this game.");
  let f: Partial<SaveFile> | null;
  try { f = JSON.parse(text) as Partial<SaveFile> | null; } catch { return no("That file is not a save of this game."); }
  if (f?.kind !== SAVE_KIND || !f.files || typeof f.files !== "object") return no("That file is not a save of this game.");
  if (f.v !== SAVE_VERSION) return no("That save was made by a later making of the game than this one. Load this page again, and then try it.");
  const files = Object.entries(f.files);
  if (!files.length) return no("There is nothing in that save.");
  for (const [name, t] of files) {
    if (!NAME.test(name) || typeof t !== "string") return no("That file is not a save of this game.");
    try { JSON.parse(t); } catch { return no("That save is damaged, and cannot be put back."); }
  }
  return { files: files.map(([n, t]) => [folder + n, t]) };
}

export interface GameRecord { path: string; level: string; when: string; typed: number }
/** What a journal is of, from its name (`<time>-<level>.jsonl`) and its lines. */
export function recordOf(path: string, text: string): GameRecord {
  const m = /(\d{4}-\d\d-\d\d)T(\d\d)-(\d\d)-\d\d-(.+)\.jsonl$/.exec(path);
  return { path, level: m?.[4] ?? "", when: m ? `${m[1]} ${m[2]}:${m[3]}` : "", typed: text.split("\n").filter((l) => l.startsWith('{"v":1,"wall"')).length };
}
