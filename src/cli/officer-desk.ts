/**
 * The desk between the officers' choices (src/orders/judged.ts) and whoever judges them (docs/design/orders-as-aims.md, A7): Jev
 * (`src/command/officer-mind.ts`), or a stub in the tests. It goes as the opposing captain's desk does (captain-desk.ts):
 *
 * - A choice raised in the world is sent at once, and the clock stands still till it is answered: how fast the answer came
 *   makes no difference to the history. It stands so for `ANSWER_LIMIT_MS` at most, and then the coded rule serves.
 * - A fault, or no answer, is the coded rule's too.
 * - Every answer is written to the command log at its game time, so a replay puts it on the same choice and calls nothing.
 */
import type { OfficerMind } from "../command/officer-mind.ts";
import { answerJudgement, openJudgements, type JudgedAnswer } from "../orders/judged.ts";
import { sayMatters } from "../present/judged-words.ts";
import type { World } from "../orders/world.ts";

/** An answer as the command log keeps it. */
export interface JudgedEntry { id: number; answer: JudgedAnswer }

/** The longest the player waits for one answer (wall time, ms). ESTIMATE: Jev takes a tenth of a second or two. */
export const ANSWER_LIMIT_MS = 2000;

export interface OfficerDesk {
  mind: OfficerMind;
  sent: Set<number>;
  /** Calls `done` after so long: a timer, or the tests' own. */
  wait: (ms: number, done: () => void) => void;
  onAnswer: (t: number, entry: JudgedEntry) => void;
}

const timer: OfficerDesk["wait"] = (ms, done) => { setTimeout(done, ms).unref(); };

export function createOfficerDesk(mind: OfficerMind, onAnswer: OfficerDesk["onAnswer"], wait: OfficerDesk["wait"] = timer): OfficerDesk {
  return { mind, sent: new Set(), wait, onAnswer };
}

/** Send every choice raised and not yet sent. */
export function pollOfficers(desk: OfficerDesk, world: World): void {
  for (const j of openJudgements(world)) {
    if (desk.sent.has(j.id)) continue;
    desk.sent.add(j.id);
    sayMatters(world, j.facts);
    const settle = (a: JudgedAnswer | null) => {
      const answer: JudgedAnswer = a ?? { probs: {}, by: "rules" };
      if (answerJudgement(world, j.id, answer)) desk.onAnswer(world.t, { id: j.id, answer });
    };
    desk.wait(ANSWER_LIMIT_MS, () => settle(null));
    // Asked on a promise's turn, so that a mind that throws at once is a fault like any other.
    Promise.resolve().then(() => desk.mind.decide(structuredClone(j))).then(settle, () => settle(null));
  }
}

/** Whether game time must stand still: a choice is out, and not yet answered. */
export function officersWaiting(desk: OfficerDesk, world: World): boolean {
  pollOfficers(desk, world);
  return openJudgements(world).length > 0;
}
