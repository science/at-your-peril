/**
 * Recorded answers from the paid tiers, so tests and replays never need a live call.
 *
 * Each answer is filed under a hash of the exact request (the clause and every question's
 * wording, or the line, context and prompt), so a changed question misses its recording rather
 * than replaying a stale answer. With a live provider attached, calls go live and are recorded.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { ParseContext } from "./context.ts";
import { jevRequest, type ChoiceAnswer, type Classifier, type JevAnswers } from "./jev.ts";
import { replyRequest, type ReplyLabel } from "./replies.ts";
import { modelRequestKey, type ModelInterpreter } from "./model.ts";
import type { Reply } from "./reply.ts";

export class NotRecorded extends Error {
  constructor(what: string) {
    super(`No recorded answer for ${what}. Run with LIVE_JEV=1 / LIVE_GM=1 to record one.`);
  }
}

export const hashOf = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 16);

interface Entry { input: string; answer: unknown }

/** A JSON file of answers keyed by request hash. */
export class Recording {
  readonly entries: Record<string, Entry>;
  #dirty = false;
  readonly #used = new Set<string>();

  constructor(readonly file: string) {
    this.entries = existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Record<string, Entry>) : {};
  }

  get<T>(key: string): T | undefined {
    this.#used.add(key);
    return this.entries[key]?.answer as T | undefined;
  }

  put(key: string, input: string, answer: unknown): void {
    this.entries[key] = { input, answer };
    this.#used.add(key);
    this.#dirty = true;
  }

  /**
   * Write the file (sorted, so diffs stay small) if anything was recorded. With prune, after a
   * live run over the whole fixture, answers that were not asked for are dropped as stale.
   */
  save(opts: { prune?: boolean } = {}): void {
    const stale = opts.prune && Object.keys(this.entries).some((k) => !this.#used.has(k));
    if (!this.#dirty && !stale) return;
    mkdirSync(dirname(this.file), { recursive: true });
    const kept = Object.entries(this.entries).filter(([k]) => !opts.prune || this.#used.has(k));
    const sorted = Object.fromEntries(kept.sort(([a], [b]) => a.localeCompare(b)));
    writeFileSync(this.file, JSON.stringify(sorted, null, 1) + "\n");
    this.#dirty = false;
  }
}

export class RecordedClassifier implements Classifier {
  /** What the live service has answered in this run: each thing is paid for once, however many tests ask it. */
  readonly #answered = new Set<string>();

  constructor(readonly recording: Recording, readonly live?: Classifier) {}

  async classify(clause: string, ctx: ParseContext): Promise<JevAnswers> {
    const key = hashOf(jevRequest(clause, ctx));
    if (this.live && !this.#answered.has(key)) {
      const answer = await this.live.classify(clause, ctx);
      this.recording.put(key, clause, answer);
      this.#answered.add(key);
      return answer;
    }
    const answer = this.recording.get<JevAnswers>(key);
    if (!answer) throw new NotRecorded(`Jev on "${clause}"`);
    return answer;
  }

  async classifyReply(asked: string, said: string): Promise<ChoiceAnswer<ReplyLabel>> {
    const key = hashOf(replyRequest(asked, said));
    if (this.live?.classifyReply) {
      const answer = await this.live.classifyReply(asked, said);
      this.recording.put(key, `${asked} | ${said}`, answer);
      return answer;
    }
    const answer = this.recording.get<ChoiceAnswer<ReplyLabel>>(key);
    if (!answer) throw new NotRecorded(`Jev on the reply "${said}"`);
    return answer;
  }
}

export class RecordedModel implements ModelInterpreter {
  constructor(readonly recording: Recording, readonly live?: ModelInterpreter) {}

  async interpret(line: string, ctx: ParseContext): Promise<Reply> {
    const key = hashOf(modelRequestKey(line, ctx));
    if (this.live) {
      const answer = await this.live.interpret(line, ctx);
      this.recording.put(key, line, answer);
      return answer;
    }
    const answer = this.recording.get<Reply>(key);
    if (!answer) throw new NotRecorded(`the model on "${line}"`);
    return structuredClone(answer);
  }
}
