/**
 * The tests nearest to a change (docs/review/test-throughput.md, "near"): what to run before landing, in place of whole
 * folders.
 *
 *   ./scripts/test.sh near           the tests nearest to what differs from main, up to 120 s of work
 *   ./scripts/test.sh near 300       up to 300 s of work
 *   ./scripts/test.sh near --list    say which, and run nothing
 *
 * It takes the files changed against main (committed, not committed and new) and finds the tests that import them,
 * straight or through a file tests share (test/support, a folder's support.ts, scripts/). Nearly every change touches a
 * module that half the tests import (orders/world.ts), so nearness is by rarity: a changed file counts for a test the
 * more, the fewer tests reach it. The tests are taken in order of that nearness for each second they take, while they
 * fit the budget, by the times vitest keeps from the last runs (node_modules/.vite; those of a busy machine are long).
 * A test file changed itself is always run, beside the budget. The smoke set's files are left out, since `smoke` runs them before every
 * landing. What is left out for want of time is printed, the nearest first.
 */
import { execFileSync } from "node:child_process";
import { existsSync, globSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

/** A test file, how near the change it is (more is nearer; Infinity, changed itself), and its time (s). */
export interface Near { file: string; near: number; seconds: number }

/** A changed file reached through a shared test file counts this much of one the test imports itself. */
const THROUGH = 0.7;
/** The work asked for if none is (s), and the time taken for a test never run (s). */
const BUDGET = 120, UNKNOWN = 2;

export const isTest = (path: string): boolean => path.startsWith("test/") && path.endsWith(".test.ts");
const isShared = (path: string): boolean => /^(?:test|scripts)\//.test(path) && !isTest(path);

/** The files of the repository that a TypeScript file imports, by their paths from its root. */
export function importsOf(path: string, text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*["'](\.{1,2}\/[^"']+)["']/g)) out.add(normalize(join(dirname(path), m[1]!)));
  return [...out];
}

/** The tests that reach the changed files, the nearest for each second first. `imports`: each file of the tree and what it imports. */
export function nearTests(changed: readonly string[], imports: ReadonlyMap<string, readonly string[]>, seconds: (file: string) => number): Near[] {
  const importers = new Map<string, string[]>();
  for (const [file, of] of imports) for (const to of of) { const l = importers.get(to); if (l) l.push(file); else importers.set(to, [file]); }
  const near = new Map<string, number>();
  for (const c of changed) {
    if (isTest(c)) { if (imports.has(c)) near.set(c, Infinity); continue; }
    const reached = new Map<string, number>(), seen = new Set([c]);
    const queue: [string, number][] = [[c, 1]];
    for (const [file, share] of queue) for (const by of importers.get(file) ?? []) {
      if (isTest(by)) reached.set(by, Math.max(reached.get(by) ?? 0, share));
      else if (isShared(by) && !seen.has(by)) { seen.add(by); queue.push([by, THROUGH]); }
    }
    for (const [test, share] of reached) near.set(test, (near.get(test) ?? 0) + share / reached.size);
  }
  const worth = (n: Near) => n.near / Math.max(0.2, n.seconds);
  return [...near].map(([file, n]) => ({ file, near: n, seconds: seconds(file) }))
    .sort((a, b) => (a.near === b.near ? 0 : worth(b) - worth(a)) || a.seconds - b.seconds || a.file.localeCompare(b.file));
}

/** Of the tests in their order, those that fit in `budget` seconds of work; the rest are left. One changed itself is run beside the budget. */
export function within(near: readonly Near[], budget: number): { run: Near[]; left: Near[]; work: number } {
  const run: Near[] = [], left: Near[] = [];
  let work = 0;
  for (const n of near) {
    if (n.near === Infinity) run.push(n);
    else if (work + n.seconds <= budget) { run.push(n); work += n.seconds; } else left.push(n);
  }
  return { run, left, work };
}

/** Each test file's last time (s), from the results vitest keeps: the newest of its caches. */
function keptTimes(root: string): Map<string, number> {
  const dir = join(root, "node_modules/.vite/vitest"), out = new Map<string, number>();
  if (!existsSync(dir)) return out;
  for (const d of readdirSync(dir)) {
    const file = join(dir, d, "results.json");
    if (!existsSync(file)) continue;
    const kept = JSON.parse(readFileSync(file, "utf8")) as { results: [string, { duration: number }][] };
    for (const [name, r] of kept.results) out.set(name.replace(/^[^:]*:/, ""), r.duration / 1000);
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = fileURLToPath(new URL("..", import.meta.url)), args = process.argv.slice(2);
  const git = (...a: string[]) => execFileSync("git", a, { cwd: root, encoding: "utf8", maxBuffer: 1e8 }).split("\n").filter(Boolean);
  const asked = args.find((a) => !a.startsWith("--")), budget = asked === undefined ? BUDGET : Number(asked);
  if (!(budget > 0)) { console.error("usage: ./scripts/test.sh near [seconds of work] [--list]"); process.exit(2); }
  const base = git("merge-base", "HEAD", "main")[0]!;
  const changed = [...new Set([...git("diff", "--name-only", base), ...git("ls-files", "--others", "--exclude-standard")])];
  const files = globSync("{src,test,scripts}/**/*.ts", { cwd: root });
  const imports = new Map(files.map((f) => [f, importsOf(f, readFileSync(join(root, f), "utf8"))]));
  const smoke = new Set(readFileSync(join(root, "test/smoke.txt"), "utf8").split("\n").map((l) => l.split("#")[0]!.trim()).filter(Boolean).flatMap((g) => globSync(g, { cwd: root })));
  const times = keptTimes(root);
  const near = nearTests(changed, imports, (f) => times.get(f) ?? UNKNOWN).filter((n) => n.near === Infinity || !smoke.has(n.file));
  const { run, left, work } = within(near, budget);
  // What to run goes to stdout, for test.sh; what is said, to stderr.
  const code = changed.filter((c) => /^(?:src|test|scripts|tools)\//.test(c));
  console.error(`near: ${code.length} files of code changed against main; ${run.filter((n) => n.near === Infinity).length} of them tests, run whatever they take; ${run.filter((n) => n.near !== Infinity).length} test files near it, ${Math.round(work)} s of work${left.length ? `; ${left.length} more that reach the change are left out (${Math.round(left.reduce((n, x) => n + x.seconds, 0))} s), the nearest:` : "; none left out."}`);
  for (const n of left.slice(0, 8)) console.error(`  ${n.file} (${Math.round(n.seconds)} s)`);
  if (left.length > 8) console.error(`  and ${left.length - 8} more, for the suite on staging.`);
  console.log(run.map((n) => n.file).join("\n"));
}
