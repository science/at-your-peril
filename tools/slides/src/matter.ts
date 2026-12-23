/** The rules of the letter's page that can be told without a page (tools/slides): what may be chosen for a matter, where a figure goes, whose name goes where. Pure. */
import type { Part } from "../../scene/src/hands.ts";

export interface Offer { words: string; his: boolean }
const tidy = (s: string) => s.replace(/\s+/g, " ").trim();

/** What a matter may be: the clerk's wordings, and after them whatever he has written for it himself, the last of it last. All go by their numbers. */
export function offers(choices: readonly string[], owns: readonly string[], most = 3): Offer[] {
  const his = [...new Set(owns.map(tidy))].filter((o) => o && !choices.some((c) => tidy(c) === o)).slice(-most);
  return [...choices.map((words) => ({ words, his: false })), ...his.map((words) => ({ words, his: true }))];
}
/** Which of them is on the paper; -1, if none is. */
export const onPaper = (os: readonly Offer[], text: string): number => (tidy(text) ? os.findIndex((o) => tidy(o.words) === tidy(text)) : -1);

/** Where a figure goes that he strikes: only into a paragraph that he has opened himself, and has begun. */
export const figureGoes = (at: { open: boolean; text: string }): "wordings" | "paper" => (at.open && at.text.trim() ? "paper" : "wordings");

/**
 * What he types before the paper is open to him is held, and goes on it when it is: what is held once `key` is struck, so many milliseconds after the
 * last; null, if the key is not of that kind. A figure has other work to do, unless he is in the middle of a sentence.
 */
export function heldKey(held: string, key: string, since: number): string | null {
  if (key === "Backspace") return held ? held.slice(0, -1) : null;
  if ([...key].length !== 1) return null;
  if (/[\s\d]/.test(key)) return held && since < 1500 ? held + key : null;
  return since > 8000 ? key : held + key;
}

/** His own words, short enough to be known again in a list. */
export const inShort = (s: string, most = 96): string => (tidy(s).length > most ? `${tidy(s).slice(0, most - 4).replace(/\s+\S*$/, "")} ...` : tidy(s));

/** A letter and the name that goes under it, which he signs himself when the rest of it is copied. */
export function signature(parts: readonly Part[]): { letter: Part[]; name: string } {
  return { letter: parts.filter((p) => p.kind !== "sign"), name: parts.find((p) => p.kind === "sign")?.words ?? "" };
}

/** How the letter's end leads to the talk: the address with the word for how the letter spoke of Mr Ashby put on the end of it. Only a page's address will do. `rooms`: the inn of tools/scene, served on the same machine at its usual port. */
export function winterAfter(then: string | null, word: string | undefined, here: string): string | null {
  if (!then || !word) return null;
  try {
    const at = new URL(here), to = new URL(then === "rooms" ? `http://${at.hostname}:5190/?look=mix&talk=${word}` : then + word, here);
    // For the page that he comes to, which need not begin as if nothing had gone before.
    to.searchParams.set("from", "letter");
    return /^https?:$/.test(to.protocol) ? to.href : null;
  } catch { return null; }
}
