/**
 * T150: a stranger's letter read as a name of hers in orders, only in a tag's place (docs/design/strange-sails-lettered.md):
 * "make for B", "keep station on A's beam"; never "a point to larboard" or "make for a buoy".
 */
import { describe, expect, it } from "vitest";
import { tagsRead } from "../../src/command/tags.ts";
import type { ParseContext } from "../../src/command/context.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { ours } from "../../src/orders/world.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";

const ctx = { presets: [], marks: [], tags: { a: "marie-jeanne", b: "deux-freres", c: "furet" } } as ParseContext;

describe("a letter in a tag's place (T150)", () => {
  it("a letter of its own, or with 's, is her alias", () => {
    expect(tagsRead("make for b", ctx)).toBe("make for sail b");
    expect(tagsRead("fire on c as they bear", ctx)).toBe("fire on sail c as they bear");
    expect(tagsRead("keep station on b's larboard beam", ctx)).toBe("keep station on sail b's larboard beam");
    expect(tagsRead("what do you make of c", ctx)).toBe("what do you make of sail c");
  });

  it("'a' only where no word follows it that it could be the article of", () => {
    expect(tagsRead("make for a", ctx)).toBe("make for sail a");
    expect(tagsRead("keep station on a's beam", ctx)).toBe("keep station on sail a's beam");
    expect(tagsRead("close a and b", ctx)).toBe("close sail a and sail b");
    expect(tagsRead("a point to larboard", ctx)).toBe("a point to larboard");
    expect(tagsRead("make for a buoy", ctx)).toBe("make for a buoy");
    expect(tagsRead("set a course ne", ctx)).toBe("set a course ne");
  });

  it("a letter no sail has, or after a figure, is left alone", () => {
    expect(tagsRead("make for d", ctx)).toBe("make for d");
    expect(tagsRead("100 b", ctx)).toBe("100 b");
    expect(tagsRead("make for sail b", ctx)).toBe("make for sail b");
  });
});

describe("orders by letter in the first command (T150)", () => {
  it("'make for' her letter makes for her; the master names her as our people do, never by the letter", () => {
    const s = createSession(SCENARIOS["first-command"]!.create(1), { scenario: "first-command", seed: 1, autoPause: false });
    execute(s, "wait 10");
    const w = s.clock.world, k = Object.values(ours(w).known!.list).find((x) => x.tag === "B")!;
    expect(k).toBeDefined();
    const read = interpretOffline("make for B", contextFor(w));
    expect(JSON.stringify(read.reply)).toContain(`"target":"${k.id}"`);
    const out = execute(s, "make for B").join("\n");
    expect(out).toMatch(/aye/i);
    expect(out).not.toMatch(/\bB\b/);
    for (const line of ["fire at B as they bear", "keep station on B's larboard beam, half a cable off", "what do you make of B?", "close B", "intercept B"]) {
      expect(JSON.stringify(interpretOffline(line, contextFor(w))), line).toContain(k.id);
    }
    // The article is no letter.
    expect(JSON.stringify(interpretOffline("a point to larboard", contextFor(w)).reply)).not.toContain("target");
  });
});
