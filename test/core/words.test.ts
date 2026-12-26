/** Numbers and names in words (src/core/words.ts), shared by every officer's line (ticket T30). */
import { describe, expect, it } from "vitest";
import { numberWords, possessive } from "../../src/core/words.ts";

describe("words", () => {
  it("numbers in words to ninety-nine, then figures", () => {
    expect(numberWords(9)).toBe("nine");
    expect(numberWords(33)).toBe("thirty-three");
    expect(numberWords(120)).toBe("120");
  });

  it("a name ending in s takes the apostrophe alone (the playtest: \"the Deux Frères's pendant\")", () => {
    expect(possessive("Furet")).toBe("Furet's");
    expect(possessive("Deux Frères")).toBe("Deux Frères'");
  });
});

describe("the master's doubt in words (withinWords, shared with the deck page)", () => {
  it("says a cable or two, half a mile, a mile, then to the half mile", async () => {
    const { withinWords } = await import("../../src/core/words.ts");
    const NM = 1852;
    expect(withinWords(185)).toBe("a cable or two");
    // No distance is "one miles" (a playtest, 2026-12-26).
    for (let m = 0; m < 9000; m += 20) expect(withinWords(m)).not.toMatch(/one miles/);
    expect(withinWords(370)).toBe("a cable or two");
    expect(withinWords(0.5 * NM)).toBe("half a mile");
    expect(withinWords(1.1 * NM)).toBe("a mile");
    expect(withinWords(1.6 * NM)).toBe("a mile and a half");
    expect(withinWords(2 * NM)).toBe("two miles");
    expect(withinWords(2.6 * NM)).toBe("two and a half miles");
  });
});
