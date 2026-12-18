/** Coverage of the offline parser on the fixture, by tier: `npx tsx test/command/report.ts`. */
import { interpret } from "../../src/command/interpret.ts";
import { contextOf, linesOf, loadCorpus, meets } from "./corpus.ts";

const corpus = loadCorpus();
const tally: Record<string, { right: number; unresolved: number; wrong: number }> = {};
const unresolved: string[] = [];
for (const g of corpus.groups) {
  for (const l of linesOf(g)) {
    const r = await interpret(l.text, contextOf(corpus, l.group));
    const t = (tally[l.tier] ??= { right: 0, unresolved: 0, wrong: 0 });
    if (meets(r.reply, g.expect)) t.right++;
    else if (r.unresolved) { t.unresolved++; unresolved.push(`${l.tier}  ${l.text}`); }
    else t.wrong++;
  }
}
console.log(tally);
if (process.argv.includes("-v")) console.log(unresolved.join("\n"));
