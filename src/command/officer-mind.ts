/**
 * Jev as judge of the officers' choices (docs/design/orders-as-aims.md, A7; T247): the question put to him, and his answer.
 *
 * - **One request for each choice**, its state in words (`src/present/judged-words.ts`): what the officer knows, never what the coded rule would do.
 * - **The options are put both ways about**, as two questions of the one request, and the mean of the two taken: Jev leans toward the
 *   option that comes first (docs/references/jev.md), and Jev answers each question by itself, so the leaning falls out.
 * - **The answer is drawn, never taken from the top**, by the world with the officers' own dice (`judge`, src/orders/judged.ts).
 * - **Recorded** under a hash of the request (`recorded.ts`), so that the corpus and the tests call nothing.
 */
import type { JudgedAnswer, Judgement } from "../orders/judged.ts";
import { judgedQuestion, judgedState } from "../present/judged-words.ts";
import { hashOf, NotRecorded, type Recording } from "./recorded.ts";

export const JEV_MODEL = "jev-1.14.0";
/** The options' names in the question, in the game's order: letters, so that a name gives nothing away. */
const LETTERS = ["a", "b", "c", "d"] as const;

interface ChoiceQuestion { type: "choice"; instructions: string; criteria: Record<string, string> }
export interface JevOfficerRequest { state: Record<string, string>; questions: { forward: ChoiceQuestion; backward: ChoiceQuestion } }
/** His odds for each letter, asked each way about. */
export interface JevOfficerAnswers { forward: Record<string, number>; backward: Record<string, number> }

export function officerRequest(j: Pick<Judgement, "choice" | "options" | "facts">): JevOfficerRequest {
  const { ask, options } = judgedQuestion(j.choice, j.options, j.facts), pairs = options.map((o, i) => [LETTERS[i]!, o] as const);
  const q = (order: typeof pairs): ChoiceQuestion => ({ type: "choice", instructions: ask, criteria: Object.fromEntries(order) });
  return { state: judgedState(j.choice, j.facts), questions: { forward: q(pairs), backward: q([...pairs].reverse()) } };
}

export const officerKey = (r: JevOfficerRequest): string => hashOf(["officer-jev", JEV_MODEL, r]);

/** His answer as odds on the game's options: the mean of the two ways about. Null if there are none in it. */
export function fromJevOfficer(j: Pick<Judgement, "options">, a: JevOfficerAnswers): JudgedAnswer | null {
  const weight = (i: number): number => (Math.max(0, a.forward[LETTERS[i]!] ?? 0) + Math.max(0, a.backward[LETTERS[i]!] ?? 0)) / 2;
  const probs = Object.fromEntries(j.options.map((o, i) => [o, weight(i)]));
  return Object.values(probs).some((p) => p > 0) ? { probs, by: "jev" } : null;
}

export interface JevOfficerAsker { ask(r: JevOfficerRequest): Promise<JevOfficerAnswers> }

/** Jev through the TypeSafe SDK. Reads TYPESAFE_API_KEY. Paid. `tokens` counts what he has been sent, by the service's own count. */
export class TypeSafeOfficer implements JevOfficerAsker {
  tokens = 0;
  calls = 0;
  #client: Promise<{ systemOne: (r: unknown) => Promise<{ answers: Record<string, { probabilities: Record<string, number> }>; usage?: { input_tokens: number | null } }> }>;
  constructor() {
    this.#client = import("@typesafe-ai/sdk").then(({ TypeSafeClient }) => new TypeSafeClient({ defaultModel: JEV_MODEL }) as never);
  }
  async ask(r: JevOfficerRequest): Promise<JevOfficerAnswers> {
    const { answers, usage } = await (await this.#client).systemOne(r);
    this.calls++;
    this.tokens += usage?.input_tokens ?? 0;
    return { forward: { ...answers.forward!.probabilities }, backward: { ...answers.backward!.probabilities } };
  }
}

/** His answers from the record; with `live`, those not there are asked and put in it. */
export class RecordedJevOfficer implements JevOfficerAsker {
  constructor(readonly recording: Recording, readonly live?: JevOfficerAsker) {}
  async ask(r: JevOfficerRequest): Promise<JevOfficerAnswers> {
    const key = officerKey(r), had = this.recording.get<JevOfficerAnswers>(key);
    if (had) return had;
    if (!this.live) throw new NotRecorded(`an officer's choice, ${key}`);
    const a = await this.live.ask(r);
    this.recording.put(key, r.questions.forward.instructions, a);
    return a;
  }
}

/** Whoever judges the officers' choices in play (`src/cli/officer-desk.ts`): his answer, or null for the coded rule. */
export interface OfficerMind { decide(j: Judgement): Promise<JudgedAnswer | null> }

export class JevOfficerMind implements OfficerMind {
  constructor(readonly jev: JevOfficerAsker) {}
  async decide(j: Judgement): Promise<JudgedAnswer | null> {
    return fromJevOfficer(j, await this.jev.ask(officerRequest(j)));
  }
}
