/**
 * What the staged run takes of the tests a batch can have broken, and in what order (docs/review/test-throughput.md, "What moves
 * main"). First the quick ones: six test files in ten take three seconds or less, all of them together are a fortieth part of the
 * work, and half of all faults show in one. Then, if those pass, the slower ones nearest the change (near.ts) up to a budget of
 * work. The rest are left to the whole run in the background (whole.ts).
 *
 *   node scripts/quick.ts [base] < files     the quick ones, a line of "--", and the slower ones: a file to a line. What is left
 *                                            out is said on stderr. STAGED_SECONDS: another budget
 *
 * By the times vitest keeps from the last runs; a test never timed is new, and goes with the quick. A test changed itself is
 * always run, beside the budget. One that fails on main already (faults.ts) is not, unless it is changed: no landing is held for it.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { changedFrom, graphOf, readTree } from "./affected.ts";
import { knownFaults } from "./faults.ts";
import { keptTimes, nearTests, UNKNOWN, type Near } from "./near.ts";

/** A test file is quick that takes no longer than this (s). */
const QUICK = 3;
/** The work of the slower tests (s): three minutes on five workers. Of 53 ejections in the last week of 2026 the quick part and this would have shown 41, and twice as much 46. */
const BUDGET = 900;

export interface Choice { first: string[]; then: string[]; left: string[]; known: string[] }

/** `files`: those the batch can have broken. `near`: the tests near the change, in order. With no times kept there is nothing to choose by, and all is run at once. */
export function choose(files: readonly string[], near: readonly Near[], times: ReadonlyMap<string, number>, known: ReadonlySet<string> = new Set(), budget = BUDGET): Choice {
  const changed = new Set(near.filter((n) => n.near === Infinity).map((n) => n.file)), skip = (f: string) => known.has(f) && !changed.has(f);
  const all = files.filter((f) => !skip(f)), of = { known: files.filter(skip) };
  if (!times.size) return { first: [], then: all, left: [], ...of };
  const seconds = (f: string) => times.get(f) ?? 0, first = all.filter((f) => seconds(f) <= QUICK), slow = new Set(all.filter((f) => seconds(f) > QUICK));
  // The nearest for each second; and where those run out, the shortest.
  const order = [...new Set([...near.map((n) => n.file).filter((f) => slow.has(f)), ...[...slow].sort((a, b) => seconds(a) - seconds(b))])], then: string[] = [], left: string[] = [];
  let work = 0;
  for (const f of order) {
    if (changed.has(f)) then.push(f);
    else if (work + seconds(f) <= budget) { then.push(f); work += seconds(f); } else left.push(f);
  }
  return { first, then, left, ...of };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL("..", import.meta.url)), times = keptTimes(root), files = readFileSync(0, "utf8").split("\n").filter(Boolean);
  const near = nearTests(changedFrom(root, process.argv[2] ?? "main"), graphOf(readTree(root), (p) => existsSync(join(root, p))), (f) => times.get(f) ?? UNKNOWN);
  const { first, then, left, known } = choose(files, near, times, knownFaults(), Number(process.env.STAGED_SECONDS ?? BUDGET));
  const work = (of: string[]) => Math.round(of.reduce((n, f) => n + (times.get(f) ?? UNKNOWN), 0));
  console.error(`First the ${first.length} quick ones, then the ${then.length} slower ones nearest the change, ${work(then)} s of work. Left to the whole run in the background: ${left.length}, ${work(left)} s.`);
  if (known.length) console.error(`Not run, for they fail on main already (./scripts/test.sh faults): ${known.join(", ")}`);
  console.log([...first, "--", ...then].join("\n"));
}
