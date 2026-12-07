/**
 * Where the suite's time goes: the folders, files and tests that take longest.
 *
 *   ./scripts/test.sh slow                 run the whole suite and report
 *   ./scripts/test.sh slow test/orders     only the tests whose path matches
 *
 * It reads the JSON report vitest writes (`--reporter=json`). The times are each test's own, added
 * up: with six workers the suite's wall-clock time is about a sixth of the sum, plus loading. A
 * few hundred long simulations are nearly all of it (docs/design/decisions.md, 2026-12-06); when
 * the sum grows, look here for the test that grew it, and at `./scripts/test.sh bench` for the
 * cost of a step.
 */
import { readFileSync } from "node:fs";

/** The parts of vitest's JSON report this reads. */
export interface VitestJson {
  numTotalTests: number;
  numPassedTests: number;
  numPendingTests: number;
  numFailedTests: number;
  testResults: { name: string; assertionResults: { fullName: string; duration?: number | null; status: string }[] }[];
}

const s = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
const share = (ms: number, total: number) => `${total > 0 ? Math.round((100 * ms) / total) : 0}%`;
const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

/** The report, line by line: totals, folders, then the `top` slowest files and tests. `root` is the checkout, taken off each path. */
export function slowReport(run: VitestJson, root: string, top = 25): string[] {
  const files = run.testResults.map((f) => {
    const path = f.name.startsWith(`${root}/`) ? f.name.slice(root.length + 1) : f.name;
    const tests = f.assertionResults.map((a) => ({ path, title: a.fullName, ms: a.duration ?? 0 }));
    const parts = path.split("/");
    return { path, folder: parts.length > 2 ? parts[1]! : "(top level)", tests, ms: tests.reduce((sum, x) => sum + x.ms, 0) };
  });
  const total = files.reduce((sum, f) => sum + f.ms, 0);
  const out = [`${count(run.numTotalTests, "test")} in ${count(files.length, "file")}: ${run.numPassedTests} passed, ${run.numFailedTests} failed, ${run.numPendingTests} skipped; ${s(total)} of tests in all`];

  const folders = new Map<string, { ms: number; tests: number; files: number }>();
  for (const f of files) {
    const d = folders.get(f.folder) ?? { ms: 0, tests: 0, files: 0 };
    folders.set(f.folder, { ms: d.ms + f.ms, tests: d.tests + f.tests.length, files: d.files + 1 });
  }
  out.push("", "By folder:");
  for (const [name, d] of [...folders].sort((a, b) => b[1].ms - a[1].ms)) {
    out.push(`  ${name.padEnd(12)} ${s(d.ms).padStart(8)} ${share(d.ms, total).padStart(4)}  ${count(d.tests, "test").padStart(10)}  ${count(d.files, "file")}`);
  }

  out.push("", `The ${Math.min(top, files.length)} slowest files:`);
  for (const f of [...files].sort((a, b) => b.ms - a.ms).slice(0, top)) out.push(`  ${s(f.ms).padStart(8)}  ${count(f.tests.length, "test").padStart(10)}  ${f.path}`);

  const tests = files.flatMap((f) => f.tests).sort((a, b) => b.ms - a.ms);
  out.push("", `The ${Math.min(top, tests.length)} slowest tests:`);
  for (const t of tests.slice(0, top)) out.push(`  ${s(t.ms).padStart(8)}  ${t.path}: ${t.title}`);

  const long = tests.filter((t) => t.ms >= 1000), longMs = long.reduce((sum, t) => sum + t.ms, 0);
  out.push("", `${count(long.length, "test")} take a second or more: ${s(longMs)}, ${share(longMs, total)} of the time.`);
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const file = process.argv[2];
  if (!file) {
    console.error("usage: tsx scripts/slow.ts <vitest JSON report> [how many to list]   (or ./scripts/test.sh slow)");
    process.exit(2);
  }
  const run = JSON.parse(readFileSync(file, "utf8")) as VitestJson;
  console.log(slowReport(run, process.cwd(), Number(process.argv[3] ?? 25)).join("\n"));
}
