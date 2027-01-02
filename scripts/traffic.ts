/**
 * Where the time goes (docs/review/test-throughput.md, "Traffic"): is the work getting quicker, and where is it held up?
 *
 *   ./scripts/test.sh traffic [days] [--before days]    the last day, or so many, against the week before that, or so many
 *   ./scripts/test.sh traffic --jams                    only what is held up or has got worse; nothing, if nothing is
 *
 * It reads what is written as the work goes on:
 * - `ayp-runs.log`, in the repository's shared .git: a line from the gate as each job starts (scripts/gate.sh: how long it
 *   waited, and behind whom) and as a quick one runs over, and a line from test.sh as a run ends (how it came out, how
 *   long it ran, which files failed).
 * - `coord/timings.log` there: from coord, each check before a landing and each suite on staging, and each landing as it
 *   reaches `main` or is ejected.
 * - the transcripts Claude Code keeps of each session and subagent, for what the agents were doing (scripts/agents.ts).
 * The logs are not trimmed: about 100 KB a day at the busiest.
 *
 * The guard of a landing asks for the jams, and prints them at most once in twelve hours.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { faultsOf, readEvents, type Event } from "./faults.ts";
import { busy, enough, shares, timeOf, transcripts, type Doing, type InLine, type Note, type Shares } from "./agents.ts";

/** A job at the gate, times in ms. `ran`, `mode` and `status` are null while it runs, if it was stopped, and for a job that is not test.sh's. */
export interface Run { id: string; at: number; tree: string; label: string; mode: string | null; waited: number; ran: number | null; lane: string; behind: string[]; status: number | null; failed: string[]; over: string }
/** A line of coord's: a check that ended, or a landing that left staging. */
export interface Timing { kind: string; time: number; name?: string; what?: string; ok?: boolean; waitedMs?: number | null; ranMs?: number; id?: number; result?: string; reason?: string; stagedAt?: number }
export interface Period { runs: Run[]; timings: Timing[] }

const MIN = 60_000, DAY = 86_400_000;
const at = (sorted: number[], q: number) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))]!;
export interface Spread { n: number; median: number; p90: number }
export function spread(of: number[]): Spread {
  const s = [...of].sort((a, b) => a - b);
  if (!s.length) return { n: 0, median: 0, p90: 0 };
  return { n: s.length, median: s.length % 2 ? at(s, 0.5) : (s[s.length / 2 - 1]! + s[s.length / 2]!) / 2, p90: at(s, 0.9) };
}
const sum = (of: number[]) => of.reduce((a, b) => a + b, 0);
const list = (text: string, by: RegExp) => text.split(by).filter(Boolean);

export function readRuns(text: string): Run[] {
  const runs = new Map<string, Run>();
  for (const line of text.split("\n")) {
    const [kind, time, id, tree, name, ...f] = line.split("\t");
    if (!id || name === undefined) continue;
    if (kind === "start" && f.length >= 5) runs.set(id, { id, at: Number(time), tree: tree!, label: name, mode: null, waited: Number(f[0]), ran: null, lane: f[3]!, behind: list(f[4]!, /, /), status: null, failed: [], over: "" });
    const r = runs.get(id);
    if (!r) continue;
    if (kind === "over") r.over = f[0] ?? "";
    // "stopped": ended before it was done. If the gate begins it again, that run's end follows.
    if (kind === "end" && f.length >= 3 && f[0] !== "stopped") { r.mode = name; r.status = Number(f[0]); r.ran = Number(f[1]); r.failed = list(f[2]!, / /); }
  }
  return [...runs.values()];
}
export function readTimings(text: string): Timing[] {
  return text.split("\n").flatMap((l) => { try { return [JSON.parse(l) as Timing]; } catch { return []; } });
}

/** The processors' time, as noted when a job starts (the eleventh field) and when a run ends (the ninth). */
export function readNotes(text: string): Note[] {
  return text.split("\n").flatMap((line) => {
    const f = line.split("\t"), m = (f[0] === "start" ? f[10] : f[0] === "end" ? f[8] : undefined)?.match(/^(\d+)\/(\d+)$/);
    return m ? [{ at: Number(f[1]), busy: Number(m[1]), all: Number(m[2]) }] : [];
  }).sort((a, b) => a.at - b.at);
}

/** What kind of job a label or a mode names: `golden 4` is golden, `check tack.test.ts` a check. */
const kindOf = (name: string) => (name === "all" ? "the full suite" : name === "staged" ? "the staged run" : name === "part" ? "the whole run" : name.match(/^(check|golden|tests|files|slow|heap|bench|profile|sail tables|loop)\b/)?.[1] ?? name.replace(/ \d+$/, ""));

/** Ejected for a fault of its own, and not for coming after another or no longer applying. */
const own = (t: Timing) => t.result === "ejected" && t.reason !== "follows" && t.reason !== "conflict";

export function landings(timings: Timing[]): { reached: number; ejected: number; again: number; toMain: Spread } {
  const left = timings.filter((t) => t.kind === "landing").sort((a, b) => a.time - b.time), out = new Set<string>();
  let again = 0;
  for (const t of left) {
    if (t.result === "reached") out.delete(t.name!);
    else if (own(t)) { if (out.has(t.name!)) again++; out.add(t.name!); }
  }
  const reached = left.filter((t) => t.result === "reached");
  return { reached: reached.length, ejected: left.filter(own).length, again, toMain: spread(reached.filter((t) => t.stagedAt).map((t) => t.time - t.stagedAt!)) };
}

export interface Waiting { kind: string; runs: number; waited: number; ran: number; wait: Spread; behind: [string, number][] }
/** Each kind of job, by all the time it spent waiting: at the gate, and for its place in coord's queues. */
export function waits(runs: Run[], timings: Timing[]): Waiting[] {
  const kinds = new Map<string, { waited: number[]; ran: number; behind: Map<string, number> }>();
  const of = (k: string) => { let x = kinds.get(k); if (!x) kinds.set(k, x = { waited: [], ran: 0, behind: new Map() }); return x; };
  for (const r of runs) {
    const x = of(kindOf(r.mode ?? r.label));
    x.waited.push(r.waited); x.ran += r.ran ?? 0;
    for (const b of new Set(r.behind.map(kindOf))) x.behind.set(b, (x.behind.get(b) ?? 0) + r.waited);
  }
  for (const t of timings) if (t.kind === "check" && typeof t.waitedMs === "number") { const x = of(t.what === "smoke" ? "landing check" : `staging ${t.what}`); x.waited.push(t.waitedMs); x.ran += t.ranMs ?? 0; }
  return [...kinds].map(([kind, x]) => ({ kind, runs: x.waited.length, waited: sum(x.waited), ran: x.ran, wait: spread(x.waited), behind: [...x.behind].filter(([, w]) => w > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])) }))
    .sort((a, b) => b.waited - a.waited || b.ran - a.ran);
}

export interface Faults { mode: string; runs: number; red: number; ran: number; files: [string, number][] }
/** Which kinds of run find something wrong. Not the loop, whose red step is meant. */
export function faults(runs: Run[]): Faults[] {
  const modes = new Map<string, Run[]>();
  for (const r of runs) if (r.mode && r.mode !== "loop") modes.set(r.mode, [...(modes.get(r.mode) ?? []), r]);
  return [...modes].map(([mode, of]) => {
    const files = new Map<string, number>();
    for (const r of of) for (const f of r.failed) files.set(f, (files.get(f) ?? 0) + 1);
    return { mode, runs: of.length, red: of.filter((r) => r.status).length, ran: sum(of.map((r) => r.ran ?? 0)), files: [...files].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])) };
  }).filter((f) => f.red).sort((a, b) => b.runs - a.runs || a.mode.localeCompare(b.mode));
}

const say = (ms: number) => (ms < 90_000 ? `${Math.round(ms / 1000)} s` : ms < 10 * MIN ? `${+(ms / MIN).toFixed(1)} min` : ms < 180 * MIN ? `${Math.round(ms / MIN)} min` : `${+(ms / 60 / MIN).toFixed(1)} h`);
const checksOf = (p: Period, what: string) => spread(p.timings.filter((t) => t.kind === "check" && t.what === what).map((t) => (t.waitedMs ?? 0) + (t.ranMs ?? 0)));

const DOING: Record<Exclude<Doing, "idle">, string> = {
  write: "thinking and writing", edit: "reading, editing and git", test: "testing", run: "playing, measuring and building", line: "in line for the machine",
  land: "waiting for a landing to reach main", wait: "waiting, for what is not known",
};
const part = (s: Shares, ...of: Doing[]) => (s.work ? sum(of.map((d) => s.by[d] ?? 0)) / s.work : 0);
const per = (x: number) => `${Math.round(100 * x)}%`;
/** How the agents' time divides, the most first; then testing against writing and landings, and whether there are enough of them. */
export function agentLines(now: Shares, before: Shares, allowed: number, load: number | null, reached: number): string[] {
  if (!now.work) return ["- No agent's transcript was written."];
  const kinds = (Object.keys(DOING) as (keyof typeof DOING)[]).filter((d) => now.by[d]).sort((a, b) => now.by[b]! - now.by[a]!);
  const testing = (now.by.test ?? 0) + (now.by.line ?? 0), writing = now.by.write ?? 0;
  return [
    ...kinds.map((d) => `- ${DOING[d]}: ${say(now.by[d]!)}, ${per(part(now, d))}   (before: ${before.work ? per(part(before, d)) : "none"})`),
    ...(writing ? [`- ${say((60 * MIN * testing) / writing)} of testing to each hour of thinking and writing${before.by.write ? ` (before: ${say((60 * MIN * ((before.by.test ?? 0) + (before.by.line ?? 0))) / before.by.write)})` : ""}, its waiting in line with it${reached ? `; ${say(testing / reached)} of agents' testing to each landing` : ""}`] : []),
    `- ${enough(now, allowed, load)}`,
  ];
}
/** Faults on main: open, opened and closed in the last day against a day's share of the time before, and how the whole runs came out. */
export function faultTrend(events: readonly Event[], now: number, beforeDays: number): string[] {
  const { open, opened, closed } = faultsOf(events, now), old = (kind: Event["kind"]) => +(events.filter((e) => e.kind === kind && e.time <= now - DAY && e.time > now - (beforeDays + 1) * DAY).length / beforeDays).toFixed(1);
  const runs = events.filter((e): e is Extract<Event, { kind: "run" }> => e.kind === "run" && e.time > now - DAY);
  return [
    `- open: ${open.length}; opened in the last day: ${opened}, closed: ${closed}   (before: ${old("fault")} and ${old("mended")} a day)`,
    `- whole runs in the last day: ${runs.length}, ${runs.filter((r) => r.ok).length} of them green${runs.length ? `, ${say(spread(runs.map((r) => r.time - r.began)).median)} at the median` : ""}`,
  ];
}
/** Agents held up: a line for each cause. */
export function agentJams(s: Shares): string[] {
  if (s.work < 2 * 60 * MIN) return [];
  const out: string[] = [], line = (least: number, what: string, ...of: Doing[]) => { const p = part(s, ...of); if (p >= least) out.push(`the agents spent ${per(p)} of their time ${what}: ${say(sum(of.map((d) => s.by[d] ?? 0)))}`); };
  line(0.15, "waiting for a landing to reach main", "land");
  line(0.15, "in line for the machine", "line");
  line(0.5, "testing", "test");
  return out;
}

/** Fewer than this of anything say nothing. */
const ENOUGH = 5;
/** What is held up, or half as slow again as it was: a line for each. */
export function jams(now: Period, before: Period): string[] {
  const out: string[] = [];
  for (const w of waits(now.runs, now.timings)) {
    if (w.runs < ENOUGH || w.waited < 10 * MIN || w.waited <= w.ran) continue;
    out.push(`${w.kind}: ${say(w.waited)} waiting against ${say(w.ran)} running, over ${w.runs} runs${w.behind.length ? `; mostly behind ${w.behind.slice(0, 2).map(([k]) => k).join(" and ")}` : ""}`);
  }
  const slower = (what: string, a: Spread, b: Spread, least: number, always: number) => {
    if (a.n < ENOUGH) return;
    const grown = b.n >= ENOUGH && a.median >= 1.5 * b.median && a.median - b.median >= least;
    if (grown) out.push(`${what}: ${say(a.median)} at the median, and ${say(b.median)} before`);
    else if (a.median >= always) out.push(`${what}: ${say(a.median)} at the median`);
  };
  const l = landings(now.timings), was = landings(before.timings);
  slower("a landing, from staged to main", l.toMain, was.toMain, 5 * MIN, 45 * MIN);
  slower("the check before a landing", checksOf(now, "smoke"), checksOf(before, "smoke"), MIN, 5 * MIN);
  slower("the suite on staging", checksOf(now, "suite"), checksOf(before, "suite"), 3 * MIN, 25 * MIN);
  if (l.ejected >= 3 && l.ejected > 0.15 * (l.reached + l.ejected)) out.push(`${l.ejected} of ${l.reached + l.ejected} landings were ejected for a fault of their own: the guard may be too light`);
  if (l.again >= 2) out.push(`${l.again} mends were ejected in their turn: faults are breeding faults`);
  const quick = now.runs.filter((r) => r.lane === "quick"), over = quick.filter((r) => r.over).length;
  if (over >= 3 && over > 0.1 * quick.length) out.push(`${over} of ${quick.length} jobs in the quick lane ran over their time`);
  return out;
}

function report(now: Period, before: Period, days: number, beforeDays: number, agents: { lines: string[]; jams: string[]; n: number; work: number }): string {
  const out: string[] = [], line = (s = "") => out.push(s);
  const both = (what: string, f: (p: Period, days: number) => string) => line(`- ${what}: ${f(now, days)}   (before: ${f(before, beforeDays)})`);
  const mid = (s: Spread) => (s.n ? `${say(s.median)} at the median, ${say(s.p90)} one time in ten, of ${s.n}` : "none");
  line(`The last ${days === 1 ? "day" : `${days} days`}, against the ${beforeDays} days before.`);
  line(); line("Is it quicker?");
  both("landings that reached main", (p, d) => { const n = landings(p.timings).reached; return `${n}, ${+(n / d).toFixed(1)} a day`; });
  both("from staged to main", (p) => mid(landings(p.timings).toMain));
  both("the check before a landing, with its waiting", (p) => mid(checksOf(p, "smoke")));
  both("the suite on staging, with its waiting", (p) => mid(checksOf(p, "suite")));
  both("ejected for a fault of their own", (p) => { const l = landings(p.timings); return `${l.ejected} of ${l.reached + l.ejected}, and ${l.again} of those a mend that failed`; });
  for (const mode of ["loop", "check"]) both(`a ${mode}, waiting and running`, (p) => mid(spread(p.runs.filter((r) => r.mode === mode).map((r) => r.waited + r.ran!))));
  line(); line(`What do the agents do with their time? (${agents.n} of them, ${say(agents.work)} of work added up, their idle time left out)`);
  for (const l of agents.lines) line(l);
  line(); line("Where is the waiting? (all of it added up, the most first)");
  const w = waits(now.runs, now.timings).filter((x) => x.waited > 0).slice(0, 8);
  for (const x of w) line(`- ${x.kind}: ${say(x.waited)} waiting, ${say(x.ran)} running, ${x.runs} runs; one in ten waited ${say(x.wait.p90)}${x.behind.length ? `; behind ${x.behind.slice(0, 3).map(([k, ms]) => `${k} (${say(ms)})`).join(", ")}` : ""}`);
  if (!w.length) line("- Nowhere: nothing waited.");
  line(); line("What found the faults? (the loop left out, whose red step is meant)");
  const f = faults(now.runs);
  for (const x of f) line(`- ${x.mode}: red ${x.red} of ${x.runs} times, for ${say(x.ran)} of running${x.files.length ? `: ${x.files.slice(0, 4).map(([n, k]) => (k > 1 ? `${n} (${k})` : n)).join(", ")}${x.files.length > 4 ? `, and ${x.files.length - 4} more` : ""}` : ""}`);
  if (!f.length) line("- No run was red.");
  line(); line("Faults that reached main (./scripts/test.sh faults names them):");
  for (const l of faultTrend(readEvents(), Date.now(), beforeDays)) line(l);
  line(); line("Held up, or got worse:");
  const j = [...agents.jams, ...jams(now, before)];
  for (const x of j) line(`- ${x}`);
  if (!j.length) line("- Nothing.");
  return out.join("\n");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2), i = args.indexOf("--before");
  const beforeDays = i < 0 ? 7 : Number(args[i + 1]), days = Number(args.filter((a, k) => !a.startsWith("--") && !(i >= 0 && k === i + 1))[0] ?? 1);
  if (!(days > 0) || !(beforeDays > 0)) { console.error("usage: ./scripts/test.sh traffic [days] [--before days] [--jams]"); process.exit(2); }
  const common = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" }).trim();
  const read = (f: string) => (existsSync(f) ? readFileSync(f, "utf8") : "");
  const runsLog = read(process.env.RUNS_LOG ?? join(common, "ayp-runs.log")), runs = readRuns(runsLog), timings = readTimings(read(join(common, "coord", "timings.log")));
  const end = Date.now(), from = end - days * DAY;
  const between = (a: number, b: number): Period => ({ runs: runs.filter((r) => r.at >= a && r.at < b), timings: timings.filter((t) => t.time >= a && t.time < b) });
  const now = between(from, end + 1), before = between(from - beforeDays * DAY, from);
  // The gate notes a wait when it is over: the job then starts.
  const line: InLine[] = runs.filter((r) => r.waited > 0).map((r) => ({ tree: r.tree, from: r.at - r.waited, to: r.at }));
  const time = (since: number) => timeOf(transcripts(dirname(common), since), join(common, "ayp-agents.json"), since, line);
  if (!args.includes("--jams")) {
    const all = time(from - beforeDays * DAY), its = shares(all, from, end), was = shares(all, from - beforeDays * DAY, from);
    const settings = JSON.parse(read(".coord.json") || "{}") as { workers?: number };
    const lines = agentLines(its, was, settings.workers ?? 5, busy(readNotes(runsLog).filter((n) => n.at >= from), 2 * 60 * MIN), landings(now.timings).reached);
    console.log(report(now, before, days, beforeDays, { lines, jams: agentJams(its), n: its.agents, work: its.work }));
  }
  else {
    const told = join(common, "ayp-traffic-told");
    const j = args.includes("--seldom") && existsSync(told) && end - statSync(told).mtimeMs < DAY / 2 ? [] : [...agentJams(shares(time(from), from, end)), ...jams(now, before)];
    if (j.length) {
      if (args.includes("--seldom")) writeFileSync(told, "");
      console.log(["Held up in the last day (./scripts/test.sh traffic says more). Tell the user in a line:", ...j.map((x) => `- ${x}`)].join("\n"));
    }
  }
}
