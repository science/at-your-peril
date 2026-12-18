/**
 * The offline parser against the commands fixture (step T4 of the plan). For each active group:
 * every `lexicon` line must give the expected reply; a `jev` or `model` line must give it too,
 * or be left unresolved for the tiers above. The offline parser is never confidently wrong.
 */
import { describe, expect, it } from "vitest";
import { interpret } from "../../src/command/interpret.ts";
import { contextOf, linesOf, loadCorpus, meets, show } from "./corpus.ts";

const corpus = loadCorpus();

for (const g of corpus.groups) {
  if (g.status === "todo") {
    it.todo(`${g.id}: ${g.canonical}`);
    continue;
  }
  describe(`${g.id} (${g.canonical})`, () => {
    for (const line of linesOf(g)) {
      it(`[${line.tier}] ${line.text}`, async () => {
        const r = await interpret(line.text, contextOf(corpus, line.group));
        if (line.tier === "lexicon") {
          expect(meets(r.reply, g.expect), `got ${show(r.reply)}`).toBe(true);
        } else {
          expect(r.unresolved || meets(r.reply, g.expect), `wrongly answered ${show(r.reply)}`).toBe(true);
        }
      });
    }
  });
}
