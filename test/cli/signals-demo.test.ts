/**
 * The lookout and the signal midshipman, played through the REPL as a player would type it
 * (docs/design/the-boat-ahead.md, G3). The captain sends the cutter away and stays hove to. Her
 * first signal is read and answered. As she stands on she draws out of the range of the glass, and
 * the signal midshipman tells the captain so, says why, and asks whether to close her. Yes gives the
 * order: the master takes station astern of her, and her signals are read again.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { CABLE } from "../../src/core/units.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { ours } from "../../src/orders/world.ts";
import { frigateAtSea } from "../orders/support.ts";

const say = (s: Session, line: string, log: string[]) => {
  const out = execute(s, line);
  log.push(`> ${line}`, ...out);
  return out.join("\n");
};
const until = (s: Session, cmd: string, done: () => boolean, log: string[], limit = 60) => {
  for (let i = 0; i < limit && !done(); i++) say(s, cmd, log);
};
const has = (log: string[], re: RegExp, from = 0) => log.slice(from).some((l) => re.test(l));

describe("the signal midshipman, played through the REPL", () => {
  it("reads and answers her signals; too far off to read them he says so and why, and yes to his question closes her", () => {
    const s = createSession(frigateAtSea({ preset: "topsails", speedKn: 3, windKn: 12, heading: 60, seed: 1 }));
    const w = s.clock.world;
    const log: string[] = [];

    // 1. Heave to, hoist her out, send her away, and stay hove to.
    say(s, "heave to", log);
    until(s, "wait 1", () => has(log, /Hove to, sir\./), log, 10);
    say(s, "hoist out the cutter", log);
    until(s, "wait 1", () => has(log, /The cutter's in the water, sir/), log, 20);
    until(s, "wait 1", () => /lies alongside under our lee, manned/.test(say(s, "status", log)), log, 5);
    say(s, "away the cutter", log);

    // 2. Her first signal, three or four cables off: the lookout hails it, the midshipman reads and answers it.
    until(s, "wait 1", () => has(log, /I have answered it\./), log, 15);
    expect(has(log, /Lookout: Deck there! The cutter's made a signal\./)).toBe(true);
    expect(has(log, /Signal midshipman: Signal from the cutter, sir: number \d\d, alter course in succession, \w+ points to (starboard|larboard)\. I have answered it\./)).toBe(true);

    // 3. She stands on, and we lie where we lay. Past the reach of the glass he speaks, and proposes to close her.
    const asked = /Signal midshipman: (The cutter has made a signal, sir, but I cannot make it out|Should the cutter signal now, sir, I could not read it): she is too far off for my glass\. Shall we close her, sir\?/;
    until(s, "wait 1", () => has(log, asked), log, 40);
    expect(has(log, asked)).toBe(true);
    const range = Math.hypot(boatVessel(w)!.ship.x - ours(w).ship.x, boatVessel(w)!.ship.y - ours(w).ship.y);
    expect(range).toBeGreaterThan(5 * CABLE);
    expect(log[log.length - 1]).toBe("⚑ Signal midshipman: Shall we close her? (yes; no; or a new order)"); // the game has stopped for his question

    // 4. Yes: the master takes station two cables astern of her.
    const from = log.length;
    expect(say(s, "yes", log)).toMatch(/Keep station 2 cables astern of the cutter/);
    expect(ours(w).crew.station).toMatchObject({ vessel: "first-cutter", at: { astern: 2 * CABLE } });
    expect(ours(w).crew.manoeuvre).toBeNull();

    // 5. She lowers her sails at the end of her course; we come up and heave to astern of her.
    until(s, "wait 1", () => has(log, /Hove to, sir\./, from), log, 60);
    expect(has(log, /The cutter lies to, sir: I'll heave to here, astern of her\./, from)).toBe(true);
    expect(has(log, /run down|struck|fouled/i)).toBe(false);
  });
});
