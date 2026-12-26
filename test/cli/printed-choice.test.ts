/** A choice said in the words printed for it is that choice, with nobody asked to read it (a playtest, 2026-12-26: "could not be read just now"). */
import { describe, expect, it } from "vitest";
import { choiceInItsWords } from "../../src/exercise/lightbox.ts";

describe("a choice in its own words", () => {
  const says = [{ words: `"I will take them, sir."` }, { words: "Say nothing, and wait." }];
  it("is found whatever its marks and capitals", () => {
    expect(choiceInItsWords(says, "i will take them, sir")).toBe(1); expect(choiceInItsWords(says, `"Say nothing, and wait."`)).toBe(2);
  });
  it("and other words are left to be read", () => { expect(choiceInItsWords(says, "I will take them all")).toBeNull(); expect(choiceInItsWords(says, " ")).toBeNull(); });
});
