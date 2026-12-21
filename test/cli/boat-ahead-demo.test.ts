/**
 * The boat ahead, played through the REPL as a player would type it: the acceptance test of
 * docs/design/the-boat-ahead.md ("Demo script"). `npm start working-up -- --station boat`: the
 * frigate lies to by the mark boat of the second part's exercise "Follow the cutter". Hoist the
 * cutter out, send her away, follow her two cables astern through a course her officer has been
 * given, her signals hailed, read and answered; recall her when she signals it completed; hoist
 * her in. The exercise is timed from the order to hoist her out until she is stowed, the time out
 * of station added, and judged against the master's own run.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { createBoard, placeAtStation, trialInHand } from "../../src/exercise/board.ts";

const say = (s: Session, line: string, log: string[]) => {
  const out = execute(s, line);
  log.push(`> ${line}`, ...out);
  return out.join("\n");
};
const until = (s: Session, cmd: string, re: RegExp, log: string[], limit = 60) => {
  const from = log.length;
  for (let i = 0; i < limit && !log.slice(from).some((l) => re.test(l)); i++) say(s, cmd, log);
  return log.slice(from).some((l) => re.test(l));
};
const has = (log: string[], re: RegExp, from = 0) => log.slice(from).some((l) => re.test(l));

describe("the boat ahead, played through the REPL", () => {
  it("working up, the second part: hoist out the cutter, follow her and her signals, recall her, hoist her in; judged against the master", () => {
    // As `npm start working-up -- --station boat` begins.
    const w = createBoard(1, { part: 2 });
    placeAtStation(w, "boat");
    const s = createSession(w, { scenario: "working-up", seed: 1, station: "boat" });
    const log: string[] = [];

    // 1. The Port Admiral's orders name the exercise; the board shows it wanting, with its time allowed.
    expect(say(s, "orders", log)).toMatch(/2\. Follow the cutter, its start .* of the rendezvous: Lying to by the mark boat, hoist out the cutter and send her away\./);
    expect(say(s, "board", log)).toMatch(/\[ \] Follow the cutter: \w+ cables? [A-Z ]+(by [A-Z]+)?, allowed 1½ hours/);
    expect(say(s, "status", log)).toMatch(/crew: hove to/);
    expect(trialInHand(w)).toBeNull();

    // 2. Hoist out the cutter: the exercise begins of itself, by its mark boat, and the time is noted.
    expect(say(s, "hoist out the cutter", log)).toBe("First lieutenant: Hoist out the cutter, aye aye, sir. She'll be in the water and manned in eleven minutes.");
    expect(say(s, "wait 1", log)).toMatch(/I have noted the time, sir: it runs until she is stowed again\./);
    expect(trialInHand(w)).toMatchObject({ trial: "boat", progress: { started: true } });
    expect(say(s, "status", log)).toMatch(/Hoisting out the cutter: \w+( \w+)*, \w+ minutes more/);
    expect(say(s, "course", log)).toMatch(/Follow the cutter\.\n {2}1\. lying to by the mark boat, hoist out the cutter \(in hand\), and send her away\n/);
    expect(until(s, "wait 1", /The cutter's in the water, sir, manned and lying alongside under our lee\./, log, 20)).toBe(true);

    // 3. Away the cutter; the master takes station two cables astern of her.
    expect(say(s, "away the cutter, lead us", log)).toMatch(/^First lieutenant: Away the cutter, aye aye, sir\./);
    expect(until(s, "wait 1", /The cutter's away, sir\./, log, 5)).toBe(true);
    let from = log.length;
    expect(say(s, "keep station two cables astern of the cutter", log)).toBe("Master: Keep station 2 cables astern of the cutter, aye aye, sir. I have the ship now, sir. I shall have her course and speed in a few seconds."); // she is only just away, and the watch has had her in sight under a minute

    // 4. Her first signal: hailed by the lookout, read and answered by the signal midshipman, and carried out.
    expect(until(s, "wait 1", /preparative is down, sir: she alters course\./, log, 20)).toBe(true);
    expect(has(log, /Lookout: Deck there! The cutter's made a signal\./, from)).toBe(true);
    expect(has(log, /Signal midshipman: Signal from the cutter, sir: number \d\d, alter course in succession, \w+ points to (starboard|larboard)\. I have answered it\./, from)).toBe(true);
    // The officer of the watch may have her after that: "follow her motions".
    // With the order, what the watch makes of her now (some minutes since the master last said it).
    expect(say(s, "follow her motions", log)).toMatch(/^Master: Follow the cutter's motions, 2 cables astern of her, aye aye, sir\. I make her [a-z ]+ knots, steering [NSEW][A-Za-z ]*\.$/);
    expect(say(s, "course", log)).toMatch(/1\. lying to by the mark boat, hoist out the cutter \(10 minutes 30 seconds\), and send her away \(away\)\n {2}2\. follow her two cables astern, turning where she turns, and answer her signals \((in|out of) station now; .* out of it in \d+ minutes/);

    // 5. Her course completed: number 70, and she lowers her sails. Recall her; the ship lies to astern of her.
    from = log.length;
    expect(until(s, "wait 1", /number 70, my course is completed: prepare to hoist me in\. I have answered it\./, log, 40)).toBe(true);
    expect(until(s, "wait 1", /The cutter has lowered her sails, sir: she lies to, waiting for our signal/, log, 5)).toBe(true);
    // Recalled before he has come up to his station astern of her, the master gives the station up and heaves to for her.
    expect(say(s, "recall the cutter", log)).toBe(
      "First lieutenant: Recall the cutter, aye aye, sir. Her pendant over the weft, at the main.\nMaster: I'll heave to for her here, sir. I leave off keeping station on the cutter: you have the ship, sir.");
    expect(until(s, "wait 1", /The cutter's alongside, sir, on her boat rope\./, log, 30)).toBe(true);
    expect(has(log, /Hove to, sir\./, from)).toBe(true);
    expect(has(log, /Signal midshipman: The cutter answers our recall, sir\./, from)).toBe(true);

    // 6. Hoist her in: stowed, the exercise is finished, and the master says how it went.
    expect(say(s, "hoist in the cutter", log)).toMatch(/^First lieutenant: Hoist in the cutter, aye aye, sir\. She'll be on the booms in \w+ minutes\./);
    expect(until(s, "wait 1", /\] Master: Finished, sir!/, log, 12)).toBe(true);
    expect(has(log, /The cutter's stowed, sir\./, from)).toBe(true);
    const finished = log.find((l) => /\] Master: Finished, sir!/.test(l))!;
    // (T50: since the rudder's drag and the helm's dampener she keeps her station better: 33 seconds out of it at seed 1.)
    expect(finished).toMatch(/Finished, sir! 4\d minutes \d+ seconds?, and (\d+ minutes? )?\d+ seconds? for the time out of her station: \d+ minutes \d+ seconds?, inside the 1½ hours allowed\. (Smartly done|A fair time|Slow), sir/);
    expect(finished).toMatch(/She was in her station \d+ minutes \d+ seconds? of the \d+ minutes \d+ seconds? the boat led us; turned where she turned at each of her three turns; and answered each of her four signals, in \d+ seconds on the average, sir\.$/);
    expect(has(log, /run foul|We've struck|run down|scraped/i)).toBe(false);
    expect(has(log, /cannot make it out|could not read it/)).toBe(false); // in her wake on her reaches her flags show well

    // 7. The result, on the course and the board; and the first lieutenant names the station still wanting.
    const r = w.exercise!.result!;
    expect(r).toMatchObject({ trial: "boat", accomplished: true, touches: 0, lead: { turns: 3, followed: 3, signals: 4, answered: 4, blows: 0 } });
    expect(r.total!).toBeLessThan(r.par! * 1.15); // the officer of the watch is a little late with the helm: creditable
    expect(say(s, "course", log)).toMatch(/3\. when she signals her course completed, recall her and hoist her in \(5 minutes \d+ seconds\)\n[\s\S]*result: accomplished, (highly )?creditable/);
    expect(say(s, "board", log)).toMatch(/\[x\] Follow the cutter: .*, today: (highly )?creditable \(\d+ minutes \d+ seconds?\)/);
    from = log.length;
    expect(until(s, "wait 1", /First lieutenant: The hoy station lies .* of us, sir, if we mean to try it next\./, log, 6)).toBe(true);
  }, 240_000);

  // T147 fault 5 (the user's option (a)): the master asks first, and the risk is taken only when the captain says so.
  it("the single trial (npm start boat): with way on her the boat may be stove, and the captain is asked before the clock runs", () => {
    const s = createSession(SCENARIOS.boat!.create(1, { par: false }));
    const log: string[] = [];
    expect(say(s, "orders", log)).toMatch(/is to exercise her people at working with her boats[\s\S]*1\. lie to by the mark boat/);
    expect(say(s, "status", log)).toMatch(/crew: hove to/);
    say(s, "steer SE", log);
    say(s, "wait 3", log);
    expect(say(s, "hoist out the cutter", log)).toMatch(/^First lieutenant: Hoist out the cutter, aye aye, sir\. .*\nMaster: We've \w+( and a \w+)? knots of way on, sir: lowered now, the cutter may be stove against the side as she takes the water\. Shall I heave to, wait, or lower her now\?/);
    expect(say(s, "lower her now", log)).toBe("Master: Lower away, aye aye, sir: she may be stove against the side as she takes the water.");
    expect(say(s, "wait 0.1", log)).toMatch(/I have noted the time, sir/);
  }, 60_000);
});
