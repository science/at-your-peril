/**
 * Nobody tells the captain that he has come to the entry (the user, 2026-12-29: "It's too easy if he just names the entrance arrival (or the master does)"). Within an eye's guess of it the pilot
 * says that it is somewhere near, and how it is known: the spire and the tree 84 degrees apart by the sextant, and the rock and the mill in one.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { angleBetween, onTheLine, PILOTS_ENTRY, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { KNOT } from "../../src/core/units.ts";
import { channelStep } from "../../src/orders/channel-aims.ts";
import { ENTRY_ANGLE } from "../../src/orders/channel-entry.ts";
import { wayIn } from "../../src/orders/channel-way.ts";
import { channelChecks, paceChecks } from "../../src/orders/channel.ts";
import { specOf } from "../../src/orders/findings.ts";
import { marksAsSeen } from "../../src/orders/channel-sight.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { inquiryWords } from "../../src/present/text.ts";
import { pilotWords } from "../../src/present/pilot-words.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => { const w = pilotsLevel(1), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }); execute(s, "lay off the entry for me"); delete w.channel!.planning; return w; });
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const put = (along: number, off: number, t = at(15, 45), kn = 4): World => { const w = start(); Object.assign(ours(w).ship, onTheLine(along, off), { heading: PILOTS_LINE, u: kn * KNOT, v: 0, r: 0 }); w.t = t; delete w.reckoned; delete w.pilot!.seen; return w; };
const near = (w: World) => channelChecks(w).find((f) => f.kind === "near-entry");
const NAMES_IT = /[Ww]e(?:'re| are) at the entry/;

describe("the entry, come near to", () => {
  it("is where both hold at once: the angle, and the rock and the mill in one", () => {
    expect(ENTRY_ANGLE).toBe(84); expect(Math.round(angleBetween("spire", "tree", PILOTS_ENTRY))).toBe(84); expect(Math.abs(marksAsSeen(put(-2100, 0))!.open)).toBeLessThan(0.2);
  });
  it("the pilot says that it is near and no more, and how it is known by the sextant and the marks", () => {
    const f = near(put(-2700, 150))!; expect(f).toMatchObject({ kind: "near-entry", role: "pilot", proposal: null }); expect(specOf("near-entry").stops).toBe(true);
    const said = pilotWords(f.kind, f.facts);
    expect(said).toMatch(/not far off the entry/); expect(said).toMatch(/84 degrees/); expect(said).toMatch(/spire.*tree.*rock.*mill.*in one/s); expect(said).not.toMatch(NAMES_IT);
  });
  it("not from a mile off, nor within the channel, nor before the water is due, nor with no way on her, nor in the dark", () => {
    for (const w of [put(-3800, 0), put(-1900, 0), put(-2500, 0, at(15, 5)), put(-2700, 0, at(15, 45), 0), put(-2700, 0, at(17, 40))]) expect(near(w)).toBeUndefined();
  });
  it("at the very place he says it no otherwise: neither he, nor the master, nor the first lieutenant names it", () => {
    const w = put(-2100, 0); expect(near(w)).toBeDefined();
    expect(channelStep(w)!.aim).toMatch(/^Find the entry: .*84 degrees.*Keep the white rock and the mill in one/s);
    const advice = wayIn(w)!; expect("words" in advice && advice.words).toMatch(/by my reckoning.*84 degrees/s); expect("words" in advice && advice.words).not.toMatch(NAMES_IT);
    ours(w).ship.u = 6 * KNOT; for (const f of paceChecks(put(-2600, 0, at(15, 50), 6))) expect(inquiryWords({ kind: f.kind, facts: f.facts, proposal: f.proposal }, w)).toMatch(/standing in for the sands/);
  });
  it("once within the channel the aim is the line alone", () => { expect(channelStep(put(-1800, 0))!.aim).toMatch(/^Keep the white rock and the mill in one/); });
});
