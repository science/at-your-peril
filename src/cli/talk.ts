/**
 * The captain's talk with Mr Ashby by itself (in-your-own-words.md, "The first lieutenant's scene"), beside the game and
 * not in it:
 *
 *   npx tsx src/cli/talk.ts [--letter praised|named|leftout|blamed|unprinted[-sent|-refused]] [--regard n] [--killed n]
 *   npx tsx src/cli/talk.ts --json ...    a frame a line on stdout, for each line read on stdin
 *
 * `-sent`, `-refused`: that letter asked Sir Edmund for a step for him too, and his name was sent up, or was not.
 *
 * A bare 1, 2 or 3 takes a written saying; anything else is the captain's own words, and a leading "=" says so of words
 * that could be taken for a number. His own words are read by Jev when there is a key (`--offline` asks nobody); without
 * one they cannot be read, and the written sayings stand. Nothing is saved.
 */
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { askJev } from "../command/ask.ts";
import { loadKeys } from "../command/keys.ts";
import { askNobody } from "../core/questions.ts";
import { happened, moveRegard } from "../exercise/career-log.ts";
import { newCareer } from "../exercise/career.ts";
import { prose } from "../exercise/scenes.ts";
import { afterwards, choose, hear, readerOf, startTalk, talkFrame, type Talk, type TalkReader } from "../exercise/talk.ts";
import type { InLetter, Spring } from "../exercise/talk-words.ts";

const LETTERS: readonly InLetter[] = ["praised", "named", "leftout", "blamed", "unprinted"];

/** How the letter spoke of him, and how the admiral answered for his step if it was asked: one word, as it stands in a page's address. */
export const letterWord = (letter: InLetter, spring?: Spring): string => (spring ? `${letter}-${spring}` : letter);
export function letterFrom(word: string): { letter: InLetter; spring?: Spring } | null {
  const [, l, spring] = /^([a-z]+)(?:-(sent|refused))?$/.exec(word) ?? [], letter = LETTERS.find((x) => x === l);
  return letter ? { letter, ...(spring ? { spring: spring as Spring } : {}) } : null;
}

/** The talk, and why the last line could not be taken, if it could not. */
export interface TalkAt { talk: Talk; stop?: string; }

/** The talk the arguments ask for, on a fresh career. */
export function openTalk(args: string[]): TalkAt {
  const given = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] ?? "" : undefined);
  const whole = (name: string) => {
    const v = given(name);
    if (v !== undefined && !/^-?\d+$/.test(v)) throw new Error(`${name} takes a whole number, not "${v}"`);
    return Number(v ?? 0);
  };
  const word = given("--letter") ?? "named", how = letterFrom(word);
  if (!how) throw new Error(`--letter takes one of ${LETTERS.join(", ")}, with -sent or -refused after it if his step was asked for, not "${word}"`);
  const career = newCareer("James Darrow", "parson");
  moveRegard(career, "first-lieutenant", whole("--regard"), happened(career, { when: "background", kind: "opening" }), "heard");
  return { talk: startTalk(career, { ...how, killed: Math.max(0, whole("--killed")) }) };
}

const NOBODY = readerOf(askNobody);

const UNREAD = "Your own words cannot be read without a key. What is written there may still be said.";
/** One of the written sayings, by its number; without anybody to read them, nothing else can be taken. */
export function chosen({ talk }: TalkAt, line: string): TalkAt {
  const s = line.trim(), n = talk.offered.length, k = Number(s);
  // An empty line shows him again where it stands.
  if (!s) return { talk };
  if (!/^\d+$/.test(s)) return { talk, stop: UNREAD };
  return k >= 1 && k <= n ? { talk: choose(talk, k - 1) } : { talk, stop: `Say ${Array.from({ length: n - 1 }, (_, i) => i + 1).join(", ")} or ${n}, or your own words.` };
}

/** One line from the captain. */
export async function step({ talk }: TalkAt, line: string, reader: TalkReader = NOBODY): Promise<TalkAt> {
  const s = line.trim();
  if (/^\d+$/.test(s)) return chosen({ talk }, s);
  const next = await hear(talk, s.replace(/^=/, ""), reader);
  return next ? { talk: next } : { talk, stop: reader === NOBODY ? UNREAD : "Your own words could not be read just now. Say it again, or take what is written there." };
}

export const frameLine = (s: TalkAt): string => JSON.stringify({ ...talkFrame(s.talk), ...(s.stop ? { stop: s.stop } : {}) });

/** The talk as it reads in the terminal: what the captain said, what is new, and what he may say. */
export function asText({ talk, stop }: TalkAt): string[] {
  const f = talkFrame(talk), last = talk.log.at(-1);
  const out = stop ? [] : [...(last ? [...prose(`You: "${last.words}"`), ""] : [f.place, ""]), ...prose(...talk.now.map((l) => l.words))];
  if (stop) out.push(...prose(stop));
  if (f.choices) out.push("", ...f.choices.flatMap((c, i) => prose(`${i + 1}. ${c}`)));
  else out.push("", "* * *", "", ...prose(...afterwards(talk)));
  return out;
}

export async function talkInn(args: string[]): Promise<void> {
  let s = openTalk(args);
  const json = args.includes("--json"), reader = !args.includes("--offline") && loadKeys().typesafe ? readerOf(askJev()) : NOBODY;
  const show = () => console.log(json ? frameLine(s) : `\n${asText(s).join("\n")}\n`);
  show();
  for await (const line of createInterface({ input: process.stdin })) {
    s = await step(s, line, reader);
    show();
    if (s.talk.end) break;
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try { await talkInn(process.argv.slice(2)); } catch (e) { console.error((e as Error).message); process.exitCode = 1; }
}
