/**
 * Closed questions put to Jev about a text the player wrote (in-your-own-words.md): the questions as data, and the answers as numbers. Pure, so that
 * a scene (src/exercise) can hold its questions and read the answers without knowing who asks them; the asking is `src/command/ask.ts`.
 *
 *   const Q = { chief: choice("To whom ...?", { people: "To the crew ...", self: "To the captain ..." }), boast: score("How highly ...?", ["...", "..."]), insult: yesNo("The letter insults ...") };
 *   const a = await ask({ captains_letter: text }, Q);   // Answers<typeof Q> | null
 *   a.chief.choice; a.chief.probabilities.people; a.boast (its mean level, from 0); a.insult (0 to 1)
 */
export interface ChoiceQuestion<L extends string = string> { type: "choice"; instructions: string; criteria: Record<L, string> }
export interface ScoreQuestion { type: "score"; instructions: string; criteria: string[] }
export interface YesNoQuestion { type: "noul"; instructions: string }
export type Question = ChoiceQuestion | ScoreQuestion | YesNoQuestion;
export type Questions = Record<string, Question>;

/** The answer to a choice: the likeliest, and how likely each is. */
export interface Chosen<L extends string = string> { choice: L; probabilities: Record<L, number> }
/** A choice is answered by `Chosen`; a score by its mean level, from 0; a yes or no by how likely yes is. */
export type Answer<Q extends Question> = Q extends ChoiceQuestion<infer L> ? Chosen<L> : number;
export type Answers<Q extends Questions> = { [K in keyof Q]: Answer<Q[K]> };

/** Asks a set of questions about a text, all at once. `about` is the text, named, with anything else he must know. Null when it cannot be read: no key, no line, too slow. */
export type Ask = <Q extends Questions>(about: Record<string, string>, questions: Q) => Promise<Answers<Q> | null>;

export const choice = <L extends string>(instructions: string, criteria: Record<L, string>): ChoiceQuestion<L> => ({ type: "choice", instructions, criteria });
/** The levels described in words, the lowest first. */
export const score = (instructions: string, criteria: string[]): ScoreQuestion => ({ type: "score", instructions, criteria });
export const yesNo = (instructions: string): YesNoQuestion => ({ type: "noul", instructions });

/** Nobody to ask: a scene played without a key. */
export const askNobody: Ask = async () => null;
