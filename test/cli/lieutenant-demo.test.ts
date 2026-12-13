/**
 * The first lieutenant's demo (docs/design/first-lieutenant.md, "Demo"), played through the REPL as
 * a player would type it: the acceptance test for L0 to L4. The master speaks of dangers on the
 * course; the first lieutenant of the captain's aims (the 1808 Regulations).
 */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { createTrial } from "../../src/exercise/trials.ts";

const play = (trial: string) => {
  const s = createSession(createTrial(trial), { scenario: trial, seed: 1 });
  return { s, say: (line: string) => execute(s, line).join("\n") };
};
const lieutenant = (out: string) => out.split("\n").filter((l) => l.includes("First lieutenant:") && l.endsWith("?"));
const master = (out: string) => out.split("\n").filter((l) => l.includes("Master:") && l.endsWith("?")); // his questions: every line of his names him

describe("the first lieutenant's demo", () => {
  it("the narrows: steering at No. 1, the master warns three minutes out and again at two; told no, the officer of the watch cries out; rounding it, nothing is touched", () => {
    const { s, say } = play("narrows");
    say("steer 132"); // straight down the line of buoys, at No. 1
    const warned = say("wait 15");
    expect(master(warned)).toEqual([expect.stringMatching(
      /Master: No\. 1 is right ahead, sir\. As she lies, I fear we shall run on board of it\. Shall we take her round it, leaving it to larboard, sir\?$/,
    )]);
    expect(warned).toMatch(/⚑ Answer the master: yes; no; or a new order$/);
    expect(say("no")).toBe("Master: Aye aye, sir. We'll not round No. 1 to larboard.");
    // Two minutes from it, a level worse, he warns once more.
    const again = say("wait 15");
    expect(master(again)).toEqual([expect.stringMatching(/No\. 1 is right ahead, sir/)]);
    expect(say("no")).toBe("Master: Aye aye, sir. We'll not round No. 1 to larboard.");
    const cry = say("wait 15");
    expect(cry).toMatch(/No\. 1 close aboard, right ahead, sir! Her course will touch it\./);
    expect(cry).toMatch(/⚑ Officer of the watch: Your orders, sir\?/);
    expect(say("round no. 1")).toMatch(/^Master: Round No\. 1/);
    const after = say("wait 5");
    expect(after).not.toMatch(/We've (run down|struck|touched)|scraped/);
    expect(s.clock.world.exercise!.progress.penalties).toBe(0);
  });

  it("the narrows again: yes, and the master takes her round No. 1 clear", () => {
    const { s, say } = play("narrows");
    say("steer 132");
    say("wait 15");
    expect(say("yes")).toMatch(/^Master: Round No\. 1/);
    const after = say("wait 10");
    expect(after).toMatch(/No\. 1 rounded, sir/);
    expect(s.clock.world.exercise!.progress.penalties).toBe(0);
  });

  it("windward and leeward: overstanding the gate the master suggests going about; hove to, the first lieutenant says she makes no ground; the master sails it", () => {
    const { say } = play("windward-leeward");
    say("make sail all plain sail");
    say("full and by on the starboard tack");
    const over = say("wait 15");
    // His words grow with how far she has stood on past the lay line before he speaks.
    expect(master(over)).toEqual([expect.stringMatching(/(I believe we have stood on a little|We have stood on) too far, sir\. She would fetch the gate on the other tack now\. Shall we go about, sir\?$/)]);
    expect(over).toMatch(/Shall we go about, sir\?\n[\s\S]*⚑ Answer the master: yes; no; or a new order/);
    expect(say("no")).toBe("Master: Aye aye, sir. We'll not come about.");
    // She stands on; he speaks again only as she stands on a good deal further, and never of it as "no ground made".
    const on = say("wait 10");
    expect(lieutenant(on)).toEqual([]);
    expect(master(on).every((l) => /stood on/.test(l))).toBe(true);
    say("heave to");
    const hove = say("wait 15");
    expect(lieutenant(hove)).toEqual([expect.stringMatching(/First lieutenant: We gain nothing on the gate, sir: she's hove to, and the clock running\. Shall the master sail the rest of the course, sir\?$/)]);
    expect(say("yes")).toMatch(/^First lieutenant: Sail the course, aye aye, sir/);
    expect(lieutenant(say("wait 10"))).toEqual([]);
  });
});
