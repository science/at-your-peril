/**
 * Boarding the hoy, played through the REPL as a player would type it (docs/design/the-hoy.md,
 * "Demo script"): over the start line, the hoy slips and stands away; "lay her aboard"; the
 * master chases her, ranges up and reports her alongside; grapple her; boarders away; taken.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";

const say = (s: Session, line: string, log: string[]) => {
  const out = execute(s, line);
  log.push(`> ${line}`, ...out);
  return out;
};
const until = (s: Session, cmd: string, done: () => boolean, log: string[], limit = 60) => {
  for (let i = 0; i < limit && !done(); i++) say(s, cmd, log);
};
const has = (log: string[], re: RegExp, from = 0) => log.slice(from).some((l) => re.test(l));

describe("boarding the hoy, played through the REPL", () => {
  it("the start, the slip, the chase, alongside, the grapnels, the boarders, and the finish against par", () => {
    const s = createSession(SCENARIOS.hoy!.create(1));
    const w = s.clock.world, ex = w.exercise!;
    if (ex.kind !== "board") throw new Error("a boarding");
    const log: string[] = [];

    // 1. The orders: the hoy, her buoy and the start line; par from the master's own run.
    expect(say(s, "course", log).join("\n")).toMatch(/hoy[\s\S]*par: \d/);

    // 2. Beat to quarters: she will be cleared for action in six minutes, in time for the boarders.
    expect(say(s, "beat to quarters", log).join("\n")).toMatch(/Beat to quarters, aye aye, sir! She'll be cleared for action in six minutes\./);
    // Topsails, over the start line: she slips and stands away.
    say(s, "make sail topsails", log);
    say(s, "sail the course", log);
    until(s, "next 5", () => ex.progress.started, log);
    expect(has(log, /across the line/)).toBe(true);
    until(s, "next 2", () => has(log, /slipped|slips/i), log, 10);
    expect(has(log, /hoy.*(slipped|slips)/i)).toBe(true);

    // 3. Lay her aboard: the master chases her down and reports her alongside.
    const chase = log.length;
    expect(say(s, "lay her aboard", log).join("\n")).toMatch(/Lay the hoy aboard, aye aye, sir/);
    until(s, "next 5", () => has(log, /Alongside, sir/, chase), log);
    expect(has(log, /Alongside, sir, (larboard|starboard) side to/, chase)).toBe(true);
    expect(has(log, /hard/i, chase)).toBe(false); // no hard blow

    // 4. Grapple her: the grapnels go, she is made fast; boarders away; she is taken.
    expect(say(s, "grapple her", log).join("\n")).toMatch(/Grapnels away, sir!/);
    until(s, "next 1", () => ex.progress.fast, log);
    expect(ex.progress.fast).toBe(true);
    expect(has(log, /Cleared for action, sir/)).toBe(true);
    expect(say(s, "boarders away", log).join("\n")).toMatch(/Away boarders, aye aye, sir!/);
    until(s, "next 1", () => ex.progress.finished, log);
    expect(ex.progress.taken).toBe(true);
    expect(has(log, /\] Master: Finished, sir/)).toBe(true);
    expect(say(s, "course", log).join("\n")).toMatch(/\(taken\)[\s\S]*result: accomplished/);
  }, 120_000);
});
