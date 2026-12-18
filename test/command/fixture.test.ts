import { describe, expect, it } from "vitest";
import { contextOf, linesOf, loadCorpus } from "./corpus.ts";
import { isValidDirective } from "../../src/command/reply.ts";

const corpus = loadCorpus();

describe("the commands fixture", () => {
  it("has unique group ids and no line in two groups", () => {
    const ids = corpus.groups.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    const seen = new Map<string, string>();
    for (const g of corpus.groups) {
      for (const l of linesOf(g)) {
        const key = l.text.toLowerCase();
        expect(seen.get(key), `"${l.text}" is in ${seen.get(key)} and ${g.id}`).toBeUndefined();
        seen.set(key, g.id);
      }
    }
  });

  it("expects only valid directives, naming marks and sail plans in its context", () => {
    for (const g of corpus.groups) {
      if (g.expect.kind !== "directive") continue;
      expect(isValidDirective(g.expect, contextOf(corpus, g)), g.id).toBe(true);
    }
  });

  it("gives every group at least one line", () => {
    for (const g of corpus.groups) expect(linesOf(g).length, g.id).toBeGreaterThan(0);
  });
});
