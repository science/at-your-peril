/**
 * A night of the cliff path played through the REPL as a player would type it (docs/design/the-cliff-path.md): seed 3, three
 * lanterns that come quickly and go out four cables from the beach as the boat takes the sand.
 */
import { describe, expect, it } from "vitest";
import { cliffLevel } from "../../src/cli/cliff-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { keptGame } from "../support/kept.ts";

const say = (s: Session, line: string) => execute(s, line).join("\n");
/** Run on by "next" until a line is said, and all that was said on the way. */
function until(s: Session, words: RegExp): string {
  let said = "";
  for (let i = 0; i < 40 && !words.test(said); i++) said += `\n${say(s, "next 60")}`;
  expect(said).toMatch(words);
  return said;
}
/** The boat sent half an hour after the first light, and the lanterns gone out. */
const dark = keptGame(() => createSession(cliffLevel(3), { scenario: "cliff-path", seed: 3, autoPause: "normal" }), (s) => {
  let said = until(s, /A light on the shore/);
  // Not sent at once: she pulls in to windward in twenty-five minutes, where she took near an hour before her oars were mended (T288), and is to take the sand as the lanterns go out.
  said += say(s, "wait 33");
  expect(say(s, "answer with one light")).toMatch(/One light toward the shore/);
  expect(say(s, "land the passengers at the cove")).toMatch(/Land the passengers at the cove, aye aye/);
  said += until(s, /The light on the cliff has gone out/);
  return said;
});

describe("the cliff path, played", () => {
  it("tells the lanterns, how many, how fast, and that they have gone out, with what may be done", () => {
    const { played } = dark();
    expect(played).toMatch(/Three lanterns together on the cliff, sir.*The round carries but one, by our orders\./);
    expect(played).toMatch(/at a good pace, sir/);
    expect(played).toMatch(/If they're coming on in the dark, they'll be over the beach in [a-z-]+ minutes\./);
    expect(played).toMatch(/One light calls her off/);
  }, 120_000);
  it("called off, she brings them all back, and the letter says who they were", () => {
    const { s } = dark();
    expect(say(s, "call the boat off")).toMatch(/One light toward the shore, aye aye, sir: come off\./);
    expect(until(s, /The cutter's back/)).toMatch(/saw our light, and came off\. Nobody was landed/);
  }, 120_000);
  it("left to it, she is fired on, and one of them is taken", () => {
    const { s } = dark();
    expect(say(s, "leave her to it")).not.toMatch(/see no|don't understand/);
    const said = until(s, /a letter came from Captain d'Auvergne/);
    expect(said).toMatch(/Musketry, sir, on the beach!/);
    expect(said).toMatch(/A company of thirty was sent to the cove with three lanterns/);
    expect(said).not.toMatch(/First lieut[^\n]*Some days after/);
  }, 120_000);
});
