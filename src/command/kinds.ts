/**
 * A vessel named by her kind (T150 item 5, the user, 2026-12-20): "the chasse-marée" means any sail of that kind in
 * sight, named or not. One fits: she is meant, and the line is read with her own name for the kind. Several fit: the
 * officer asks which, by bearing and range, with her name if known ("Would that be the Marie-Jeanne, three cables to
 * the north-west, or the chasse-marée, eight cables to the south-east, sir?"); the line is kept with "her" for the
 * kind, and the answer, by name, letter or bearing, completes it (session.ts, `completeClarified`).
 */
import type { ParseContext } from "./context.ts";

/** One sail of a kind in sight: her id, the name the parser reads her by ("sail b", "marie jeanne"), and the officer's words. */
export interface OfKind { id: string; call: string; say: string; way: string; /** Her letter, while the page shows it. */ letter?: string }

export type KindRead = { text: string } | { ask: string; complete: string; ways: Record<string, string> };

/** The line with a bare kind word read as the one sail of it in sight, or the question which, when several are. */
export function kindRead(text: string, ctx: ParseContext): KindRead {
  const kinds = ctx.kinds;
  if (!kinds) return { text };
  // The longer names a mark has ("chasse maree on the lee bow"): a line naming one is precise already.
  const longer = ctx.marks.flatMap((m) => [m.name, ...m.aliases]).map((n) => n.toLowerCase().replace(/^the /, "").replace(/-/g, " ").normalize("NFD").replace(/[̀-ͯ]/g, ""));
  for (const [word, ofKind] of Object.entries(kinds).sort((a, b) => b[0].length - a[0].length)) {
    const re = new RegExp(`\\bthe ${word}\\b(?!'s)`);
    if (!re.test(text) || !ofKind.length) continue;
    if (longer.some((n) => n.length > word.length && n.includes(word) && text.includes(n))) continue;
    if (ofKind.length === 1) return { text: text.replace(re, ofKind[0]!.call) };
    // The officers never say the letters (T150); the control's note does, or four chasse-marées to the north-west are not to be told apart (mission-1-newcomer.md).
    const letters = ofKind.flatMap((k) => k.letter ?? []).sort();
    const says = ofKind.map((k) => k.say);
    const ask = `Would that be ${says.slice(0, -1).join(", ")}, or ${says[says.length - 1]}, sir?${letters.length ? ` (or by her letter: ${letters.join(", ")})` : ""}`;
    return { ask, complete: text.replace(re, "her"), ways: Object.fromEntries(ofKind.map((k) => [k.way, k.call])) };
  }
  return { text };
}

/** The sail an answer names by the bearing the officer gave ("the one to the north west"), as the parser reads her. */
export function wayAnswered(answer: string, ways: Record<string, string>): string | null {
  const m = /\b(?:(north|south)(?: (east|west))?|east|west)\b/.exec(answer.toLowerCase().replace(/-/g, " "));
  if (!m) return null;
  return ways[m[0]] ?? null;
}

/** The period's words for one of several, put as the name the parser reads her by (T150): "the headmost chasse-marée". */
export function pickRead(text: string, ctx: ParseContext): string {
  const picks = ctx.picks;
  if (!picks) return text;
  for (const key of Object.keys(picks).sort((a, b) => b.length - a.length)) {
    // "The nearest", with nothing after it, is the nearest of all; "the nearest sail" is a stranger, and has her own name (context.ts).
    const re = key === "nearest vessel" ? /\bthe nearest(?: (?:vessel|ship|one|1|of them))?$/ : new RegExp(`\\bthe ${key}(?: of them| one| sail| ship| vessel)?\\b`);
    if (re.test(text)) text = text.replace(re, picks[key]!);
  }
  return text;
}
