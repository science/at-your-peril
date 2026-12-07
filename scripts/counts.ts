/**
 * How many tests there are, in all and in each folder of `test/`.
 *
 *   ./scripts/test.sh counts               every test
 *   ./scripts/test.sh counts test/orders   only the tests whose path matches
 *
 * It reads the list vitest makes without running anything (`vitest list --json`), so it takes two
 * or three seconds. The counts were once kept by hand in `CLAUDE.md`, where every landing that
 * added a test changed the same paragraph and the next landing's rebase stopped on it
 * (docs/design/decisions.md, 2026-12-06). They are printed now and written down nowhere. The
 * tests skipped by default (the browser tests, the live Jev test) are in the list like any other.
 */
import { readFileSync } from "node:fs";

/** One test as `vitest list --json` gives it. */
export interface ListedTest {
  name: string;
  file: string;
}

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

/** The report, line by line: the total, then each folder by name. `root` is the checkout, taken off each path. */
export function countsReport(list: ListedTest[], root: string): string[] {
  const folders = new Map<string, { tests: number; files: Set<string> }>();
  const files = new Set<string>();
  for (const t of list) {
    const path = t.file.startsWith(`${root}/`) ? t.file.slice(root.length + 1) : t.file;
    const parts = path.split("/");
    // test/orders/world.test.ts is in "orders"; test/architecture.test.ts is "architecture".
    const folder = parts.length > 2 ? parts[1]! : parts[parts.length - 1]!.replace(/\.test\.[a-z]+$/, "");
    const f = folders.get(folder) ?? { tests: 0, files: new Set<string>() };
    f.tests += 1;
    f.files.add(path);
    folders.set(folder, f);
    files.add(path);
  }
  const rows = [...folders].sort((a, b) => a[0].localeCompare(b[0])).map(([name, f]) => ({ name, tests: count(f.tests, "test"), files: count(f.files.size, "file") }));
  const wide = Math.max(0, ...rows.map((r) => r.name.length)), testsWide = Math.max(0, ...rows.map((r) => r.tests.length));
  return [`${count(list.length, "test")} in ${count(files.size, "file")}`, ...rows.map((r) => `  ${r.name.padEnd(wide)}  ${r.tests.padStart(testsWide)}  ${r.files}`)];
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const file = process.argv[2];
  if (!file) {
    console.error("usage: tsx scripts/counts.ts <vitest list --json file>   (or ./scripts/test.sh counts)");
    process.exit(2);
  }
  console.log(countsReport(JSON.parse(readFileSync(file, "utf8")) as ListedTest[], process.cwd()).join("\n"));
}
