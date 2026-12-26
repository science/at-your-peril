/**
 * What the captain means when he speaks for himself in a scene of the lightbox (T219; the-lightbox.md, "In his own words"). The book says where he may, and what may be meant there
 * (`Own`, lightbox.ts). Whoever is asked (Jev, `src/command/ask.ts`) says which of those it is, and how likely each is; the rules here turn that into a `Heard`, and the engine plays it.
 * Pure but for the asking.
 *
 * The rule that everything here serves: a wrong guess is never carried out. The meaning is drawn from the likely ones by the odds given, on dice fixed by the career, the place and the
 * words, and it is done only if it was surely meant. So the plainer he speaks the surer he is understood, what he seems to have decided he is asked outright, a line that might be either of two things is asked again, and the same words in
 * the same career are always taken the same way.
 */
import { choice, yesNo, type Answers, type Ask } from "../core/questions.ts";
import { Rng } from "../core/rng.ts";
import { wordsSeed } from "../core/words.ts";
import { frameOf, ownOf, type Heard, type Play } from "./lightbox.ts";

/** As likely as this, and it is done: a question, which is answered and there an end; and anything that decides something or moves somebody. Less likely than the last, and it is not thought of (docs/review/jev-own-words). */
export const SURE = 0.5, DECIDED = 0.8, POSSIBLE = 0.2;
const barOf = (p: Play, act: string): number => { if (p.checked === act) return SURE; const a = p.book.acts[act]; return ownOf(p)?.means.find((m) => m.act === act)?.sure ?? (a && !(a.stays && !a.effects) ? DECIDED : SURE); };
/** Less sense than this in it, and it is not made out. */
const SENSE = 0.2;
/** The longest thing he may say (letters). */
export const LONGEST = 600;

/** What is asked about them, just now; null where he may not speak for himself. The wording was tried (docs/review/jev-own-words): a word changed is a new trial. */
export function questionsOf(p: Play) {
  const own = ownOf(p); if (!own) return null;
  return {
    meant: choice<string>("Read what has just been said to the captain, and what the captain answers. What does the captain chiefly mean by his answer?", {
      ...Object.fromEntries(own.means.map((m) => [m.act, called(p, m.meant)])),
      unforeseen: "Something that makes sense, but is about another matter, and is none of the other things listed here.",
      unclear: "Nothing certain: he only hesitates or makes a noise, or says a bare yes or no that does not settle which he means, or what he says has no sense in it.",
    }),
    sense: yesNo("The captain's answer makes sense as something said in this conversation."),
  };
}
export type Read = Answers<NonNullable<ReturnType<typeof questionsOf>>>;

/** Everybody in it by his name, but the captain by the book's: the player may have given him his own, and that is sent to nobody. */
const called = (p: Play, words: string): string => words.replace(/\{(\w+)\}/g, (all, n: string) => (n === "captain" ? p.book.names.captain : p.names[n]) ?? all);
/** What is sent with the questions: the matter, what was said to him last, and what he says; and, if the moment has waited for him, what had been said before that. */
export function aboutOf(p: Play, words: string): { the_matter: string; earlier?: string; said_to_the_captain: string; captain_answers: string } {
  const f = frameOf({ ...p, waits: undefined, names: { ...p.names, captain: p.book.names.captain ?? "" } }), told = f.lines.map((l) => l.words).join(" "), last = f.answer?.words ?? "", matter = called(p, ownOf(p)?.matter ?? "");
  return p.waits ? { the_matter: matter, earlier: told, said_to_the_captain: last, captain_answers: words } : { the_matter: matter, said_to_the_captain: [last, told].filter(Boolean).join(" "), captain_answers: words };
}

/** The answers made into what he meant. */
export function meantBy(p: Play, a: Read, seed: number): Omit<Heard, "words"> {
  const likely = Object.entries(a.meant.probabilities).filter(([, x]) => x >= POSSIBLE); if (!likely.length || a.sense < SENSE) return { act: null };
  const [it, odds] = likely[new Rng(seed).weighted(likely.map(([, x]) => x))]!;
  if (it === "unforeseen") return { act: null, beside: true };
  return it === "unclear" || odds < SURE ? { act: null } : odds < barOf(p, it) ? { act: null, seems: it } : { act: it };
}

/** His own words read, by whoever is asked; null when nobody answers, and then what is written there still stands. `seed`: the career's. */
export async function readIn(p: Play, words: string, ask: Ask, seed = 0): Promise<Heard | null> {
  const text = words.replace(/\s+/g, " ").trim().slice(0, LONGEST), q = questionsOf(p); if (!q || !text) return null;
  const a = await ask({ ...aboutOf(p, text) }, q);
  return a && { words: text, ...meantBy(p, a, wordsSeed(`${seed} ${p.book.id} ${p.at} ${text}`)) };
}

/** His own words as they were read, made a line that can be kept and typed again; and that line taken back, or null if it is anything else. */
export const keptLine = (h: Heard): string => `~${JSON.stringify(h)}`;
export function heardIn(line: string): Heard | null {
  if (!line.startsWith("~{")) return null;
  try { const h = JSON.parse(line.slice(1)) as Partial<Heard>; return typeof h.words === "string" && (h.act === null || typeof h.act === "string") ? { words: h.words, act: h.act, ...(h.beside ? { beside: true } : {}), ...(typeof h.seems === "string" ? { seems: h.seems } : {}) } : null; } catch { return null; }
}
