/**
 * Asks Jev the closed questions of `src/core/questions.ts` about a text the player wrote. `askJev` asks live; `askRecorded` answers from a file of recorded
 * answers and records new ones when it is given a live `Ask` (a paid run). In play a failure is never thrown: the scene is told null and goes on.
 */
import type { Answers, Ask, Chosen, Question, Questions } from "../core/questions.ts";
import { hashOf, NotRecorded, type Recording } from "./recorded.ts";

interface Client { systemOne(r: unknown): Promise<{ answers: Record<string, unknown> }> }
/** The version the cuts were measured with (docs/review/jev-letter-trial). */
export const ASK_MODEL = "jev-1.14.0";
/** How long the player waits before the scene goes on without an answer (ms). */
export const ASK_WAIT_MS = 10_000;

/** What is sent. A recording is filed under it, so a question reworded misses its old answer. */
export const askRequest = (about: Record<string, string>, questions: Questions) => ({ state: about, questions });

/** Jev, through the TypeSafe SDK; the key from TYPESAFE_API_KEY (keys.ts). `failed` is told why there was no answer. */
export function askJev(o: { client?: Client; waitMs?: number; failed?: (e: Error) => void } = {}): Ask {
  let client: Promise<Client> | null = o.client ? Promise.resolve(o.client) : null;
  return async (about, questions) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      client ??= import("@typesafe-ai/sdk").then(({ TypeSafeClient }) => new TypeSafeClient({ defaultModel: ASK_MODEL }) as never as Client);
      const late = new Promise<never>((_, no) => { timer = setTimeout(() => no(new Error("no answer in time")), o.waitMs ?? ASK_WAIT_MS); });
      const r = await Promise.race([client.then((c) => c.systemOne(askRequest(about, questions))), late]);
      return answersOf(questions, r.answers);
    } catch (e) { o.failed?.(e as Error); return null; } finally { clearTimeout(timer); }
  };
}

/** Answers from a recording: for tests. One not recorded throws, so that a reworded question is noticed. With `live`, each is asked and kept (`Recording.save` writes them). */
export function askRecorded(recording: Recording, live?: Ask, o: { /** Ask live only for what is not recorded: a few words changed, and the rest not paid for again. */ missing?: boolean } = {}): Ask {
  return async <Q extends Questions>(about: Record<string, string>, questions: Q) => {
    const key = hashOf(askRequest(about, questions)), name = Object.values(about).join(" | ").slice(0, 160);
    if (live && !(o.missing && recording.get(key))) { const a = await live(about, questions); if (a) recording.put(key, name, a); return a; }
    const kept = recording.get<Answers<Q>>(key);
    if (!kept) throw new NotRecorded(`Jev on "${name}"`);
    return structuredClone(kept);
  };
}

/** The service's answers in our shape; an answer missing or misshapen is an error, never a guess. */
export function answersOf<Q extends Questions>(questions: Q, raw: Record<string, unknown>): Answers<Q> {
  return Object.fromEntries(Object.entries(questions).map(([k, q]) => [k, answerOf(k, q, raw[k] as Record<string, unknown> | undefined)])) as Answers<Q>;
}
function answerOf(k: string, q: Question, a: Record<string, unknown> | undefined): Chosen | number {
  if (q.type === "choice" && typeof a?.choice === "string" && a.choice in q.criteria && a.probabilities) return { choice: a.choice, probabilities: { ...(a.probabilities as Record<string, number>) } };
  if (q.type === "score" && typeof a?.score === "number") return a.score;
  if (q.type === "noul" && typeof a?.noul === "number") return a.noul;
  throw new Error(`Jev gave no ${q.type} for "${k}"`);
}
