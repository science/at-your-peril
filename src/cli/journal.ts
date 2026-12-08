/**
 * The parse journal (docs/design/command-system.md, step C6): one JSON line for every line the
 * captain types in play, with what the game took it for, which tier understood it, the question
 * open at the time, and what was said back. `npm start` writes one per game under journal/
 * (gitignored; --no-journal turns it off). The report reads them back for UAT: what was not
 * understood and what the captain typed next, the questions asked back, his answers to his
 * officers, orders belayed at once, and what Jev or the model understood that the lexicon could
 * learn (promotions are never automatic: a person reviews each one).
 *
 *   npx tsx src/cli/journal.ts [files...]     the report (all of journal/ by default)
 *   npx tsx src/cli/journal.ts replay <file> [--every 30] [--from 0] [--extra 0]
 *                                             one journal played again (journal-replay.ts)
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Reply } from "../command/reply.ts";
import type { ReplyKind } from "../orders/officers.ts";
import { FINDING_NAMES } from "../present/text.ts";
import type { FindingKind, OfficerRole } from "../orders/officers.ts";

/** What a line was taken for. */
export type JournalKind =
  | "order" | "belay" | "answer" | "speak-freely" | "command"
  /** The officer asked what was meant. */
  | "clarify"
  /** No tier could place it: "I don't understand, sir." */
  | "not-understood"
  /** Understood as not an order (a greeting, a question), or an order the ship could not take. */
  | "no-order" | "refused" | "error"
  /** A question to the master about the ship ("who has the helm?", "what are your intentions?"), answered at once. */
  | "question";

export interface JournalRow {
  v: 1;
  /** Wall-clock time, ISO. */
  wall: string;
  /** Game time (s). */
  t: number;
  scenario: string | null;
  seed: number | null;
  line: string;
  kind: JournalKind;
  /** The tier that understood it ("lexicon", "jev", "model"), or null for session commands and lines none placed. */
  tier: "lexicon" | "jev" | "model" | null;
  /** The officer's question open when the line was typed. */
  inquiry?: { kind: FindingKind; role: OfficerRole; question: string };
  /** The answer to that question. */
  answer?: ReplyKind;
  /** Jev's reading of a reply in the captain's own words: its top label and probability. */
  reading?: { label: string; p: number };
  /** Why the line went up a tier past Jev, when it did. */
  escalated?: string;
  /** Jev's answers on each clause of an order it was asked about. */
  jev?: { clause: string; verb: string; p: number; outcome: string }[];
  /** The order parser's reply (a directive, a question back, or no order). */
  reply?: Reply;
  /** Slips of the pen put right before the line was read: each word as typed, and as read. */
  corrected?: [string, string][];
  /** What the game said back. */
  out: string[];
}

export const JOURNAL_DIR = "journal";

export function readJournal(text: string): JournalRow[] {
  return text.split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l) as JournalRow);
}

const secs = (a: JournalRow, b: JournalRow) => Math.round((Date.parse(b.wall) - Date.parse(a.wall)) / 1000);
const quote = (r: JournalRow) => `"${r.line}"`;
const how = (r: JournalRow) => `(${r.kind}${r.tier ? `, ${r.tier}` : ""})`;
/** An order belayed this soon (wall s) after it was given may have been misread. */
const BELAYED_SOON = 30;

/** The report on one or more journals (one array of rows per game). */
export function journalReport(sessions: JournalRow[][]): string {
  const all = sessions.flat();
  const out: string[] = [];
  const by = <K extends string>(key: (r: JournalRow) => K) => {
    const m = new Map<K, number>();
    for (const r of all) m.set(key(r), (m.get(key(r)) ?? 0) + 1);
    return [...m].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(", ");
  };
  out.push(`${sessions.length} session${sessions.length === 1 ? "" : "s"}, ${all.length} lines.`);
  out.push(`By what they were taken for: ${by((r) => r.kind)}.`);
  out.push(`By the tier that understood them: ${by((r) => r.tier ?? "none")}.`);

  /** Each row with the row after it in the same game. */
  const pairs = sessions.flatMap((s) => s.map((r, i) => ({ r, next: s[i + 1] })));

  const missed = pairs.filter((p) => p.r.kind === "not-understood");
  out.push("", `Not understood (${missed.length}):`);
  for (const { r, next } of missed) {
    out.push(`  ${quote(r)} (${r.scenario ?? "?"})`);
    if (next) out.push(`    next, ${secs(r, next)} s later: ${quote(next)} ${how(next)}`);
  }

  const asked = pairs.filter((p) => p.r.kind === "clarify");
  out.push("", `Asked back (${asked.length}):`);
  for (const { r, next } of asked) {
    out.push(`  ${quote(r)} -> ${r.out.at(-1) ?? ""}`);
    if (next) out.push(`    next: ${quote(next)}`);
  }

  const answers = all.filter((r) => r.kind === "answer");
  out.push("", `Answers to the officers (${answers.length}):`);
  for (const r of answers) {
    const reading = r.tier === "jev" && r.reading ? `jev, ${r.reading.p.toFixed(2)}` : r.tier ?? "log";
    const to = r.inquiry ? ` to the ${r.inquiry.role.replace("-", " ")} on ${FINDING_NAMES[r.inquiry.kind]}` : "";
    out.push(`  ${r.answer} (${reading}): ${quote(r)}${to}`);
  }

  // Slips of the pen the game put right: for a person to check that each was what was meant.
  const slips = pairs.filter((p) => p.r.corrected?.length);
  out.push("", `Slips put right (${slips.length}):`);
  for (const { r, next } of slips) {
    out.push(`  ${quote(r)}: ${r.corrected!.map(([from, to]) => `${from} read as ${to}`).join(", ")} ${how(r)}`);
    if (next?.kind === "belay" && secs(r, next) <= BELAYED_SOON) out.push(`    belayed ${secs(r, next)} s later`);
  }

  const belayed = pairs.filter((p) => p.r.kind === "order" && p.next?.kind === "belay" && secs(p.r, p.next) <= BELAYED_SOON);
  out.push("", `Belayed within ${BELAYED_SOON} s (${belayed.length}):`);
  for (const { r, next } of belayed) out.push(`  ${quote(r)} ${how(r)}, belayed ${secs(r, next!)} s later`);

  // Understood by a paid tier and not belayed at once: candidates for the lexicon, for a person to review.
  const learnt = new Map<string, { r: JournalRow; n: number }>();
  for (const { r, next } of pairs) {
    if ((r.tier !== "jev" && r.tier !== "model") || (r.kind !== "order" && r.kind !== "answer")) continue;
    if (next?.kind === "belay" && secs(r, next) <= BELAYED_SOON) continue;
    const key = r.line.toLowerCase();
    learnt.set(key, { r, n: (learnt.get(key)?.n ?? 0) + 1 });
  }
  out.push("", `For the lexicon to learn (${learnt.size}):`);
  for (const { r, n } of [...learnt.values()].sort((a, b) => b.n - a.n)) {
    out.push(`  ${quote(r)} (${r.tier}, ${r.kind === "answer" ? `answer ${r.answer}` : "order"})${n > 1 ? ` x${n}` : ""}`);
  }
  return out.join("\n");
}

/** Every journal in a directory, oldest first. */
export function readJournals(dir = join(import.meta.dirname, "..", "..", JOURNAL_DIR)): JournalRow[][] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith(".jsonl")).sort().map((f) => readJournal(readFileSync(join(dir, f), "utf8")));
}

/** The arguments of `replay`: the file, and the numbers after --every, --from and --extra. */
export function replayArgs(args: string[]): { file: string; every?: number; from?: number; extra?: number } | string {
  const out: { file: string; every?: number; from?: number; extra?: number } = { file: "" };
  for (let i = 0; i < args.length; i++) {
    const a = args[i]!;
    if (a === "--every" || a === "--from" || a === "--extra") {
      const n = Number(args[++i]);
      if (!Number.isFinite(n) || n < 0 || (a === "--every" && n === 0)) return `${a} wants a number of seconds.`;
      out[a.slice(2) as "every" | "from" | "extra"] = n;
    } else if (a.startsWith("--")) return `No such option: ${a}.`;
    else if (out.file) return "One journal at a time.";
    else out.file = a;
  }
  return out.file ? out : "Usage: npx tsx src/cli/journal.ts replay <file> [--every 30] [--from 0] [--extra 0]";
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const files = process.argv.slice(2);
  if (files[0] === "replay") {
    const args = replayArgs(files.slice(1));
    if (typeof args === "string") { console.error(args); process.exit(1); }
    // Loaded here, not at the top: the session writes the journal, so it imports this file.
    const { replayJournal } = await import("./journal-replay.ts");
    const { file, ...opts } = args;
    const r = replayJournal(readJournal(readFileSync(file, "utf8")), opts);
    console.log(r.lines.join("\n"));
    console.log(`\nEnded at ${Math.round(r.end)} s. Stops in normal auto-pause: ${r.stops.length}.`);
  } else {
    const sessions = files.length ? files.map((f) => readJournal(readFileSync(f, "utf8"))) : readJournals();
    console.log(sessions.length ? journalReport(sessions) : `No journals in ${JOURNAL_DIR}/ yet: play with npm start.`);
  }
}
