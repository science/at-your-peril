/**
 * The quick tests of a list, to be run before the rest (docs/review/test-throughput.md, "The quick tests first"). Of 22 rounds on
 * staging that failed in the last two days of 2026, 14 failed by a test of three seconds or less, and each was told of when the
 * slowest was done, half an hour later. Six test files in ten are so quick, and all of them together are a fortieth part of the work.
 *
 *   node scripts/quick.ts < files     the quick ones, a line of "--", and the rest: a file to a line
 *
 * By the times vitest keeps from the last runs (near.ts); one never timed is new, and goes with the quick.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { keptTimes } from "./near.ts";

/** A test file is quick that takes no longer than this (s). */
const QUICK = 3;

/** The files in two parts, each in the order given. With no times kept, all in the second. */
export function inTwo(files: readonly string[], times: ReadonlyMap<string, number>): { first: string[]; rest: string[] } {
  const quick = (f: string): boolean => times.size > 0 && (times.get(f) ?? 0) <= QUICK;
  return { first: files.filter(quick), rest: files.filter((f) => !quick(f)) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { first, rest } = inTwo(readFileSync(0, "utf8").split("\n").filter(Boolean), keptTimes(fileURLToPath(new URL("..", import.meta.url))));
  console.log([...first, "--", ...rest].join("\n"));
}
