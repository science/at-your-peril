/**
 * The opposing captain's calibration corpus (the-opposing-captain.md, P7), on the first lieutenant's
 * model (`lieutenant-corpus.ts`): situations from seeded sham fights, coded captain against coded
 * captain, each decision either raised kept in words, with what the coded rules would choose. Each is
 * put to Jev both ways (as the situation and as doctrine) and to Claude; the user labels the close
 * calls. Where they disagree the coded rules, the questions or the thresholds are wrong.
 *
 * **The gate:** Jev fights live only after its choices agree with the user's labels well enough, by
 * the user's judgement. The corpus also sets Jev's confidence threshold (`JEV_SURE`) and tunes the
 * coded rules.
 *
 * **Two files** (captain-by-the-labels.md, L1). `situations.jsonl` is the live corpus, played again
 * whenever the game changes, and carries no labels. `labelled.jsonl` keeps each situation the user
 * (or Claude, by the user's principles) has labelled, with the facts the coded rules read
 * (`RuleFacts`), so the rules can be scored against the labels without replaying the fight it came
 * from. The first 364 were taken from the source at commit ba93f74, where they were generated.
 *
 *   npx tsx src/cli/captain-corpus.ts generate           write test/fixtures/captain/situations.jsonl (free)
 *   npx tsx src/cli/captain-corpus.ts score              the coded rules against the labels, and each disagreement
 *   LIVE_JEV=1 npx tsx src/cli/captain-corpus.ts jev     ask Jev both ways about the labelled situations not yet recorded (paid: user approval)
 *   LIVE_GM=1 npx tsx src/cli/captain-corpus.ts claude [--unsure]   ask Claude about them (paid: user approval)
 *   npx tsx src/cli/captain-corpus.ts report             agreement between the rules, Jev, Claude and the labels
 *   npx tsx src/cli/captain-corpus.ts review [--all]     write docs/review/captain-labels.txt from the live corpus, for the user
 *   npx tsx src/cli/captain-corpus.ts import             read the labels and notes into labelled.jsonl
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import {
  AnthropicCaptain, askedOf, claudeKey, claudeRequestOf, DEFAULT_WAY, fromClaudeCaptain, fromJevCaptain, jevKey, jevRequestOf, RecordedClaudeCaptain,
  RecordedJevCaptain, TypeSafeCaptain, type Asked, type ClaudeCaptainOutput, type JevCaptainAnswers, type Way,
} from "../command/captain-mind.ts";
import { loadKeys } from "../command/keys.ts";
import { Recording } from "../command/recorded.ts";
import { engageOrders } from "../exercise/par.ts";
import { createTrial } from "../exercise/trials.ts";
import { captainOf, lookOf, type Captain, type Decision } from "../orders/captain.ts";
import { ruleFactsOf, rulesAnswer, type RuleFacts } from "../orders/captain-rules.ts";
import { stepWorld, type World } from "../orders/world.ts";
import { PLAN_NOTES, STRATEGY_NOTES } from "../present/brief.ts";
import { shipsTime } from "../present/text.ts";

export const CORPUS_DIR = "test/fixtures/captain";
export const SITUATIONS_FILE = `${CORPUS_DIR}/situations.jsonl`;
export const LABELLED_FILE = `${CORPUS_DIR}/labelled.jsonl`;
export const JEV_FILE = `${CORPUS_DIR}/jev.json`;
export const CLAUDE_FILE = `${CORPUS_DIR}/claude.json`;
export const REVIEW_FILE = "docs/review/captain-labels.txt";

type Disposition = Partial<Pick<Captain, "temperament" | "believes">>;

/** A seeded sham fight, the two coded captains disposed as given. */
export interface CorpusFight {
  id: string;
  describe: string;
  seed: number;
  seconds: number;
  circe?: Disposition;
  apollo?: Disposition;
}

const HOUR = 3600;
/** As par fights it (eager, believing her smart), over six seeds; then a careful Circe against an Apollo that believes her raw and closes. */
export const FIGHTS: CorpusFight[] = [
  ...[1, 2, 3, 4, 5, 6].map((seed) => ({ id: `sham-s${seed}`, describe: "the sham fight as par fights it", seed, seconds: HOUR })),
  ...[1, 2, 3].map((seed) => ({ id: `careful-s${seed}`, describe: "a careful Circe; an Apollo that believes her raw", seed, seconds: HOUR, circe: { temperament: "careful" as const }, apollo: { believes: "raw" as const } })),
];

/** One decision, as he was asked it, with the facts the coded rules read; a label and note once labelled. */
export interface CaptainSituation extends Asked {
  id: string;
  fight: string;
  seed: number;
  t: number;
  vessel: string;
  why: Decision["why"];
  facts: RuleFacts;
  label?: string;
  note?: string;
}

/** A situation labelled: kept in `labelled.jsonl`. */
export type LabelledSituation = CaptainSituation & { label: string };

/** The coded rules' choice on a situation's facts, as the rules stand now. */
export const codedChoice = (s: Pick<CaptainSituation, "facts">): string => top(rulesAnswer(s.facts).probs);

/** Play one fight coded against coded, keeping every decision either captain raises as it is raised. */
export function runFight(f: CorpusFight): CaptainSituation[] {
  const w: World = createTrial("sham-fight", f.seed, { par: false });
  const out: CaptainSituation[] = [];
  const seen = new Set<string>();
  const disposed = new Set<string>();
  for (let n = 0; w.t < f.seconds && !w.exercise?.progress.finished; n++) {
    stepWorld(w);
    engageOrders(w);
    for (const v of w.ships) {
      const c = captainOf(v);
      if (!c) continue;
      const want = v.id === "circe" ? f.circe : f.apollo;
      if (want && !disposed.has(v.id)) { Object.assign(c, want); disposed.add(v.id); }
      const d = c.pending;
      if (!d || seen.has(`${v.id}#${d.id}`)) continue;
      seen.add(`${v.id}#${d.id}`);
      const l = lookOf(w, v, c);
      if (!l) continue;
      out.push({ id: `${f.id}-${v.id}-${d.id}`, fight: f.id, seed: f.seed, t: w.t, vessel: v.id, why: d.why, ...askedOf(w, v, c, d), facts: ruleFactsOf(l, d) });
    }
  }
  return out;
}

export function generate(fights = FIGHTS): CaptainSituation[] {
  return fights.flatMap(runFight);
}

export function readSituations(file = SITUATIONS_FILE): CaptainSituation[] {
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as CaptainSituation);
}

/**
 * Write the live corpus. It keeps no labels: after a change to the game a situation's name may mark
 * another moment of another fight, so a label kept by name would land on the wrong one.
 */
export function writeSituations(situations: CaptainSituation[], file = SITUATIONS_FILE): void {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, situations.map(({ label: _l, note: _n, ...s }) => JSON.stringify(s)).join("\n") + "\n");
}

export function readLabelled(file = LABELLED_FILE): LabelledSituation[] {
  return readSituations(file).filter((s): s is LabelledSituation => !!s.label);
}

/** The same situation: its name, its moment and the words he was given. */
const sameSituation = (a: CaptainSituation, b: CaptainSituation): boolean => a.id === b.id && a.t === b.t && JSON.stringify(a.brief) === JSON.stringify(b.brief);

/**
 * Add labelled situations to the labelled file: one already there (the same situation) is replaced;
 * one whose name is taken by another situation, from a game since changed, is kept under a new name.
 */
export function mergeLabelled(kept: LabelledSituation[], added: LabelledSituation[]): LabelledSituation[] {
  const out = [...kept];
  for (const s of added) {
    const i = out.findIndex((k) => sameSituation(k, s));
    if (i >= 0) { out[i] = s; continue; }
    let id = s.id;
    for (let n = 2; out.some((k) => k.id === id); n++) id = `${s.id}~${n}`;
    out.push({ ...s, id });
  }
  return out;
}

/** The labels shown on the live corpus: each from the labelled file where it is the same situation. */
export function withLabels(situations: CaptainSituation[], labelled: LabelledSituation[]): CaptainSituation[] {
  return situations.map((s) => {
    const k = labelled.find((x) => sameSituation(x, s));
    return k ? { ...s, label: k.label, ...(k.note ? { note: k.note } : {}) } : s;
  });
}

/** The coded rules scored against the labels: how many agree, and each that does not. */
export function score(labelled: LabelledSituation[]): { n: number; agree: number; misses: { id: string; coded: string; label: string; note?: string }[] } {
  const misses = labelled.map((s) => ({ id: s.id, coded: codedChoice(s), label: s.label, note: s.note })).filter((m) => m.coded !== m.label);
  return { n: labelled.length, agree: labelled.length - misses.length, misses };
}

/** Jev's answer to a situation put one way, read as play reads it: its choice, how sure, and whether it would go on to Claude. */
export function jevOn(s: CaptainSituation, jev: Recording, way: Way): { choice: string | null; confidence: number; unsure: boolean; raw: JevCaptainAnswers } | null {
  const raw = jev.get<JevCaptainAnswers>(jevKey(jevRequestOf(s, way)));
  if (!raw) return null;
  const { answer, unsure } = fromJevCaptain(s, raw, s.held);
  return { choice: answer ? top(answer.probs) : null, confidence: answer?.confidence ?? 0, unsure, raw };
}

export function claudeOn(s: CaptainSituation, claude: Recording): { choice: string | null; raw: ClaudeCaptainOutput } | null {
  const raw = claude.get<ClaudeCaptainOutput>(claudeKey(claudeRequestOf(s)));
  if (!raw) return null;
  const a = fromClaudeCaptain(s, raw);
  return { choice: a ? top(a.probs) : null, raw };
}

const top = (probs: Record<string, number>): string => Object.entries(probs).sort((a, b) => b[1] - a[1])[0]![0];

interface Tally { n: number; agree: number }
const tally = (pairs: [string | null | undefined, string | null | undefined][]): Tally => {
  const both = pairs.filter(([a, b]) => a && b);
  return { n: both.length, agree: both.filter(([a, b]) => a === b).length };
};

/** Agreement between the coded rules, Jev each way, Claude and the user's labels; Jev's confidence against the labels. */
export function agreement(situations: CaptainSituation[], jev: Recording, claude: Recording) {
  const rows = situations.map((s) => ({
    s,
    situation: jevOn(s, jev, "situation"),
    doctrine: jevOn(s, jev, "doctrine"),
    claude: claudeOn(s, claude),
  }));
  const asked = (r: (typeof rows)[number]) => (DEFAULT_WAY[r.s.about] === "doctrine" ? r.doctrine : r.situation);
  return {
    rows,
    codedVsLabel: tally(rows.map((r) => [codedChoice(r.s), r.s.label])),
    jevSituationVsLabel: tally(rows.map((r) => [r.situation?.choice, r.s.label])),
    jevDoctrineVsLabel: tally(rows.map((r) => [r.doctrine?.choice, r.s.label])),
    claudeVsLabel: tally(rows.map((r) => [r.claude?.choice, r.s.label])),
    codedVsJev: tally(rows.map((r) => [codedChoice(r.s), asked(r)?.choice])),
    codedVsClaude: tally(rows.map((r) => [codedChoice(r.s), r.claude?.choice])),
    /** Each labelled answer's confidence and whether it agreed: where JEV_SURE should lie. */
    confidence: rows.filter((r) => asked(r) && r.s.label).map((r) => ({ id: r.s.id, confidence: asked(r)!.confidence, agrees: asked(r)!.choice === r.s.label })),
    unsure: rows.filter((r) => asked(r)?.unsure).length,
  };
}

const LABEL_LINE = "LABEL (an option, or skip):";
const pct = (p: number) => `${Math.round(p * 100)}%`;

function jevWords(j: ReturnType<typeof jevOn>): string {
  if (!j) return "not asked";
  const probs = Object.entries(j.raw.choice.probabilities).sort((a, b) => b[1] - a[1]).map(([o, p]) => `${o} ${pct(p)}`).join(", ");
  return `${j.choice ?? "none fits"}${j.unsure ? " (unsure: would go on to Claude)" : ""}; ${probs}${j.raw.stillRight !== undefined ? `; plan in hand still right ${pct(j.raw.stillRight)}` : ""}; none fits ${pct(j.raw.noneFits)}`;
}

/**
 * The review document: the situations worth the user's judgement (every one with `all`), each as the
 * captain knew it, with the coded rules', Jev's and Claude's answers. Worth it: the minds disagree, Jev
 * is unsure, or Jev has not been asked. Disagreements first.
 */
export function reviewText(situations: CaptainSituation[], jev: Recording, claude: Recording, opts: { all?: boolean } = {}): string {
  const rows = agreement(situations, jev, claude).rows;
  const why = (r: (typeof rows)[number]): string | null => {
    const j = DEFAULT_WAY[r.s.about] === "doctrine" ? r.doctrine : r.situation;
    if (!j) return "Jev has not been asked about it.";
    const choices = new Set([codedChoice(r.s), j.choice, r.claude?.choice].filter(Boolean));
    if (choices.size > 1) return "The minds disagree.";
    if (j.unsure) return "Jev is unsure.";
    return null;
  };
  const rank = (r: (typeof rows)[number]) => ({ "The minds disagree.": 0, "Jev is unsure.": 1, "Jev has not been asked about it.": 2 } as Record<string, number>)[why(r) ?? ""] ?? 3;
  const listed = (opts.all ? rows : rows.filter((r) => why(r))).map((r, i) => ({ r, i })).sort((a, b) => rank(a.r) - rank(b.r) || a.i - b.i).map((x) => x.r);
  const left = rows.length - listed.length;
  const head = [
    "THE OPPOSING CAPTAIN'S JUDGEMENT: SITUATIONS TO LABEL",
    "",
    "Each block is one decision from a seeded sham fight, the coded captain of each ship fighting the",
    "other: what the captain knew (the words Jev and Claude are given, with no figures; then the same",
    "facts as a general case, as the books would put it), the options open to him, and what the coded",
    "rules, Jev (asked both ways) and Claude chose. The Circe is the lesser ship: 12-pounders, a raw crew.",
    "",
    "Please write on the LABEL line the option a capable captain of the period would take (one of the",
    "options listed), or skip; and anything you like after NOTE: (it may run over several lines, up to a",
    "blank line). Blocks left empty are ignored. Then run:",
    "    npx tsx src/cli/captain-corpus.ts import",
    "",
    left > 0 ? `${left} situation${left === 1 ? " where the minds agree with confidence is" : "s where the minds agree with confidence are"} left out; \`review --all\` lists every one.` : "Every situation is listed.",
    "",
  ];
  const blocks = listed.map((r, i) => {
    const s = r.s, reason = why(r);
    const notes = s.about === "strategy" ? STRATEGY_NOTES : PLAN_NOTES;
    return [
      `=== ${i + 1}. ${s.id} ===`,
      `Fight: ${s.fight}, at ${shipsTime(s.t).slice(0, 5)}; the ${s.vessel === "circe" ? "Circe" : "Apollo"}'s captain, deciding his ${s.about}`,
      "What he knows:",
      ...Object.values(s.brief).map((l) => `  ${l}`),
      `As the books would put it: ${s.doctrine}`,
      `Options: ${s.options.join(", ")}`,
      ...s.options.map((o) => `  - ${o}: ${(notes as Record<string, string>)[o] ?? o}`),
      `The coded rules: ${codedChoice(s)}`,
      `Jev, as the situation: ${jevWords(r.situation)}`,
      `Jev, as doctrine: ${jevWords(r.doctrine)}`,
      `Claude: ${r.claude ? `${r.claude.choice ?? "none fits"}${r.claude.raw.reason ? ` (${r.claude.raw.reason})` : ""}` : "not asked"}`,
      ...(reason ? [`Why it is here: ${reason}`] : []),
      `${LABEL_LINE}${s.label ? ` ${s.label}` : ""}`,
      `NOTE:${s.note ? ` ${s.note}` : ""}`,
      "",
    ].join("\n");
  });
  return [...head, ...blocks].join("\n");
}

/** The labels and notes written in the review, by situation id; a label that is not one of its options is dropped. */
export function readReview(text: string, situations: CaptainSituation[]): Map<string, { label?: string; note?: string }> {
  const byId = new Map(situations.map((s) => [s.id, s]));
  const out = new Map<string, { label?: string; note?: string }>();
  for (const block of text.split(/^=== \d+\. /m).slice(1)) {
    const id = block.slice(0, block.indexOf(" ===")).trim();
    const label = block.match(/^LABEL \(an option, or skip\):[ \t]*(\S*)/m)?.[1]?.toLowerCase();
    const noteAt = block.search(/^NOTE:/m);
    const note = noteAt < 0 ? "" : block.slice(noteAt + 5).split(/\n[ \t]*\n/)[0]!.split("\n").map((l) => l.trim()).filter(Boolean).join(" ");
    const entry: { label?: string; note?: string } = {};
    if (label && byId.get(id)?.options.includes(label)) entry.label = label;
    if (note) entry.note = note;
    if (entry.label || entry.note) out.set(id, entry);
  }
  return out;
}

/** Ask Jev both ways about each situation not yet recorded. Paid: LIVE_JEV=1 and the user's approval. */
export async function askJev(situations: CaptainSituation[], file = JEV_FILE): Promise<{ asked: number; had: number }> {
  if (process.env.LIVE_JEV !== "1") throw new Error("Asking Jev costs money: run with LIVE_JEV=1, and only with the user's approval.");
  if (!loadKeys().typesafe) throw new Error("No TypeSafe key: set TYPESAFE_API_KEY or put it in credentials/env.production.");
  const rec = new Recording(file), live = new RecordedJevCaptain(rec, new TypeSafeCaptain());
  let asked = 0, had = 0;
  for (const s of situations) for (const way of ["situation", "doctrine"] as const) {
    const r = jevRequestOf(s, way);
    if (rec.get(jevKey(r))) { had++; continue; }
    await live.ask(r);
    asked++;
    if (asked % 20 === 0) rec.save();
  }
  rec.save();
  return { asked, had };
}

/** Ask Claude about each situation not yet recorded (with `unsureOnly`, only where Jev is unsure). Paid: LIVE_GM=1 and the user's approval. */
export async function askClaude(situations: CaptainSituation[], o: { unsureOnly?: boolean; file?: string } = {}): Promise<{ asked: number; had: number }> {
  if (process.env.LIVE_GM !== "1") throw new Error("Asking Claude costs money: run with LIVE_GM=1, and only with the user's approval.");
  if (!loadKeys().anthropic) throw new Error("No Anthropic key: set ANTHROPIC_API_KEY or put it in credentials/env.production.");
  const jev = new Recording(JEV_FILE), rec = new Recording(o.file ?? CLAUDE_FILE), live = new RecordedClaudeCaptain(rec, new AnthropicCaptain());
  let asked = 0, had = 0;
  for (const s of situations) {
    if (o.unsureOnly && !jevOn(s, jev, DEFAULT_WAY[s.about])?.unsure) continue;
    const r = claudeRequestOf(s);
    if (rec.get(claudeKey(r))) { had++; continue; }
    await live.ask(r);
    asked++;
    if (asked % 10 === 0) rec.save();
  }
  rec.save();
  return { asked, had };
}

async function main(argv: string[]): Promise<void> {
  const cmd = argv[0];
  if (cmd === "generate") {
    const s = generate();
    writeSituations(s);
    console.log(`wrote ${s.length} situations to ${SITUATIONS_FILE}`);
  } else if (cmd === "score") {
    const r = score(readLabelled());
    console.log(`the coded rules agree with ${r.agree} of ${r.n} labels (${Math.round((100 * r.agree) / r.n)}%)`);
    const groups = new Map<string, string[]>();
    for (const m of r.misses) groups.set(`${m.coded} -> labelled ${m.label}`, [...(groups.get(`${m.coded} -> labelled ${m.label}`) ?? []), m.id]);
    for (const [k, ids] of [...groups].sort((a, b) => b[1].length - a[1].length)) console.log(`${String(ids.length).padStart(4)}  ${k}: ${ids.join(", ")}`);
  } else if (cmd === "jev") {
    const r = await askJev(readLabelled());
    console.log(`asked Jev ${r.asked} questions; ${r.had} were recorded already`);
  } else if (cmd === "claude") {
    const r = await askClaude(readLabelled(), { unsureOnly: argv.includes("--unsure") });
    console.log(`asked Claude about ${r.asked} situations; ${r.had} were recorded already`);
  } else if (cmd === "report") {
    const s = readLabelled();
    const a = agreement(s, new Recording(JEV_FILE), new Recording(CLAUDE_FILE));
    const p = (t: Tally) => (t.n ? `${t.agree} of ${t.n} (${Math.round((100 * t.agree) / t.n)}%)` : "none to compare");
    console.log(`${s.length} situations, ${s.filter((x) => x.label).length} labelled`);
    console.log(`coded rules vs the labels:         ${p(a.codedVsLabel)}`);
    console.log(`Jev as the situation vs the labels: ${p(a.jevSituationVsLabel)}`);
    console.log(`Jev as doctrine vs the labels:      ${p(a.jevDoctrineVsLabel)}`);
    console.log(`Claude vs the labels:               ${p(a.claudeVsLabel)}`);
    console.log(`coded rules vs Jev (as asked):      ${p(a.codedVsJev)}`);
    console.log(`coded rules vs Claude:              ${p(a.codedVsClaude)}`);
    console.log(`Jev unsure (would go on to Claude): ${a.unsure}`);
    for (const c of [...a.confidence].sort((x, y) => x.confidence - y.confidence)) console.log(`  ${c.agrees ? "agrees  " : "DIFFERS "} ${pct(c.confidence).padStart(4)}  ${c.id}`);
  } else if (cmd === "review") {
    mkdirSync(dirname(REVIEW_FILE), { recursive: true });
    writeFileSync(REVIEW_FILE, reviewText(withLabels(readSituations(), readLabelled()), new Recording(JEV_FILE), new Recording(CLAUDE_FILE), { all: argv.includes("--all") }));
    console.log(`wrote ${REVIEW_FILE}`);
  } else if (cmd === "import") {
    const all = readSituations();
    const read = readReview(readFileSync(REVIEW_FILE, "utf8"), all);
    const added: LabelledSituation[] = all.flatMap((x) => {
      const r = read.get(x.id);
      if (!r?.label) return [];
      const { label: _l, note: _n, ...rest } = x;
      return [{ ...rest, label: r.label, ...(r.note ? { note: r.note } : {}) }];
    });
    const merged = mergeLabelled(readLabelled(), added);
    mkdirSync(dirname(LABELLED_FILE), { recursive: true });
    writeFileSync(LABELLED_FILE, merged.map((x) => JSON.stringify(x)).join("\n") + "\n");
    console.log(`read ${added.length} labelled situations from ${REVIEW_FILE} into ${LABELLED_FILE}`);
  } else {
    console.log("usage: npx tsx src/cli/captain-corpus.ts generate | score | jev | claude [--unsure] | report | review [--all] | import");
  }
}

if (import.meta.url === `file://${process.argv[1]}`) await main(process.argv.slice(2));
