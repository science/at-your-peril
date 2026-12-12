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
