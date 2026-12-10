/**
 * Following the cutter, played through the REPL as a player would type it
 * (docs/design/the-boat-ahead.md, C5b and C5c): hoist her out, send her away, keep station two
 * cables astern of her, hand the helm to the officer of the watch with "follow her motions", lie to
 * astern of her when she lowers her sails, recall her and hoist her in. On the way the lookout hails
 * each of her signals and the signal midshipman reads, answers and reports it (G2 and G3).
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

describe("following the cutter, played through the REPL", () => {
  it("hoist her out, send her away, follow her round her course, lie to by her, recall her and hoist her in", () => {
    const s = createSession(frigateAtSea({ preset: "topsails", speedKn: 3, windKn: 12, heading: 60, seed: 1 }));
    const w = s.clock.world;
    const range = () => Math.hypot(boatVessel(w)!.ship.x - ours(w).ship.x, boatVessel(w)!.ship.y - ours(w).ship.y);
    const log: string[] = [];

    // 1. Heave to, hoist her out, and send her away.
    say(s, "heave to", log);
    until(s, "wait 1", () => has(log, /Hove to, sir\./), log, 10);
    expect(say(s, "hoist out the cutter", log)).toMatch(/^First lieutenant: Hoist out the cutter, aye aye, sir\./);
    until(s, "wait 1", () => has(log, /The cutter's in the water, sir/), log, 20);
    until(s, "wait 1", () => /lies alongside under our lee, manned/.test(say(s, "status", log)), log, 5);
    expect(say(s, "away the cutter, lead us", log)).toMatch(/^First lieutenant: Away the cutter, aye aye, sir\./);
    until(s, "wait 1", () => has(log, /The cutter's away, sir\./), log, 5);

    // 2. The master keeps station astern of her: he fills, judges her speed, and reports on station.
    let from = log.length;
    expect(say(s, "keep station two cables astern of the cutter", log)).toBe("Master: Keep station 2 cables astern of the cutter, aye aye, sir. I have the ship now, sir. I shall have her course and speed in a few seconds."); // she is only just away, and the watch has had her in sight under a minute
    expect(ours(w).crew.manoeuvre).toBeNull();
    until(s, "wait 1", () => has(log, /On station, sir: two cables astern of the cutter\./, from), log, 20);
    expect(has(log, /I make the cutter .* knots, sir, steering /, from)).toBe(true);
    // Her signal for the first turn is seen, read and answered, and its executive reported (on the way to the
    // station or, now that the master takes it up briskly, a minute or two after).
    until(s, "wait 1", () => has(log, /The cutter's preparative is down, sir/, from), log, 10);
    expect(has(log, /Lookout: Deck there! The cutter's made a signal\./, from)).toBe(true);
    expect(has(log, /Signal midshipman: Signal from the cutter, sir: number \d\d, alter course in succession, \w+ points to (starboard|larboard)\. I have answered it\./, from)).toBe(true);
    expect(has(log, /Signal midshipman: The cutter's preparative is down, sir: she alters course\./, from)).toBe(true);
    expect(say(s, "status", log)).toMatch(/keep station 2 cables astern of the cutter/);
    expect(range()).toBeGreaterThan(1.5 * CABLE);
    expect(range()).toBeLessThan(2.7 * CABLE);

    // 3. "Follow her motions": the officer of the watch has the helm, at the master's distance.
    from = log.length;
    // With the order, what the watch makes of her now (some minutes since the master last said it).
    expect(say(s, "follow her motions", log)).toMatch(/^Master: Follow the cutter's motions, 2 cables astern of her, aye aye, sir\. I make her [a-z ]+ knots, steering [NSEW][A-Za-z ]*\.$/);
    expect(ours(w).crew.station).toMatchObject({ late: 30, at: { astern: 2 * CABLE } });
    expect(say(s, "status", log)).toMatch(/follow the cutter's motions, 2 cables astern of her/);

    // 4. At the end of her course she lowers her sails; we heave to astern of her.
    until(s, "wait 1", () => has(log, /The cutter has lowered her sails, sir: she lies to, waiting for our signal/, from), log, 40);
    expect(has(log, /Signal midshipman: Signal from the cutter, sir: number 70, my course is completed: prepare to hoist me in\. I have answered it\./, from)).toBe(true);
    expect(has(log, /cannot make it out|could not read it/)).toBe(false); // in her wake on a reach her flags show well
    until(s, "wait 1", () => has(log, /Hove to, sir\./, from), log, 10);
    expect(has(log, /The cutter lies to, sir: I'll heave to here, astern of her\./, from)).toBe(true);
    expect(range()).toBeGreaterThan(40);
    expect(has(log, /run down|struck|fouled/i)).toBe(false);

    // 5. Recall her; she comes alongside and is hoisted in.
    from = log.length;
    expect(say(s, "recall the cutter", log)).toBe("First lieutenant: Recall the cutter, aye aye, sir. Her pendant over the weft, at the main.");
    until(s, "wait 1", () => has(log, /The cutter's alongside, sir, on her boat rope\./, from), log, 30);
    expect(has(log, /Signal midshipman: The cutter answers our recall, sir\./, from)).toBe(true);
    expect(has(log, /The cutter's alongside, sir, on her boat rope\./, from)).toBe(true);
    expect(say(s, "hoist in the cutter", log)).toMatch(/^First lieutenant: Hoist in the cutter, aye aye, sir\./);
    until(s, "wait 1", () => has(log, /The cutter's stowed, sir\./, from), log, 10);
    expect(has(log, /The cutter's stowed, sir\./, from)).toBe(true);
    expect(boatVessel(w)).toBeNull();
    expect(ours(w).crew.station).toBeNull();
    expect(say(s, "status", log)).not.toMatch(/cutter/);
  });
});
