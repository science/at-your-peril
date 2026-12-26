/** The papers as a playtest read them (2026-12-26): one line for eight officers with the same words, letters whole, and the mood told in a sentence. */
import { describe, expect, it } from "vitest";
import { newCareer } from "../../src/exercise/career.ts";
import { papers } from "../../src/exercise/papers.ts";
import { moodWords } from "../../src/orders/company.ts";

describe("the papers", () => {
  it("name the officers of whom there is nothing to say together, once", () => {
    expect(papers(newCareer("Thomas Hale")).join("\n").match(/keeps his own counsel/g)).toHaveLength(1);
  });
  it("give a letter whole", () => {
    const c = newCareer("Thomas Hale"); c.letters.push({ date: "October 1796", from: "A", to: "B", lines: [`${"The wind was westerly and the sea high. ".repeat(12)}The end of it.`] });
    expect(papers(c).join(" ").replace(/\s+/g, " ")).toMatch(/The end of it\./);
  });
  it("tell why the people feel as they do in a sentence", () => {
    expect(moodWords({ cause: "he had the contractor's beef condemned at Plymouth", by: 1 })).toBe("They still talk of how you had the contractor's beef condemned at Plymouth");
    expect(moodWords({ cause: "the men lost on the Breton coast", by: -1 })).toBe("They have not forgotten the men lost on the Breton coast");
    expect(moodWords({ cause: "they have made up their minds he is lucky", by: 1 })).toBe("They have made up their minds you are lucky");
  });
});
