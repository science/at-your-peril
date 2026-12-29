/** The captain's own words at the inn, as Jev read them on 2026-12-24 and 25 (docs/review/jev-inn-trial): 90 lines marked before they were asked, played back from the record. Nothing is asked here. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Answers } from "../../src/core/questions.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { happened } from "../../src/exercise/career-log.ts";
import { innOpened } from "../../src/exercise/inn.ts";
import { hear, OCTOBER_QUESTIONS, saying, TALK_QUESTIONS, readerOf, readingOf, type Talk, type TalkReader } from "../../src/exercise/talk.ts";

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

/** What Jev answered on 2026-12-28 to the lines that a player's evenings went wrong upon (docs/review/inn-players.md): the likeliest acts, and what is given beside them. */
type Odds = Record<string, number>;
const likeliest = (p: Odds) => Object.entries(p).reduce((a, b) => (b[1] > a[1] ? b : a))[0];
const of = (p: Odds) => ({ choice: likeliest(p), probabilities: p });
const jev = (act: Odds, push: Odds, about: Odds, harsh: number, words: number) => ({ act: of(act), push: of(push), about: of(about), harsh, words }) as unknown as Answers<typeof OCTOBER_QUESTIONS>;
/** A reader that answers each of these lines so, and is asked no other. */
const stand = (lines: Record<string, ReturnType<typeof jev>>): TalkReader => readerOf(async (about) => { const a = lines[(about as { captain_answers: string }).captain_answers]; if (!a) throw new Error(`not asked: ${JSON.stringify(about)}`); return a as never; });
const spoken = (t: Talk) => t.now.map((l) => l.words).join("\n");
const lastly = (): Talk => { let t = innOpened(newCareer("Thomas Hale")); for (const act of ["praises", "promises", "jokes", "jokes"] as const) if (t.at !== "time") t = saying(t, { act, push: act === "promises" ? "flag" : "none", about: "other" }, act); return t; };

describe("something said and something asked, in one breath", () => {
  const DEVIL = "I should mind it like the devil.", ASKS = "Will you not give me one year more in the Pelican, and then go with my blessing?", kindly = jev({ "asks-to-stay": 0.9 }, { stay: 1 }, { offer: 0.84 }, 0.3, 0.8);
  it("is a request to stay, if that is what was asked, whatever the first half of it sounds like alone", async () => {
    const t = lastly(); expect(t.at).toBe("time");
    const after = (await hear(t, `${DEVIL} ${ASKS}`, stand({ [DEVIL]: jev({ orders: 0.67, "asks-to-stay": 0.14 }, { stay: 0.86 }, { offer: 0.9 }, 0.37, 0.7), [ASKS]: jev({ "asks-to-stay": 0.63, asks: 0.2 }, { stay: 0.99 }, { offer: 0.82 }, 0.03, 0.8), [`${DEVIL} ${ASKS}`]: kindly })))!;
    expect(after.end).toBe("parts"); expect(after.refusedOnce).toBe(false); expect(spoken(after)).not.toMatch(/Aye aye/);
  });
  it("is no refusal when nothing in it refuses him: a question is a question (played on the page, 2026-12-29)", async () => {
    const no: TalkReader = async () => ({ reading: { act: "orders", push: "stay", about: "other" }, sure: true });
    for (const line of ["Before you pack your chest, who's going to look after my ship?", "That's a hard thing to ask of me. What would you have done with her if you'd stayed? And do you even like admirals?"]) {
      const after = (await hear(lastly(), line, no))!; expect(after.refusedOnce, line).toBe(false); expect(after.end, line).toBeUndefined(); expect(spoken(after), line).not.toMatch(/Aye aye/);
    }
    for (const line of ["Do you suppose I can spare you? You will stay.", "Would you go against my order?"]) expect((await hear(lastly(), line, no))!.refusedOnce, line).toBe(true);
  });
  it("is an order still, if the whole of it is one", async () => {
    const said = "No, I cannot spare you, and there is an end of it.", asks = "Would you really leave me?", order = jev({ orders: 1 }, { stay: 1 }, { offer: 0.6 }, 0.1, 0.8);
    expect((await hear(lastly(), `${said} ${asks}`, stand({ [said]: order, [asks]: jev({ "asks-to-stay": 0.6 }, { stay: 0.9 }, { offer: 0.7 }, 0.1, 0.8), [`${said} ${asks}`]: order })))!.end).toBe("slips");
  });
  it("is answered in both its halves when the second is only a question", async () => {
    const said = "I should be a poor friend to tell you to stay for my sake.", asks = "But what sort of admiral is he?";
    let t = innOpened(newCareer("Thomas Hale")); t = saying(t, { act: "jokes", push: "none", about: "other" }, "Well.");
    const after = (await hear(t, `${said} ${asks}`, stand({ [said]: jev({ frees: 0.8 }, { flag: 0.97 }, { offer: 0.82 }, 0.02, 0.86), [asks]: jev({ asks: 1 }, { none: 0.92 }, { admiral: 0.76 }, 0.03, 0.89) })))!;
    expect(spoken(after)).toMatch(/For me to say[\s\S]*in his light/);
  });
});

describe("the dead, spoken of at the inn", () => {
  const lost = () => { const c = newCareer("Thomas Hale"); happened(c, { when: "first-command", kind: "people-lost", facts: { killed: 15, wounded: 38 } }); return innOpened(c); };
  const GRIEF = "Fifteen men killed, Mr Ashby. I keep thinking of them.", BEAR = "How do you bear it, the men we lost?";
  const reader = stand({ [GRIEF]: jev({ "off-subject": 0.45, "puts-off": 0.22, weighs: 0.15, owns: 0.11 }, { none: 0.89 }, { dead: 0.89, letter: 0.11 }, 0.03, 0.62), [BEAR]: jev({ asks: 0.86 }, { none: 0.61, stay: 0.29 }, { dead: 0.96 }, 0.07, 0.3) });
  it("are the subject, and not away from it, though nothing was asked", async () => { const t = (await hear(lost(), GRIEF, reader))!; expect(spoken(t)).not.toMatch(/see to it/); expect(spoken(t)).toMatch(/by heart/); });
  it("are counted: he does not call it lucky when men were killed", async () => { const t = (await hear(lost(), BEAR, reader))!; expect(spoken(t)).not.toMatch(/lucky/); expect(spoken(t)).toMatch(/I wrote out the list/); });
  it("are answered for a second time when they are spoken of a second time", async () => { const t = (await hear((await hear(lost(), BEAR, reader))!, GRIEF, reader))!; expect(spoken(t)).toMatch(/Mr Rennie/); expect(spoken(t)).not.toMatch(/see to it/); });
});

describe("a long speech", () => {
  const LONG = "I have been thinking of the whole of this day, and of the ship, and of what my father would have said of it. ".repeat(12), END = "You are free to go, and you have my good will.";
  it("is answered by what it comes to at the end, and stands in the talk as it was said; and the captain is told so", async () => {
    let read = "", t = innOpened(newCareer("Thomas Hale")); t = saying(t, { act: "jokes", push: "none", about: "other" }, "Well.");
    const after = (await hear(t, LONG + END, async (_t, words) => { read = words; return { reading: { act: "frees", push: "none", about: "other" }, sure: true }; }))!;
    expect(read.length).toBeLessThanOrEqual(1200); expect(read).toMatch(/^I have been thinking[\s\S]*my good will\.$/);
    expect(after.log.at(-1)!.words).toBe((LONG + END).trim()); expect(after.now[0]).toMatchObject({ who: "", words: expect.stringMatching(/hears you out/) }); expect(spoken(after)).toMatch(/For me to say/);
  });
  it("is not remarked on when it is short enough to be read whole", async () => { expect(spoken((await hear(innOpened(newCareer("Thomas Hale")), END, async () => ({ reading: { act: "frees", push: "none", about: "other" }, sure: true })))!)).not.toMatch(/hears you out/); });
});
