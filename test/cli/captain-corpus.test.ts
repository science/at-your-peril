import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { agreement, codedChoice, mergeLabelled, readReview, readSituations, reviewText, runFight, writeSituations, type CaptainSituation, type CorpusFight, type LabelledSituation } from "../../src/cli/captain-corpus.ts";
import { claudeKey, claudeRequestOf, jevKey, jevRequestOf, type JevCaptainAnswers } from "../../src/command/captain-mind.ts";
import { Recording } from "../../src/command/recorded.ts";

const SHORT: CorpusFight = { id: "short", describe: "a quarter of an hour of the sham fight", seed: 1, seconds: 900 };

describe("the opposing captain's corpus (the-opposing-captain.md, P7)", () => {
  const situations = runFight(SHORT);

  it("takes every decision either coded captain raises, in words, with the coded rules' choice", () => {
    expect(situations.length).toBeGreaterThanOrEqual(3);
    expect(new Set(situations.map((s) => s.vessel))).toEqual(new Set(["circe", "apollo"]));
    expect(new Set(situations.map((s) => s.id)).size).toBe(situations.length);
    for (const s of situations) {
      expect(s.options).toContain(codedChoice(s));
      if (s.held) expect(s.options).toContain(s.held);
      for (const v of Object.values(s.brief)) expect(v).not.toMatch(/\d/);
      expect(s.doctrine).not.toMatch(/Apollo|Circe/);
    }
    expect(situations.some((s) => s.about === "strategy")).toBe(true);
  });

  it("writes the close calls for the user to label, and reads the labels back, keeping only options offered", () => {
    const s = situations[0]!;
    const text = reviewText(situations, new Recording("/nonexistent/jev.json"), new Recording("/nonexistent/claude.json"), { all: true });
    expect(text).toContain(`=== 1. ${s.id} ===`);
    expect(text).toContain(`Options: ${s.options.join(", ")}`);
    const filled = text.replace(/(=== 1\. [^\n]+ ===[\s\S]*?LABEL \(an option, or skip\):)/, `$1 ${s.options[0]}`).replace(/(=== 2\. [^\n]+ ===[\s\S]*?LABEL \(an option, or skip\):)/, "$1 board-her");
    const read = readReview(filled, situations);
    expect(read.get(s.id)?.label).toBe(s.options[0]);
    expect(read.has(situations[1]!.id)).toBe(false);
  });

  it("measures agreement between the coded rules, Jev both ways, Claude and the labels", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-ccorpus-"));
    const jev = new Recording(join(dir, "jev.json")), claude = new Recording(join(dir, "claude.json"));
    const labelled: CaptainSituation[] = situations.map((s) => ({ ...s, label: codedChoice(s) }));
    for (const s of labelled) {
      const coded = codedChoice(s);
      const a: JevCaptainAnswers = { choice: { choice: coded, probabilities: Object.fromEntries(s.options.map((o) => [o, o === coded ? 0.9 : 0.1 / (s.options.length - 1)])) }, noneFits: 0.1 };
      jev.put(jevKey(jevRequestOf(s, "situation")), s.id, a);
      claude.put(claudeKey(claudeRequestOf(s)), s.id, { weights: [{ option: s.options.at(-1)!, weight: 1 }], none_fits: false, reason: "" });
    }
    const a = agreement(labelled, jev, claude);
    expect(a.jevSituationVsLabel).toEqual({ n: labelled.length, agree: labelled.length });
    expect(a.jevDoctrineVsLabel.n).toBe(0); // not asked that way
    expect(a.codedVsLabel.agree).toBe(labelled.length);
    expect(a.claudeVsLabel.n).toBe(labelled.length);
  });

  it("writes the live corpus with no labels: a name kept may mark another moment after the game changes (L1)", () => {
    const file = join(mkdtempSync(join(tmpdir(), "ayp-ccorpus-")), "situations.jsonl");
    writeSituations(situations.map((s) => ({ ...s, label: s.options[0], note: "a note" })), file);
    const read = readSituations(file);
    expect(read).toHaveLength(situations.length);
    expect(read.some((s) => s.label || s.note)).toBe(false);
    expect(read[0]!.facts).toEqual(situations[0]!.facts);
  });

  it("merges new labels into the labelled file: the same situation replaced, another under the same name kept apart (L1)", () => {
    const [a, b] = situations as [CaptainSituation, CaptainSituation];
    const kept: LabelledSituation[] = [{ ...a, label: a.options[0]! }];
    const relabelled = mergeLabelled(kept, [{ ...a, label: a.options[1]! }]);
    expect(relabelled).toEqual([{ ...a, label: a.options[1]! }]);
    const other: LabelledSituation = { ...b, id: a.id, label: b.options[0]! }; // another fight's moment under a's name
    const merged = mergeLabelled(kept, [other]);
    expect(merged.map((s) => s.id)).toEqual([a.id, `${a.id}~2`]);
    expect(merged[0]!.label).toBe(a.options[0]);
  });
});
