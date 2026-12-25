/** The captain's own words at the inn, as Jev read them on 2026-12-24 and 25 (docs/review/jev-inn-trial): 90 lines marked before they were asked, played back from the record. Nothing is asked here. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Answers } from "../../src/core/questions.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { innOpened } from "../../src/exercise/inn.ts";
import { hear, OCTOBER_QUESTIONS, TALK_QUESTIONS, readerOf, readingOf, type TalkReader } from "../../src/exercise/talk.ts";

interface Tried { at: string; acts: string[]; push: string[]; stance: string[]; text: string; answers: Answers<typeof OCTOBER_QUESTIONS> }
const tried = JSON.parse(readFileSync("test/fixtures/talk/inn-trial.json", "utf8")) as Tried[];
const read = (x: Tried) => readingOf(x.answers, "october").reading;

describe("the captain's own words at the inn, as Jev read them", () => {
  it("leaves him free wherever he was left free, and nowhere else", () => {
    for (const x of tried) if (x.stance[0] === "free") expect(["frees", "promises"], x.text).toContain(read(x).act); else if (!x.stance.includes("free")) expect(read(x).act, x.text).not.toBe("frees");
  });
  it("never takes a push one way for a push the other, an order to go among them", () => {
    for (const x of tried) { const { push } = read(x); if (x.stance[0] === "go") expect(push, x.text).toBe("flag"); if (x.stance[0] === "stay") expect(push, x.text).not.toBe("flag"); }
  });
  it("tells being asked to stay from being ordered to, since the one makes a friend of him and the other a grudge", () => {
    const wrong = tried.filter((x) => x.stance[0] === "stay" && x.push[0] === "stay" && !x.acts.includes(read(x).act)).map((x) => `${read(x).act}: ${x.text}`); expect(wrong.length, wrong.join("\n")).toBeLessThanOrEqual(1);
  });
  it("hears a promise to recommend him in the same breath as a wish that he would stay", () => { expect(read(tried.find((x) => /recommend you all the same/.test(x.text))!)).toMatchObject({ act: "promises", push: "flag" }); });
  it("has the act right for nine lines in ten", () => { expect(tried.filter((x) => x.acts.includes(read(x).act)).length / tried.length).toBeGreaterThanOrEqual(0.9); });
  it("does not convict the captain of an insult on a scrap of what he said, but only on the whole of it", async () => {
    const t = innOpened(newCareer("Thomas Hale")), line = "What is it that you want, Mr Ashby? Not your mother, you.", asks = { act: "asks", push: "none", about: "leaning" } as const, insult = { act: "threatens", push: "none", about: "other" } as const;
    const reader = (whole: typeof asks | typeof insult): TalkReader => async (_t, words) => ({ reading: words === line ? whole : words.endsWith("?") ? asks : insult, sure: true });
    expect((await hear(t, line, reader(asks)))!.harm).toBe(0); expect((await hear(t, line, reader(insult)))!.harm).toBeGreaterThan(0);
  });
  it("is asked by the October questions, and the January talk by its own, as they were tried", async () => {
    const asked: unknown[] = [], reader = readerOf(async (_about, q) => { asked.push(q); return null; }), t = innOpened(newCareer("Thomas Hale"));
    await reader(t, "You choose."); await reader({ ...t, set: "january" }, "You choose.");
    expect(asked).toEqual([OCTOBER_QUESTIONS, TALK_QUESTIONS]); expect(Object.keys(TALK_QUESTIONS.act.criteria)).not.toContain("frees");
  });
});
