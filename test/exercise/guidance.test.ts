/** What a player is told of how the game is commanded, as the training begins (the user, 2026-12-31), and how a talk is carried on; and nothing of what machine reads him. */
import { describe, expect, it } from "vitest";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { openCareer } from "../../src/cli/career-flow.ts";
import { startLevel } from "../../src/cli/game.ts";
import { EXAMPLES, HOW_YOU_COMMAND, howToSpeak } from "../../src/exercise/guidance.ts";
import { LESSONS } from "../../src/learn/lessons.ts";

const told = HOW_YOU_COMMAND.join(" ");

describe("how the ship is commanded", () => {
  it("says that he gives orders, how they are written, and what an officer does with one that he cannot make out", () => {
    for (const w of [/command/, /officers and crew carry them out/, /plain English/, /ask what you meant/]) expect(told).toMatch(w);
  });
  it("is read as the first lesson begins, and not in the career, between two missions", () => {
    const st = startLevel("learn-talk", { seed: 1, autoPause: "normal", station: null, save: null, players: true, par: false }); if ("error" in st) throw new Error(st.error);
    // On a sheet of its own, and not in the book, which is a narrow column: there it pushed the first thing to be done out of sight.
    expect(st.session.readings).toMatchObject([{ unasked: true, shut: "Go on deck" }]); expect(st.session.readings[0]!.lines.join(" ").replace(/ +/g, " ")).toBe(HOW_YOU_COMMAND.join("  ").replace(/ +/g, " "));
    expect(st.lines.slice(0, st.session.readings[0]!.lines.length)).toEqual(st.session.readings[0]!.lines); expect(LESSONS[0]!.opening.join(" ")).not.toMatch(/plain English/);
    expect(openCareer({ where: "(memory)", load: () => null, save: () => {} }).lines.join(" ")).not.toMatch(/plain English/);
  });
  it("names no service, no key and no wording that is sent anywhere", () => {
    expect([told, howToSpeak(true), howToSpeak(false)].join(" ")).not.toMatch(/Jev|Claude|\bkeys?\b|\bsent\b|wording/);
  });
  it("gives examples that the game reads with nobody to ask, in the lesson itself", () => {
    const w = LESSONS[0]!.create(1);
    for (const line of EXAMPLES) { expect(told).toContain(`"${line}"`); expect(interpretOffline(line, contextFor(w)).reply.kind, line).toBe("directive"); }
  });
});

describe("how a talk is carried on", () => {
  it("offers his own words only where somebody can read them", () => { expect(howToSpeak(true)).toMatch(/in your own words/); expect(howToSpeak(false)).not.toMatch(/own words/); });
});
