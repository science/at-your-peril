/**
 * The pilot's channel played by a captain who is clever with his boats and says it in his own words (a play of six evenings, 2026-12-30): what he asks of the boats and who is in them is
 * answered as things stand; an order that can only be for the soldiers is taken so; and nothing is said that the next line makes untrue.
 */
import { describe, expect, it } from "vitest";
import { submit, type Session } from "../../src/cli/session.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { boatInPlace, boatVessel } from "../../src/orders/boats.ts";
import { seatedIn } from "../../src/orders/seats.ts";
import { landingStep } from "../../src/orders/landing-aims.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";
import { at, bothOut, cutter, four, inPool, lightAnswered, say, sessionOf, soldiers, until } from "../support/pool.ts";

const kept = keptWorld(() => bothOut(at(15, 45)).w);
const seated = keptWorld(() => { const w = kept(), s = sessionOf(w); say(s, "put the passengers in the cutter"); until(s, () => seatedIn(w)?.left === 0, 15); return w; });
const met = keptWorld(() => { const w = kept(), s = sessionOf(w); say(s, "send the cutter in without the passengers"); until(s, () => soldiers(w).ferried!.contact !== undefined, 60); return w; });
const from = (make: () => World): { s: Session; w: World } => { const w = make(); return { w, s: sessionOf(w) }; };
const give = async (s: Session, way: string, line: string) => (way === "submit" ? (await submit(s, line)).join("\n") : say(s, line));
const WAYS = ["execute", "submit"];

describe("who is where", () => {
  it.each(WAYS)("the passengers are aboard till they have gone, whoever has met their friends (%s)", async (way) => {
    const { s } = from(met);
    const said = await give(s, way, "where are the passengers?");
    expect(said).toMatch(/aboard/); expect(said).not.toMatch(/ashore, sir/);
  }, 120_000);

  it("before their friends are known to be there, it is not our word that they wait for", () => {
    const said = say(from(kept).s, "where are the passengers?");
    expect(said).toMatch(/aboard/); expect(said).toMatch(/light/); expect(said).not.toMatch(/only your word/);
  }, 120_000);

  it("sitting in the cutter, they are said to be there", () => {
    expect(say(from(seated).s, "where are the four?")).toMatch(/in the cutter/);
    expect(say(from(seated).s, "where is the count?")).toMatch(/in the cutter/);
  }, 120_000);

  it.each(["where are the soldiers?", "how many soldiers are left?", "how many soldiers have we aboard?"])("the soldiers asked after are not the passengers: %s", (line) => {
    const said = say(from(kept).s, line);
    expect(said).toMatch(/hundred and twenty/); expect(said).toMatch(/wood/); expect(said).not.toMatch(/Kergoat|two hundred|gold/);
    expect(say(from(met).s, line)).toMatch(/hundred and twenty.*to come/s);
  }, 120_000);
});

describe("the boats asked after", () => {
  it.each(["who's in the cutter?", "who is in her?", "is anyone in the cutter?", "is the cutter empty?", "where is the cutter and who is in her?"])("nobody but her crew: %s", (line) => {
    expect(say(from(kept).s, line)).toMatch(/alongside.*nobody in her but her crew/s);
    expect(say(from(seated).s, line)).toMatch(/four are sitting in her/);
  }, 120_000);

  it.each(["what are the boats doing?", "where are the boats and what are they doing?", "why haven't the boats gone?", "why are the boats still here?", "are both boats ready?", "where are the boats?", "who is in the boats?"])("both of them: %s", (line) => {
    const said = say(from(kept).s, line);
    expect(said).toMatch(/cutter/); expect(said).toMatch(/jolly boat/);
  }, 120_000);

  it.each(["who is in the jolly boat?", "who's in the jolly boat?", "what is the jolly boat waiting for?"])("the jolly boat: %s", (line) => {
    expect(say(from(kept).s, line)).toMatch(/jolly boat's in tow/);
  }, 120_000);

  it.each(["why is she waiting?", "why hasn't she gone?", "why is the cutter waiting?"])("why the cutter waits: %s", (line) => {
    expect(say(from(seated).s, line)).toMatch(/cutter.*four.*light/s);
  }, 120_000);

  it("the two at the beach are each told of as she is", () => {
    const { s } = from(met); say(s, "send the jolly boat in for the soldiers"); say(s, "wait 4");
    const said = say(s, "where are the boats?");
    expect(said).toMatch(/cutter's/); expect(said).toMatch(/jolly boat's pulling in/);
  }, 120_000);
});

const early = (w: World) => ({ cutter: boatOfficerOf(cutter(w))?.landing?.how ?? null, jolly: soldiers(w).ferried!.jolly?.stage ?? null, four: four(w).where });

describe("the wrong boat, and the wrong people", () => {
  it.each(WAYS)("the jolly boat ordered in is for the soldiers: the four go in the cutter (%s)", async (way) => {
    const { s, w } = from(kept);
    const said = await give(s, way, "row the jolly boat to the beach");
    expect(said).not.toMatch(/count/); expect(said).toMatch(/Nobody has shown/);
    await give(s, way, "yes");
    expect(early(w)).toEqual({ cutter: null, jolly: "lowering", four: "ship" });
    // Named to her, they go in her.
    const other = from(kept); lightAnswered(other.w);
    expect(say(other.s, "land the passengers in the jolly boat")).toMatch(/Land the passengers/);
  }, 120_000);

  it("sent without the four and called back, she is sent again as she was", () => {
    const { s, w } = from(kept);
    say(s, "send the cutter in without the passengers"); say(s, "wait 4"); say(s, "recall the cutter");
    until(s, () => boatInPlace(w) === "first-cutter" && !boatOfficerOf(cutter(w)), 20);
    expect(say(s, "send her in again")).toMatch(/cutter for the soldiers, aye aye/);
    until(s, () => boatOfficerOf(cutter(w))?.landing?.how === "take-off", 5);
    // Till the passengers are spoken of: then she is theirs.
    const b = from(kept); say(b.s, "send the cutter in without the passengers"); say(b.s, "wait 4"); say(b.s, "recall the cutter");
    until(b.s, () => boatInPlace(b.w) === "first-cutter" && !boatOfficerOf(cutter(b.w)), 20);
    say(b.s, "put the passengers in the cutter"); say(b.s, "wait 9");
    expect(say(b.s, "send the cutter in")).toMatch(/^The count /);
  }, 240_000);

  it("the jolly boat away, the four are not left without an answer", () => {
    const { s } = from(kept); say(s, "send the jolly boat in without the passengers"); say(s, "wait 6");
    const said = say(s, "put the passengers in the jolly boat");
    expect(said).toMatch(/jolly boat's pulling in/); expect(said).toMatch(/four.*cutter/s);
  }, 120_000);
});

describe("what he asks, and the captain's own order", () => {
  it("belay that to a question about an order is a no to it", () => {
    const { s, w } = from(kept);
    expect(say(s, "send both boats for the soldiers")).toMatch(/Nobody has shown/);
    expect(say(s, "belay that")).toMatch(/They'll stay as they are/);
    expect(w.officers.inquiry).toBeNull(); expect(early(w)).toEqual({ cutter: null, jolly: null, four: "ship" });
  }, 120_000);

  it("the boat sent, the question whether she is to go is answered", () => {
    const { s, w } = from(kept);
    say(s, "send the cutter for the soldiers"); expect(w.officers.inquiry?.kind).toBe("early-for-men");
    say(s, "send the cutter in without the passengers");
    expect(w.officers.inquiry).toBeNull();
  }, 120_000);

  it("the four sent in in the cutter are his yes, when he has asked whether they are to go", () => {
    const { s, w } = from(met); expect(w.officers.inquiry?.kind).toBe("four-next");
    expect(say(s, "send the passengers in the cutter")).toMatch(/four to go in with the cutter/);
    expect(w.officers.inquiry).toBeNull(); expect(ours(w).boats.landAfter?.[0]?.how).toBe("land");
  }, 120_000);
});

describe("nothing said that the next line makes untrue", () => {
  it("before the light she does not go at his word, with the four in her; and after it she does", () => {
    const { s, w } = from(kept), said = say(s, "put the passengers in the cutter") + until(s, () => seatedIn(w)?.left === 0, 15);
    expect(said).toMatch(/lie here till their friends' light shows, and then I'll ask for your word/); expect(said).not.toMatch(/you send her in|at your word/);
    const b = from(kept); lightAnswered(b.w);
    const told = say(b.s, "put the passengers in the cutter") + until(b.s, () => seatedIn(b.w)?.left === 0, 15);
    expect(told).toMatch(/as soon as you send her in/); expect(told).toMatch(/at your word/);
  }, 120_000);

  it("the reminder to send the four in goes by where the boat is, and where they are", () => {
    const { w } = from(met);
    expect(landingStep(w)?.remind ?? "").not.toMatch(/in the water, sir: shall/);
    const b = from(kept); lightAnswered(b.w);
    expect(landingStep(b.w)?.remind).toMatch(/shall Mr Lisle take the passengers in\?/);
    say(b.s, "put the passengers in the cutter"); say(b.s, "wait 1");
    expect(landingStep(b.w)?.remind).toBeUndefined();
    until(b.s, () => seatedIn(b.w)?.left === 0, 15);
    expect(landingStep(b.w)?.remind).toMatch(/passengers are in the cutter/);
  }, 120_000);

  it("the water going from the flat, he says so when they are ordered in, and does not ask for it when it is past", () => {
    const { s, w } = from(kept); lightAnswered(w); w.t = at(19, 5);
    expect(say(s, "land the passengers")).toMatch(/water.*back/s);
    const late = from(kept); lightAnswered(late.w); late.w.t = at(19, 40);
    expect(landingStep(late.w)?.remind ?? "").not.toMatch(/shall Mr Lisle/); expect(landingStep(late.w)?.aim).toMatch(/water/);
  }, 120_000);

  it("the jolly boat turned round on her way back empty goes in again from where she is", () => {
    const { s, w } = from(kept); say(s, "send the jolly boat in without the passengers"); say(s, "wait 9"); say(s, "recall the jolly boat"); say(s, "wait 1");
    const said = say(s, "send the jolly boat in without the passengers");
    expect(said).toMatch(/pulling in/); expect(said).not.toMatch(/lower|when they're out of her/);
    expect(ours(w).boats.later).toBeFalsy(); say(s, "wait 0.5"); expect(soldiers(w).ferried!.jolly).toMatchObject({ stage: "in" }); expect(soldiers(w).ferried!.jolly!.then).toBeUndefined();
  }, 120_000);

  it("a boat gone in ahead without the four, his question of the light unanswered is not that they'll not know her", () => {
    const { s, w } = from(kept); say(s, "send the cutter in without the passengers"); say(s, "wait 3");
    w.lanterns![0]!.watch = { group: 0, seen: 3, lit: false, told: true, reported: 3, bearing: 180, at: w.t };
    expect(say(s, "wait 1")).not.toMatch(/not know to come/); expect(w.officers.inquiry?.kind).not.toBe("light-unanswered");
  }, 120_000);
});

describe("a boat called back on her way in", () => {
  it("past a hail, she sees the recall and comes off", () => {
    const { s, w } = from(kept); say(s, "send the cutter in without the passengers"); say(s, "wait 5");
    expect(say(s, "recall the cutter")).not.toMatch(/hail/);
    until(s, () => boatOfficerOf(cutter(w))?.duty === "returning" || !boatOfficerOf(cutter(w)), 3);
    until(s, () => boatInPlace(w) === "first-cutter" && !boatOfficerOf(cutter(w)), 15);
    expect(soldiers(w).ferried!.contact).toBeUndefined();
  }, 120_000);

  it("and sent in again before she has seen it, she goes on", () => {
    const { s, w } = from(kept); say(s, "send the cutter in without the passengers"); say(s, "wait 5"); say(s, "recall the cutter");
    expect(say(s, "send the cutter in without the passengers")).toMatch(/recall's hauled down.*pulling in/s);
    say(s, "wait 3"); expect(boatOfficerOf(cutter(w))?.landing?.how).toBe("take-off"); expect(w.kept?.length ?? 0).toBe(0);
    expect(soldiers(w).ferried!.boat).toBe("first-cutter");
  }, 120_000);
});

describe("the seats taken back", () => {
  it("belay the seating has them up again, and not going on down", () => {
    const { s, w } = from(kept); say(s, "put the passengers in the cutter"); say(s, "wait 4");
    expect(say(s, "belay that")).toMatch(/those who are in her will come up again/);
    say(s, "wait 5"); expect(seatedIn(w)).toBeNull();
  }, 120_000);

  it("where the boats are and what they are doing is one question", () => {
    expect(say(from(seated).s, "where are the boats and what are they doing?").split("\n")).toHaveLength(1);
  }, 120_000);
});

describe("before a boat is in the water", () => {
  const lowering = () => { const { s, w } = inPool(at(15, 45)); say(s, "send the cutter to look for our friends"); return { s, w }; };
  it.each(["send the jolly boat too", "send the jolly boat in as well"])("the other boat after the first: %s", (line) => {
    const { s, w } = lowering();
    expect(say(s, line)).toMatch(/Is she to go all the same/); expect(ours(w).boats.landAfter?.[0]?.boat).toBe("first-cutter");
    expect(say(s, "yes")).toMatch(/jolly boat/); expect(ours(w).boats.landAfter?.[0]?.boat).toBe("first-cutter");
    say(s, "wait 14"); expect(soldiers(w).ferried?.jolly).toBeTruthy(); expect(boatVessel(w, "first-cutter")).toBeTruthy();
  }, 120_000);
  it.each(["where are the boats?", "where is the cutter?"])("being lowered, she is not said to be aboard: %s", (line) => {
    const said = say(lowering().s, line);
    expect(said).toMatch(/lowering the cutter/); expect(said).not.toMatch(/cutter and the jolly boat are aboard/);
  });
  it("nobody yet to be met outside: the men are in the wood, and it is said so", () => {
    expect(say(lowering().s, "have the boats meet us outside the sands")).toMatch(/soldiers aren't down on the beach yet/);
  });
});

it.each(["why isn't she back?", "why is she not back yet?", "should she be back by now?"])("asked of a boat away: %s", (line) => {
  const { s } = from(kept); say(s, "send the cutter in without the passengers"); say(s, "wait 5");
  expect(say(s, line)).toMatch(/The cutter's/);
}, 120_000);
