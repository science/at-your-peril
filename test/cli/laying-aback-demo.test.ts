/**
 * Laying the sails aback, played through the REPL as a player would type it
 * (docs/design/laying-aback.md, "Demo script", L4), in the sail drill's level. The scenario's wind
 * rises within the hour; here the rise is cleared and each force is set when the script reaches
 * it, as the sail drill's own test does.
 */
import { describe, expect, it } from "vitest";
import { sailDrill } from "../../src/cli/scenarios.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { knots } from "../../src/core/units.ts";
import { perceive } from "../../src/present/view.ts";
import { ours } from "../../src/orders/world.ts";

const SEED = 1;

/** Type a command; returns what was printed. */
const say = (s: Session, line: string, log: string[]) => {
  const out = execute(s, line);
  log.push(`> ${line}`, ...out);
  return out.join("\n");
};

/** Let `minutes` of game time pass, whatever stops the clock on the way. */
const pass = (s: Session, minutes: number, log: string[]) => {
  const end = s.clock.world.t + minutes * 60;
  for (let i = 0; i < 4 * minutes + 8 && s.clock.world.t < end - 1; i++) say(s, `wait ${Math.max(0.5, Math.ceil((end - s.clock.world.t) / 30) / 2)}`, log);
};

/** Keep typing `wait 0.5` until `done`, up to `limit` minutes; returns what was printed. */
const until = (s: Session, done: () => boolean, log: string[], limit: number) => {
  const from = log.length, end = s.clock.world.t + limit * 60;
  while (!done() && s.clock.world.t < end) pass(s, 0.5, log);
  return log.slice(from).join("\n");
};

describe("laying the sails aback, played through the REPL", () => {
  it("plays through end to end", () => {
    const s = createSession(sailDrill(SEED), { scenario: "sail-drill", seed: SEED });
    const world = s.clock.world, me = ours(world);
    world.wind.pending = []; // the forces are set by the script
    const blow = (kn: number) => { world.wind.meanSpeed = knots(kn); };
    const log: string[] = [];
    const speed = () => perceive(world).speedKn;
    const mode = (g: "fore" | "main" | "mizzen" | "head") => me.ship.trim[g].mode;
    const has = (re: RegExp, from = 0) => log.slice(from).some((l) => re.test(l));

    // 1. Under all plain sail, the royal set, full and by, five knots or so in force 4.
    pass(s, 3, log);
    expect(perceive(world).sails).toBe("all plain sail");
    expect(speed()).toBeGreaterThan(4.5);

    // 2. Lay all aback. With her royal and topgallants set the topgallant masts would not stand it,
    //    even in force 4: the master spills everything, takes them in, and asks. Yes: the after
    //    yards are backed when they are in, and when the way is off her every sail is left spilled.
    let from = log.length;
    expect(say(s, "lay all aback", log)).toBe(
      "Master: Lay all aback, aye aye, sir. Main and mizzen topsails aback, and spill the rest!\n"
      + "Master: The topgallant masts will not stand it aback in this, sir. Shall I take in the royal and the topgallants first?");
    expect(mode("main")).toBe("luff");
    expect(say(s, "yes", log)).toBe("Master: Aye aye, sir: the royal and the topgallants first.");
    until(s, () => has(/The way is off her, sir: every sail spilled\./, from), log, 4);
    expect(has(/The way is off her, sir: every sail spilled\./, from), log.slice(from).join("\n")).toBe(true);
    expect(me.ship.sails["main-topgallant"]!.stage).not.toBe("set");
    expect(mode("main")).toBe("luff");
    expect(Math.abs(speed())).toBeLessThan(1);

    // 3. Fill the sails: what was taken in is set again, and she gathers way.
    expect(say(s, "fill the sails", log)).toMatch(/^Master: Fill the sails, aye aye, sir\. Sheet home and hoist away!/);
    say(s, "full and by", log);
    pass(s, 5, log);
    expect(speed()).toBeGreaterThan(4);
    expect(me.ship.sails["main-topgallant"]!.stage).toBe("set");

    // 4. Under topsails nothing need come in: she is laid aback at the word, and stopped inside a
    //    minute and a half.
    say(s, "make sail topsails", log);
    pass(s, 4, log);
    const under = speed();
    expect(under).toBeGreaterThan(3);
    from = log.length;
    const t0 = world.t;
    expect(say(s, "lay all aback", log)).toBe("Master: Lay all aback, aye aye, sir. Main and mizzen topsails aback, and spill the rest!");
    expect(mode("main")).toBe("aback");
    expect(mode("fore")).toBe("luff");
    until(s, () => has(/The way is off her, sir: every sail spilled\./, from), log, 3);
    expect(has(/The way is off her, sir: every sail spilled\./, from), log.slice(from).join("\n")).toBe(true);
    expect(world.t - t0).toBeLessThanOrEqual(100);
    expect(say(s, "fill the sails", log)).toMatch(/^Master: Fill the sails, aye aye, sir\./);
    say(s, "full and by", log);
    // (T50: since the rudder's drag and the helm's dampener she gathers way from a stop under topsails a little more
    // slowly: 2.5 knots after six minutes, 3 after seven.)
    pass(s, 8, log);

    // Two masts at a word, to slow her without stopping: the main and mizzen topsails aback, the
    // fore topsail and the headsails drawing. Filled again.
    const before = speed();
    expect(say(s, "back the main and mizzen topsails", log)).toBe("Master: Back the main and mizzen topsails, aye aye, sir.");
    pass(s, 1.5, log);
    expect(before).toBeGreaterThanOrEqual(3);
    expect(speed()).toBeLessThanOrEqual(before - 1);
    expect(mode("fore")).toBe("auto");
    expect(say(s, "fill the sails", log)).toMatch(/^Master: Fill /);
    pass(s, 4, log);

    // 5. With the wind on the quarter nothing will lie aback, one yard or all: the master says what would check her, and offers to round to.
    say(s, "steer SW", log);
    pass(s, 4, log);
    expect(perceive(world).pointOfSail).toMatch(/quarter|large|before the wind/);
    const advice = "Master: Nothing will lie aback with the wind abaft the beam, sir: to check her way we must shorten sail, or come to the wind. Shall I round to?";
    expect(say(s, "back the main topsail", log)).toBe(advice);
    expect(ours(world).ship.trim.main.mode).not.toBe("aback");
    expect(say(s, "lay all aback", log)).toBe(advice);
    from = log.length;
    say(s, "yes", log);
    until(s, () => has(/Hove to, sir\./, from), log, 5);
    expect(has(/Hove to, sir\./, from), log.slice(from).join("\n")).toBe(true);

    // 6. Force 5, under way again under all plain sail: the topgallant masts would not stand it, so
    //    he takes in the topgallants first, and asks. No: she is laid aback at once, at their risk.
    blow(19);
    say(s, "make sail all plain sail", log);
    say(s, "full and by", log);
    pass(s, 6, log);
    expect(speed()).toBeGreaterThan(4);
    expect(say(s, "stop her", log)).toBe(
      "Master: Lay all aback, aye aye, sir. Main and mizzen topsails aback, and spill the rest!\n"
      + "Master: The topgallant masts will not stand it aback in this, sir. Shall I take in the royal and the topgallants first?");
    expect(mode("main")).toBe("luff");
    expect(say(s, "no", log)).toBe("Master: Aback at once, aye aye, sir.");
    expect(mode("main")).toBe("aback");
    expect(mode("mizzen")).toBe("aback");
    from = log.length;
    until(s, () => has(/The way is off her, sir: every sail spilled\./, from), log, 3);
    expect(has(/The way is off her, sir: every sail spilled\./, from), log.slice(from).join("\n")).toBe(true);
  });
});
