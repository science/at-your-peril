/**
 * The first command's demo script (a first playable form; docs/review/first-command-overnight.md),
 * played through the REPL as a player would type it, at seed 1: the ruse under French colours draws
 * Marie-Jeanne to us, once her people have read them and her master has thought it over (T114); laid on her
 * beam with the guns run out, our own colours shown, she gives the alarm, strikes, and is taken. The alarm runs down the convoy to the escorts, and the
 * sloop lays herself on the gun-brig's beam half a cable off and beats her, then the lugger; the day
 * ends, and the Admiral, par met, sends the letter to the Gazette. Typed into `npm start first-command` (with
 * --viz for the god view), the same lines play the same game at seed 1.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { parMet } from "../../src/orders/convoy.ts";
import { CABLE } from "../../src/core/units.ts";
import type { World } from "../../src/orders/world.ts";
import { closeAboard } from "./ruse.ts";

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
    const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null });
    if ("error" in r) throw new Error(r.error);
    const s = r.session, log: string[] = [];

    // The ruse: French colours, cleared for action, and down to the nearest merchant, who comes to us.
    expect(say(s, "hoist French colours", log)).toContain("French colours, aye aye, sir.");
    say(s, "beat to quarters", log);
    // The French are strangers when first seen (T144): the nearest is the Marie-Jeanne, though nobody aboard knows it
    // yet; her name is read on her stern within two cables.
    expect(say(s, "close the nearest strange sail", log)).toMatch(/master: Close the strange sail to a cable/);
    say(s, "next 20", log);
    // Laid on her beam with the guns run out, our own colours shown: she gives the alarm, and strikes under our guns.
    // T114: she comes to us in her own time, by her own sight of our colours, and nobody else comes within hail to see
    // through us and give the alarm (before, the Deux Frères did, and the Marie-Jeanne struck under our French colours).
    say(s, "run out the guns", log);
    // A cable off; our colours up on station or close aboard her, whichever first: as the wind freshens she all but
    // stops, slower than the master can hold the sloop without a reef (T141, T177; ruse.ts).
    say(s, "keep station on her larboard beam, a cable off", log);
    until(s, () => /On station, sir: a cable on [^.]*'s larboard beam\./.test(log.join("\n")) || closeAboard(s), log, 60);
    expect(closeAboard(s) || /On station/.test(log.join("\n"))).toBe(true);
    // Her name read on her stern within two cables (T144).
    expect(log.join("\n")).toContain("is the Marie-Jeanne, sir: I can read her name on her stern.");
    expect(say(s, "hoist our colours", log)).toMatch(/colours/i);
    const ruse = until(s, (w) => state(w, "marie-jeanne") === "struck", log, 30);
    expect(ruse).toContain("Marie-Jeanne has struck, sir!");
    // The cutter hoisted out and sent to her: Mr Lisle puts a prize crew aboard, and lies by her.
    expect(say(s, "send the cutter to take possession of the Marie-Jeanne", log)).toContain("and Mr Lisle will take her to Marie-Jeanne.");
    expect(until(s, (w) => state(w, "marie-jeanne") === "taken", log, 30)).toContain("Marie-Jeanne is ours, sir");
    // Two minutes to see the prize crew settled before going down on the gun-brig. A fixed script at a fixed seed, and
    // the fight with the Vigilante is won or lost on the dice by when it begins: since the pilot wears where a wear is
    // the shorter turn (T46), closing her 0, 3, 4, 5 or 6 minutes after the prize is taken wins it, 1 or 2 does not
    // (with T47 alone, 1 to 5 won and 0 did not). Any change to the timeline before it may move this again: with the
    // rudder's drag (T50) as well, 0, 1, 4, 5 or 6 minutes wins and 2 or 3 does not, so five, between two that win. With
    // T67 (a captain winning the exchange goes in: the Furet joins the gun-brig once the sloop is hurt), 0, 1, 2, 3 and 6
    // win both escorts and 4 and 5 do not, so two, between two that win. With the close on a vessel making no headway
    // held on the true bearing (2026-12-18, the Marie-Jeanne nearly still when she is closed), 0, 1, 3, 5 and 6 win and
    // 2 and 4 do not, so one, beside 0. With the cutter made fast astern of her prize while she lies by (2026-12-18,
    // seed 27205: she had drifted 18 cables off), only 3 and 6 win both and hail the Furet; so three. With T105 (sails
    // holed by their size, the careful French captain by the manual, 2026-12-18), 1, 2, 4, 6, 7 and 8 do and 0, 3 and 5
    // do not (the Furet struck two cables to windward, beyond hail, and the sloop could not work up to her in light
    // airs); so seven, between two that do. With T114 (she comes in her own time, our colours hoisted on her beam, and
    // the alarm given an hour later than before), seven still wins; the others were not tried again. With T164 (a French
    // captain bringing his broadside to bear wears for it rather than stand on, 2026-12-20), 0, 1, 2, 5, 6 and 8 pass
    // and 3, 4 and 7 do not; so six, between two that do. With T141 (the Albatross at six points, and the station kept
    // on a vessel making a little way, the gun-brig hove to forereaching), 0 to 5, 7 and 8 pass and 6 does not; so three.
    say(s, "wait 3", log);
    // The alarm is given: the escorts know us. Down on the gun-brig.
    say(s, "close the Vigilante", log);
    // Closed to three cables before taking her beam: from her bow at four kilometres the station on it lies astern of us (the-first-command.md, S6 step 2).
    until(s, (w) => range(w, "vigilante") < 600, log, 90);
    say(s, "run out the starboard guns", log);
    say(s, "run out the larboard guns", log);
    say(s, "fire at the Vigilante as they bear", log);
    say(s, "keep station on the Vigilante's larboard beam, half a cable off", log);
    // In this light air the brig is four kilometres off when the alarm reaches her: an hour and more to close her.
    until(s, (w) => beaten(w, "vigilante"), log, 150);
    expect(log.join("\n")).toContain("Vigilante has hoisted her colours and is clearing for action, sir.");
    expect(beaten(s.clock.world, "vigilante")).toBe(true);

    say(s, "fire at the Furet as they bear", log);
    say(s, "keep station on the Furet's larboard beam, half a cable off", log);
    // Close-hauled she out-sails us, and raking her takes two hours at seed 1 (MM4; MM7 sets the demo again).
    const second = until(s, (w) => beaten(w, "furet"), log, 150);
    expect(beaten(s.clock.world, "furet")).toBe(true);
    expect(parMet(s.clock.world)).toBe(true);
    expect(say(s, "status", log)).toMatch(/2 of 2 escorts struck/);

    // The day waits for the struck escorts to be taken (T79): the Furet, close aboard, is hailed to send her boat; the
    // Vigilante, left astern, is not taken, and the day ends an hour after she struck (or with the fog).
    expect(s.clock.world.convoy!.ended).toBeNull();
    // Struck just beyond hail (T125: the escorts fight under topsails, and the Furet's last minutes move), the master
    // offers to close her; yes, and hailed once she is within it.
    let hail = say(s, "hail the Furet to send her boat", log);
    if (/Shall I close her\?/.test(hail)) {
      say(s, "yes", log);
      until(s, (w) => range(w, "furet") < 0.9 * CABLE, log, 20);
      hail = say(s, "hail the Furet to send her boat", log);
    }
    expect(hail).toMatch(/Furet/);
    const end = second + until(s, (w) => !!w.convoy!.ended, log, 360);
    expect(end).toMatch(/After an action, Vigilante and Furet struck to the sloop, but (?:the fog came down before I could|I could not) take possession of the Vigilante\./);
    expect(end).toMatch(/Furet[^.]*taken possession of/);
    expect(end).toMatch(/vessels? of the convoy, [^.]*Marie-Jeanne, (?:was|were) taken possession of/);
    expect(end).toContain("with great satisfaction");
    expect(s.clock.world.convoy!.firedUnderFalseColours).toBe(false);
  });
});
