/**
 * The first command's demo script (a first playable form; docs/review/first-command-overnight.md),
 * played through the REPL as a player would type it, at seed 4: the ruse under French colours draws
 * Marie-Jeanne to us, once her people have read them and her master has thought it over (T114); laid on her
 * beam with the guns run out, our own colours shown, she gives the alarm, strikes, and is taken. The alarm runs down the convoy to the escorts, and the
 * sloop hunts the lugger first, a cable off her beam, while she stays to support the gun-brig, and then beats the
 * gun-brig half a cable off (T171: the brig struck first, the lugger runs to windward where the sloop cannot follow); the day
 * ends, and the Admiral, par met, sends the letter to the Gazette. Typed into `npm start first-command` (with
 * --viz for the god view), the same lines play the same game at seed 4.
 */
import { untilSheStandsToUs } from "./ruse.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { parMet } from "../../src/orders/convoy.ts";
import { CABLE } from "../../src/core/units.ts";
import type { World } from "../../src/orders/world.ts";

const say = (s: Session, line: string, log: string[]) => {
  const out = execute(s, line);
  log.push(`> ${line}`, ...out);
  return out.join("\n");
};

/**
 * "wait 1" until `done`, up to `limit` minutes; what was printed meanwhile. It stops when the clock does (the level
 * over, the sloop taken): waiting on, the log grew without end and the test ran out of memory, not into a failure.
 */
const until = (s: Session, done: (w: World) => boolean, log: string[], limit: number) => {
  const from = log.length, end = s.clock.world.t + limit * 60;
  while (!done(s.clock.world) && s.clock.world.t < end) {
    const t = s.clock.world.t;
    say(s, "wait 1", log);
    if (s.clock.world.t === t) break;
  }
  return log.slice(from).join("\n");
};

const state = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!.state;
const beaten = (w: World, id: string) => !!w.ships.find((v) => v.id === id)?.rulings?.beaten;
const range = (w: World, id: string) => {
  const a = w.ships[0]!.ship, b = w.ships.find((v) => v.id === id)!.ship;
  return Math.hypot(a.x - b.x, a.y - b.y);
};

describe("the first command's demo script", () => {
  it("plays through to par and the Gazette", () => {
    const r = startLevel("first-command", { seed: 4, autoPause: "off", station: null, save: null, replay: null });
    if ("error" in r) throw new Error(r.error);
    const s = r.session, log: string[] = [];

    // The ruse: French colours, cleared for action, and down to the nearest merchant, who comes to us.
    expect(say(s, "hoist French colours", log)).toContain("French colours, aye aye, sir.");
    say(s, "beat to quarters", log);
    // The French are strangers when first seen (T144): the nearest is the Marie-Jeanne, though nobody aboard knows it
    // yet; her name is read on her stern within two cables.
    expect(say(s, "close the nearest strange sail", log)).toMatch(/master: Close the strange sail to a cable/);
    // Until she comes, and seed 4, since T189: closing her steadily down the wind our flag is edge-on to her longer, and at
    // seed 1 she came after 21 minutes. Of seeds 1 to 8 the script holds at 4; waiting so without T189, at 2 and 4.
    untilSheStandsToUs((line) => say(s, line, log));
    // Laid on her beam with the guns run out, our own colours shown: she gives the alarm, and strikes under our guns.
    // T114: she comes to us in her own time, by her own sight of our colours, and nobody else comes within hail to see
    // through us and give the alarm (before, the Deux Frères did, and the Marie-Jeanne struck under our French colours).
    say(s, "run out the guns", log);
    // Our colours up when the master is on station (T177; ruse.ts).
    say(s, "keep station on her larboard beam, half a cable off", log);
    expect(until(s, () => /On station, sir: half a cable on [^.]*'s larboard beam\./.test(log.join("\n")), log, 60)).toContain("On station");
    // Her name read on her stern within two cables (T144).
    expect(log.join("\n")).toContain("is the Marie-Jeanne, sir: I can read her name on her stern.");
    expect(say(s, "hoist our colours", log)).toMatch(/colours/i);
    const ruse = until(s, (w) => state(w, "marie-jeanne") === "struck", log, 30);
    expect(ruse).toContain("Marie-Jeanne has struck, sir!");
    // The cutter hoisted out and sent to her: Mr Lisle puts a prize crew aboard, and lies by her.
    expect(say(s, "send the cutter to take possession of the Marie-Jeanne", log)).toContain("and Mr Lisle will take her to Marie-Jeanne.");
    expect(until(s, (w) => state(w, "marie-jeanne") === "taken", log, 30)).toContain("Marie-Jeanne is ours, sir");
    // Two minutes to see the prize crew settled before going down on the lugger. A fixed script at a fixed seed: the
    // fight is won or lost on the dice by when it begins, and any change to the timeline before it may move this. The
    // plan was the gun-brig first until T171 (its waits are in this file's history). Since then the lugger, once he has
    // struck, runs to windward and is not caught: over seeds 1 to 20 in real damage the old plan met par at 2, and the
    // lugger first with round shot at 19 (15 after T177; the-escorts-together.md, "The weatherly one, measured"). At seed
    // 1 no wait from 0 to 8 makes par since T189 (the lugger is not made out yet when he is to be closed); at seed 4, two does.
    say(s, "wait 2", log);
    // The alarm is given: the escorts know us. Down on the lugger, while the gun-brig keeps her here.
    say(s, "close the Furet", log);
    // Closed to three cables before taking her beam: from her bow at four kilometres the station on it lies astern of us (the-first-command.md, S6 step 2).
    until(s, (w) => range(w, "furet") < 600, log, 90);
    say(s, "run out the starboard guns", log);
    say(s, "run out the larboard guns", log);
    say(s, "fire at the Furet as they bear", log);
    say(s, "keep station on the Furet's larboard beam, a cable off", log);
    until(s, (w) => beaten(w, "furet"), log, 150);
    expect(log.join("\n")).toContain("Furet has hoisted her colours and is clearing for action, sir.");
    expect(beaten(s.clock.world, "furet")).toBe(true);
    expect(beaten(s.clock.world, "vigilante")).toBe(false);

    say(s, "close the Vigilante", log);
    until(s, (w) => range(w, "vigilante") < 600, log, 90);
    say(s, "fire at the Vigilante as they bear", log);
    say(s, "keep station on the Vigilante's larboard beam, half a cable off", log);
    const second = until(s, (w) => beaten(w, "vigilante"), log, 150);
    expect(beaten(s.clock.world, "vigilante")).toBe(true);
    expect(parMet(s.clock.world)).toBe(true);
    expect(say(s, "status", log)).toMatch(/2 of 2 escorts struck/);

    // The day waits for the struck escorts to be taken (T79): the Vigilante, close aboard, is hailed to send her boat; the
    // Furet, left astern, is not taken, and the day ends an hour after she struck (or with the fog).
    expect(s.clock.world.convoy!.ended).toBeNull();
    // Struck just beyond hail, the master offers to close her; yes, and hailed once she is within it.
    let hail = say(s, "hail the Vigilante to send her boat", log);
    if (/Shall I close her\?/.test(hail)) {
      say(s, "yes", log);
      until(s, (w) => range(w, "vigilante") < 0.9 * CABLE, log, 20);
      hail = say(s, "hail the Vigilante to send her boat", log);
    }
    expect(hail).toMatch(/Vigilante/);
    const end = second + until(s, (w) => !!w.convoy!.ended, log, 360);
    expect(end).toMatch(/After an action, Vigilante and Furet struck to the sloop, but (?:the fog came down before I could|I could not) take possession of the Furet\./);
    expect(end).toMatch(/Vigilante[^.]*taken possession of/);
    expect(end).toMatch(/vessels? of the convoy, [^.]*Marie-Jeanne, (?:was|were) taken possession of/);
    expect(end).toContain("with great satisfaction");
    expect(s.clock.world.convoy!.firedUnderFalseColours).toBe(false);
  });
});
