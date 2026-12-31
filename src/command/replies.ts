/**
 * The captain's reply to a question an officer put to him. His usual words are read offline from
 * exact phrases; his own words go to Jev, with the officer's question beside them. As in the
 * order parser, Jev's top answer is taken when it is confident, never sampled: the captain's
 * meaning is not a matter of chance (decide.ts).
 *
 * The kinds of answer, and what each does to the officer, are in orders/officers.ts (ReplyKind).
 * "order" means the words are an order of his own, which answers the question as an order does;
 * "unclear" means neither.
 */
import { REPLY_KINDS, type ReplyKind } from "../orders/officers.ts";
import type { ChoiceAnswer } from "./jev.ts";
import type { Providers } from "./interpret.ts";

export type ReplyLabel = ReplyKind | "order" | "unclear";

/** What Jev chooses between, with descriptions and example phrasings. "unclear" last: Jev leans toward the first options. */
export const REPLY_OPTIONS: Record<ReplyLabel, string> = {
  yes: "Yes: he agrees to the officer's proposal and wants it done: 'aye', 'make it so', 'very well, do so'.",
  no: "No: he declines the proposal for now, and says nothing more about it: 'no', 'leave her as she is', 'not now'.",
  noted: "He declines because he already knows of the matter and means to go on as he is: 'I know it', 'I see it, I mean to pass close', 'I'm aware of it, thank you'.",
  silence: "He declines and tells the officer to say no more about this matter: 'say no more of it', 'I'll hear no more about that buoy', 'not another word'.",
  "silence-kind": "He tells the officer not to report matters of this kind to him at all from now on: 'don't trouble me with such things', 'I want no more reports about the sails'.",
  order: "He does not answer the question but gives an order of his own instead: 'steer south', 'heave to', 'make sail topsails'.",
  unclear: "The words neither answer the question nor give an order, or their meaning is unclear.",
};
export const REPLY_LABELS = Object.keys(REPLY_OPTIONS) as ReplyLabel[];

/** Take Jev's answer at or above this probability. Below it the reply is unclear. */
export const REPLY_ACCEPT = 0.6;

const PHRASES: Record<ReplyKind, string[]> = {
  yes: ["yes", "y", "aye", "aye aye", "make it so", "very well", "very good", "do so", "do it", "carry on", "if you please", "by all means",
    // As people say it now, who have been a minute at sea (learning-the-ropes.md).
    "yes please", "please do", "please", "ok", "okay", "sure", "yeah", "yep", "go ahead", "of course", "certainly", "all right", "alright", "fine", "good idea", "agreed"],
  no: ["no", "leave them", "leave it", "leave her", "leave her be", "leave her as she is", "not now", "not yet", "as you were", "no thank you", "no thanks", "nope", "never mind",
    "stand on", "stand on as we are", "hold your course", "keep your course"],
  noted: ["i know", "i know it", "i see it", "i see her", "i have it", "i have seen it", "i mean to", "i mean it", "i intend it", "i intend to",
    "i'm aware", "i am aware", "i'm aware of it", "i am aware of it", "noted", "i know what i'm about", "i have it in hand"],
  silence: ["say no more", "say no more of it", "no more of it", "not another word", "that will do", "that'll do", "don't speak of it again",
    "do not speak of it again", "i'll hear no more of it", "i will hear no more of it", "hold your tongue"],
  "silence-kind": ["don't trouble me with such things", "do not trouble me with such things", "i'll hear no more of such things",
    "i will hear no more of such things", "no more reports of that kind", "spare me such reports", "don't trouble me with that again",
    "do not trouble me with that again"],
};

/**
 * A plain yes or no with words that only enlarge on it (J6's UAT): "yes, bend them" (a short yes naming the matter by
 * a pronoun), "no, she'll do as she is" (a no with its reason). Words that could be an order of their own are not
 * taken: "no, steer south" is read as the order.
 */
function enlarged(ps: string[]): ReplyKind | null {
  const [first, ...rest] = ps;
  const lead = REPLY_KINDS.find((k) => PHRASES[k].includes(first!));
  if ((lead !== "yes" && lead !== "no") || !rest.length) return null;
  const words = (p: string) => p.split(/\s+/).length;
  if (lead === "yes") return rest.every((p) => words(p) <= 4 && /\b(?:them|it|her|that|those|so)$/.test(p)) ? "yes" : null;
  return rest.every((p) => words(p) <= 8 && /^(?:she|she'll|she's|it|it'll|it's|we|we'll|we're|they|they'll|i|i'll|i'd|that|that'll|there's|not)\b/.test(p)) ? "no" : null;
}

/** The captain lifts every silence: "you may speak freely". */
const SPEAK_FREELY = ["speak freely", "you may speak freely", "speak your minds", "you may speak your minds", "report as you see fit", "you may report as you see fit"];

/** The strongest answer wins when a no comes with more: "no, I know it" is noted. */
const STRENGTH: Record<ReplyKind, number> = { yes: 0, no: 1, noted: 2, silence: 3, "silence-kind": 4 };

/** The parts of a reply, lower case, with "sir", "gentlemen" and "Mr Hale" taken off. */
function parts(text: string): string[] {
  const address = /(?:\s+|^)(?:sir|gentlemen|mister \w+|mr\.? \w+)$/;
  return text.toLowerCase().replace(/[’]/g, "'").replace(/[.!,;]/g, ",").split(",")
    .map((x) => x.trim().replace(address, "").trim()).filter(Boolean);
}

/** A reply in the captain's usual words, or null if the words are anything else. */
export function replyOffline(text: string): ReplyKind | null {
  const ps = parts(text);
  if (!ps.length) return null;
  const kinds = ps.map((p) => REPLY_KINDS.find((k) => PHRASES[k].includes(p)) ?? null);
  if (kinds.some((k) => k === null)) return enlarged(ps);
  const ks = kinds as ReplyKind[];
  if (ks.includes("yes") && ks.some((k) => k !== "yes")) return null; // yes and no together
  return ks.reduce((a, b) => (STRENGTH[b] > STRENGTH[a] ? b : a));
}

/**
 * The question's own words given back as the answer: "Shall I make sail?", "yes, make sail" or "make sail" (a playtest,
 * 2026-12-26: "What sail shall I make, sir?"). Not where the question offers a choice of two.
 */
export function saidOver(asked: string, text: string): boolean {
  const q = /\bshall (?:i|we) ([^?.]+)\?(?: \([^)]*\))?\s*$/i.exec(asked)?.[1];
  if (!q || /\bor\b/.test(q)) return false;
  const bare = (t: string) => parts(t).filter((p) => p !== "sir").join(" ");
  return bare(q) === bare(text).replace(/^(?:yes|aye|by all means|do)(?: and)? (?=\S)/, "").replace(/^and /, "");
}

/** The captain tells his officers they may speak freely again. */
export const isSpeakFreely = (text: string): boolean => {
  const ps = parts(text);
  return ps.length > 0 && ps.every((p) => SPEAK_FREELY.includes(p));
};

/** The request for a reply: also the key its recorded answer is filed under. */
export function replyRequest(asked: string, said: string) {
  return {
    state: { officer_asked: asked, captain_replies: said },
    questions: {
      reply: {
        type: "choice" as const,
        instructions: "The captain of a sailing warship, about 1800, answers a question one of his officers has just put to him. What is his answer?",
        criteria: { ...REPLY_OPTIONS },
      },
    },
  };
}

/** Jev's top answer when it is confident; otherwise unclear. */
export function decideReply(a: ChoiceAnswer<ReplyLabel>): ReplyLabel {
  return (a.probabilities[a.choice] ?? 0) >= REPLY_ACCEPT ? a.choice : "unclear";
}

export interface ReplyReading {
  label: ReplyLabel;
  /** Which tier read it; null if none could. */
  tier: "lexicon" | "jev" | null;
  /** Jev's answer, for the journal. */
  jev?: ChoiceAnswer<ReplyLabel>;
}

/** Read the captain's reply: his usual words offline, then Jev if he has a key for it. */
export async function interpretReply(said: string, asked: string, providers: Providers): Promise<ReplyReading> {
  const offline = replyOffline(said);
  if (offline) return { label: offline, tier: "lexicon" };
  if (!providers.jev?.classifyReply) return { label: "unclear", tier: null };
  const jev = await providers.jev.classifyReply(asked, said);
  return { label: decideReply(jev), tier: "jev", jev };
}
