/**
 * The boats before the friends' light (T287; the user, 2026-12-30): the four will not leave the ship till the light is seen or our people have met their friends, however often they are
 * ordered; a boat goes in with her crew alone, meets them on the beach, and takes in soldiers at once; and the four go in on the next trip.
 */
import { describe, expect, it } from "vitest";
import { submit, type Session } from "../../src/cli/session.ts";
import { boatInPlace } from "../../src/orders/boats.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { lastSeenLantern } from "../../src/orders/lanterns.ts";
import { seatedIn } from "../../src/orders/seats.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";
import { at, bothOut, cutter, four, inPool, say, sessionOf, soldiers, until } from "../support/pool.ts";

const kept = keptWorld(() => bothOut(at(15, 45)).w);
const start = (): { s: Session; w: World } => { const w = kept(); return { w, s: sessionOf(w) }; };
const give = async (s: Session, way: string, line: string) => (way === "submit" ? (await submit(s, line)).join("\n") : say(s, line));
const WAYS = ["execute", "submit"];

describe("the four before the light", () => {
  it.each(WAYS)("refuse to go, and refuse again; the cutter waits, and goes when it shows (%s)", async (way) => {
    const { s, w } = start();
    const first = await give(s, way, "land the passengers");
    expect(first).toMatch(/^The count has heard.*Captain d'Auvergne.*our friends/s);
    expect(first).toMatch(/as soon as it shows/);
    expect(w.officers.inquiry).toBeNull();
    const again = await give(s, way, "send the passengers ashore now");
    expect(again).toMatch(/^The count /); expect(again).not.toBe(first);
    say(s, "wait 5");
    expect(four(w).where).toBe("ship"); expect(boatOfficerOf(cutter(w))).toBeFalsy();
    until(s, () => !!lastSeenLantern(w), 90);
    until(s, () => four(w).where === "boat", 20);
  }, 120_000);

  it("sit down in her when they are asked to, and go no farther", () => {
    const { s, w } = start();
    say(s, "put the passengers in the cutter"); until(s, () => seatedIn(w)?.left === 0, 15);
    expect(say(s, "send the cutter ashore")).toMatch(/^The count /);
    say(s, "wait 5");
    expect(four(w).where).toBe("ship"); expect(boatInPlace(w)).toBe("first-cutter");
  }, 120_000);
});

describe("a boat with her crew alone", () => {
  it.each(["send the cutter ashore without the passengers", "send the cutter in with only her crew", "send the cutter in without the french shore party"])("goes in before the light: %s", (line) => {
    const { s, w } = start();
    expect(say(s, line)).toMatch(/The cutter for the soldiers, aye aye, sir/);
    expect(w.officers.inquiry).toBeNull();
    until(s, () => boatOfficerOf(cutter(w))?.landing?.how === "take-off", 5);
    expect(four(w).where).toBe("ship");
  }, 120_000);

  // The user, playing (2026-12-30): with nobody in her but her crew, the count refused for the four, who were not in her, three times over.
  it.each(["send the cutter to shore", "send the cutter to the shore", "send her in", "send the boat to the beach"])("goes in at the plain word too, with none of the four in her: %s", (line) => {
    const { s, w } = start(), said = say(s, line);
    expect(said).toMatch(/The cutter for the soldiers, aye aye, sir.*The four stay aboard/s); expect(said).not.toMatch(/count/);
    until(s, () => boatOfficerOf(cutter(w))?.landing?.how === "take-off", 5);
    expect(four(w).where).toBe("ship");
  }, 120_000);
  it("goes at the plain word after the four have been ordered in and would not go; and they go in with her next trip", () => {
    const { s, w } = start();
    expect(say(s, "land the passengers")).toMatch(/^The count /);
    expect(say(s, "send the cutter to shore")).toMatch(/for the soldiers.*The four stay aboard/s);
    until(s, () => boatOfficerOf(cutter(w))?.landing?.how === "take-off", 5);
    until(s, () => soldiers(w).ferried!.contact !== undefined, 60);
    say(s, "yes"); until(s, () => four(w).where === "ashore", 60);
    expect(four(w).met).toBe(true);
  }, 240_000);
  it("does not go at the plain word with the four in her, or going down into her: that is for them", () => {
    const { s, w } = start(); say(s, "put the passengers in the cutter"); say(s, "wait 1");
    expect(say(s, "send the cutter to shore")).toMatch(/^The count /);
    expect(say(s, "remove the passengers from the cutter")).toMatch(/up out of the cutter, aye aye, sir/); until(s, () => !seatedIn(w), 10);
    expect(say(s, "send the cutter to shore")).toMatch(/for the soldiers.*The four stay aboard/s);
  }, 120_000);

  it.each(["remove the passengers from the cutter", "take the french party off the cutter", "take the passengers off the boat", "clear the passengers out of the cutter", "remove the passengers", "unload the french shore party", "get the french party out of the cutter", "unload the passengers"])("the four are had up out of her: %s", (line) => {
    const { s, w } = start();
    say(s, "put the passengers in the cutter"); say(s, "wait 7");
    expect(say(s, line)).toMatch(/four up out of the cutter, aye aye, sir/);
    until(s, () => !seatedIn(w), 10);
  }, 120_000);

  it.each(["remove the passengers from the cutter", "take the passengers off the cutter"])("and with none of them in her, he says so: %s", (line) => {
    const { s } = start(); expect(say(s, line)).toMatch(/nobody but her crew in the cutter/);
  }, 120_000);

  it.each(["load the cutter with her crew only", "man the cutter without the passengers", "keep the passengers aboard"])("is manned, and nobody else goes down into her: %s", (line) => {
    const { s, w } = inPool(at(15, 45));
    w.officers.silenced = w.officers.silenced.filter((k) => k !== "seats-offered");
    const said = say(s, line);
    expect(said).toMatch(/crew|stay aboard/);
    if (!/keep/.test(line)) until(s, () => boatInPlace(w) === "first-cutter" && !ours(w).boats.work, 10); else say(s, "wait 2");
    say(s, "wait 5");
    expect(seatedIn(w)).toBeNull(); expect(ours(w).boats.seatAfter).toBeFalsy(); expect(w.officers.inquiry?.kind).not.toBe("seats-offered");
  }, 120_000);

  it("sent for the soldiers with the four in her, he asks, and yes has them up and sends her", () => {
    const { s, w } = start();
    say(s, "put the passengers in the cutter"); until(s, () => seatedIn(w)?.left === 0, 15);
    expect(say(s, "send the cutter in to wait for the soldiers")).toMatch(/The four are in her.*without them\?/s);
    expect(say(s, "yes")).toMatch(/aye aye, sir/i);
    until(s, () => boatOfficerOf(cutter(w))?.landing?.how === "take-off", 20);
    expect(four(w).where).toBe("ship");
  }, 120_000);

  it("he asks when the cutter lies manned whether they are to go down into her", () => {
    const { s, w } = start();
    w.officers.silenced = w.officers.silenced.filter((k) => k !== "seats-offered");
    until(s, () => w.officers.inquiry?.kind === "seats-offered", 5);
    say(s, "no"); say(s, "wait 5");
    expect(seatedIn(w)).toBeNull();
  }, 120_000);
});

describe("our boat meets the friends", () => {
  it("before the light is seen: he says so, the soldiers get in at once, and the four go in with the next trip", () => {
    const { s, w } = start();
    say(s, "send the cutter in without the passengers");
    const heard = until(s, () => soldiers(w).ferried!.contact !== undefined, 60);
    expect(lastSeenLantern(w)).toBeNull();
    expect(w.t).toBeLessThan(at(16, 30));
    expect(heard).toMatch(/1st Lieut.*cutter.*met our friends.*soldiers/s);
    expect(w.officers.inquiry?.kind).toBe("four-next");
    expect(say(s, "yes")).toMatch(/four.*cutter/s);
    until(s, () => soldiers(w).ferried!.aboard === 13, 25);
    until(s, () => four(w).where === "boat", 25);
    until(s, () => four(w).where === "ashore", 25);
    expect(four(w).met).toBe(true);
    until(s, () => soldiers(w).ferried!.aboard >= 26, 25);
  }, 240_000);

  it("the jolly boat may be the one that meets them", () => {
    const { s, w } = start();
    say(s, "send the jolly boat ashore without the passengers");
    until(s, () => soldiers(w).ferried!.contact !== undefined, 60);
    expect(say(s, "yes")).toMatch(/four/);
    until(s, () => four(w).where === "boat", 20);
    until(s, () => soldiers(w).ferried!.aboard >= 9, 25);
  }, 240_000);
});

describe("the four and the mud", () => {
  it("her officer turns back with them when the water is leaving the flat, and says so", () => {
    const { s, w } = start();
    w.t = at(19, 5); Object.assign(w.lanterns![0]!, { answered: w.t, watch: { group: 0, seen: 3, lit: false, told: true, reported: 3, bearing: 180, at: w.t } });
    say(s, "put the passengers in the cutter"); until(s, () => seatedIn(w)?.left === 0, 15);
    say(s, "send the cutter ashore");
    const heard = until(s, () => four(w).where === "ship" && boatInPlace(w) === "first-cutter" && !boatOfficerOf(cutter(w)), 90);
    expect(four(w).where).toBe("ship");
    expect(heard).toMatch(/mud/);
  }, 240_000);
});
