/**
 * The faults that stand on main, and what follows from them (docs/review/test-throughput.md, "The whole run in the background").
 *
 *   ./scripts/test.sh faults               those open, the oldest first, whose they are, and who mends
 *
 * Main moves on the quick tests and on those nearest the change, so a fault in a slow test may pass. The whole run finds it
 * (whole.ts, which writes `events.log` in the repository's shared .git, under ayp-whole), and finds the landing that made it.
 * A fault is closed when its file passes on main again. This file decides and reads; it starts nothing.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** A landing as coord wrote it down when it reached main. */
export interface Landing { name: string; summary: string; from: string; to: string; time: number; files: string[] }
export type Event =
  /** `part`: it asked only the tests that the last run does not answer for (whole.ts, `--now`). */
  | { kind: "run"; commit: string; began: number; time: number; ok: boolean; failing: string[]; log: string; part?: true }
  /** Every test was begun: how long it is since one ended is counted from here, if none ever has. */
  | { kind: "began"; commit: string; time: number }
  | { kind: "stopped"; commit: string; time: number }
  | { kind: "fault"; file: string; tests: string[]; commit: string; time: number }
  | { kind: "placed"; file: string; landing: Landing | null; time: number }
  | { kind: "flake"; file: string; commit: string; time: number }
  | { kind: "look"; commit: string; time: number }
  | { kind: "mended"; file: string; commit: string; time: number };
type RunEvent = Extract<Event, { kind: "run" }>;
/** An open fault. `landing`: whose it is; null, no landing's (it fails at the last whole run too); undefined, not yet looked for. */
export interface Fault { file: string; tests: string[]; commit: string; since: number; landing: Landing | null | undefined }

const MIN = 60_000, H = 60 * MIN, DAY = 24 * H;
/** A whole run is due so long after the last (ms), or when so many have landed since: twice a day at the pace of December 2026. */
const EVERY = 12 * H, LANDINGS = 40;
/** So long a whole run gives way to everybody at the gate (ms); then each part of it takes its turn like another job, or it might never end. */
const PATIENCE = 4 * H;
/** So many faults open and half of the workers mend; so many, and all of them. */
const HALF = 3, ALL = 6;

/** The faults open now, the oldest first, and how many were opened and closed in the last day. */
export function faultsOf(events: readonly Event[], now: number): { open: Fault[]; opened: number; closed: number } {
  const open = new Map<string, Fault>();
  let opened = 0, closed = 0;
  for (const e of events) {
    if (e.kind === "fault" && !open.has(e.file)) { open.set(e.file, { file: e.file, tests: e.tests, commit: e.commit, since: e.time, landing: undefined }); if (e.time > now - DAY) opened++; }
    if (e.kind === "placed") { const f = open.get(e.file); if (f) f.landing = e.landing; }
    if (e.kind === "mended" && open.delete(e.file) && e.time > now - DAY) closed++;
  }
  return { open: [...open.values()].sort((a, b) => a.since - b.since), opened, closed };
}

/** The rule: faults before features. A whole run finds its faults all at once, so one fault just found is not yet a tide. */
export function follows(open: number, opened: number, closed: number, workers: number): string {
  if (!open) return "No fault is open on main: go on with the work in hand.";
  if (open >= ALL) return `All ${workers} workers mend faults, but for what the user is waiting for, until fewer than ${ALL} are open.`;
  if (open >= HALF || (open > 1 && opened > closed)) return `${Math.min(Math.ceil(workers / 2), open)} of the ${workers} workers mend faults before anything new, until the number is down.`;
  return "Each goes at once to whoever landed it, before his next piece of work.";
}

const plural = (n: number, what: string) => `${n} ${what}${n === 1 ? "" : "s"}`;
const ago = (ms: number) => (ms < 90 * MIN ? `${Math.round(ms / MIN)} min` : ms < 48 * H ? `${Math.round(ms / H)} h` : `${Math.round(ms / DAY)} days`);
const first = (summary: string) => { const s = summary.split(/(?<=[.:;])\s/)[0]!; return s.length > 140 ? `${s.slice(0, 137)}...` : s; };

/** Seconds for which a run begun at `began` still gives way to everybody. */
export const patience = (began: number, now: number): number => Math.max(0, Math.round((began + PATIENCE - now) / 1000));
/**
 * What to say when no whole run has ended for over a day: main then moves on the quick tests alone, and nobody would know. `landed`:
 * when the first landing that the last run did not have reached main; with none there is nothing to run. Or the last was red and named
 * no test file (the types, a crash), which makes no fault to be mended.
 */
export function late(events: readonly Event[], landed: number | undefined, now: number): string | null {
  const last = runsOf(events).filter((r) => !r.part).at(-1), from = last ? landed && Math.max(last.time, landed) : events[0]?.time;
  if (last && !last.ok && !last.failing.length) return `The last whole run, at ${last.commit.slice(0, 9)}, was red and named no test file: read why in ${last.log}`;
  return !from || now - from <= DAY ? null : `No whole run has ended for ${ago(now - (last?.time ?? from))}, and faults in the slow tests are not being found: ./scripts/test.sh whole --status says where it stands.`;
}

export function faultLines(events: readonly Event[], now: number, workers: number, none: string | null = null): string[] {
  const { open, opened, closed } = faultsOf(events, now);
  return [
    `${open.length ? plural(open.length, "fault") : "No fault"} open on main; ${opened} opened and ${closed} closed in the last day.`,
    ...open.map((f) => `- ${f.file}${f.tests.length ? ` ("${f.tests[0]}"${f.tests.length > 1 ? `, and ${f.tests.length - 1} more` : ""})` : ""}, found ${ago(now - f.since)} ago at ${f.commit.slice(0, 9)}: ${
      f.landing ? `${f.landing.name}'s, by ${f.landing.to.slice(0, 9)}, "${first(f.landing.summary)}"` : f.landing === null ? "no landing's: it fails at the last whole run too" : "its landing is not found yet"}`),
    ...(none ? [none] : []),
    `What follows: ${follows(open.length, opened, closed, workers)}`,
  ];
}

const runsOf = (events: readonly Event[]): RunEvent[] => events.filter((e): e is RunEvent => e.kind === "run");

/** Whether a whole run is due. `landed`: how many landings have reached main since the last. */
export function due(events: readonly Event[], landed: number, now: number): { due: boolean; why: string } {
  const last = runsOf(events).filter((r) => !r.part).at(-1);
  if (!last) return { due: true, why: "there has been no whole run" };
  const since = `the last whole run ended ${ago(now - last.time)} ago, ${last.ok ? "green" : "red"}, and ${plural(landed, "landing")} ${landed === 1 ? "has" : "have"} reached main since it began`;
  return { due: landed > 0 && (landed >= LANDINGS || now - last.time >= EVERY), why: since };
}

/** What `releasable` asks of git and of coord's record. `isIn`: whether the first commit is the second or behind it. `between`: the landings after the first, up to the second. */
export interface Main { isIn: (a: string, b: string) => boolean; between: (a: string, b: string) => Landing[]; untested: (files: readonly string[]) => boolean }

/** Whether `commit` may be released: a whole run was green at it, or its faults are all mended at it; and no more than documents has landed since. */
export function releasable(events: readonly Event[], commit: string, main: Main, now: number): { yes: boolean; why: string } {
  const run = runsOf(events).filter((e) => main.isIn(e.commit, commit)).at(-1), { open } = faultsOf(events, now);
  if (!run) return { yes: false, why: "there has been no whole run at this commit, nor behind it" };
  if (open.length) return { yes: false, why: `${plural(open.length, "fault")} open on main: ${open.map((f) => f.file).join(", ")}. (If they are mended, ./scripts/test.sh faults has them looked at again)` };
  if (!run.ok && !run.failing.length) return { yes: false, why: `the whole run at ${run.commit.slice(0, 9)} was red and named no test file: ${run.log}` };
  // The mends of a red run, and what reached main with them, belong to it.
  const mends = run.ok ? [] : events.filter((e): e is Extract<Event, { kind: "mended" }> => e.kind === "mended" && e.time >= run.time);
  if (mends.some((m) => !main.isIn(m.commit, commit))) return { yes: false, why: "a fault of its was mended only later: release a newer commit" };
  const proved = mends.reduce((at, m) => (main.isIn(at, m.commit) ? m.commit : at), run.commit);
  const since = main.between(proved, commit).filter((l) => !main.untested(l.files));
  const of = run.ok ? `the whole run at ${run.commit.slice(0, 9)} was green` : `the whole run at ${run.commit.slice(0, 9)} was red, and its faults are mended at ${proved.slice(0, 9)}`;
  if (since.length) return { yes: false, why: `${of}, but ${plural(since.length, "landing")} since ${since.length === 1 ? "has" : "have"} had only the tests near ${since.length === 1 ? "it" : "them"}` };
  const along = run.ok ? 0 : main.between(run.commit, proved).filter((l) => !main.untested(l.files)).length;
  return { yes: true, why: `${of}${along ? ` (${plural(along, "landing")} came in with the mends, and had only the tests near them)` : ""}, and nothing but documents has landed since` };
}

/**
 * For each file, the first of the commits at which it fails, given that it fails at the last: its place among them. Place 0 is the
 * last whole run's own commit, so a file placed there is no landing's. Files are asked of together where one commit serves both.
 */
export async function placeFaults(files: readonly string[], commits: readonly string[], failing: (commit: string, files: readonly string[]) => Promise<readonly string[]>): Promise<Map<string, number>> {
  const range = new Map(files.map((f) => [f, { passes: -1, fails: commits.length - 1 }]));
  for (;;) {
    const widest = [...range.values()].reduce((a, b) => (b.fails - b.passes > a.fails - a.passes ? b : a), { passes: 0, fails: 0 });
    if (widest.fails - widest.passes < 2) return new Map([...range].map(([f, r]) => [f, r.fails]));
    const mid = Math.floor((widest.passes + widest.fails) / 2), asked = [...range].filter(([, r]) => r.passes < mid && mid < r.fails);
    const red = new Set(await failing(commits[mid]!, asked.map(([f]) => f)));
    for (const [f, r] of asked) if (red.has(f)) r.fails = mid; else r.passes = mid;
  }
}

/** The test files that failed, and the tests in each, from what test.sh printed. */
export function failuresIn(text: string): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const m of text.matchAll(/^ *FAIL +(\S+\.test\.ts)(?: > (.*))?$/gm)) {
    const tests = out.get(m[1]!) ?? [];
    if (m[2]) tests.push(m[2].trim());
    out.set(m[1]!, tests);
  }
  return out;
}

/** What it takes to begin a test file, beside what its tests take (s). */
const TO_BEGIN = 1;
/** The files in parts of so many seconds of work, the quickest first, and never fewer than two, for the two workers that a part has. */
export function parts(files: readonly string[], seconds: (file: string) => number, each: number): string[][] {
  const out: string[][] = [];
  let work = 0;
  for (const f of [...files].sort((a, b) => seconds(a) - seconds(b) || a.localeCompare(b))) {
    const its = seconds(f) + TO_BEGIN;
    if (!out.length || (work + its > each && out.at(-1)!.length > 1)) { out.push([]); work = 0; }
    out.at(-1)!.push(f); work += its;
  }
  return out;
}

// What is written down, and where. WHOLE_DIR and LANDED_LOG name stand-ins, for the tests.
export const gitDir = (): string => execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" }).trim();
export const wholeDir = (): string => process.env.WHOLE_DIR ?? join(gitDir(), "ayp-whole");
const lines = (file: string): unknown[] => (existsSync(file) ? readFileSync(file, "utf8").split("\n").flatMap((l) => { try { return [JSON.parse(l) as unknown]; } catch { return []; } }) : []);
export const readEvents = (): Event[] => lines(join(wholeDir(), "events.log")) as Event[];
/** The test files that fail on main already: no landing is held back for them. */
export const knownFaults = (): Set<string> => new Set(faultsOf(readEvents(), Date.now()).open.map((f) => f.file));
export const isIn = (a: string, b: string): boolean => spawnSync("git", ["merge-base", "--is-ancestor", a, b]).status === 0;
/** The landings that reached main after one commit, up to another, in order; with no first commit, those of the last two days. */
export function landingsBetween(a: string | null, b: string): Landing[] {
  const range = a ? [`${a}..${b}`] : ["--since=2.days", b], order = spawnSync("git", ["rev-list", "--reverse", ...range], { encoding: "utf8", maxBuffer: 1 << 26 }).stdout.split("\n").filter(Boolean);
  const at = new Map(order.map((c, i) => [c, i]));
  return (lines(process.env.LANDED_LOG ?? join(gitDir(), "coord", "landed.log")) as Landing[]).filter((l) => at.has(l.to)).sort((x, y) => at.get(x.to)! - at.get(y.to)!);
}
const settings = (): { workers?: number; untested?: string[] } => JSON.parse(readFileSync(".coord.json", "utf8")) as { workers?: number; untested?: string[] };
/** coord's `untested` paths: a folder ("docs/design/**") or a file. */
export const untested = (files: readonly string[]) => { const of = settings().untested ?? []; return files.every((f) => of.some((p) => (p.endsWith("/**") ? f.startsWith(p.slice(0, -2)) : f === p))); };

if (import.meta.url === `file://${process.argv[1]}`) {
  const events = readEvents(), now = Date.now(), last = runsOf(events).filter((r) => !r.part).at(-1);
  const none = late(events, last && landingsBetween(last.commit, "main")[0]?.time, now), said = faultLines(events, now, settings().workers ?? 5, none);
  // For the guard: the count and what follows, and nothing at all while none is open and whole runs end.
  if (!process.argv.includes("--brief")) console.log(said.join("\n"));
  else {
    if (none) console.log(none);
    if (faultsOf(events, now).open.length) console.log(`Faults (./scripts/test.sh faults): ${said[0]} ${said.at(-1)!.replace("What follows: ", "")}`);
  }
}
