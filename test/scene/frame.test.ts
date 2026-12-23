import { describe, expect, it } from "vitest";
import { curled, hourAfter, hourOf, isAct, LONGEST, reply } from "../../tools/scene/src/frame.ts";

describe("what the page sends back", () => {
  const given = ["I have the honour to acquaint you.", "The fault is my own.", "(Say nothing of her.)"];
  it("is the number of a wording left as it was given", () => expect(reply("The fault is my own.", given)).toBe("2"));
  it("is the words themselves, marked, when a letter of them is changed", () => expect(reply("The fault is not my own.", given)).toBe("=The fault is not my own."));
  it("is his own words marked even when they are only a figure", () => expect(reply("2", given)).toBe("=2"));
  it("is one line, of no more than can be read", () => {
    expect(reply("One.\n\nTwo. ", given)).toBe("=One. Two.");
    expect(reply("a".repeat(5000), given)).toHaveLength(LONGEST + 1);
  });
  it("never takes an act for words", () => { expect(isAct(given[2]!)).toBe(true); expect(isAct(given[0]!)).toBe(false); expect(reply("(Say nothing of her.)", given)[0]).toBe("="); });
});
describe("the hour", () => {
  it("goes on from the afternoon to the night", () => { const h = (["day", "evening", "dusk", "night"] as const).map(hourOf); expect([...h].sort((a, b) => a - b)).toEqual(h); });
  it("goes on a little with each thing said, though the word for it is the same, and never back", () => {
    let h = hourAfter(null, "day");
    expect(h).toBe(hourOf("day"));
    for (const w of ["day", "day", "evening", "dusk", "dusk"] as const) { const n = hourAfter(h, w); expect(n).toBeGreaterThan(h); expect(n).toBeGreaterThanOrEqual(hourOf(w)); h = n; }
    for (let i = 0; i < 9; i++) h = hourAfter(h, "dusk");
    expect(h).toBeLessThan(hourOf("night"));
    expect(hourAfter(h, 15)).toBe(15);
  });
  it("is the clock's own when it is a number", () => expect(hourOf(18.25)).toBe(18.25));
});

describe("quotation marks", () => {
  it("open before a word and close after one", () => {
    expect(curled('"Yes," he says. "I had -- \'a speech\', sir."')).toBe("“Yes,” he says. “I had -- ‘a speech’, sir.”");
    expect(curled("He'd not say it (\"not I\")")).toBe("He’d not say it (“not I”)");
  });
});
