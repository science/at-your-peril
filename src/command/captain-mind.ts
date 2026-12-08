/**
 * Jev and Claude as the opposing captain's mind (the-opposing-captain.md, "Asking Jev", P7).
 *
 * - **Jev is asked first**, one request with atomic questions: the choice of plan (or strategy), with
 *   the options in an order shuffled for each decision, because Jev leans toward the first option; a
 *   Noul "the plan in hand is still the right one", so he does not change his mind at every review; and
 *   a Noul "none of these fits".
 * - **The strategy is put as doctrine**, a general case with no names (`doctrineCase`), and the plan as
 *   the situation (`captainBrief`). The corpus (`src/cli/captain-corpus.ts`) puts both ways to both
 *   minds, so that the better way can be chosen for each kind of question.
 * - **Claude is asked when Jev is unsure**: its answer spread thin, or "none fits" high. Claude gets
 *   the brief, the doctrine case and the same closed list, and answers with a weight for each option in
 *   a fixed form. Either may say nothing fits: then the coded rules decide.
 * - **Answers are drawn, never taken from the top**, by the world with his own dice
 *   (`drawChoice`). The shuffle here uses no dice: it is fixed by the decision, so that attaching a
 *   live mind changes nothing in the world's chance.
 * - **Recorded**: each answer filed under a hash of its request (`recorded.ts`), so the corpus and the
 *   tests call nothing. In play the desk writes every answer into the command log, so a replay calls
 *   nothing either.
 *
 * The thresholds are ESTIMATES until the corpus has been labelled by the user and they are set from it.
 */
import { z } from "zod";
import { Rng } from "../core/rng.ts";
import type { Answer, Captain, Decision, PlanKind, Strategy } from "../orders/captain.ts";
import type { Vessel, World } from "../orders/world.ts";
import { captainBrief, doctrineCase, PLAN_NOTES, PLAN_WORDS, STRATEGY_NOTES, type Brief } from "../present/brief.ts";
import type { CaptainMind, CaptainRequest } from "../cli/captain-desk.ts";
import type { ChoiceAnswer } from "./jev.ts";
import { MODEL } from "./model.ts";
import { hashOf, NotRecorded, type Recording } from "./recorded.ts";

/** The plan in hand is kept when Jev holds it still right at least this much (ESTIMATE). */
export const STILL_RIGHT = 0.5;
/** Jev is unsure, and Claude is asked, when its top option has less than this (ESTIMATE). */
export const JEV_SURE = 0.45;
/** "None of these fits" at least this much: Jev's answer is not used (ESTIMATE). */
export const NONE_FITS = 0.6;

/** How a question is put: as this moment, from his deck, or as a general case in the books' terms. */
export type Way = "situation" | "doctrine";

type Criteria = Record<string, string>;
export interface JevCaptainRequest {
  state: Record<string, string>;
  questions: {
    choice: { type: "choice"; instructions: string; criteria: Criteria };
    stillRight?: { type: "noul"; instructions: string };
    noneFits: { type: "noul"; instructions: string };
  };
}

export interface JevCaptainAnswers {
  choice: ChoiceAnswer;
  stillRight?: number;
  noneFits: number;
}

/** The options in his order for this decision: a shuffle fixed by the vessel and the decision, drawing nothing from the world. */
export function optionOrder(vessel: string, d: Pick<Decision, "id" | "raised" | "options">): string[] {
  const seed = parseInt(hashOf([vessel, d.id, d.raised]).slice(0, 8), 16);
  const rng = new Rng(seed), out = [...d.options];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

const noteOf = (d: Pick<Decision, "about">, o: string) => (d.about === "strategy" ? STRATEGY_NOTES[o as Strategy] : PLAN_NOTES[o as PlanKind]) ?? o;

const CHOICE_INSTRUCTIONS = {
  strategy: "A frigate's captain, about 1800, settles how he means to fight another frigate. By the tactics of the period, which way of fighting serves her best?",
  plan: "The captain of a frigate, about 1800, in a sham fight against another frigate, decides what to do now. Which plan should he follow?",
} as const;

/** The plan in hand, if it is among the options: the "still right" question is asked of it. */
const inHand = (c: Captain, d: Pick<Decision, "about" | "options">): PlanKind | null =>
  d.about === "plan" && c.plan && d.options.includes(c.plan.kind) ? c.plan.kind : null;

/**
 * Everything a question is built from, in words, taken when the decision is raised: what the corpus
 * keeps of each situation, so that its requests are built again without the world.
 */
export interface Asked {
  about: Decision["about"];
  /** The options, in his order (`optionOrder`). */
  options: string[];
  /** The plan in hand, if it is one of the options. */
  held: PlanKind | null;
  brief: Brief;
  doctrine: string;
}

export function askedOf(world: World, v: Vessel, c: Captain, d: Decision): Asked {
  return { about: d.about, options: optionOrder(v.id, d), held: inHand(c, d), brief: captainBrief(world, v, c, d), doctrine: doctrineCase(world, v, c) };
}

/** The way each kind of question is put unless told otherwise. */
export const DEFAULT_WAY: Record<Decision["about"], Way> = { strategy: "doctrine", plan: "situation" };

/** The request to Jev for one decision, put `way` (by default: the strategy as doctrine, the plan as the situation). */
export function jevCaptainRequest(world: World, v: Vessel, c: Captain, d: Decision, way: Way = DEFAULT_WAY[d.about]): JevCaptainRequest {
  return jevRequestOf(askedOf(world, v, c, d), way);
}

export function jevRequestOf(a: Asked, way: Way = DEFAULT_WAY[a.about]): JevCaptainRequest {
  const d = a, held = a.held;
  const state: Record<string, string> = way === "doctrine" ? { case: a.doctrine } : { ...a.brief };
  const criteria = Object.fromEntries(a.options.map((o) => [o, noteOf(d, o)]));
  return {
    state,
    questions: {
      choice: { type: "choice", instructions: CHOICE_INSTRUCTIONS[d.about], criteria },
      ...(held ? { stillRight: { type: "noul" as const, instructions: `The plan in hand, to ${PLAN_WORDS[held]}, is still the right one.` } } : {}),
      noneFits: { type: "noul", instructions: `None of these ${d.about === "strategy" ? "ways of fighting" : "plans"} fits the situation.` },
    },
  };
}

/** Jev's answers as his answer: the plan in hand kept if still right, else Jev's probabilities; unsure when spread thin or nothing fits. */
export function fromJevCaptain(d: Pick<Decision, "options">, a: JevCaptainAnswers, planInHand: string | null): { answer: Answer | null; unsure: boolean } {
  if (a.noneFits >= NONE_FITS) return { answer: null, unsure: true };
  if (planInHand && a.stillRight !== undefined && a.stillRight >= STILL_RIGHT) {
    return { answer: { probs: Object.fromEntries(d.options.map((o) => [o, o === planInHand ? 1 : 0])), by: "jev", confidence: a.stillRight }, unsure: false };
  }
  const probs = Object.fromEntries(d.options.map((o) => [o, Math.max(0, a.choice.probabilities[o] ?? 0)]));
  const confidence = Math.max(0, ...Object.values(probs));
  return { answer: { probs, by: "jev", confidence }, unsure: confidence < JEV_SURE };
}

// ── Claude ──────────────────────────────────────────────────────────────────────────────────────

/** Claude's answer: a weight for each option it would consider, or that none fits. Flat, for structured output. */
export const ClaudeCaptainSchema = z.object({
  weights: z.array(z.object({ option: z.string(), weight: z.number() })),
  none_fits: z.boolean(),
  reason: z.string(),
});
export type ClaudeCaptainOutput = z.infer<typeof ClaudeCaptainSchema>;

/** The fixed part of every request: cached. Part of every recorded request's key, so change it only with a re-record. */
export const CAPTAIN_SYSTEM = `You decide for the captain of a Royal Navy frigate, about 1800, in a sham fight against another frigate: blank powder, the damage ruled by umpires, and closing within half a cable forbidden.

You are given what he knows, as the situation from his deck and as a general case in the terms the tactics of the period are written in, and a closed list of options. Weigh the options as a capable captain of the period would: the weather gauge chooses when and how close to fight; from leeward the heeled weather guns reach farther and the smoke clears sooner; close in even a raw crew hits; a raking fire down a ship's length is the most destructive there is, and a ship raked should turn her broadside to bear or haul off; heavier long guns tell at long range.

Answer with a weight for each option worth considering (the weights need not sum to one; leave out options you would not take), and a short reason. If none of the options fits at all, say so with none_fits, and the ship's standing rules will decide instead.`;

export interface ClaudeCaptainRequest { prompt: string; options: string[] }

/** The request to Claude: the brief, the doctrine case, and the options with their notes, in his order. */
export function claudeCaptainRequest(world: World, v: Vessel, c: Captain, d: Decision): ClaudeCaptainRequest {
  return claudeRequestOf(askedOf(world, v, c, d));
}

export function claudeRequestOf(a: Asked): ClaudeCaptainRequest {
  const { options, held } = a, d = a;
  const prompt = [
    ...Object.values(a.brief),
    "",
    `As the books would put it: ${a.doctrine}`,
    "",
    `The question: ${d.about === "strategy" ? "how he means to fight her" : "what to do now"}.${held ? ` The plan in hand is to ${PLAN_WORDS[held]}; keep it unless another is plainly better.` : ""}`,
    "The options:",
    ...options.map((o) => `- ${o}: ${noteOf(d, o)}`),
  ].join("\n");
  return { prompt, options };
}

/** Claude's answer as his answer: its weights over the options, normalised; none when none fits. */
export function fromClaudeCaptain(d: Pick<Decision, "options">, out: ClaudeCaptainOutput): Answer | null {
  if (out.none_fits) return null;
  const w = Object.fromEntries(d.options.map((o) => [o, Math.max(0, out.weights.filter((x) => x.option === o).reduce((s, x) => s + x.weight, 0))]));
  const total = Object.values(w).reduce((s, x) => s + x, 0);
  if (total <= 0) return null;
  const probs = Object.fromEntries(Object.entries(w).map(([o, x]) => [o, x / total]));
  return { probs, by: "claude", confidence: Math.max(...Object.values(probs)) };
}

// ── The askers: live, and recorded ──────────────────────────────────────────────────────────────

export interface JevCaptainAsker { ask(r: JevCaptainRequest): Promise<JevCaptainAnswers> }
export interface ClaudeCaptainAsker { ask(r: ClaudeCaptainRequest): Promise<ClaudeCaptainOutput> }

/** Jev through the TypeSafe SDK. Reads TYPESAFE_API_KEY unless a key is given. Paid. */
export class TypeSafeCaptain implements JevCaptainAsker {
  #client: Promise<{ systemOne: (r: unknown) => Promise<{ answers: Record<string, unknown> }> }>;
  constructor(opts: { apiKey?: string; model?: string } = {}) {
    this.#client = import("@typesafe-ai/sdk").then(({ TypeSafeClient }) => new TypeSafeClient({ apiKey: opts.apiKey, defaultModel: opts.model ?? "jev-1.14.0" }) as never);
  }
  async ask(r: JevCaptainRequest): Promise<JevCaptainAnswers> {
    const { answers } = await (await this.#client).systemOne(r);
    const ch = answers.choice as ChoiceAnswer;
    const noul = (k: string) => (answers[k] as { noul: number } | undefined)?.noul;
    const still = noul("stillRight");
    return { choice: { choice: ch.choice, probabilities: { ...ch.probabilities } }, noneFits: noul("noneFits") ?? 0, ...(still !== undefined ? { stillRight: still } : {}) };
  }
}

/** Claude through the Anthropic SDK, at low effort, the fixed prompt cached. Reads ANTHROPIC_API_KEY unless a key is given. Paid. */
export class AnthropicCaptain implements ClaudeCaptainAsker {
  #client: Promise<{ beta: { messages: { parse: (p: unknown) => Promise<{ parsed_output: unknown; stop_reason: string }> } } }>;
  #format: Promise<unknown>;
  constructor(opts: { apiKey?: string } = {}) {
    this.#client = import("@anthropic-ai/sdk").then(({ default: Anthropic }) => new Anthropic({ apiKey: opts.apiKey }) as never);
    this.#format = import("@anthropic-ai/sdk/helpers/beta/zod").then(({ betaZodOutputFormat }) => betaZodOutputFormat(ClaudeCaptainSchema));
  }
  async ask(r: ClaudeCaptainRequest): Promise<ClaudeCaptainOutput> {
    const res = await (await this.#client).beta.messages.parse({
      model: MODEL,
      max_tokens: 2000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: await this.#format },
      system: [{ type: "text", text: CAPTAIN_SYSTEM, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: r.prompt }],
    });
    if (res.stop_reason === "refusal" || !res.parsed_output) return { weights: [], none_fits: true, reason: "no answer" };
    return ClaudeCaptainSchema.parse(res.parsed_output);
  }
}

/** The keys answers are filed under: a hash of the request (and, for Claude, of the model and the fixed prompt). */
export const jevKey = (r: JevCaptainRequest) => hashOf(["captain-jev", r]);
export const claudeKey = (r: ClaudeCaptainRequest) => hashOf(["captain-claude", MODEL, CAPTAIN_SYSTEM, r]);

/** Jev's answers from a recording, filed under the request's hash; with `live`, asked and recorded. */
export class RecordedJevCaptain implements JevCaptainAsker {
  constructor(readonly recording: Recording, readonly live?: JevCaptainAsker) {}
  async ask(r: JevCaptainRequest): Promise<JevCaptainAnswers> {
    const key = jevKey(r);
    const had = this.recording.get<JevCaptainAnswers>(key);
    if (had && !this.live) return had;
    if (!this.live) throw new NotRecorded(`the captain's question to Jev ${key}`);
    const a = await this.live.ask(r);
    this.recording.put(key, JSON.stringify(r.state).slice(0, 200), a);
    return a;
  }
}

/** Claude's answers from a recording; with `live`, asked and recorded. The system prompt is part of the key. */
export class RecordedClaudeCaptain implements ClaudeCaptainAsker {
  constructor(readonly recording: Recording, readonly live?: ClaudeCaptainAsker) {}
  async ask(r: ClaudeCaptainRequest): Promise<ClaudeCaptainOutput> {
    const key = claudeKey(r);
    const had = this.recording.get<ClaudeCaptainOutput>(key);
    if (had && !this.live) return had;
    if (!this.live) throw new NotRecorded(`the captain's question to Claude ${key}`);
    const a = await this.live.ask(r);
    this.recording.put(key, r.prompt.slice(0, 200), a);
    return a;
  }
}

// ── The mind ────────────────────────────────────────────────────────────────────────────────────

/** Jev first; Claude when Jev is unsure (and there is a Claude); null for the coded rules. */
export class LiveCaptainMind implements CaptainMind {
  constructor(readonly jev: JevCaptainAsker | null, readonly claude: ClaudeCaptainAsker | null, readonly opts: { ways?: Partial<Record<Decision["about"], Way>>; now?: () => number } = {}) {}

  async decide(req: CaptainRequest, notify: { escalating(): void }): Promise<Answer | null> {
    const { world, vessel, captain, decision: d } = req;
    const now = this.opts.now ?? Date.now, t0 = now();
    // Built at once, while the world is as it was when the decision was raised.
    const asked = askedOf(world, vessel, captain, d);
    const jr = this.jev ? jevRequestOf(asked, this.opts.ways?.[d.about]) : null;
    const cr = this.claude ? claudeRequestOf(asked) : null;
    const held = inHand(captain, d);
    let jev: { answer: Answer | null; unsure: boolean } = { answer: null, unsure: true };
    if (this.jev && jr) jev = fromJevCaptain(d, await this.jev.ask(jr), held);
    if (!jev.unsure || !this.claude || !cr) return jev.answer ? { ...jev.answer, ms: now() - t0 } : null;
    notify.escalating();
    const a = fromClaudeCaptain(d, await this.claude.ask(cr));
    return a ? { ...a, ms: now() - t0 } : null;
  }
}
