/**
 * The corpus of the officers' choices, and how Jev's answers are scored against the coded rules' (docs/design/orders-as-aims.md, A7), on the model
 * of the first lieutenant's and the opposing captain's (lieutenant-corpus.ts, captain-corpus.ts). The games it is drawn from, and the
 * commands, are `scripts/officer-corpus.ts`; the report for the user is docs/review/officers-judged.md.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fromJevOfficer, officerKey, officerRequest, type JevOfficerAnswers } from "../command/officer-mind.ts";
import type { Recording } from "../command/recorded.ts";
import type { Judgement } from "../orders/judged.ts";

export const CORPUS_DIR = "test/fixtures/officers";
export const CHOICES_FILE = `${CORPUS_DIR}/choices.jsonl`;
export const JEV_FILE = `${CORPUS_DIR}/jev.json`;

/** One choice as it came up in a game, with the coded rule's answer. */
export interface CorpusChoice extends Pick<Judgement, "choice" | "options" | "coded" | "settled" | "facts"> { id: string; game: string; seed: number; t: number }

export function readChoices(file = CHOICES_FILE): CorpusChoice[] {
  return existsSync(file) ? readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as CorpusChoice) : [];
}
export function writeChoices(cs: readonly CorpusChoice[], file = CHOICES_FILE): void {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, cs.map((c) => JSON.stringify(c)).join("\n") + "\n");
}

/** Each question once: two moments that would be put to Jev in the same words are one. */
export function distinct(cs: readonly CorpusChoice[]): CorpusChoice[] {
  const seen = new Set<string>();
  return cs.filter((c) => { const k = officerKey(officerRequest(c)); return !seen.has(k) && !!seen.add(k); });
}

/** What kind of choice it is, for the tallies: the choice, the matters, and what makes one case unlike another. */
export function groupOf(c: CorpusChoice): string {
  const f = c.facts;
  if (c.choice === "gun" || c.choice === "lantern") return `${c.choice}, ${f.quiet ? { ordered: "quiet by the captain's word", darkened: "the ship darkened", landing: "a secret service", "false-colours": "under false colours" }[f.quiet] : "a loud order"}${c.choice === "gun" && f.quiet && c.coded === "fire" ? ", the alarm given but not known aboard" : ""}`;
  const kinds = (f.matters ?? []).map((m) => m.kind).sort().join(" or ");
  return `${c.choice}, ${kinds}${f.again !== undefined ? (c.coded === "leave" ? ", told before, sooner than the rule" : ", told before") : ""}`;
}

/** No more than `most` of any group, taken evenly through it: forty boats standing by under our lee teach no more than a dozen. */
export function thinned(cs: readonly CorpusChoice[], most: number): CorpusChoice[] {
  const out = new Set<CorpusChoice>();
  for (const g of new Set(cs.map(groupOf))) {
    const of = cs.filter((c) => groupOf(c) === g), n = Math.min(most, of.length);
    for (let i = 0; i < n; i++) out.add(of[Math.floor((i * of.length) / n)]!);
  }
  return cs.filter((c) => out.has(c));
}

/** At most `n`, taken in turn from each group, so that a small sample has something of every kind; in the order they stand. */
export function sampleOf(cs: readonly CorpusChoice[], n: number): CorpusChoice[] {
  const groups = new Map<string, CorpusChoice[]>();
  for (const c of cs) { const g = groupOf(c); groups.set(g, [...(groups.get(g) ?? []), c]); }
  const out = new Set<CorpusChoice>();
  for (let i = 0; out.size < Math.min(n, cs.length); i++) for (const g of groups.values()) if (g[i] && out.size < n) out.add(g[i]!);
  return cs.filter((c) => out.has(c));
}

/** Dollars for a million tokens sent; what comes back is free (docs/references/jev.md). */
export const DOLLARS_PER_MTOK = 0.042;
/** What asking these would cost, at two letters to the token, as the service counted the first twenty (its own wrapping of the questions included). */
export function estimateOf(cs: readonly CorpusChoice[]): { calls: number; tokens: number; dollars: number } {
  const tokens = Math.round(cs.reduce((s, c) => s + JSON.stringify(officerRequest(c)).length, 0) / 2);
  return { calls: cs.length, tokens, dollars: (tokens * DOLLARS_PER_MTOK) / 1e6 };
}

export interface Tally { n: number; agree: number }
/** One choice with Jev's answer: his likelier option, his odds for the coded rule's, and how far the order of the options moved him. */
export interface JudgedRow { c: CorpusChoice; jev: string; agrees: boolean; coded: number; moved: number }

/** Jev against the coded rules: those open to a judge in play, those settled by a rule, and each kind of choice. */
export function agreementOf(cs: readonly CorpusChoice[], rec: Recording): { rows: JudgedRow[]; unasked: number; open: Tally; settled: Tally; groups: { group: string; settled: boolean; n: number; agree: number; /** His mean odds for the coded rule's option. */ mean: number }[]; /** The mean by which an option gains when it is put first. */ leaning: number } {
  const rows: JudgedRow[] = [];
  for (const c of cs) {
    const raw = rec.get<JevOfficerAnswers>(officerKey(officerRequest(c))), a = raw && fromJevOfficer(c, raw);
    if (!raw || !a) continue;
    const jev = c.options.reduce((best, o) => (a.probs[o]! > a.probs[best]! ? o : best));
    rows.push({ c, jev, agrees: jev === c.coded, coded: a.probs[c.coded]!, moved: (raw.forward.a ?? 0) - (raw.backward.a ?? 0) });
  }
  const tally = (xs: JudgedRow[]): Tally => ({ n: xs.length, agree: xs.filter((x) => x.agrees).length });
  const groups = [...new Set(rows.map((r) => groupOf(r.c)))].map((group) => {
    const of = rows.filter((r) => groupOf(r.c) === group);
    return { group, settled: of.every((r) => !!r.c.settled), ...tally(of), mean: of.reduce((s, r) => s + r.coded, 0) / of.length };
  });
  return { rows, unasked: cs.length - rows.length, open: tally(rows.filter((r) => !r.c.settled)), settled: tally(rows.filter((r) => r.c.settled)), groups, leaning: rows.length ? rows.reduce((s, r) => s + r.moved, 0) / rows.length : 0 };
}
