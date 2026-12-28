/**
 * Which of the test files named to a check are run: a minute of them (`./scripts/test.sh check <file>...`).
 *
 * In a day of December 2026 a check that took over a minute was three in ten of them, and three quarters of the time that
 * checks took: files named beside the writer's own, to be sure, which staging runs anyway. So a check runs what fits in a
 * minute of work, the shortest first, by the times vitest keeps of the last runs; of a file that does not fit, the tests
 * this branch added or changed, alone; and it says what it leaves to staging. `check --whole <file>...` runs them all, and
 * a file named by itself is always run whole. A folder is the files in it.
 *
 * What to run goes to stdout, for test.sh; what is said, to stderr, a file left on a line of its own.
 */
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { changedTests } from "./loop.ts";
import { keptTimes, UNKNOWN } from "./near.ts";

/** The work of a check (s): the guard's minute. */
const MINUTE = 60;

/** `run`: what to give vitest, files and `file:line`. `part`: files of which only this branch's own tests are run. `left`: files not run at all. */
export function minuteOf(named: readonly string[], seconds: (file: string) => number, own: (file: string) => readonly number[], minute = MINUTE): { run: string[]; part: string[]; left: string[] } {
  if (named.length < 2) return { run: [...named], part: [], left: [] };
  const fits = new Set<string>(), shortest = [...named].sort((a, b) => seconds(a) - seconds(b));
  let work = 0;
  for (const f of shortest) if ((work += seconds(f)) <= minute) fits.add(f);
  const over = shortest.filter((f) => !fits.has(f)), part = over.filter((f) => own(f).length);
  if (!fits.size && !part.length) fits.add(over[0]!);
  return {
    run: [...named.filter((f) => fits.has(f)), ...part.flatMap((f) => own(f).map((l) => `${f}:${l}`))],
    part, left: over.filter((f) => !part.includes(f) && !fits.has(f)),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const named = [...new Set(args.flatMap((a) => {
    const path = a.replace(/^\.\//, "");
    return existsSync(path) && statSync(path).isDirectory() ? readdirSync(path, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".test.ts")).sort().map((f) => join(path, f)) : [path];
  }))];
  // An option, a line of a file or a pattern is vitest's to read: all as it was typed.
  if (!named.length || named.some((f) => !f.endsWith(".test.ts") || !existsSync(f))) console.log(args.join("\n"));
  else {
    const times = keptTimes(process.cwd()), seconds = (f: string) => times.get(f) ?? UNKNOWN;
    const changed = named.length > 1 ? changedTests() : new Map<string, { lines: number[] }>();
    const { run, part, left } = minuteOf(named, seconds, (f) => changed.get(f)?.lines ?? []);
    const each = (f: string) => `  ${f} (${Math.round(seconds(f))} s)`;
    if (part.length) console.error(["Longer than the minute, so only the tests this branch added or changed are run of:", ...part.map(each)].join("\n"));
    if (left.length) console.error(["Longer than the minute, and left to staging (check --whole runs all that is named):", ...left.map(each)].join("\n"));
    console.log(run.join("\n"));
  }
}
