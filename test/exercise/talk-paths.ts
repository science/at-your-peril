/** Every path of written sayings through Mr Ashby's talk, for talk.test.ts: from each letter, at three regards. */
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { choose, startTalk, talkFrame, type Talk } from "../../src/exercise/talk.ts";
import type { End, InLetter, Spring } from "../../src/exercise/talk-words.ts";

export const LETTERS: readonly InLetter[] = ["praised", "named", "leftout", "blamed", "unprinted"];
export const REGARDS = [-2, 0, 2] as const;

/** A career in which Mr Ashby stands so with the captain, and Sir Edmund so. */
export function careerOf(regard = 0, admiral = 0): Career {
  const c = newCareer("James Darrow", "parson");
  c.people.find((p) => p.role === "first-lieutenant")!.regard = regard;
  c.ashore.find((p) => p.id === "carrow")!.regard = admiral;
  return c;
}

export interface Path { letter: InLetter; regard: number; taken: number[]; talk: Talk; /** The chance of it, each saying offered as likely as another. */ chance: number; }

/** `spring`: his step was asked for in the letter, and so answered. */
export function everyPath(spring?: Spring): Path[] {
  const out: Path[] = [];
  const walk = (letter: InLetter, regard: number, talk: Talk, taken: number[], chance: number) => {
    const n = talkFrame(talk).choices?.length ?? 0;
    if (!n) { out.push({ letter, regard, taken, talk, chance }); return; }
    for (let i = 0; i < n; i++) walk(letter, regard, choose(talk, i), [...taken, i + 1], chance / n);
  };
  for (const letter of LETTERS) for (const regard of REGARDS) walk(letter, regard, startTalk(careerOf(regard), { letter, killed: 4, spring }), [], 1);
  return out;
}

export const ENDINGS: readonly End[] = ["step", "stay", "flag", "hurt"];
/** The share of each end, of the paths, or (by chance) of the plays of a captain who picks blind. */
export function shares(paths: Path[], weigh: (p: Path) => number = () => 1): Record<End, number> {
  const all = paths.reduce((n, p) => n + weigh(p), 0);
  return Object.fromEntries(ENDINGS.map((e) => [e, paths.filter((p) => p.talk.end === e).reduce((n, p) => n + weigh(p), 0) / all])) as Record<End, number>;
}
