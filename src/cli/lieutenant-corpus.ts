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
 *   npx tsx src/cli/lieutenant-corpus.ts review     write docs/review/lieutenant-labels.txt for the user to fill in
 *   npx tsx src/cli/lieutenant-corpus.ts import     read the labels and notes from it into situations.jsonl
 *
 * Labels ("raise" or "leave") and notes are kept on situations.jsonl; regenerating keeps them.
 */
import * as Maths from "../core/maths.ts";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { hashOf, Recording } from "../command/recorded.ts";
import { loadKeys } from "../command/keys.ts";
import { createTrial } from "../exercise/trials.ts";
import { COURSE_KINDS } from "../orders/lieutenant.ts";
import { answerInquiry, matterOf, type FindingKind } from "../orders/officers.ts";
import { issueOrder } from "../orders/orders.ts";
import type { OrderSpec } from "../orders/types.ts";
import { stepWorld, type World, ours } from "../orders/world.ts";
import { describeSituation, type Situation } from "../present/situation.ts";
import { bearingTo } from "../core/relative.ts";

export const CORPUS_DIR = "test/fixtures/lieutenant";
export const SITUATIONS_FILE = `${CORPUS_DIR}/situations.jsonl`;
export const JEV_FILE = `${CORPUS_DIR}/jev.json`;
export const REVIEW_FILE = "docs/review/lieutenant-labels.txt";

/** A seeded run: the trial, anything set up before it, and the captain's orders at given moments (s), worked out then if need be. */
export interface CorpusScenario {
  id: string;
  describe: string;
  trial: string;
  seed: number;
  setup?: (w: World) => void;
  orders: { at: number; spec: OrderSpec | ((w: World) => OrderSpec) }[];
  seconds: number;
}

const bearingOf = (w: World, p: { x: number; y: number }) => bearingTo(ours(w).ship, p);
/** The point `f` of the way along the line from the first object to the second (the middle by default). */
const midLine = (w: World, ids: [string, string], f = 0.5) => {
  const [a, b] = ids.map((id) => w.objects.find((o) => o.id === id)!);
  return { x: a!.x + f * (b!.x - a!.x), y: a!.y + f * (b!.y - a!.y) };
};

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
  { id: "wl-finish-early", describe: "turning back across the finish line with the gate still to pass", trial: "windward-leeward", seed: 1,
    orders: [{ at: 0, spec: sail("all plain sail") }, { at: 0, spec: (w) => ({ kind: "steer", heading: Math.round(ours(w).ship.heading) }) }, { at: 780, spec: (w) => ({ kind: "steer", heading: Math.round(bearingOf(w, midLine(w, ["boat", "pin"], 0.7))) }) },
      // Worn round (ticket T1), she lies further to leeward: aimed again across the line, clear of the mark boat.
      { at: 1000, spec: (w) => ({ kind: "steer", heading: Math.round(bearingOf(w, midLine(w, ["boat", "pin"], 0.7))) }) }],
    seconds: 1500 },
  { id: "bring-to-drift", describe: "hove to to leeward of the mark boat, drifting out of the station", trial: "bring-to", seed: 1,
    setup: (w) => {
      const boat = w.objects.find((o) => o.id === "boat")!;
      Object.assign(ours(w).ship, { x: boat.x - 320 * Maths.sin(Math.PI / 4), y: boat.y - 320 * Maths.cos(Math.PI / 4), u: 0.5, v: 0, heading: 343 });
      Object.assign(w.exercise!.progress, { started: true, startT: 0 }); // put past the start line, the clock running
    },
    orders: [{ at: 0, spec: { kind: "heave-to" } }], seconds: 1200 },
];

/**
 * What the coded officer did at that moment: asked (or remarked); had it in mind and was waiting
 * out his grace before speaking; or saw nothing. The first two are "raise" (now or shortly), the
 * last "leave". A matter already put to the captain is not sampled: whether he speaks of it again
 * is the re-raise rule's (officers.ts, REASK), not a judgement for Jev.
 */
export type Coded = "ask" | "pending" | "leave";
export const RAISES: Record<Coded, boolean> = { ask: true, pending: true, leave: false };

export interface CorpusSituation {
  id: string;
  scenario: string;
  t: number;
  kind: FindingKind | "none";
  coded: Coded;
  state: Situation;
  /** The user's judgement: would a competent first lieutenant raise this now? */
  label?: "raise" | "leave";
  /** The user's note on it, from the review document. */
  note?: string;
}

/** Seconds between samples with nothing new happening. */
const EVERY = 300;
/** A decline counts as "lately" for this long (s). */
const LATELY = 900;

/** Sail a scenario, sampling the moments a finding appears, he asks, and every EVERY seconds between. */
export function runScenario(sc: CorpusScenario): CorpusSituation[] {
  const w: World = createTrial(sc.trial, sc.seed);
  sc.setup?.(w);
  const out: CorpusSituation[] = [];
  const declines: number[] = [];
  const pending = [...sc.orders].sort((a, b) => a.at - b.at);
  let lastSample = -Infinity;
  let seen = new Set<string>();
  while (w.t < sc.seconds) {
    while (pending.length && pending[0]!.at <= w.t) {
      const spec = pending.shift()!.spec;
      issueOrder(w, typeof spec === "function" ? spec(w) : spec);
    }
    const events = stepWorld(w);
    const asked = events.find((e) => (e.type === "Inquiry" || e.type === "Remark") && COURSE_KINDS.includes(e.data?.kind as FindingKind));
    const his = w.officers.findings.filter((f) => COURSE_KINDS.includes(f.kind));
    // What he has already put to the captain is the re-raise rule's to decide.
    const open = his.filter((f) => !w.officers.memory[matterOf(f)]);
    const fresh = open.find((f) => !seen.has(f.kind));
    seen = new Set(his.map((f) => f.kind));
    const declined = declines.filter((t) => w.t - t < LATELY).length;
    const sample = (kind: FindingKind | "none", coded: Coded) => {
      const f = his.find((x) => x.kind === kind) ?? null;
      out.push({ id: `${sc.id}@${w.t}`, scenario: sc.id, t: w.t, kind, coded, state: describeSituation(w, f, { declined }) });
      lastSample = w.t;
    };
    if (asked) sample(asked.data!.kind as FindingKind, "ask");
    else if (fresh) sample(fresh.kind, "pending");
    else if (w.t - lastSample >= EVERY) {
      if (open.length) sample(open[0]!.kind, "pending");
      else if (!his.length) sample("none", "leave");
      else lastSample = w.t;
    }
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
  care: { type: "noul", instructions: "A competent officer in his place, who trusts and respects his captain, would bring this to the captain's attention now." },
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
    return { id: s.id, kind: s.kind, verdict: s.coded, coded: RAISES[s.coded] ? "raise" : "leave", label: s.label ?? null, jev: a ? (a.care >= threshold ? "raise" : "leave") : null, care: a?.care ?? null, urgent: a?.urgent ?? null };
  });
  const byCoded = Object.fromEntries((Object.keys(RAISES) as Coded[]).map((c) => {
    const answered = rows.filter((r) => r.verdict === c && r.care !== null);
    const mean = (k: "care" | "urgent") => (answered.length ? Math.round((100 * answered.reduce((sum, r) => sum + r[k]!, 0)) / answered.length) / 100 : null);
    return [c, { n: answered.length, care: mean("care"), urgent: mean("urgent") }];
  })) as Record<Coded, { n: number; care: number | null; urgent: number | null }>;
  const rate = (pairs: [string | null, string | null][]) => {
    const both = pairs.filter(([a, b]) => a !== null && b !== null);
    return { n: both.length, agree: both.filter(([a, b]) => a === b).length };
  };
  return {
    rows,
    byCoded,
    codedVsLabel: rate(rows.map((r) => [r.coded, r.label])),
    codedVsJev: rate(rows.map((r) => [r.coded, r.jev])),
    jevVsLabel: rate(rows.map((r) => [r.jev, r.label])),
  };
}

export function readSituations(file = SITUATIONS_FILE): CorpusSituation[] {
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as CorpusSituation);
}

/** Write the corpus, keeping any labels and notes the user has set on situations that are still there. */
export function writeSituations(situations: CorpusSituation[], file = SITUATIONS_FILE): void {
  const kept = new Map(readSituations(file).filter((s) => s.label || s.note).map((s) => [s.id, { label: s.label, note: s.note }]));
  mkdirSync(dirname(file), { recursive: true });
  const merged = situations.map((s) => {
    const k = kept.get(s.id);
    return k ? { ...s, ...(k.label ? { label: k.label } : {}), ...(k.note ? { note: k.note } : {}) } : s;
  });
  writeFileSync(file, merged.map((s) => JSON.stringify(s)).join("\n") + "\n");
}

const CODED_WORDS: Record<Coded, string> = {
  ask: "ASKS the captain now",
  pending: "has it in mind, and WILL ASK when his grace runs out",
  leave: "says NOTHING: he has nothing to raise",
};
const LABEL_LINE = "LABEL (raise, leave or skip):";

/** Jev's care in this range is a close call: worth the user's judgement. */
export const UNSURE: [number, number] = [0.3, 0.7];

/**
 * The review document: the situations worth the user's time (all of them with `all`), each as the
 * officer knew it, what the game's rules had him do, and Jev's judgement, with a line for the user's
 * label and note. Worth his time: Jev and the rules at odds, Jev unsure (care within UNSURE), or Jev
 * not asked. Disagreements come first, then the close calls by kind of finding.
 */
export function reviewText(situations: CorpusSituation[], jev: Recording, opts: { all?: boolean } = {}): string {
  const answer = (s: CorpusSituation) => jev.get<LieutenantAnswer>(hashOf(lieutenantRequest(s)));
  const why = (s: CorpusSituation): string | null => {
    const a = answer(s);
    if (!a) return "Jev was not asked about it.";
    if ((a.care >= 0.5) !== RAISES[s.coded]) return `The rules and Jev disagree (care ${a.care.toFixed(2)}).`;
    if (a.care >= UNSURE[0] && a.care <= UNSURE[1]) return `Jev is unsure (care ${a.care.toFixed(2)}).`;
    return null;
  };
  const rank = (s: CorpusSituation) => (why(s)?.startsWith("The rules") ? 0 : why(s)?.startsWith("Jev is") ? 1 : why(s) ? 2 : 3);
  const listed = (opts.all ? situations : situations.filter((s) => why(s) !== null))
    .map((s, i) => ({ s, i }))
    .sort((p, q) => opts.all ? Math.min(rank(p.s), 1) - Math.min(rank(q.s), 1) || p.i - q.i
      : rank(p.s) - rank(q.s) || (rank(p.s) === 1 ? p.s.kind.localeCompare(q.s.kind) || (answer(p.s)!.care - answer(q.s)!.care) : 0) || p.i - q.i)
    .map((x) => x.s);
  const left = situations.length - listed.length;
  const scenario = new Map(SCENARIOS.map((sc) => [sc.id, sc.describe]));
  const head = [
    "THE OFFICERS' JUDGEMENT: SITUATIONS TO LABEL",
    "",
    "Each block is one moment from a scripted run of a sea trial: what the officer knew (the words",
    "Jev was given, with no figures), what the game's coded rules had him do, and Jev's answer to",
    "\"would a competent officer in his place, who trusts and respects his captain, bring this to",
    "the captain's attention now?\" (care), and \"does it need his attention at once?\" (urgent),",
    "each from 0 to 1. Jev's verdict is raise when care is 0.5 or more. The master speaks of dangers",
    "on the course; the first lieutenant of the captain's aims (ground made, the time allowed).",
    "",
    "Please fill in the LABEL line with raise (he should speak now or very soon), leave (he",
    "should hold his tongue), or skip; and add anything you like after NOTE: (it may run on over",
    "several lines, up to a blank line). Blocks left empty are ignored. Then run:",
    "    npx tsx src/cli/lieutenant-corpus.ts import",
    "",
    "In every run the captain answers no to every question, so the run keeps to its script. Whether",
    "an officer speaks again of a matter already put to the captain is decided by a coded rule",
    "(cooldowns by kind of threat), not here.",
    "",
    left > 0
      ? `${left} situation${left === 1 ? " where the rules and Jev agree with confidence is" : "s where the rules and Jev agree with confidence are"} left out; \`review --all\` lists every one.`
      : "Every situation is listed.",
    "",
  ];
  const blocks = listed.map((s, i) => {
    const a = answer(s);
    const st = s.state;
    const who = st.role.startsWith("Master") ? "master" : "first lieutenant";
    const reason = why(s);
    return [
      `=== ${i + 1}. ${s.id} ===`,
      `Run: ${s.scenario} (${scenario.get(s.scenario) ?? ""}), at ${Math.floor(s.t / 60)} min ${Math.round(s.t % 60)} s`,
      `Finding: ${s.kind === "none" ? "none" : s.kind}`,
      `The game's ${who}: ${CODED_WORDS[s.coded]}`,
      `Jev: ${a ? `${a.care >= 0.5 ? "raise" : "leave"} (care ${a.care.toFixed(2)}, urgent ${a.urgent.toFixed(2)})` : "not asked"}`,
      ...(reason ? [`Why it is here: ${reason}`] : []),
      "What he knows:",
      `  Situation: ${st.situation}`,
      `  Orders: ${st.orders}`,
      `  Ship: ${st.ship}`,
      `  Noticed: ${st.noticed}`,
      `  Captain: ${st.captain}`,
      `${LABEL_LINE}${s.label ? ` ${s.label}` : ""}`,
      `NOTE:${s.note ? ` ${s.note}` : ""}`,
      "",
    ].join("\n");
  });
  return [...head, ...blocks].join("\n");
}

/** The labels and notes the user wrote in the review document, by situation id (blocks left empty are absent). */
export function readReview(text: string): Map<string, { label?: "raise" | "leave"; note?: string }> {
  const out = new Map<string, { label?: "raise" | "leave"; note?: string }>();
  for (const block of text.split(/^=== \d+\. /m).slice(1)) {
    const id = block.slice(0, block.indexOf(" ===")).trim();
    const label = block.match(/^LABEL \(raise, leave or skip\):[ \t]*(\S*)/m)?.[1]?.toLowerCase();
    const noteAt = block.search(/^NOTE:/m);
    const note = noteAt < 0 ? "" : block.slice(noteAt + 5).split(/\n[ \t]*\n/)[0]!.split("\n").map((l) => l.trim()).filter(Boolean).join(" ");
    const entry: { label?: "raise" | "leave"; note?: string } = {};
    if (label === "raise" || label === "leave") entry.label = label;
    if (note) entry.note = note;
    if (entry.label || entry.note) out.set(id, entry);
  }
  return out;
}

/** Ask Jev about each situation not yet recorded, and record its answers. Paid: LIVE_JEV=1 and the user's approval. */
export async function askJev(situations: CorpusSituation[], file = JEV_FILE): Promise<{ asked: number; recorded: number }> {
  if (process.env.LIVE_JEV !== "1") throw new Error("Asking Jev costs money: run with LIVE_JEV=1, and only with the user's approval.");
  if (!loadKeys().typesafe) throw new Error("No TypeSafe key: set TYPESAFE_API_KEY or put it in credentials/env.production.");
  const { TypeSafeClient } = (await import("@typesafe-ai/sdk")) as unknown as { TypeSafeClient: new (o: object) => { systemOne(r: unknown): Promise<{ answers: Record<string, { noul: number }> }> } };
  const client = new TypeSafeClient({ defaultModel: "jev-1.14.0" });
  const rec = new Recording(file);
  let asked = 0;
  for (const s of situations) {
    const req = lieutenantRequest(s), key = hashOf(req);
    if (rec.get(key)) continue;
    const { answers } = await client.systemOne(req);
    rec.put(key, s.id, { care: answers.care!.noul, urgent: answers.urgent!.noul } satisfies LieutenantAnswer);
    asked++;
  }
  rec.save({ prune: true }); // the whole corpus was asked for: answers to situations no longer in it are dropped
  return { asked, recorded: situations.length - asked };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const cmd = process.argv[2];
  if (cmd === "generate") {
    const s = generate();
    writeSituations(s);
    const by = (c: Coded) => s.filter((x) => x.coded === c).length;
    console.log(`wrote ${s.length} situations to ${SITUATIONS_FILE}: ${by("ask")} asked, ${by("pending")} waiting to ask, ${by("leave")} nothing seen`);
  } else if (cmd === "jev") {
    const r = await askJev(readSituations());
    console.log(`asked Jev about ${r.asked} situations; ${r.recorded} were recorded already`);
  } else if (cmd === "report") {
    const a = agreement(readSituations(), new Recording(JEV_FILE));
    const pct = (r: { n: number; agree: number }) => (r.n ? `${r.agree} of ${r.n} (${Math.round((100 * r.agree) / r.n)}%)` : "none to compare");
    console.log(`coded rules vs the user's labels: ${pct(a.codedVsLabel)}`);
    console.log(`coded rules vs Jev:               ${pct(a.codedVsJev)}`);
    console.log(`Jev vs the user's labels:         ${pct(a.jevVsLabel)}`);
    for (const [c, m] of Object.entries(a.byCoded)) console.log(`  coded ${c.padEnd(8)} n ${String(m.n).padStart(3)}: Jev's mean care ${m.care}, urgent ${m.urgent}`);
    for (const r of a.rows.filter((x) => x.jev !== null && x.jev !== x.coded)) console.log(`  disagree: ${r.id} (${r.kind}): coded ${r.coded}, Jev ${r.jev} (${r.care?.toFixed(2)})`);
  } else if (cmd === "review") {
    mkdirSync(dirname(REVIEW_FILE), { recursive: true });
    writeFileSync(REVIEW_FILE, reviewText(readSituations(), new Recording(JEV_FILE), { all: process.argv.includes("--all") }));
    console.log(`wrote ${REVIEW_FILE}`);
  } else if (cmd === "import") {
    const read = readReview(readFileSync(REVIEW_FILE, "utf8"));
    const s = readSituations().map((x) => {
      const r = read.get(x.id);
      if (!r) return x;
      const { label: _l, note: _n, ...rest } = x;
      return { ...rest, ...(r.label ? { label: r.label } : {}), ...(r.note ? { note: r.note } : {}) };
    });
    mkdirSync(dirname(SITUATIONS_FILE), { recursive: true });
    writeFileSync(SITUATIONS_FILE, s.map((x) => JSON.stringify(x)).join("\n") + "\n");
    console.log(`read ${read.size} labelled or annotated situations from ${REVIEW_FILE}`);
  } else {
    console.log("usage: npx tsx src/cli/lieutenant-corpus.ts generate | jev | report | review [--all] | import");
  }
}
