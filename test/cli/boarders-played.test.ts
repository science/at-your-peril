/**
 * The fights that the browser tests play from the deck page (test/support/boarders-scripts.ts), played on the session with no page, so that staging runs them: each order is taken, each
 * thing waited for is said, and the fight is told to its end (docs/design/boarding-while-fighting.md).
 */
import { describe, expect, it } from "vitest";
import { boardersLevel } from "../../src/cli/boarders-level.ts";
import { alertsOf, createSession, submit } from "../../src/cli/session.ts";
import { pause } from "../../src/time/controller.ts";
import { SCRIPTS, type Captain, type Script } from "../support/boarders-scripts.ts";

/** A captain with no page: what the page would show him is asked of the session. */
function captain(script: Script): Captain & { all(): string } {
  const s = createSession(boardersLevel(script.seed, script.repel ? { repel: true } : {}), { scenario: script.repel ? "boarders-repel" : "boarders", seed: script.seed, autoPause: "normal" });
  pause(s.clock); let all = "";
  const c: Captain & { all(): string } = {
    all: () => all,
    say: async (line) => {
      if (s.dayEnded) throw new Error(`the level is over already, before "${line}"`);
      const said = (await submit(s, line)).join("\n"); all += `\n> ${line}\n${said}`; return said;
    },
    answers: async () => alertsOf(s).flatMap((a) => a.answers),
    press: async (answer) => { expect(await c.answers(), `an answer "${answer}"`).toContain(answer); return c.say(answer); },
    until: async (words, most = 40, meanwhile) => {
      let said = "", before = "";
      for (let i = 0; i < most && !words.test(said) && !s.dayEnded; i++) {
        if (meanwhile) await meanwhile();
        const more = await c.say("next");
        if (more === before) break; // he is told the same again, and it is for him to say
        said += `\n${before = more}`;
      }
      expect(said).toMatch(words); return said;
    },
    moment: async () => {},
  };
  return c;
}

describe("the brig boarded, or boarding us, by the browser tests' own scripts", () => {
  for (const script of SCRIPTS) it(script.it, async () => {
    const c = captain(script); await script.play(c);
    expect(c.all()).toMatch(/killed/); expect(c.all()).not.toMatch(/don't understand/);
  });
});
