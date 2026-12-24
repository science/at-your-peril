/** Which look Mr Ashby wears at the inn (tools/scene/src/ashby.ts), by what he says: read off his own words, on trial, for the talk does not tell the page. */
import { existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ANSWERS, MOMENTS, type TalkState } from "../../src/exercise/talk-words.ts";
import { LOOKS, SITS, wears } from "../../tools/scene/src/ashby.ts";

const he: TalkState = { letter: "named", trust: 1, killed: 0, ship: "Pelican" } as TalkState;
const said = (id: keyof typeof MOMENTS, s: Partial<TalkState> = {}) => wears(MOMENTS[id].lines({ ...he, ...s }));

describe("the look Mr Ashby wears", () => {
  it("goes by what he says: the harbour, a doubt, a slight, a question he has got up his courage for", () => {
    expect(said("offer")).toBe("harbour");
    expect(said("doubt")).toBe("amused");
    expect(said("caught")).toBe("hurt");
    expect(said("shut")).toBe("wary");
    expect(said("opinion")).toBe("resolved");
    expect(said("word")).toBe("abashed");
    expect(said("letter", { letter: "praised" })).toBe("glad");
    expect(said("letter", { letter: "blamed" })).toBe("hurt");
  });
  it("is one there is a picture of, whatever he says", () => {
    const all = [...Object.keys(MOMENTS).map((m) => said(m as keyof typeof MOMENTS)), ...Object.values(ANSWERS).map((a) => wears([a(he)]))];
    for (const l of all) expect(LOOKS).toContain(l);
    expect(new Set(all).size).toBeGreaterThan(4);
    for (const l of LOOKS) expect(existsSync(`tools/scene/public/ashby/${SITS}-${l}.sky.webp`), l).toBe(true);
    // And none is kept of a way he no longer sits.
    expect(readdirSync("tools/scene/public/ashby").filter((f) => f.endsWith(".webp") && !f.startsWith(`${SITS}-`))).toEqual([]);
  });
  it("is plain when nobody has said anything of him", () => { expect(wears([])).toBe("plain"); expect(wears(["The tide has turned."])).toBe("plain"); });
});
