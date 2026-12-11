/**
 * The deck page's graphics bench results (tools/deck/src/bench.ts), read where the game ran:
 *
 *   npx tsx scripts/deck-bench.ts                 the newest report in bench/
 *   npx tsx scripts/deck-bench.ts <file>          that report
 *   npx tsx scripts/deck-bench.ts <a> <b>         the two compared, case by case (before and after a change)
 *   npx tsx scripts/deck-bench.ts --last 2        the newest two compared
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { compareLines, reportLines, type BenchReport } from "../tools/deck/src/bench.ts";

const DIR = "bench";
const args = process.argv.slice(2);

function newest(n: number): string[] {
  let files: string[];
  try { files = readdirSync(DIR).filter((f) => /^deck-bench-.*\.json$/.test(f)).sort(); } catch { files = []; }
  if (files.length < n) {
    console.error(`Fewer than ${n} bench reports in ${DIR}/: open the deck page with ?bench while the game runs with --viz.`);
    process.exit(1);
  }
  return files.slice(-n).map((f) => join(DIR, f));
}

const read = (file: string) => {
  const r = JSON.parse(readFileSync(file, "utf8")) as BenchReport;
  if (r.kind !== "deck-bench") { console.error(`${file} is not a deck bench report.`); process.exit(1); }
  return r;
};

const last = args.indexOf("--last");
const files = last >= 0 ? newest(Number(args[last + 1] ?? 2)) : args.length ? args : newest(1);
if (files.length === 1) {
  console.log(`(${files[0]})`);
  console.log(reportLines(read(files[0]!)).join("\n"));
} else {
  console.log(`(${files[0]} against ${files[1]})`);
  console.log(compareLines(read(files[0]!), read(files[1]!)).join("\n"));
}
