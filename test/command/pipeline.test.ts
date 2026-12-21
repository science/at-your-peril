/**
 * The whole layered parse against the commands fixture (step T5 of the plan): the lexicon, then
 * Jev, then the model.
 *
 * By default Jev's and the model's answers come from test/command/recordings, so this runs
 * offline and free; a line whose answer is not recorded is skipped with a note. With LIVE_JEV=1
 * (Jev) and LIVE_GM=1 (the model) the calls go live, and their answers are recorded.
 *
 * No line may be wrong: no order may be carried out that the line does not give. A `lexicon` line must be
 * right. A `jev` or `model` line must be right, or a question back: one that offers the right kind of order
 * ("asked"), or one that offers others ("misasked", T148: nothing is carried out but what the captain then says
 * yes to by name). A `model` line may also be left unresolved when the model is not in the loop. A scorecard of right answers, questions and
 * misses is printed at the end: that is the measure of accuracy, the test is the measure of safety.
 */
import { afterAll, describe, expect, it } from "vitest";
import { join } from "node:path";
import { interpret, type Providers } from "../../src/command/interpret.ts";
import { TypeSafeClassifier } from "../../src/command/jev.ts";
import { loadKeys } from "../../src/command/keys.ts";
import { ClaudeInterpreter } from "../../src/command/model.ts";
import { NotRecorded, RecordedClassifier, RecordedModel, Recording } from "../../src/command/recorded.ts";
import { contextOf, linesOf, loadCorpus, meets, safe, Scorecard, show } from "./corpus.ts";

const LIVE_JEV = !!process.env.LIVE_JEV;
const LIVE_GM = !!process.env.LIVE_GM;
if (LIVE_JEV || LIVE_GM) loadKeys();

const dir = join(import.meta.dirname, "recordings");
const jevRec = new Recording(join(dir, "jev.json"));
const modelRec = new Recording(join(dir, "model.json"));
const providers: Providers = {
  jev: new RecordedClassifier(jevRec, LIVE_JEV ? new TypeSafeClassifier() : undefined),
  model: new RecordedModel(modelRec, LIVE_GM ? new ClaudeInterpreter() : undefined),
};

const card = new Scorecard();

afterAll(() => {
  // A live run asks about every line, so whatever it did not ask about is stale. A run cut down
  // with -t asks about only some lines and must not prune.
  const whole = !process.argv.some((x) => x === "-t" || x.startsWith("--testNamePattern"));
  jevRec.save({ prune: LIVE_JEV && whole });
  modelRec.save({ prune: LIVE_GM && whole });
  console.log(card.toString());
});

const corpus = loadCorpus();
const timeout = LIVE_JEV || LIVE_GM ? 60_000 : 5_000;

for (const g of corpus.groups.filter((x) => x.status === "active")) {
  describe(`${g.id} (${g.canonical})`, () => {
    for (const line of linesOf(g)) {
      it(`[${line.tier}] ${line.text}`, { timeout }, async (t) => {
        let r;
        try {
          r = await interpret(line.text, contextOf(corpus, line.group), providers);
        } catch (e) {
          if (e instanceof NotRecorded) {
            card.add(line.tier, "unrecorded", line.text);
            return t.skip(e.message);
          }
          throw e;
        }
        const why = `got ${show(r.reply)} from ${r.tier}${r.escalated ? ` (${r.escalated})` : ""}`;
        const score = meets(r.reply, g.expect) ? "right" : safe(r.reply, g.expect) ? "asked" : r.unresolved ? "unresolved" : r.reply.kind === "clarify" ? "misasked" : "wrong";
        card.add(line.tier, score, `${line.text}: ${why}`);
        const allowed = line.tier === "lexicon" ? ["right"] : line.tier === "jev" ? ["right", "asked", "misasked"] : ["right", "asked", "misasked", "unresolved"];
        expect(allowed, why).toContain(score);
      });
    }
  });
}

// Jev alone, the game's default (jev-only-orders.md, T148): the model tier frozen behind --model. No line may be carried
// out wrongly; lines Jev cannot place are left not understood, and questions back may offer other orders.
describe("Jev alone, the default (T148)", () => {
  it("carries out no line wrongly over the whole fixture", { timeout: LIVE_JEV ? 600_000 : 300_000 }, async () => {
    const alone = new Scorecard(), wrong: string[] = [];
    for (const g of corpus.groups.filter((x) => x.status === "active")) {
      for (const line of linesOf(g)) {
        let r;
        try {
          r = await interpret(line.text, contextOf(corpus, line.group), { jev: providers.jev });
        } catch (e) {
          if (e instanceof NotRecorded) { alone.add(line.tier, "unrecorded"); continue; }
          throw e;
        }
        const score = meets(r.reply, g.expect) ? "right" : safe(r.reply, g.expect) ? "asked" : r.unresolved ? "unresolved" : r.reply.kind === "clarify" ? "misasked" : "wrong";
        alone.add(line.tier, score);
        if (score === "wrong" || (line.tier === "lexicon" && score !== "right")) wrong.push(`[${line.tier}] ${line.text}: got ${show(r.reply)} from ${r.tier}`);
      }
    }
    console.log(`Jev alone. ${alone.toString()}`);
    expect(wrong).toEqual([]);
  });
});
