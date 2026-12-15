/**
 * The sea-trials acceptance test: "windward and leeward" played through the REPL as a player
 * would type it, with a blunder at the weather mark (passing it the wrong way round) and the
 * master unwinding it (docs/design/milestone-1.5-sea-trials.md, "Demo script").
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";

const say = (s: Session, line: string, log: string[]) => {
  const out = execute(s, line);
  log.push(`> ${line}`, ...out);
  return out;
};
const until = (s: Session, cmd: string, done: () => boolean, log: string[], limit = 40) => {
  for (let i = 0; i < limit && !done(); i++) say(s, cmd, log);
};
const has = (log: string[], re: RegExp, from = 0) => log.slice(from).some((l) => re.test(l));

describe("sea trials, played through the REPL", () => {
  it("windward and leeward: start, a wrong-side pass at No. 1 unwound, the gate, the finish against par", () => {
    // At seed 1 again since T56 (T50 moved it to seed 4): the master's turn to unwind the wrong-side pass carried her
    // within 15 m of No. 1, his choice of tack close aboard a mark not looking at where the turn carried her. He now
    // looks ahead along the turn and along the tack she is on, and keeps clear (src/crew/look-ahead.ts).
    const s = createSession(SCENARIOS["windward-leeward"]!.create(1));
    const w = s.clock.world, ex = w.exercise!;
    if (ex.kind !== "course") throw new Error("a course trial");
    const log: string[] = [];

    // 1. The course and the marks, before the clock starts.
    expect(say(s, "course", log).join("\n")).toMatch(/No\. 1, to larboard/);
    expect(say(s, "course", log).join("\n")).not.toMatch(/\bpar\b/); // never shown (the user, 2026-12-11)
    expect(say(s, "marks", log).join("\n")).toMatch(/No\. 1 \(a red can buoy\)/);

    // 2. Plain sail; the master takes her over the line and up through the gate; then up to No. 1.
    say(s, "make sail plain sail", log);
    say(s, "sail the course", log);
    until(s, "next 10", () => ex.progress.leg >= 1, log);
    expect(has(log, /across the line/)).toBe(true);
    expect(has(log, /Through the gate/)).toBe(true);
    say(s, "make for no. 1", log);
    until(s, "next 10", () => !ours(w).order, log);
    expect(Math.hypot(ours(w).ship.x - w.objects.find((o) => o.id === "1")!.x, ours(w).ship.y - w.objects.find((o) => o.id === "1")!.y)).toBeLessThan(400);

    // 3. A blunder: keep going round it to starboard (clockwise) until she has passed it the wrong way.
    const blunder = log.length;
    for (let i = 0; i < 4 && !has(log, /wrong side of No\. 1/, blunder); i++) {
      say(s, "round no. 1 to starboard", log);
      until(s, "next 10", () => !ours(w).order, log);
    }
    expect(has(log, /wrong side of No\. 1/, blunder)).toBe(true);
    expect(ex.progress.leg).toBe(1);
    expect(ex.progress.net).toBe(-1);

    // 4. The master unwinds it, rounds it properly, and sails the rest of the course.
    const mend = log.length;
    say(s, "sail the course", log);
    until(s, "next 20", () => ex.progress.finished, log);
    expect(has(log, /No\. 1 rounded, sir/, mend)).toBe(true);
    expect(has(log, /No\. 1 close aboard/, mend)).toBe(false); // the officer of the watch never sees her course touch it (T56)
    expect(has(log, /Through the gate/, mend)).toBe(true);
    expect(has(log, /\] Master: Finished, sir. .*(inside|outside) the 2½ hours allowed/, mend)).toBe(true);
    expect(ex.progress.splits.map((x) => x.leg)).toEqual([0, 1, 2]);
    expect(ex.progress.penalties).toBe(0); // the master touched nothing
    expect(say(s, "course", log).join("\n")).toMatch(/finish: .*\(finished\)/);
    // The unwinding cost time, so the course command gives the result and its grade.
    expect(say(s, "course", log).join("\n")).toMatch(/result: (accomplished, (satisfactory|creditable|highly creditable)|not accomplished, outside the time)/);
  });
});
