/** Mr Ashby's talk from the command line: in words, and a frame a line. */
import { expect, it } from "vitest";
import { asText, frameLine, openTalk, step } from "../../src/cli/talk.ts";
import { talkFrame, type TalkReader } from "../../src/exercise/talk.ts";

const start = (...args: string[]) => openTalk(args);

it("opens by the letter, the regard and the killed it is given", () => {
  expect(start("--letter", "blamed", "--regard", "2", "--killed", "3").talk).toMatchObject({ letter: "blamed", killed: 3, pulls: { trust: 0 } });
  expect(start().talk).toMatchObject({ letter: "named", killed: 0 });
  expect(() => start("--letter", "burnt")).toThrow(/praised/);
  expect(() => start("--regard", "x")).toThrow(/--regard/);
});

it("takes a bare number for a choice, and says so when there is none such", async () => {
  const s = await step(start(), "2");
  expect(s.talk.at).toBe("offer");
  expect(talkFrame(s.talk).log.at(-1)!.words).toBe("You did not ask me here to talk about a letter.");
  const no = await step(s, "4");
  expect(no.talk).toEqual(s.talk);
  expect(no.stop).toMatch(/1, 2 or 3/);
  expect((await step(no, "1")).stop).toBeUndefined();
});

it("cannot read the captain's own words without a key, and the choices stand", async () => {
  const s = await step(start(), "=What do you want?");
  expect(s.talk).toEqual(start().talk);
  expect(s.stop).toMatch(/key/);
});

it("gives them to a reader when there is one, a number too when it is marked as words", async () => {
  const heard: string[] = [];
  const reader: TalkReader = async (_t, words) => { heard.push(words); return { reading: { act: "jokes", push: "none", about: "other" }, sure: true }; };
  let s = await step(start(), "=2", reader);
  s = await step(s, "Who will I blame for the gig?", reader);
  expect(heard).toEqual(["2", "Who will I blame for the gig?"]);
  expect(s.talk.at).toBe("doubt");
});

it("writes one frame to a line, with whole sayings to choose from, and the end at the last", async () => {
  let s = start("--letter", "praised");
  const first = frameLine(s);
  expect(first).not.toContain("\n");
  expect(JSON.parse(first)).toMatchObject({ where: "inn", hour: "day", harbour: "flagship-lying", choices: ["It was no more than the truth, Mr Ashby.", expect.any(String), expect.any(String)] });
  while (!s.talk.end) s = await step(s, "2");
  const last = JSON.parse(frameLine(s));
  expect(last).toMatchObject({ beat: "done", end: s.talk.end });
  expect(last.lines.length).toBeGreaterThan(0);
  expect(last.choices).toBeUndefined();
});

it("reads as a page in the terminal", async () => {
  const s = await step(start(), "1");
  const text = asText(s).join("\n");
  expect(text).toMatch(/^You: "It was no more than the truth, Mr Ashby\."/);
  expect(text).toMatch(/1\. And what do you want, Mr Ashby\?/);
  for (const l of text.split("\n")) expect(l.length).toBeLessThanOrEqual(100);
});

it("is told, in the letter's word, that his step was asked for and how that was answered", () => {
  expect(start("--letter", "praised-sent").talk).toMatchObject({ letter: "praised", spring: "sent" }); expect(start("--letter", "blamed-refused").talk).toMatchObject({ letter: "blamed", spring: "refused" });
  expect(start("--letter", "praised").talk.spring).toBeUndefined(); expect(() => start("--letter", "praised-lost")).toThrow(/-sent or -refused/);
});
