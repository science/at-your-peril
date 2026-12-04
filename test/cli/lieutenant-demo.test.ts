/**
 * The first lieutenant's demo (docs/design/first-lieutenant.md, "Demo"), played through the REPL as
 * a player would type it: the acceptance test for L0 to L4.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { createTrial } from "../../src/exercise/trials.ts";

const play = (trial: string) => {
  const s = createSession(createTrial(trial), { scenario: trial, seed: 1 });
  return { s, say: (line: string) => execute(s, line).join("\n") };
};
const lieutenant = (out: string) => out.split("\n").filter((l) => l.includes("First lieutenant:"));

describe("the first lieutenant's demo", () => {
  it("the narrows: steering at No. 1, he warns three minutes out; told no, the officer of the watch cries out; rounding it, nothing is touched", () => {
    const { s, say } = play("narrows");
    say("steer 132"); // straight down the line of buoys, at No. 1
    const warned = say("wait 15");
    expect(lieutenant(warned)).toEqual([expect.stringMatching(
      /First lieutenant: No\. 1 is right ahead, sir, and closing\. On this heading I make it we'll run it down\. Shall I have the master take her round it, leaving it to larboard\?$/,
    )]);
    expect(warned).toMatch(/⚑ Shall the master round No\. 1 to larboard\? \(yes; no; or a new order\)$/);
    expect(say("no")).toBe("Aye aye, sir.");
    // Two minutes from it, a level worse, he warns once more.
    const again = say("wait 15");
    expect(lieutenant(again)).toEqual([expect.stringMatching(/No\. 1 is right ahead, sir/)]);
    expect(say("no")).toBe("Aye aye, sir.");
    const cry = say("wait 15");
    expect(cry).toMatch(/No\. 1 close aboard, right ahead, sir! Her course will touch it\./);
    expect(cry).toMatch(/⚑ Your orders, sir\?/);
    expect(say("round no. 1")).toMatch(/^Round No\. 1/);
    const after = say("wait 5");
    expect(after).not.toMatch(/We've (run down|struck|touched)|scraped/);
    expect(s.clock.world.exercise!.progress.penalties).toBe(0);
  });

  it("the narrows again: yes, and the master takes her round No. 1 clear", () => {
    const { s, say } = play("narrows");
    say("steer 132");
    say("wait 15");
    expect(say("yes")).toMatch(/^Round No\. 1/);
    const after = say("wait 10");
    expect(after).toMatch(/No\. 1 rounded, sir/);
    expect(s.clock.world.exercise!.progress.penalties).toBe(0);
  });

  it("windward and leeward: overstanding the gate he suggests going about; hove to, he says she makes no ground; the master sails it", () => {
    const { say } = play("windward-leeward");
    say("make sail all plain sail");
    say("full and by on the starboard tack");
    const over = say("wait 15");
    expect(lieutenant(over)).toEqual([expect.stringMatching(/I believe we've overstood the gate a little, sir\. She'd fetch it on the other tack now\. Shall we go about\?$/)]);
    expect(over).toMatch(/⚑ Shall we go about\?/);
    expect(say("no")).toBe("Aye aye, sir.");
    // She stands on; he speaks again only as she stands on a good deal further, and never of it as "no ground made".
    const on = say("wait 10");
    expect(lieutenant(on).every((l) => /overstood/.test(l))).toBe(true);
    say("heave to");
    const hove = say("wait 15");
    expect(lieutenant(hove)).toEqual([expect.stringMatching(/We're not closing the gate, sir: she's hove to, and the clock running\. Shall the master sail the rest of the course\?$/)]);
    expect(say("yes")).toMatch(/^Sail the course, aye aye, sir/);
    expect(lieutenant(say("wait 10"))).toEqual([]);
  });
});
