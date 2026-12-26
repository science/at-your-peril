/**
 * The first command's demo script (a first playable form; docs/review/first-command-overnight.md),
 * played through the REPL as a player would type it, at seed 1: the ruse under French colours draws
 * Marie-Jeanne to us, once her people have read them and her master has thought it over (T114); laid on her
 * beam with the guns run out, our own colours shown, she gives the alarm, strikes, and is taken. The alarm runs down the convoy to the escorts, and the
 * sloop hunts the lugger first, a cable off her beam, while she stays to support the gun-brig, and then beats the
 * gun-brig half a cable off (T171: the brig struck first, the lugger runs to windward where the sloop cannot follow); the day
 * ends, and the Admiral, par met, sends the letter to the Gazette. Typed into `npm start first-command` (with
 * --viz for the god view), each line when what the script waits for has been said (first-command-overnight.md), it plays the same.
 *
 * The day was changed from seed 4 to seed 1 on 2026-12-25 (T222), when the master learnt to keep a slow speed: the fights
 * then go otherwise from their first minutes, and at seed 4 the gun-brig now beats the sloop. That is one day's luck and
 * not a worse master: over seeds 1 to 40 this plan beat both escorts in 38 days, where it had in 31 (tickets.md, T222).
 * Seed 1 is the first day in order, not one sought; of seeds 1 to 16 this script meets par at all but 4, 6 and 9.
 */
import { engage, isBeaten, order, rangeTo, takeTheMarieJeanne, waitFor } from "./ruse.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { parMet } from "../../src/orders/convoy.ts";
import { CABLE } from "../../src/core/units.ts";

describe("the first command's demo script", () => {
  it("plays through to par and the Gazette", () => {
    const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null });
    if ("error" in r) throw new Error(r.error);
    const s = r.session, log: string[] = [], g = { s, log };

    // The ruse: French colours, cleared for action, and down to the nearest sail, a stranger yet (T144), until her people
    // have read our colours and she stands towards us (T114). Laid on her beam with the guns run out, our own colours go
    // up: she gives the alarm, and strikes under our guns. The cutter takes her.
    takeTheMarieJeanne(g);
    const opening = log.join("\n");
    expect(opening).toContain("French colours, aye aye, sir.");
    expect(opening).toMatch(/master: Close the strange sail to a cable/);
    expect(opening).toContain("standing towards us, sir. She takes us for a friend.");
    // Her name read on her stern (T144).
    expect(opening).toMatch(/is the Marie-Jeanne, sir: I can read her name on her stern\.|showing us her stern, sir: Marie-Jeanne\./);
    expect(opening).toMatch(/Marie-Jeanne has struck/);
    expect(opening).toContain("Marie-Jeanne is ours, sir");
    // The alarm is given: the escorts know us. Down on the lugger, while the gun-brig keeps her here: the brig struck first,
    // she runs to windward and is not caught (T171).
    engage(g, "Furet", "a cable");
    expect(isBeaten(s.clock.world, "furet")).toBe(true);
    expect(isBeaten(s.clock.world, "vigilante")).toBe(false);
    const before = log.length;
    engage(g, "Vigilante", "half a cable");
    expect(log.join("\n")).toMatch(/has hoisted her colours and is clearing for action, sir\./);
    const second = log.slice(before).join("\n");
    expect(isBeaten(s.clock.world, "vigilante")).toBe(true);
    expect(parMet(s.clock.world)).toBe(true);
    expect(order(g, "status")).toMatch(/2 of 2 escorts struck/);

    // The day waits for the struck escorts to be taken (T79): the Vigilante, close aboard, is hailed to send her boat; the
    // Furet, left astern, is not taken, and the day ends an hour after she struck (or with the fog).
    expect(s.clock.world.convoy!.ended).toBeNull();
    // Struck just beyond hail, the master offers to close her; yes, and hailed once she is within it.
    let hail = order(g, "hail the Vigilante to send her boat");
    if (/Shall I close her\?/.test(hail)) {
      order(g, "yes");
      waitFor(g, (w) => rangeTo(w, "vigilante") < 0.9 * CABLE, 20);
      hail = order(g, "hail the Vigilante to send her boat");
    }
    expect(hail).toMatch(/Vigilante/);
    const end = second + waitFor(g, (w) => !!w.convoy!.ended, 360);
    expect(end).toMatch(/After an action, Vigilante and Furet struck to the sloop, but (?:the fog came down before I could|I could not) take possession of the Furet\./);
    expect(end).toMatch(/Vigilante[^.]*taken possession of/);
    expect(end).toMatch(/vessels? of the convoy, [^.]*Marie-Jeanne, (?:was|were) taken possession of/);
    expect(end).toContain("with great satisfaction");
    expect(s.clock.world.convoy!.firedUnderFalseColours).toBe(false);
  });
});
