/**
 * Every state against every order (docs/design/orders-as-aims.md, A6): play the whole table and print what came of each. `./scripts/test.sh orders-table`
 * runs it in as many parts as there is room for.
 *   npx tsx scripts/order-table.ts boats|anchors [part/of] [--state words] [--order words] [-v]
 */
import { ANCHOR_COLUMNS, ANCHOR_ROWS, BOAT_COLUMNS, BOAT_ROWS, cases, play } from "../test/support/order-table.ts";

const args = process.argv.slice(2), flag = (n: string) => { const i = args.indexOf(n); return i < 0 ? undefined : args[i + 1]; };
const [rows, cols] = args[0] === "anchors" ? [ANCHOR_ROWS, ANCHOR_COLUMNS] : [BOAT_ROWS, BOAT_COLUMNS];
const [part, of] = (args[1]?.match(/^(\d+)\/(\d+)$/)?.slice(1).map(Number) ?? [1, 1]) as [number, number];
const count: Record<string, number> = {};
let i = 0;
for (const [r, c] of cases(rows, cols)) {
  if ((flag("--state") && r.state !== flag("--state")) || (flag("--order") && c.order !== flag("--order")) || i++ % of !== part - 1) continue;
  let line: string;
  try {
    const x = play(r, c);
    count[x.verdict] = (count[x.verdict] ?? 0) + 1;
    line = `${x.verdict.padEnd(6)} | ${x.order} | ${x.state} | ${x.minutes} min | ${x.answer}${x.verdict === "done" && !args.includes("-v") ? "" : ` | ${x.later.slice(0, 6).join(" // ")}`}`;
  } catch (e) { count.error = (count.error ?? 0) + 1; line = `ERROR  | ${c.order} | ${r.state} | ${(e as Error).message}`; }
  console.log(line);
}
console.log(`count ${JSON.stringify(count)}`);
