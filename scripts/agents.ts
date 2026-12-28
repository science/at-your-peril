/**
 * What the agents do with their time: thinking and writing, testing, or waiting, and for what (scripts/traffic.ts prints it).
 *
 * Claude Code keeps a transcript of each session and each subagent under ~/.claude/projects: a line, with its time, for
 * everything asked for and everything answered. Between two lines an agent was doing one thing, and the lines say which.
 * Only the times and the commands are read, on this machine, and only sums are kept or printed.
 *
 * A transcript may be a gigabyte. So each is read from its end back to the time asked for, and what was made of it is kept
 * (`ayp-agents.json`, in the repository's shared .git): the next time only what has been added is read.
 */
import { closeSync, existsSync, fstatSync, openSync, readFileSync, readSync, readdirSync, renameSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join } from "node:path";

/** `line` is waiting at the gate, `land` for a landing to reach `main`; `idle` is no work: its turn is over, or it waits for the user or its own workers. */
export type Doing = "write" | "edit" | "test" | "run" | "line" | "land" | "wait" | "idle";
export interface Span { doing: Doing; from: number; to: number; tree: string }
/** ms at each thing in each parcel of ten minutes, numbered from 1970. */
export type Parcels = Record<number, Partial<Record<Doing, number>>>;
/** A wait at the gate, by the worktree it was in. */
export interface InLine { tree: string; from: number; to: number }

const MIN = 60_000;
export const BUCKET = 10 * MIN;
/** No command in the foreground and no answer takes longer: the session was closed. A job left running may take an hour. */
const CLOSED = 15 * MIN, LEFT = 60 * MIN;

export function doingOf(tool: string, input: { command?: string }): Doing {
  if (tool === "AskUserQuestion" || tool === "Agent") return "idle";
  if (tool !== "Bash") return "edit";
  const c = (input.command ?? "").replace(/scripts\/test\.sh (traffic|counts)/g, "");
  if (/scripts\/test\.sh|\bvitest\b|\bplaywright\b|\btsc\b|\bcoord (test|land)\b/.test(c)) return "test";
  if (/\bsleep\s+[\d$"]/.test(c)) {
    // What it sleeps for is in the loop's own words, if it has one, and not in what it prints afterwards.
    const till = c.match(/\b(?:for|until|while)\b[\s\S]*?\bsleep\b[\s\S]*?\bdone\b/)?.[0] ?? c;
    if (/test\.sh:|Test Files|Duration|PASSED|\bpassed\b/.test(till)) return "test";
    if (/\bcoord (staging|status)\b|\bgit (log|show|merge-base|rev-parse)\b/.test(till)) return "land";
    return /\bgrep\b|\btail\b|\bcurl\b|\.(txt|log|out|output)\b/.test(till) ? "run" : "wait";
  }
  if (/\bcoord wait\b/.test(c)) return "wait";
  return /\btsx\b|\bnode\b|\bnpm (start|run)\b|scripts\/gate\.sh|\bbash \S+\.sh\b|(^|[\s;/])\.?\/?\S*\/\w+\.sh\b/.test(c) ? "run" : "edit";
}

interface Part { type: string; id?: string; name?: string; input?: { command?: string }; tool_use_id?: string; content?: unknown; text?: string }
interface Entry { type?: string; timestamp?: string; cwd?: string; message?: { content?: string | Part[]; stop_reason?: string | null }; attachment?: { type?: string } }

/** What one agent did, from its transcript's lines in order. */
export function spansOf(entries: Entry[]): Span[] {
  const out: Span[] = [], open = new Map<string, Doing>(), left = new Map<string, Doing>();
  let last = 0, ended = true, tree = "";
  for (const e of entries) {
    const t = Date.parse(e.timestamp ?? "");
    if (!t) continue;
    const content = e.message?.content, parts = Array.isArray(content) ? content : [];
    // A job left running tells of its end by a line of its own, or among what is handed over with an answer.
    const words = e.type === "attachment" && e.attachment?.type === "queued_command" ? JSON.stringify(e.attachment) : e.type === "user" ? (typeof content === "string" ? content : parts.map((p) => p.text ?? "").join("\n")) : "";
    const done = words.match(/<task-id>(\w+)</)?.[1], was = done && left.get(done);
    if (last && t > last) {
      let doing: Doing = "write", most = CLOSED;
      if (open.size) doing = open.values().next().value!; // things asked for together are done in turn (2026-12-28)
      else if (ended) { doing = was || "idle"; most = LEFT; }
      if (t - last > most) doing = "idle";
      const before = out[out.length - 1];
      if (before && before.doing === doing && before.to === last && before.tree === tree) before.to = t;
      else out.push({ doing, from: last, to: t, tree });
    }
    last = Math.max(last, t);
    if (e.cwd) tree = basename(e.cwd);
    if (done) left.delete(done);
    if (e.type === "assistant") {
      for (const p of parts) if (p.type === "tool_use") open.set(p.id!, doingOf(p.name!, p.input ?? {}));
      ended = e.message?.stop_reason === "end_turn";
    } else if (e.type === "user") {
      for (const p of parts) if (p.type === "tool_result") {
        const id = JSON.stringify(p.content ?? "").match(/running in background with ID: (\w+)|agentId: (\w+)/);
        if (id) left.set((id[1] ?? id[2])!, open.get(p.tool_use_id!) ?? "wait");
        open.delete(p.tool_use_id!);
      }
      ended = /interrupted by user/.test(words);
      if (ended) open.clear();
    }
  }
  return out;
}

/** The spans of work in parcels, the waits at the gate taken out of the tests and games they were in. */
export function bucketed(spans: Span[], line: InLine[]): Parcels {
  const out: Parcels = {};
  for (const s of spans) {
    if (s.doing === "idle") continue;
    const waits = s.doing === "test" || s.doing === "run" ? line.filter((w) => w.tree === s.tree && w.to > s.from && w.from < s.to) : [];
    for (let n = Math.floor(s.from / BUCKET); n * BUCKET < s.to; n++) {
      const from = Math.max(s.from, n * BUCKET), to = Math.min(s.to, (n + 1) * BUCKET), of = (out[n] ??= {});
      let inLine = 0, past = from;
      for (const w of [...waits].sort((a, b) => a.from - b.from)) { const a = Math.max(past, w.from), b = Math.min(to, w.to); if (b > a) { inLine += b - a; past = b; } }
      if (to - from - inLine > 0) of[s.doing] = (of[s.doing] ?? 0) + to - from - inLine;
      if (inLine) of.line = (of.line ?? 0) + inLine;
    }
  }
  return out;
}

export interface Shares { agents: number; work: number; by: Partial<Record<Doing, number>>; atOnce: number }
/** All the agents' work between two times, and how many were at work at once while anyone was. */
export function shares(of: Parcels[], from: number, to: number): Shares {
  const by: Partial<Record<Doing, number>> = {}, busyParcels = new Set<number>();
  let agents = 0, work = 0;
  for (const parcels of of) {
    let its = 0;
    for (const [n, doing] of Object.entries(parcels)) {
      if (Number(n) < Math.floor(from / BUCKET) || Number(n) * BUCKET >= to) continue;
      for (const [d, ms] of Object.entries(doing) as [Doing, number][]) { by[d] = (by[d] ?? 0) + ms; its += ms; }
      busyParcels.add(Number(n));
    }
    if (its) { agents++; work += its; }
  }
  return { agents, work, by, atOnce: work ? work / (busyParcels.size * BUCKET) : 0 };
}

/** The processors' time since the machine started, in all and at work, as noted in the runs log. */
export interface Note { at: number; busy: number; all: number }
/** The part of the processors' time that was at work; null if less than `least` ms of it is known. Over half an hour with no note nothing was going on. */
export function busy(notes: Note[], least = 0): number | null {
  let work = 0, all = 0, known = 0;
  notes.forEach((n, i) => {
    const was = notes[i - 1];
    if (!was || n.at - was.at > 30 * MIN || n.all <= was.all || n.busy < was.busy) return;
    work += n.busy - was.busy; all += n.all - was.all; known += n.at - was.at;
  });
  return all && known >= least ? work / all : null;
}

const per = (part: number) => `${Math.round(100 * part)}%`;
/** Whether more agents would get more done, `allowed` being the most at once (`workers` in .coord.json). */
export function enough(s: Shares, allowed: number, load: number | null): string {
  if (!s.work) return "";
  const inLine = (s.by.line ?? 0) / s.work, few = `${s.atOnce.toFixed(1)} at work at once, of ${allowed}`;
  const known = load === null ? "how busy the machine was is not known" : `the processors ${per(load)} busy`;
  if (inLine >= 0.15) return `Too many for the machine: ${per(inLine)} of their time goes in line for it (${few}; ${known}).`;
  if (load !== null && load >= 0.8) return `No room for more: ${known} (${few}).`;
  if (s.atOnce >= allowed - 1) return `About right: ${few}; ${known}.`;
  if (load === null) return `Perhaps room for more: ${few}, and ${per(inLine)} of their time in line; but ${known}.`;
  return `Room for more, if there is work that divides: ${few}; ${known}, and ${per(inLine)} of their time in line.`;
}

/** A file's lines, the last first. */
export function* linesBack(file: string, part = 1 << 24): Generator<string> {
  const fd = openSync(file, "r");
  try {
    let at = fstatSync(fd).size, rest: Buffer[] = []; // the beginning of a line whose end was read before, in order
    while (at > 0) {
      const n = Math.min(part, at), b = Buffer.alloc(n);
      at -= n;
      readSync(fd, b, 0, n, at);
      let end = n;
      for (let i = b.lastIndexOf(10); i >= 0; i = i ? b.lastIndexOf(10, i - 1) : -1) {
        const line = Buffer.concat([b.subarray(i + 1, end), ...rest]);
        if (line.length) yield line.toString();
        rest = []; end = i;
      }
      if (end) rest.unshift(b.subarray(0, end));
    }
    if (rest.length) yield Buffer.concat(rest).toString();
  } finally { closeSync(fd); }
}

/** A transcript's lines since a time, in order. */
function since(file: string, from: number): Entry[] {
  const out: Entry[] = [];
  let older = 0;
  for (const line of linesBack(file)) {
    if (/^\{"type":"(api-request|data-flow)/.test(line)) continue; // most of its bulk
    let e: Entry;
    try { e = JSON.parse(line) as Entry; } catch { continue; }
    const t = Date.parse(e.timestamp ?? "");
    if (!t) continue;
    if (t >= from) out.push(e);
    else if (++older > 5) break;
  }
  return out.reverse();
}

interface Kept { size: number; from: number; seen: number; parcels: Parcels }
/** Each transcript's parcels since a time, from what is kept of it and what it has gained. */
export function timeOf(files: string[], keptIn: string, from: number, line: InLine[]): Parcels[] {
  let kept: Record<string, Kept> = {};
  try { kept = JSON.parse(readFileSync(keptIn, "utf8")) as Record<string, Kept>; } catch { /* none, or torn: read all again */ }
  let news = false;
  const out = files.map((file) => {
    const size = statSync(file).size, was = kept[file]?.from! <= from ? kept[file] : undefined;
    if (was?.size === size) return was.parcels;
    // Begin well before what is new, to know what was then going on, and replace only what may have changed.
    const again = was ? Math.floor(was.seen / BUCKET) - 1 : 0;
    const entries = since(file, was ? Math.max(from, again * BUCKET - 60 * MIN) : from);
    const parcels: Parcels = was ? Object.fromEntries(Object.entries(was.parcels).filter(([n]) => Number(n) < again)) : {};
    for (const [n, of] of Object.entries(bucketed(spansOf(entries), line))) if (Number(n) >= again) parcels[Number(n)] = of;
    kept[file] = { size, from: was?.from ?? from, seen: Date.parse(entries[entries.length - 1]?.timestamp ?? "") || from, parcels };
    news = true;
    return parcels;
  });
  if (news) {
    for (const file of Object.keys(kept)) if (!existsSync(file)) delete kept[file];
    writeFileSync(`${keptIn}.${process.pid}`, JSON.stringify(kept));
    renameSync(`${keptIn}.${process.pid}`, keptIn);
  }
  return out;
}

/** The transcripts of every session in a checkout or its worktrees, and of their subagents, written to since a time. */
export function transcripts(checkout: string, from: number): string[] {
  const root = join(process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude"), "projects"), name = checkout.replace(/[^A-Za-z0-9]/g, "-");
  if (!existsSync(root)) return [];
  return readdirSync(root).filter((d) => d === name || d.startsWith(`${name}--`)).flatMap((d) =>
    readdirSync(join(root, d), { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".jsonl")).map((f) => join(root, d, f)))
    .filter((f) => statSync(f).mtimeMs >= from);
}
