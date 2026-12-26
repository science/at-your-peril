/**
 * Which tests a change can break (the night of 2026-12-25; docs/review/test-throughput.md): those whose imports, followed
 * all the way, reach a file that changed. Half of 120 commits could reach only a tenth or two of the suite's work, and
 * each ran all of it.
 *
 *   node scripts/affected.ts [base]     the test files to run for what differs from `base` (main): one a line on
 *                                       stdout, or the one word "all"; why, on stderr
 *
 * What the imports cannot show is run always, or runs everything:
 * - A test that reads files or starts programs, itself or through a test support file: always run.
 * - The packages, the settings of the compiler and of vitest, test/support's yield and heap probe: everything.
 * - A changed file that no import reaches and that is not a page's own, a document or a test's: everything.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, normalize, join } from "node:path";
import { fileURLToPath } from "node:url";

const IMPORTED = /(?:\bfrom|\bimport)\s*\(?\s*["'`](\.[^"'`]+)["'`]/g;
const NAMED = /new URL\(\s*["'`](\.[^"'`]+)["'`]/g;
const READS = /node:fs|node:child_process|\bfetch\(/;
/** What bears on every test, whatever imports it. */
const EVERYTHING = [/^package(-lock)?\.json$/, /^tsconfig\.json$/, /^vitest\.config\.ts$/, /^test\/support\/(yield|heap-probe)\.ts$/, /^scripts\/(test\.sh|affected\.ts)$/];
/** What no test sees but by reading it, and those that read are always run. */
const READ_ONLY = [/\.md$/, /^docs\//, /^tools\//, /^scripts\//, /^test\//, /^\.gitignore$/, /^\.gitattributes$/, /^\.coord\.json$/];

export interface Sources { [path: string]: string }

/** For each file, the files it names: imports, static or not, and `new URL` paths. `has` says whether a path is a file. */
export function graphOf(sources: Sources, has: (path: string) => boolean): Map<string, Set<string>> {
  const graph = new Map<string, Set<string>>();
  for (const [file, text] of Object.entries(sources)) {
    const to = new Set<string>();
    for (const re of [IMPORTED, NAMED]) {
      for (const m of text.matchAll(re)) {
        const path = normalize(join(dirname(file), m[1]!));
        if (has(path)) to.add(path); else if (has(`${path}.ts`)) to.add(`${path}.ts`);
      }
    }
    graph.set(file, to);
  }
  return graph;
}

/** A file and all it reaches. */
export function reachOf(graph: ReadonlyMap<string, ReadonlySet<string>>, file: string): Set<string> {
  const seen = new Set([file]), queue = [file];
  for (let f = queue.pop(); f !== undefined; f = queue.pop()) for (const to of graph.get(f) ?? []) if (!seen.has(to)) { seen.add(to); queue.push(to); }
  return seen;
}

export type Affected = { all: true; why: string } | { all: false; tests: string[]; reached: number; always: number };

/** The tests that `changed` can break. */
export function affected(sources: Sources, changed: readonly string[], has: (path: string) => boolean): Affected {
  if (!changed.length) return { all: true, why: "nothing differs, so there is nothing to choose by" };
  const whole = changed.find((f) => EVERYTHING.some((re) => re.test(f)));
  if (whole) return { all: true, why: `${whole} bears on every test` };
  const graph = graphOf(sources, has), tests = Object.keys(sources).filter((f) => f.endsWith(".test.ts")), hit = new Set(changed);
  const known = new Set<string>(), picked: string[] = [];
  let reached = 0, always = 0;
  for (const t of tests) {
    const reach = reachOf(graph, t);
    for (const f of reach) known.add(f);
    if ([...reach].some((f) => hit.has(f))) { picked.push(t); reached++; } else if ([...reach].some((f) => f.startsWith("test/") && READS.test(sources[f] ?? ""))) { picked.push(t); always++; }
  }
  const strange = changed.find((f) => !known.has(f) && !READ_ONLY.some((re) => re.test(f)));
  if (strange) return { all: true, why: `no test imports ${strange}, so what it bears on is not known` };
  return { all: false, tests: picked.sort(), reached, always };
}

/** This checkout's sources, and what differs from `base`: committed, not committed, and new. */
export function readTree(root: string): Sources {
  const out = spawnSync("git", ["ls-files", "-co", "--exclude-standard", "src", "test", "scripts", "tools"], { cwd: root, encoding: "utf8", maxBuffer: 1 << 26 }).stdout;
  return Object.fromEntries(out.split("\n").filter((f) => f.endsWith(".ts") && existsSync(join(root, f))).map((f) => [f, readFileSync(join(root, f), "utf8")]));
}
export function changedFrom(root: string, base: string): string[] {
  const git = (...args: string[]) => { const r = spawnSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 1 << 26 }); if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`); return r.stdout.split("\n").filter(Boolean); };
  const from = git("merge-base", base, "HEAD")[0]!;
  return [...new Set([...git("diff", "--name-only", "--no-renames", from), ...git("ls-files", "-o", "--exclude-standard")])];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = process.cwd(), base = process.argv[2] ?? "main", changed = changedFrom(root, base);
  const r = affected(readTree(root), changed, (p) => existsSync(join(root, p)) && statSync(join(root, p)).isFile());
  if (r.all) { console.error(`Every test: ${r.why}.`); console.log("all"); } else {
    console.error(`${changed.length} files differ from ${base}: ${r.reached} test files reach them, and ${r.always} more read files or start programs and always run.`);
    console.log(r.tests.join("\n"));
  }
}
