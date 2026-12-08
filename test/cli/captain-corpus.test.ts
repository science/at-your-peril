import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { agreement, readReview, reviewText, runFight, type CaptainSituation, type CorpusFight } from "../../src/cli/captain-corpus.ts";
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
      expect(s.options).toContain(s.coded);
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
    const labelled: CaptainSituation[] = situations.map((s) => ({ ...s, label: s.coded }));
    for (const s of labelled) {
      const a: JevCaptainAnswers = { choice: { choice: s.coded, probabilities: Object.fromEntries(s.options.map((o) => [o, o === s.coded ? 0.9 : 0.1 / (s.options.length - 1)])) }, noneFits: 0.1 };
      jev.put(jevKey(jevRequestOf(s, "situation")), s.id, a);
      claude.put(claudeKey(claudeRequestOf(s)), s.id, { weights: [{ option: s.options.at(-1)!, weight: 1 }], none_fits: false, reason: "" });
    }
    const a = agreement(labelled, jev, claude);
    expect(a.jevSituationVsLabel).toEqual({ n: labelled.length, agree: labelled.length });
    expect(a.jevDoctrineVsLabel.n).toBe(0); // not asked that way
    expect(a.codedVsLabel.agree).toBe(labelled.length);
    expect(a.claudeVsLabel.n).toBe(labelled.length);
  });
});
