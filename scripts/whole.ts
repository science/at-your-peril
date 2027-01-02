/**
 * The whole run: every test, in the background and out of everybody's way (docs/review/test-throughput.md, "The whole run in the
 * background"). Main moves on the quick tests and those nearest the change (quick.ts); this finds what they let through.
 *
 *   ./scripts/test.sh whole             start it now, in the background, whether due or not
 *   ./scripts/test.sh whole --now       for a release, with somebody waiting: ahead of the other lines, on the workers a suite has, and
 *                                       only what is not known yet. It takes the place of a run going on
 *   ./scripts/test.sh whole --due       say whether one is due, and start nothing (exit 0 if it is)
 *   ./scripts/test.sh whole --status    what runs, and how the last came out
 *   ./scripts/test.sh whole --wait      return when what runs in the background is done, and say how it came out
 *   ./scripts/test.sh whole --stop      stop it
 *
 * Nobody need remember it: the guard of every landing calls `--if-due`. That starts a job of its own session, which outlives the
 * landing; a lock in the shared .git, held as long as any process of it lives, lets there be one. The job works at main's commit in
 * a worktree of its own (.claude/worktrees/.tests-whole), at low priority, and asks the gate for five minutes' work at a time, in the
 * line behind all others (gate.sh, --last-for): between two parts whoever waits goes first, and two cores are left free. After four
 * hours each part takes its turn in the ordinary line, so that the run ends. In turn it:
 *
 * 1. looks again at the open faults, if main has moved: those whose files pass are closed;
 * 2. finds the landing of each fault that has none yet, by its file alone, halving the commits since a whole run in which it passed;
 * 3. runs every test, if that is due or was asked for. What fails is run again: a flake is noted and is no fault. Then 1 and 2 again.
 *
 * What is known: a test that passed in the last whole run, and that nothing landed since can have broken (affected.ts), passes still;
 * and one that has passed at this very commit, in a run that was stopped. The run now and then asks every test all the same.
 *
 * `--release [commit]` says whether a commit may be given out (faults.ts, `releasable`), how long what is missing would take, and
 * what it does not vouch for.
 *
 * `--on-main <files>` is for the staged run: which of these fail on main too (and so are main's fault and no landing's). They are
 * written down as faults. It uses another tree (.tests-main), and runs as part of the job that asks.
 */
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { appendFileSync, closeSync, existsSync, mkdirSync, openSync, readFileSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { affected, readTree } from "./affected.ts";
import { due, failuresIn, faultsOf, gitDir, isIn, landingsBetween, parts, patience, placeFaults, readEvents, releasable, untested, wholeDir, type Event, type Landing } from "./faults.ts";
import { keptTimes, UNKNOWN } from "./near.ts";

/** One part of the whole run (s of work): three or four minutes on two workers, which is the longest that anyone waits for it. A start costs 15 s. For a release twice as much: it goes first in any case. */
const PART = 300, PART_NOW = 600;
/** Workers for a run that somebody waits for: as many as the suite on staging has (gate_needs in test.sh). */
const MOST = Math.max(1, Math.floor(availableParallelism() * 0.6)), LEAST = Math.min(4, MOST);

interface Note { how: string; pid: number; group: number; began: number; commit: string; part?: number; of?: number; passed?: string[] }

const top = dirname(gitDir()), dir = wholeDir(), lock = join(dir, "lock"), note = join(dir, "running.json");
const git = (...args: string[]): string => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 26 }).trim();
const write = (e: Event): void => appendFileSync(join(dir, "events.log"), `${JSON.stringify(e)}\n`);
const openNow = () => faultsOf(readEvents(), Date.now()).open;
const running = (): boolean => existsSync(lock) && spawnSync("flock", ["-n", lock, "true"]).status !== 0;

/** A tree of ours at a commit, made if need be. What a test left changed in it is thrown away: nobody works there. */
function treeAt(name: string, commit: string): string {
  const tree = join(top, ".claude", "worktrees", name);
  if (existsSync(tree)) git("-C", tree, "checkout", "--quiet", "--force", "--detach", commit); else git("-C", top, "worktree", "add", "--quiet", "--detach", tree, commit);
  if (!existsSync(join(tree, "node_modules")) && existsSync(join(top, "node_modules"))) symlinkSync(join(top, "node_modules"), join(tree, "node_modules"));
  return tree;
}

const dueNow = () => {
  const events = readEvents(), last = events.filter((e) => e.kind === "run" && !e.part).at(-1) as { commit: string } | undefined;
  return due(events, last ? landingsBetween(last.commit, git("rev-parse", "main")).length : 0, Date.now());
};
const readNote = (): Note | null => (existsSync(note) ? JSON.parse(readFileSync(note, "utf8")) as Note : null);

/** The test files of a tree at `commit` that are not known to pass there. */
function notKnown(tree: string, commit: string, passed: readonly string[]): string[] {
  const all = git("-C", tree, "ls-files", "test").split("\n").filter((f) => f.endsWith(".test.ts")), done = new Set(passed);
  // A run that was red and named its files says as much of all the others as a green one.
  const last = readEvents().filter((e) => e.kind === "run" && (e.ok || e.failing.length > 0) && isIn(e.commit, commit)).at(-1) as Extract<Event, { kind: "run" }> | undefined;
  const changed = last ? git("diff", "--name-only", "--no-renames", last.commit, commit).split("\n").filter(Boolean) : [];
  const broken = !last ? null : !changed.length ? [] : affected(readTree(tree), changed, (p) => existsSync(join(tree, p)) && statSync(join(tree, p)).isFile());
  const may = broken === null ? null : Array.isArray(broken) ? new Set(last!.failing) : broken.all ? null : new Set([...broken.tests, ...last!.failing]);
  return all.filter((f) => !done.has(f) && (!may || may.has(f)));
}
/** What a run now would have to do, and about how long that is on a machine with room for it. Read from the main checkout, which stands at main: nothing is run there. */
function missing(commit: string): { files: string[]; say: string } {
  const n = readNote(), times = keptTimes(top), files = notKnown(top, commit, n?.commit === commit ? n.passed ?? [] : []), work = files.reduce((s, f) => s + (times.get(f) ?? UNKNOWN), 0);
  const longest = Math.max(0, ...files.map((f) => times.get(f) ?? UNKNOWN));
  return { files, say: `${files.length} test file${files.length === 1 ? "" : "s"}, about ${Math.ceil((Math.max(work / MOST, longest) + 30 + 15 * Math.ceil(work / PART_NOW)) / 60)} min on ${MOST} workers` };
}
/** Whether there is anything for the job to do but a whole run: a fault with no landing yet, or one not looked at since main moved. */
const unsettled = (): boolean => {
  const open = openNow(), main = git("rev-parse", "main");
  return open.some((f) => f.landing === undefined) || toLookAt(main).length > 0;
};
const toLookAt = (main: string): string[] => (readEvents().some((e) => e.kind === "look" && e.commit === main) ? [] : openNow().filter((f) => f.commit !== main).map((f) => f.file));

/** Start the job in a session of its own. It keeps nothing open of whoever starts it: coord's place in its line, and the gate's slots, are locks on open files. */
function start(how: "--job" | "--job-asked" | "--job-now"): string {
  if (process.env.AYP_WHOLE === "off") return "The whole run is switched off here (AYP_WHOLE=off).";
  const now = how === "--job-now";
  if (now && running() && readNote()?.how === how) return "A run for a release is going on already. ./scripts/test.sh whole --wait returns when it is done.";
  if (now && running()) { const said = stop(); if (!said.includes("stopped (")) return said; spawnSync("flock", ["-w", "60", lock, "true"]); }
  if (running()) return "The background run is going on already.";
  if (spawnSync("git", ["cat-file", "-e", "main:scripts/whole.ts"]).status !== 0) return "Main has no scripts/whole.ts yet: nothing is started.";
  mkdirSync(join(dir, "logs"), { recursive: true });
  const what = now ? missing(git("rev-parse", "main")).say : "";
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(AYP_|COORD_|PART_OF_FILES$|VITEST)/.test(k)));
  const tree = join(top, ".claude", "worktrees", ".tests-whole"), fd = openSync(join(dir, "logs", "job.log"), "a");
  const script = `cd "$1"; for f in /proc/$$/fd/*; do f="\${f##*/}"; [ "$f" -le 2 ] || exec {f}>&-; done
    exec flock -n "$2" nice -n "$5" bash -c '{ [ ! -e "$0" ] && git worktree add --quiet --detach "$0" main || git -C "$0" checkout --quiet --force --detach main; } && cd "$0" && exec node scripts/whole.ts "$1"' "$3" "$4"`;
  spawn("bash", ["-c", script, "whole-run", top, lock, tree, how, now ? "0" : "10"], { detached: true, stdio: ["ignore", fd, fd], env, cwd: top }).unref();
  closeSync(fd);
  if (now) return `Started, ahead of the other lines: ${what}. ./scripts/test.sh whole --wait returns when it is done; then ./scripts/test.sh release.`;
  return `Started in the background: ${how === "--job-asked" ? "every test" : "what is due"}, at main. ./scripts/test.sh whole --status says how it goes, and ./scripts/test.sh faults what it found.`;
}

/** Somebody waits for what is being run: it goes first at the gate, and not last. `begun`: when this job began, for it does not give way for ever. */
let urgent = false;
const begun = Date.now();
/** Run a kind of test.sh in a tree, at the gate, behind all others. What it prints goes to the log. */
function ask(tree: string, label: string, needs: string[], args: string[], log: string): Promise<{ status: number; text: string }> {
  return new Promise((done) => {
    const child = spawn("scripts/gate.sh", [...(urgent ? ["--first"] : ["--last-for", String(patience(begun, Date.now()))]), ...needs, "--label", label, "--", "scripts/test.sh", "--gated", ...args], { cwd: tree, stdio: ["ignore", "pipe", "pipe"] });
    let text = "";
    const take = (b: Buffer): void => { text += b.toString(); appendFileSync(log, b); };
    child.stdout.on("data", take); child.stderr.on("data", take);
    child.on("close", (status) => done({ status: status ?? 1, text }));
  });
}
const WORKERS = ["--mb", "384", "--cores", "1", "--mb-each", "350", "--workers"]; // as gate_needs in test.sh has them
/** Which of the files fail at a commit, and the tests in each. All of them, if the run failed and named none. */
async function failing(commit: string, files: readonly string[], why: string): Promise<Map<string, string[]>> {
  const r = await ask(treeAt(".tests-whole", commit), why, [...WORKERS, `1-${Math.min(urgent ? MOST : 2, files.length)}`], ["files", ...files], join(dir, "logs", "faults.log"));
  const red = failuresIn(r.text);
  return r.status === 0 ? new Map() : red.size ? red : new Map(files.map((f) => [f, []]));
}

async function look(): Promise<void> {
  const main = git("rev-parse", "main"), files = toLookAt(main);
  if (!files.length) return;
  const red = await failing(main, files, "the open faults");
  write({ kind: "look", commit: main, time: Date.now() });
  for (const file of files) if (!red.has(file)) write({ kind: "mended", file, commit: main, time: Date.now() });
}

async function place(): Promise<void> {
  const groups = new Map<string, { from: string | null; to: string; files: string[] }>();
  for (const f of openNow()) {
    if (f.landing !== undefined) continue;
    // The last whole run in which it passed, behind the commit it was found at.
    const from = readEvents().filter((e) => e.kind === "run" && !e.failing.includes(f.file) && (e.ok || e.failing.length > 0) && e.commit !== f.commit && isIn(e.commit, f.commit)).at(-1) as { commit: string } | undefined;
    const key = `${from?.commit}..${f.commit}`, g = groups.get(key) ?? { from: from?.commit ?? null, to: f.commit, files: [] };
    g.files.push(f.file); groups.set(key, g);
  }
  for (const { from, to, files } of groups.values()) {
    const landings = landingsBetween(from, to), at: { commit: string; landing: Landing | null }[] = landings.map((l) => ({ commit: l.to, landing: l }));
    const base = from ?? landings[0]?.from;
    if (base) at.unshift({ commit: base, landing: null });
    if (at.at(-1)?.commit !== to) at.push({ commit: to, landing: null });
    const found = await placeFaults(files, at.map((p) => p.commit), async (commit, of) => [...(await failing(commit, of, "whose landing a fault is")).keys()]);
    for (const [file, i] of found) write({ kind: "placed", file, landing: at[i]!.landing, time: Date.now() });
  }
}

/** Every test, or for a release what is not known. `passed`: what passed at this commit before a run was stopped. */
async function everyTest(passed: string[]): Promise<void> {
  const commit = git("rev-parse", "main"), began = Date.now(), log = join(dir, "logs", `${new Date(began).toISOString().slice(0, 16).replace(":", "")}-${commit.slice(0, 9)}.log`);
  const tree = treeAt(".tests-whole", commit), times = keptTimes(tree), files = urgent ? notKnown(tree, commit, passed) : git("-C", tree, "ls-files", "test").split("\n").filter((f) => f.endsWith(".test.ts") && !passed.includes(f));
  const red = new Map<string, string[]>(), seconds = (f: string) => times.get(f) ?? UNKNOWN;
  const say = (part: number, of: number) => writeFileSync(note, JSON.stringify({ ...readNote()!, commit, part, of, passed }));
  const all = parts(files, seconds, urgent ? PART_NOW : PART);
  say(0, all.length);
  if (!urgent) write({ kind: "began", commit, time: began });
  let bad = (await ask(tree, "the whole run", ["--mb", "768", "--cores", "1"], ["typecheck"], log)).status !== 0;
  for (const [i, part] of all.entries()) {
    say(i + 1, all.length);
    const r = await ask(tree, `the whole run ${i + 1}`, [...WORKERS, urgent ? `${LEAST}-${MOST}` : "2-4"], ["part", ...part], log), its = failuresIn(r.text);
    for (const [f, tests] of its) red.set(f, tests);
    if (r.status !== 0 && !its.size) bad = true; else passed.push(...part.filter((f) => !its.has(f)));
  }
  passed.length = 0; say(all.length, all.length); // it is done: asked again at this commit, it would run every test
  const again = red.size ? await failing(commit, [...red.keys()], "what failed in the whole run") : red;
  for (const file of red.keys()) if (!again.has(file)) write({ kind: "flake", file, commit, time: Date.now() });
  // What was open and has passed is mended; a fault already open stays as it was.
  for (const f of openNow()) if (!again.has(f.file)) write({ kind: "mended", file: f.file, commit, time: Date.now() });
  const time = Date.now();
  write({ kind: "run", commit, began, time, ok: !bad && !again.size, failing: [...again.keys()], log, ...(urgent ? { part: true as const } : {}) });
  for (const [file, tests] of again) if (!openNow().some((f) => f.file === file)) write({ kind: "fault", file, tests: tests.length ? tests : red.get(file)!, commit, time });
}

async function job(how: string): Promise<void> {
  // The process group, by which it is stopped: the sixth word of /proc/self/stat, counted from the end of the name.
  const group = Number(readFileSync("/proc/self/stat", "utf8").replace(/^.*\) /, "").split(" ")[2]);
  const began = Date.now(), commit = git("rev-parse", "main"), was = readNote(), passed = was?.commit === commit ? was.passed ?? [] : [];
  writeFileSync(note, JSON.stringify({ how, pid: process.pid, group, began, commit, passed }));
  process.on("SIGTERM", () => { write({ kind: "stopped", commit, time: Date.now() }); process.exit(143); });
  if (how === "--job-now") { urgent = true; await look(); await everyTest(passed); urgent = false; } else { await look(); await place(); }
  if (how === "--job-asked" || (how === "--job" && dueNow().due)) await everyTest(passed);
  await look(); await place();
}

function status(): string {
  const out: string[] = [], events = readEvents(), at = (t: number) => new Date(t).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  if (running() && existsSync(note)) {
    const n = readNote()!;
    out.push(`In the background since ${at(n.began)}, at main's ${n.commit.slice(0, 9)}: ${n.part ? `every test, part ${n.part} of ${n.of}` : n.of ? "the types, and then every test" : "the open faults"} (pid ${n.pid}).`);
  } else out.push("Nothing runs in the background.");
  const last = events.filter((e) => e.kind === "run").at(-1);
  if (last) out.push(`The last whole run: ${last.ok ? "green" : "red"}, at ${last.commit.slice(0, 9)}, ended ${at(last.time)} after ${Math.round((last.time - last.began) / 60_000)} min${last.failing.length ? `; failing: ${last.failing.join(", ")}` : ""}. All it printed: ${last.log}`);
  return out.join("\n");
}

function stop(): string {
  if (!running() || !existsSync(note)) return "Nothing runs in the background.";
  const { pid, group } = readNote()!;
  const is = existsSync(`/proc/${pid}/cmdline`) && readFileSync(`/proc/${pid}/cmdline`, "utf8").includes("whole.ts\0--job");
  if (!is) return `Something holds ${lock}, and it is not the process written down (${pid}): nothing is stopped.`;
  process.kill(-group, "SIGTERM");
  return `The background run is stopped (pid ${pid}).`;
}

/** Whether a commit may be given out, and if not for want of a run, what that run would take. */
function release(named: string): { yes: boolean; text: string } {
  const r = spawnSync("git", ["rev-parse", "--verify", "--quiet", `${named}^{commit}`], { encoding: "utf8" }), commit = r.stdout.trim();
  if (!commit) return { yes: false, text: `No such commit: ${named}` };
  const { yes, why } = releasable(readEvents(), commit, { isIn, between: landingsBetween, untested }, Date.now()), out = [`${yes ? "Yes" : "No"}: ${commit.slice(0, 9)} ${yes ? "may" : "may not"} be released. ${why[0]!.toUpperCase()}${why.slice(1)}.`];
  if (!yes && commit === git("rev-parse", "main")) out.push(`What is missing, at once and ahead of all else: ./scripts/test.sh whole --now (${missing(commit).say}).`);
  out.push("It does not vouch for the browser tests, which are in no whole run. For the user's copy: ./scripts/test.sh deck mission2 e2e-rock e2e-pilots e2e-channel-night e2e-kergoat e2e-level-three e2e-picket e2e-news. For the public site: ./scripts/test.sh site, and ./scripts/test.sh deck e2e-lessons.");
  return { yes, text: out.join("\n") };
}

/** Of test files that failed on staging, those that fail on main too. */
function onMain(files: string[]): string[] {
  if (process.env.AYP_WHOLE === "off") return [];
  const main = git("merge-base", "main", "HEAD"), tree = treeAt(".tests-main", main);
  const r = spawnSync("scripts/test.sh", ["--gated", "files", ...files], { cwd: tree, encoding: "utf8", maxBuffer: 1 << 28 }), red = failuresIn(r.stdout);
  mkdirSync(dir, { recursive: true });
  for (const [file, tests] of red) if (!openNow().some((f) => f.file === file)) write({ kind: "fault", file, tests, commit: main, time: Date.now() });
  return [...red.keys()];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [what, ...files] = process.argv.slice(2);
  if (what === undefined) console.log(start("--job-asked"));
  else if (what === "--now") console.log(start("--job-now"));
  else if (what === "--release") { const r = release(files[0] ?? "main"); console.log(r.text); process.exitCode = r.yes ? 0 : 1; }
  else if (what === "--if-due") { if ((dueNow().due || unsettled()) && !running()) console.log(start("--job")); }
  else if (what === "--due") { const d = dueNow(); console.log(`${d.due ? "Due" : "Not due"}: ${d.why}.`); process.exitCode = d.due ? 0 : 1; }
  else if (what === "--status") console.log(status());
  else if (what === "--wait") { if (existsSync(lock)) spawnSync("flock", [lock, "true"]); console.log(status()); }
  else if (what === "--stop") console.log(stop());
  else if (what === "--on-main") console.log(onMain(files).join("\n"));
  else if (["--job", "--job-asked", "--job-now"].includes(what)) await job(what);
  else { console.error("usage: ./scripts/test.sh whole [--now | --due | --status | --wait | --stop]"); process.exitCode = 2; }
}
