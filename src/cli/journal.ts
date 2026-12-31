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
import { landsmanRow } from "../command/landsman.ts";
import type { JournalRecord } from "./journal-record.ts";
import type { CommandLogHeader } from "./record.ts";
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
  /** Words aboard (T108): the landsman's words read in the line, by the table's ids (src/command/landsman.ts). */
  landsman?: string[];
  /** What the game said back. */
  out: string[];
}

export const JOURNAL_DIR = "journal";

/** Events of this significance or more, and of these kinds whatever their significance, are the game's major events. */
const MAJOR_SIG = 2;
const MAJOR_TYPES = /Damage|Struck|Strike|Prize|Hole|Well|Pump|Wreck|Beaten|Killed|Wounded|Boat|Signal|Colours|Convoy|Challenge|Alarm|Escaped|Shot|Hit/;

const clock = (t: number) => `${String(Math.floor(t / 3600)).padStart(2, "0")}:${String(Math.floor((t % 3600) / 60)).padStart(2, "0")}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

/** The report's part on the game itself: the major events in order, and every vessel at the last minute recorded. */
function gameReport(recs: JournalRecord[], n: number | null): string[] {
  const out: string[] = [];
  const start = recs.find((r) => r.rec === "start");
  const head = n === null ? "" : ` (game ${n}${start?.scenario ? `, ${start.scenario}` : ""})`;
  const events = recs.filter((r): r is Extract<JournalRecord, { rec: "event" }> => r.rec === "event");
  const major = events.filter((e) => e.sig >= MAJOR_SIG || MAJOR_TYPES.test(e.type));
  const kinds = new Map<string, number>();
  for (const e of events) kinds.set(e.type, (kinds.get(e.type) ?? 0) + 1);
  out.push("", `Events${head}: ${events.length}, ${[...kinds].sort((a, b) => b[1] - a[1]).map(([k, c]) => `${k} ${c}`).join(", ") || "none"}.`);
  out.push("", `Major events${head} (${major.length}):`);
  for (const e of major) out.push(`  ${clock(e.t)} ${e.type}: ${e.text ?? JSON.stringify(e.data ?? {})}`);
  // The glass (T126): each study the deck page asked for and what it showed, and each study the book dropped, in order.
  const studies = recs.filter((r): r is Extract<JournalRecord, { rec: "study" }> => r.rec === "study");
  const drops = events.filter((e) => e.type === "StudyDropped");
  if (studies.length || drops.length) {
    out.push("", `Studies through the glass${head} (${studies.length} asked, ${studies.filter((r) => r.shown).length} shown, ${drops.length} dropped):`);
    const rows = [
      ...studies.map((r) => ({ t: r.t, text: `${r.line}: ${r.shown ? `steering ${Math.round(r.shown.course)}°, ${r.shown.speedKn} kn, ${r.shown.sails ?? "sails not made out"}${r.shown.harm ? `, ${r.shown.harm}` : ""}` : `not shown, ${r.why}`}` })),
      ...drops.map((e) => ({ t: e.t, text: `dropped, ${String(e.data?.vessel)}: ${String(e.data?.why)}` })),
    ].sort((a, b) => a.t - b.t);
    for (const r of rows) out.push(`  ${clock(r.t)} ${r.text}`);
  }
  const last = recs.filter((r): r is Extract<JournalRecord, { rec: "state" }> => r.rec === "state").at(-1);
  if (last) {
    out.push("", `At the end${head} (${clock(last.t)}; wind from ${last.wind.from}°, ${last.wind.kn} kn):`);
    for (const v of last.ships) {
      const bits = [`${v.kn} kn on ${v.hdg}°`, v.plan ?? "sails not a plan", v.convoy ? `${v.convoy.role}${v.convoy.state ? ` ${v.convoy.state}` : ""}, takes us for ${v.convoy.believes}` : null,
        v.beaten ? `beaten (${v.beaten})` : null, v.water ? `${v.water} t of water` : null, v.holes ? `holes ${v.holes.open} open of ${v.holes.all}` : null,
        v.killed || v.wounded ? `${v.killed ?? 0} killed, ${v.wounded ?? 0} wounded` : null, v.prize ? `prize: ${v.prize}` : null, v.boat ? `boat: ${v.boat}` : null,
        v.parties ? `parties ${Object.entries(v.parties).map(([k, m]) => `${k} ${m}`).join(", ")}` : null, v.wrecks ? `${v.wrecks} wreck over the side` : null].filter(Boolean);
      out.push(`  ${v.name}: ${bits.join("; ")}`);
    }
  }
  return out;
}

/** The lines the captain typed, from a journal (the rows of the game itself are left out: `readRecords`). */
export function readJournal(text: string): JournalRow[] {
  return text.split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l) as JournalRow & { rec?: string }).filter((r) => r.rec === undefined);
}

/** The journal's record of the game (journal-record.ts): the start, the events, and the vessels' state each minute. */
export function readRecords(text: string): JournalRecord[] {
  return text.split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l) as JournalRecord & { rec?: string }).filter((r) => r.rec !== undefined);
}

const secs = (a: JournalRow, b: JournalRow) => Math.round((Date.parse(b.wall) - Date.parse(a.wall)) / 1000);
const quote = (r: JournalRow) => `"${r.line}"`;
const how = (r: JournalRow) => `(${r.kind}${r.tier ? `, ${r.tier}` : ""})`;
/** An order belayed this soon (wall s) after it was given may have been misread. */
const BELAYED_SOON = 30;

/** The report on one or more journals (one array of rows per game). */
export function journalReport(sessions: JournalRow[][], records: JournalRecord[][] = []): string {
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

  // Landsman's words (T108): what the player said for the sea's, so the help and the table can be judged by use.
  const landsmans = all.filter((r) => r.landsman?.length);
  out.push("", `Landsman's words (${landsmans.length}):`);
  for (const r of landsmans) out.push(`  ${quote(r)}: ${r.landsman!.map((id) => `${id} (${landsmanRow(id)?.word ?? "?"})`).join(", ")}`);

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
  for (const [n, recs] of records.entries()) out.push(...gameReport(recs, records.length > 1 ? n + 1 : null));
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
    const text = readFileSync(file, "utf8");
    // The game as it was played: its damage, escorts and calm, from the journal's start record.
    const start = readRecords(text).find((r) => r.rec === "start");
    const how: { damage?: "umpires" | "real"; escorts?: "as-now" | "coordinated"; calm?: true; nerve?: true; boarding?: true; game?: CommandLogHeader } = {};
    if (start?.rec === "start") {
      if (start.build) console.log(`Played on the public site as it was made from ${start.build}. If this is not that commit, it may not play to the same end.\n`);
      if (start.damage === "real" || start.damage === "umpires") how.damage = start.damage;
      if (start.escorts === "as-now" || start.escorts === "coordinated") how.escorts = start.escorts;
      if (start.calm) how.calm = true;
      if (start.nerve) how.nerve = true;
      if (start.boarding) how.boarding = true;
      if (start.game) how.game = start.game;
    }
    let r: ReturnType<typeof replayJournal>;
    try { r = replayJournal(readJournal(text), { ...opts, ...how }); } catch (e) { console.error((e as Error).message); process.exit(1); }
    console.log(r.lines.join("\n"));
    console.log(`\nEnded at ${Math.round(r.end)} s. Stops in normal auto-pause: ${r.stops.length}.`);
  } else {
    const sessions = files.length ? files.map((f) => readJournal(readFileSync(f, "utf8"))) : readJournals();
    const records = files.map((f) => readRecords(readFileSync(f, "utf8")));
    console.log(sessions.length ? journalReport(sessions, records) : `No journals in ${JOURNAL_DIR}/ yet: play with npm start.`);
  }
}
