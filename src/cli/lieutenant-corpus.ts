/**
 * The first lieutenant's calibration corpus (docs/design/first-lieutenant.md, step L5): situations
 * from seeded runs of the trials, written as Jev reads them, with what the coded first lieutenant
 * did at that moment. Jev is asked "would a competent first lieutenant bring this to the captain
 * now?", its answers are recorded, and the user labels a sample. Where the coded rules, Jev and the
 * user disagree, the rules (or the list of checks) are wrong.
 *
 *   npx tsx src/cli/lieutenant-corpus.ts generate   write test/fixtures/lieutenant/situations.jsonl (free)
 *   LIVE_JEV=1 npx tsx src/cli/lieutenant-corpus.ts jev   ask Jev what is not yet recorded (costs money: user approval)
 *   npx tsx src/cli/lieutenant-corpus.ts report     agreement between the coded rules, Jev and the labels
 *
 * Labels: set "label" to "raise" or "leave" on any line of situations.jsonl; regenerating keeps them.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { hashOf, Recording } from "../command/recorded.ts";
import { loadKeys } from "../command/keys.ts";
import { createTrial } from "../exercise/trials.ts";
import { LIEUTENANT_KINDS } from "../orders/lieutenant.ts";
import { answerInquiry, type FindingKind } from "../orders/officers.ts";
import { issueOrder } from "../orders/orders.ts";
import type { OrderSpec } from "../orders/types.ts";
import { stepWorld, type World } from "../orders/world.ts";
import { describeSituation, type Situation } from "../present/situation.ts";

export const CORPUS_DIR = "test/fixtures/lieutenant";
export const SITUATIONS_FILE = `${CORPUS_DIR}/situations.jsonl`;
export const JEV_FILE = `${CORPUS_DIR}/jev.json`;

/** A seeded run: the trial, and the captain's orders at given moments (s). */
export interface CorpusScenario {
  id: string;
  describe: string;
  trial: string;
  seed: number;
  orders: { at: number; spec: OrderSpec }[];
  seconds: number;
}

const sail = (preset: string): OrderSpec => ({ kind: "make-sail", preset });

/** Scripted mistakes, good sailing, and the master conning: positives and negatives both. */
export const SCENARIOS: CorpusScenario[] = [
  { id: "narrows-at-no1", describe: "steering straight down the narrows at No. 1", trial: "narrows", seed: 1, orders: [{ at: 0, spec: { kind: "steer", heading: 132 } }], seconds: 600 },
  { id: "narrows-wrong-no2", describe: "clear of No. 1 on its proper side, but leaving No. 2 on the wrong hand", trial: "narrows", seed: 1, orders: [{ at: 0, spec: { kind: "steer", heading: 134 } }], seconds: 600 },
  { id: "out-wrong-side", describe: "leaving No. 1 on the wrong hand in the out-and-back", trial: "out-and-back", seed: 1, orders: [{ at: 0, spec: sail("all plain sail") }, { at: 0, spec: { kind: "steer", heading: 135 } }], seconds: 1200 },
  { id: "out-good-pass", describe: "passing No. 1 on its proper side and sailing on past it", trial: "out-and-back", seed: 1, orders: [{ at: 0, spec: sail("all plain sail") }, { at: 0, spec: { kind: "steer", heading: 126 } }], seconds: 1500 },
  { id: "wl-overstand", describe: "standing on the starboard tack past the lay line for the gate", trial: "windward-leeward", seed: 1, orders: [{ at: 0, spec: sail("all plain sail") }, { at: 0, spec: { kind: "full-and-by", tack: "starboard" } }], seconds: 1800 },
  { id: "wl-heave-to", describe: "hove to with the clock running", trial: "windward-leeward", seed: 1, orders: [{ at: 0, spec: sail("all plain sail") }, { at: 0, spec: { kind: "full-and-by", tack: "starboard" } }, { at: 600, spec: { kind: "heave-to" } }], seconds: 4800 },
  { id: "wl-master", describe: "the master sailing the course", trial: "windward-leeward", seed: 1, orders: [{ at: 0, spec: sail("plain sail") }, { at: 0, spec: { kind: "sail-course" } }], seconds: 3000 },
  { id: "triangle-master", describe: "the master sailing the triangle", trial: "triangle", seed: 2, orders: [{ at: 0, spec: sail("plain sail") }, { at: 0, spec: { kind: "sail-course" } }], seconds: 3000 },
];

/** What the coded first lieutenant did at that moment: asked (or remarked), had it in mind (his clock running), or saw nothing. */
export type Coded = "ask" | "watch" | "leave";

export interface CorpusSituation {
  id: string;
  scenario: string;
  t: number;
  kind: FindingKind | "none";
  coded: Coded;
  state: Situation;
  /** The user's judgement: would a competent first lieutenant raise this now? */
  label?: "raise" | "leave";
}

/** Seconds between samples with nothing new happening. */
const EVERY = 120;
/** A decline counts as "lately" for this long (s). */
const LATELY = 900;

/** Sail a scenario, sampling the moments a finding appears, he asks, and every EVERY seconds between. */
export function runScenario(sc: CorpusScenario): CorpusSituation[] {
  const w: World = createTrial(sc.trial, sc.seed);
  const out: CorpusSituation[] = [];
  const declines: number[] = [];
  const pending = [...sc.orders].sort((a, b) => a.at - b.at);
  let lastSample = -Infinity;
  let seen = new Set<string>();
  while (w.t < sc.seconds) {
    while (pending.length && pending[0]!.at <= w.t) issueOrder(w, pending.shift()!.spec);
    const events = stepWorld(w);
    const asked = events.find((e) => (e.type === "Inquiry" || e.type === "Remark") && e.data?.role === "first-lieutenant");
    const his = w.officers.findings.filter((f) => LIEUTENANT_KINDS.includes(f.kind));
    const fresh = his.find((f) => !seen.has(f.kind));
    seen = new Set(his.map((f) => f.kind));
    const declined = declines.filter((t) => w.t - t < LATELY).length;
    const sample = (kind: FindingKind | "none", coded: Coded) => {
      const f = his.find((x) => x.kind === kind) ?? null;
      out.push({ id: `${sc.id}@${w.t}`, scenario: sc.id, t: w.t, kind, coded, state: describeSituation(w, f, { declined }) });
      lastSample = w.t;
    };
    if (asked) sample(asked.data!.kind as FindingKind, "ask");
    else if (fresh) sample(fresh.kind, "watch");
    else if (w.t - lastSample >= EVERY) sample(his[0]?.kind ?? "none", his.length ? "watch" : "leave");
    // The captain says no to every question, so the run goes on as scripted.
    if (w.officers.inquiry) {
      answerInquiry(w, false);
      declines.push(w.t);
    }
  }
  return out;
}

export function generate(scenarios = SCENARIOS): CorpusSituation[] {
  return scenarios.flatMap(runScenario);
}

/** The questions put to Jev for each situation: atomic yes-or-no questions (docs/references/jev.md). */
export const LIEUTENANT_QUESTIONS = {
  care: { type: "noul", instructions: "A competent first lieutenant, who trusts and respects his captain, would bring this to the captain's attention now." },
  urgent: { type: "noul", instructions: "This needs the captain's attention at once: waiting even a minute or two could cost something that matters." },
} as const;

/** The request for one situation: also the key its recorded answer is filed under. */
export function lieutenantRequest(s: CorpusSituation) {
  return { state: s.state, questions: LIEUTENANT_QUESTIONS };
}

export interface LieutenantAnswer { care: number; urgent: number }

/** The coded first lieutenant's verdict, the user's label, and Jev's, side by side; and how often they agree. */
export function agreement(situations: CorpusSituation[], jev: Recording, threshold = 0.5) {
  const rows = situations.map((s) => {
    const a = jev.get<LieutenantAnswer>(hashOf(lieutenantRequest(s)));
    return { id: s.id, kind: s.kind, coded: s.coded === "ask" ? "raise" : "leave", label: s.label ?? null, jev: a ? (a.care >= threshold ? "raise" : "leave") : null, care: a?.care ?? null };
  });
  const rate = (pairs: [string | null, string | null][]) => {
    const both = pairs.filter(([a, b]) => a !== null && b !== null);
    return { n: both.length, agree: both.filter(([a, b]) => a === b).length };
  };
  return {
    rows,
    codedVsLabel: rate(rows.map((r) => [r.coded, r.label])),
    codedVsJev: rate(rows.map((r) => [r.coded, r.jev])),
    jevVsLabel: rate(rows.map((r) => [r.jev, r.label])),
  };
}

export function readSituations(file = SITUATIONS_FILE): CorpusSituation[] {
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as CorpusSituation);
}

/** Write the corpus, keeping any labels the user has set on situations that are still there. */
export function writeSituations(situations: CorpusSituation[], file = SITUATIONS_FILE): void {
  const labels = new Map(readSituations(file).filter((s) => s.label).map((s) => [s.id, s.label!]));
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, situations.map((s) => JSON.stringify(labels.has(s.id) ? { ...s, label: labels.get(s.id) } : s)).join("\n") + "\n");
}

async function askJev(situations: CorpusSituation[]): Promise<void> {
  if (process.env.LIVE_JEV !== "1") throw new Error("Asking Jev costs money: run with LIVE_JEV=1, and only with the user's approval.");
  if (!loadKeys().typesafe) throw new Error("No TypeSafe key: set TYPESAFE_API_KEY or put it in credentials/env.production.");
  const { TypeSafeClient } = (await import("@typesafe-ai/sdk")) as unknown as { TypeSafeClient: new (o: object) => { systemOne(r: unknown): Promise<{ answers: Record<string, { noul: number }> }> } };
  const client = new TypeSafeClient({ defaultModel: "jev-1.14.0" });
  const rec = new Recording(JEV_FILE);
  let asked = 0;
  for (const s of situations) {
    const req = lieutenantRequest(s), key = hashOf(req);
    if (rec.get(key)) continue;
    const { answers } = await client.systemOne(req);
    rec.put(key, s.id, { care: answers.care!.noul, urgent: answers.urgent!.noul } satisfies LieutenantAnswer);
    asked++;
  }
  rec.save();
  console.log(`asked Jev about ${asked} situations; ${situations.length - asked} were recorded already`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const cmd = process.argv[2];
  if (cmd === "generate") {
    const s = generate();
    writeSituations(s);
    const by = (c: Coded) => s.filter((x) => x.coded === c).length;
    console.log(`wrote ${s.length} situations to ${SITUATIONS_FILE}: ${by("ask")} asked, ${by("watch")} watching, ${by("leave")} nothing seen`);
  } else if (cmd === "jev") {
    await askJev(readSituations());
  } else if (cmd === "report") {
    const a = agreement(readSituations(), new Recording(JEV_FILE));
    const pct = (r: { n: number; agree: number }) => (r.n ? `${r.agree} of ${r.n} (${Math.round((100 * r.agree) / r.n)}%)` : "none to compare");
    console.log(`coded rules vs the user's labels: ${pct(a.codedVsLabel)}`);
    console.log(`coded rules vs Jev:               ${pct(a.codedVsJev)}`);
    console.log(`Jev vs the user's labels:         ${pct(a.jevVsLabel)}`);
    for (const r of a.rows.filter((x) => x.jev !== null && x.jev !== x.coded)) console.log(`  disagree: ${r.id} (${r.kind}): coded ${r.coded}, Jev ${r.jev} (${r.care?.toFixed(2)})`);
  } else {
    console.log("usage: npx tsx src/cli/lieutenant-corpus.ts generate | jev | report");
  }
}
