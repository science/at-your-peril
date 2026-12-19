/**
 * The officer's answer to a landsman's order (T108, docs/design/words-aboard.md): his acknowledgement names the sea's
 * word, and the first time in a game for each landsman's word he adds a word of it, short and plain, never a refusal.
 */
import { landsmanRow } from "../command/landsman.ts";
import type { Session } from "./session.ts";

const NUMBERS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve",
  "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];

/** The sea's line as the officer says it: figures the parser made of the captain's words said as words again. */
export function spokenLine(sea: string): string {
  const said = sea
    .replace(/\b1 (point|degree)\b/g, "a $1")
    .replace(/\b(\d+) (points?|degrees?)\b/g, (m, n: string, unit: string) => (Number(n) <= 20 ? `${NUMBERS[Number(n)]} ${unit}` : m));
  return said.charAt(0).toUpperCase() + said.slice(1);
}

/**
 * The lines answered to a landsman's order, the first spoken line put in the sea's words: the sea's line said where his
 * answer does not already name the sea's word, and the word of it added once a game for each landsman's word.
 */
export function inSeaWords(s: Session, out: string[], used: { words: string[]; sea?: string }): string[] {
  const i = out.findIndex((l) => /^[A-Z][a-z]+(?: [a-z]+)*: /.test(l));
  if (i < 0) return out;
  const colon = out[i]!.indexOf(": ");
  const who = out[i]!.slice(0, colon + 2);
  let said = out[i]!.slice(colon + 2);
  const rows = used.words.map(landsmanRow).filter((r) => r !== undefined);
  // An answer that is no "aye aye" (he cannot, and says why) is not given the sea's line as though the order were taken
  // (the agent's UAT, 2026-12-19: "Make more sail, sir. She has every stitch she owns set, sir.").
  if (used.sea && /\baye aye\b/i.test(said) && rows.some((r) => !said.toLowerCase().includes(r.word))) {
    const sea = spokenLine(used.sea);
    said = /^Aye aye, sir\b/.test(said) ? said.replace(/^Aye aye, sir/, `${sea}, aye aye, sir`) : `${sea}, sir. ${said}`;
  }
  const told = (s.seaWordsSaid ??= new Set());
  const notes = rows.filter((r) => !told.has(r.id) && r.note).map((r) => r.note!);
  for (const r of rows) told.add(r.id);
  if (notes.length) said = `${said} ${notes.join(" ")}`;
  return out.map((l, k) => (k === i ? who + said : l));
}
