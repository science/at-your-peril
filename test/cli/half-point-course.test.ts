/**
 * A course ordered to the half point is said back to the half point (the user's plays of 26 December: "SE half S for 2.3 miles" was answered "SE by S for 2.3 miles", and
 * "SSE half E 0.8 miles" "SSE for eight cables", though each was steered as it was ordered). A course by the whole point reads as it did.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, submit } from "../../src/cli/session.ts";
import { compassName, compassWords, courseName, courseWords, headName, headWords, POINT } from "../../src/core/angles.ts";
import { ours } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const game = (heading = 140) => { const w = start(); delete w.channel!.planning; Object.assign(ours(w).ship, { heading }); return createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }); };

describe("the name of a course", () => {
  it("is the half point where it was ordered so, and otherwise the whole point as before", () => {
    expect([courseName(140.625), courseName(151.875), courseWords(140.625)]).toEqual(["SE ½ S", "SSE ½ E", "southeast half south"]);
    for (let d = 0; d < 360; d++) { expect(courseName(d)).toBe(compassName(d)); expect(courseWords(d)).toBe(compassWords(d)); }
    for (let i = 0; i < 32; i++) expect(courseName(i * POINT)).toBe(compassName(i * POINT));
  });
  it("her head is named by her course when she is on it, and by itself when she is not", () => {
    expect([headName(142, 140.625), headName(160, 140.625), headName(142, 146.25), headName(142, null)]).toEqual(["SE ½ S", "SSE", "SE by S", "SE by S"]);
    expect(headWords(139, 140.625)).toBe("southeast half south");
  });
});

describe("said back to the captain", () => {
  it.each([["SE half S for 2.3 miles", "SE ½ S for 2.3 miles"], ["SSE half E 0.8 miles", "SSE ½ E for eight cables"], ["SE by S for 2.3 miles", "SE by S for 2.3 miles"]])("%s", (line, back) => expect(execute(game(), line).join("\n")).toContain(`Aye aye, sir: ${back}.`));
  it("on the page's path too", async () => expect((await submit(game(), "SE half S for 2.3 miles")).join("\n")).toContain("SE ½ S for 2.3 miles"));
  it("steady on it, in the status, to 'what's our heading?', and as the order in hand", () => {
    const s = game(), first = execute(s, "steer SE half S"), said = [...first, ...execute(s, "wait 6")].join("\n");
    expect(said).toMatch(/Steady, sir: SE ½ S\./);
    expect(execute(s, "status").join("\n")).toMatch(/SE ½ S \(1(?:39|4\d)°\)/);
    expect(execute(s, "what's our heading?").join("\n")).toMatch(/southeast half south, sir, and that's her course/);
    const far = game(200); execute(far, "steer SE half S"); expect(execute(far, "what's our heading?").join("\n")).toMatch(/Her course is southeast half south, and she's not on it yet/);
    execute(far, "steer SE half S for 2 miles, then heave to"); const orders = execute(far, "status").join("\n");
    expect(orders).toMatch(/SE ½ S/); expect(orders).not.toMatch(/steer SE by S/);
  });
  it("a course followed by another order, and one run on for a time", () => {
    expect(execute(game(), "make all plain sail, then steer SE half S").join("\n")).toMatch(/steer SE ½ S/);
    const s = game(); execute(s, "steer SE half S"); execute(s, "wait 3"); expect(execute(s, "go on as she is for ten minutes").join("\n")).toMatch(/SE ½ S for ten minutes/);
  });
});
