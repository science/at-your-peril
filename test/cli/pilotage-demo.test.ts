/**
 * The pilotage trial's demo script (the-coast.md, CS12): played through the REPL as a player would type it. The
 * captain reads his orders, makes sail and has the master make for the roads; when the master hands back the helm off
 * the berth, he comes to an anchor, and the trial is judged.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute } from "../../src/cli/session.ts";

describe("the pilotage trial played through (CS12)", () => {
  it("into Erquy roads by the master's way, brought up afloat, accomplished", () => {
    const s = createSession(SCENARIOS.pilotage!.create(1), { scenario: "pilotage", seed: 1, autoPause: "normal" });
    const said: string[] = [];
    const say = (line: string) => { const out = execute(s, line).join("\n"); said.push(out); return out; };

    expect(say("orders")).toContain("bring her to an anchor, within two cables of it, where she will lie afloat at low water");
    say("make sail plain sail");
    expect(say("make for Erquy roads")).toContain("Master: Make for Erquy roads, aye aye, sir.");
    // The lead goes of itself in pilot water; the master hands back the helm off the berth.
    let handed = false;
    for (let i = 0; i < 40 && !handed; i++) handed = say("wait 2").includes("The helm is yours, sir");
    expect(handed).toBe(true);
    expect(said.join("\n")).toContain("Master: I've a man in the chains, sir.");
    expect(say("come to an anchor")).toContain("I'll bring her to here");
    let done = "";
    for (let i = 0; i < 10 && !done; i++) done = say("wait 1").match(/Finished, sir! .*/)?.[0] ?? "";
    expect(done).not.toBe("");
    const course = say("course");
    expect(course).toContain("(brought up)");
    expect(course).toMatch(/result: accomplished/);
    expect(said.join("\n")).not.toMatch(/aground|takes the ground|bilged/i);
  });
});
