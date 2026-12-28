/**
 * The career frame's demo script, its acceptance test (the-career-frame.md, "Demo script"): played through the
 * career flow and the first command's session as the terminal loop (main.ts) plays them, offline, with a save in
 * a folder of its own. A new career, a peer's younger son; the first command tried for 35 minutes and quit; the
 * skip; the interlude's choices; the career waiting at mission 2; the papers in words; the inspect command's
 * numbers.
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { flowLine, openCareer, type CareerFlow, type FlowResult } from "../../src/cli/career-flow.ts";
import { inspectCareer } from "../../src/cli/career.ts";
import { startLevel } from "../../src/cli/game.ts";
import { careerStore } from "../../src/cli/saves.ts";
import { execute } from "../../src/cli/session.ts";
import { papers } from "../../src/exercise/papers.ts";

describe("the career frame's demo", () => {
  it("a career from its birth to the orders for Jersey, by the skip", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-career-demo-"));
    const store = careerStore("hale", dir);
    const said: string[] = [];
    let flow: CareerFlow;
    const say = (line: string): FlowResult => { const r = flowLine(flow, line); said.push(...r.lines); return r; };

    // 1. Your career, with no save: his birth, then his name; the pages skipped.
    const open = openCareer(store);
    flow = open.flow;
    expect(open.lines.join("\n")).toContain("How were you born, sir?");
    say("2");
    say("Thomas Hale");
    expect(say("skip").then).toEqual({ level: "first-command" });

    // 2. The first command at seed 1: 35 minutes doing nothing useful, and quit. An honest attempt, not passed.
    const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: "hale", replay: null, dir, par: false });
    if ("error" in r) throw new Error(r.error);
    execute(r.session, "wait 35");
    execute(r.session, "quit");
    expect(r.career!.quit()).toBe("counted");

    // The career's next step: play it again, skip it, or the levels.
    const again = openCareer(store);
    flow = again.flow;
    expect(again.lines.join("\n")).toMatch(/tried once, and not yet done/);

    // 3. Skipped: the par letter, the action gazetted, and Sir Edmund sends for him.
    expect(say("2").lines.join("\n")).toMatch(/skipped, and taken to have gone fairly well[\s\S]*great satisfaction[\s\S]*The Fountain, Plymouth Dock/);
    // Mr Ashby asks to be spoken for, the afternoon of the day she is home (T210).
    expect(["1", "2", "1", "1"].map((x) => say(x).lines.join("\n")).join("\n")).toMatch(/recommend me to Sir Edmund[\s\S]*THE SUMMONS/);

    // 4. The flagship: the talk with Sir Edmund, and marines asked for; and his orders. The letters: borrow against the
    //    prize money. The dockyard: a launch, the beef condemned, and the drunk topman's grog stopped (K5c).
    say(""); for (let i = 0; i < 5; i++) say("1");
    // Mr Ashby recommended there, he sails in November, and Mr Lisle is moved up (T216).
    say(""); say(""); say("2"); say("1");
    say("2"); say("1"); say("2");
    const cabin = said.join(" ").replace(/\s+/g, " ");
    expect(cabin).toContain("have nothing to ask you about it");
    expect(cabin).toContain("Lord Hatherleigh has written to me about you");
    expect(cabin).toContain("You shall have a sergeant's party");

    // 5. Jersey (T84, T219): d'Auvergne asked for a pilot, who is taken; the passengers in the cabin, the chevalier put off,
    //    the first lieutenant told all; the pilot and the master at the chart; the evening's high water.
    let end: FlowResult = { lines: [] };
    for (const line of ["", "1", "1", "1", "1", "1", "4", "1", "5", "4", "1", "1", "1", "1"]) end = say(line);
    expect(said.join("\n")).toMatch(/MONT ORGUEIL[\s\S]*THE PASSENGERS[\s\S]*THE CHART[\s\S]*weighs from Gorey roads/);

    // 6. The orders for Jersey were read before Jersey; mission 2 begins with its landing night (mission-2-joined.md).
    expect(said.join("\n")).toMatch(/make good the hull and rigging .* to Jersey/s);
    expect(end.lines.join("\n")).toMatch(/A PARTICULAR SERVICE/);
    expect(end.then).toEqual({ level: "landing", service: true });
    for (const l of [...open.lines, ...again.lines, ...said]) expect(l.length, l).toBeLessThanOrEqual(100);

    // 7. The papers: the letters, the debt, his patron and his enemies with their causes, the launch; no number of standing.
    const c = store.load()!;
    const text = papers(c).join("\n"), flat = text.replace(/\s+/g, " ");
    expect(flat).toMatch(/22 October 1796, from Admiral Sir Edmund Carrow/);
    expect(flat).toMatch(/Your debts: £100/);
    expect(flat).toMatch(/Lord Hatherleigh, [^:]*: speaks warmly of you/);
    expect(flat).toMatch(/Sir Rowland Thorpe, [^:]*: has no good word for you\. He has not forgotten/);
    expect(flat).toMatch(/Mr Elias Brockwell, [^:]*: has no good word for you\. He has not forgotten that you had his beef surveyed/);
    expect(flat).toMatch(/You are in his debt: he lent you marines/);
    expect(flat).toMatch(/Given beyond her establishment: a larger launch/);
    expect(text.replace(/\b\d{1,2}(?= (October|November) 1796)/g, "").replace(/£[\d,]+/g, "").replace(/\b1[78]\d\d\b/g, "").replace(/\b\d{1,2}(st|nd|rd|th)\b/g, "").replace(/\d+-pounder/g, "")).not.toMatch(/\d/);

    // 8. The inspect command: the numbers the choices moved.
    const numbers = inspectCareer(c).join("\n");
    expect(numbers).toMatch(/Admiral Sir Edmund Carrow\s+\+2/); // par's +1, and +1 for the talk, which went well
    expect(numbers).toMatch(/Mr Elias Brockwell\s+-2/);
    expect(numbers).toMatch(/Mr Abel Coombe \(boatswain\)\s+\+1/); // the people's regard, for the beef
    expect(numbers).toMatch(/first-command: 1 attempt, honest, skipped$/m);
    expect(numbers).toContain("path: a-particular-service");
  });

});
