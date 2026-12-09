/**
 * "What was her signal?" (the user's UAT, 2026-12-08: "what's the signal?" was turned away). The
 * signal midshipman says again the last signal made to us: its number, its words and when, and
 * whether she has carried it out; or that one is flying he has not made out; or that none has been
 * made.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { frigateAtSea } from "../orders/support.ts";

const waitFor = (s: Session, done: (out: string) => boolean, minutes: number): string => {
  let out = "";
  for (let i = 0; i < minutes; i++) { out = execute(s, "wait 1").join("\n"); if (done(out)) break; }
  return out;
};

describe("what was her signal?", () => {
  it("the midshipman says none has been made, then says again the last one read", () => {
    const s = createSession(frigateAtSea({ preset: "topsails", speedKn: 3, windKn: 12, heading: 60, seed: 1 }));
    expect(execute(s, "what's the signal?").join("\n")).toBe("Signal midshipman: No signal has been made to us, sir.");

    execute(s, "heave to");
    waitFor(s, (o) => /Hove to, sir\./.test(o), 10);
    execute(s, "hoist out the cutter");
    waitFor(s, () => /lies alongside under our lee, manned/.test(execute(s, "status").join("\n")), 20);
    execute(s, "send her away");
    const read = waitFor(s, (o) => /I have answered it\./.test(o), 15);
    const m = /Signal from the cutter, sir: (number \d\d, [^.]+)\. I have answered it\./.exec(read);
    expect(m).not.toBeNull();

    const said = execute(s, "what was her signal?").join("\n");
    expect(said).toMatch(new RegExp(`^Signal midshipman: The cutter's last signal, sir, at \\d\\d:\\d\\d: ${m![1]}\\.`));
    expect(said).toMatch(/Her preparative is still up: she has not turned yet\.$|She has turned\.$/);

    // Once she has turned, he says so.
    waitFor(s, (o) => /preparative is down/.test(o), 5);
    expect(execute(s, "midshipman, what was the signal?").join("\n")).toMatch(/She has turned\.$/);
  });
});
