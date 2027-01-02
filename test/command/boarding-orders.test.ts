/** The orders of a captain with an enemy fast alongside (src/command/boarding-orders.ts): words that mean something else at any other time, and those that are left alone. */
import { describe, expect, it } from "vitest";
import { readDeckFight, readLayingOn } from "../../src/command/boarding-orders.ts";
import type { ParseContext } from "../../src/command/context.ts";

const fast = { marks: [], fast: true } as unknown as ParseContext, not = { marks: [] } as unknown as ParseContext;
const read = (s: string) => readDeckFight(s, fast);

describe("the orders with a ship fast alongside", () => {
  it("means this fight by words that mean another thing at sea", () => {
    expect(read("fire")).toMatchObject({ what: "grape" });
    expect(read("open fire")).toMatchObject({ what: "grape" });
    expect(read("fire into her waist")).toMatchObject({ what: "grape", at: "waist" });
    expect(read("cease firing")).toMatchObject({ what: "cease" });
    expect(read("hold your fire")).toMatchObject({ what: "cease" });
    expect(read("cast off")).toMatchObject({ what: "cut-clear" });
    expect(read("let her go")).toMatchObject({ what: "cut-clear" });
    expect(read("boarders")).toMatchObject({ what: "stand-by" });
    expect(read("stand by to board")).toMatchObject({ what: "stand-by" });
    expect(read("boarders away")).toMatchObject({ what: "away", who: "first" });
    expect(read("boarders to her waist")).toMatchObject({ what: "away", at: "waist" });
    expect(read("everyone over")).toMatchObject({ what: "away" });
  });
  it("leaves the rest alone", () => {
    for (const s of ["what's the wind", "how fast are we going", "how many men have we lost", "what would you advise", "give them a cheer", "get her under way", "load with round shot", "steer north", "strike the topgallant masts", "haul down the colours", "yes", "no", "belay", "help"]) expect(read(s), s).toBeNull();
  });
  it("reads a surrender, which is asked back once", () => { for (const s of ["strike", "strike the colours", "strike our colours", "surrender"]) expect(read(s), s).toMatchObject({ what: "strike" }); });
  it("reads none of it when no ship is fast", () => { for (const s of ["fire", "come back", "how goes it", "lie down"]) expect(readDeckFight(s, not), s).toBeNull(); });
  it("knows when he means to go himself", () => { for (const s of ["i'll lead them myself", "i will go with the boarders", "follow me"]) expect(read(s), s).toMatchObject({ what: "lead" }); });
});

describe("the orders of a fight in which she may be laid aboard, before she is", () => {
  const ctx = { marks: [{ id: "hermine", name: "the Hermine", aliases: ["hermine", "brig"] }], quarry: "hermine", foe: "hermine" } as unknown as ParseContext;
  const say = (s: string) => readLayingOn(s, ctx);
  const lay = (more = {}) => ({ kind: "lay-aboard", target: "hermine", ...more });
  it("lays her aboard at the place that is named", () => {
    for (const s of ["board her on the quarter", "board her by the quarter", "lay her aboard on the quarter", "run her aboard aft", "board her aft", "lay the hermine aboard on her quarter", "lay us alongside her quarterdeck", "board the brig on the quarter"]) expect(say(s), s).toEqual(lay({ at: "quarter" }));
    for (const s of ["board her amidships", "lay her aboard in the waist", "run her aboard amidships", "board her in the waist"]) expect(say(s), s).toEqual(lay({ at: "waist" }));
    for (const s of ["board her on the bow", "board her by the bows", "lay her aboard on the bow", "board her forward", "lay the hermine aboard by the bow"]) expect(say(s), s).toEqual(lay({ at: "bow" }));
  });
  it("and on the side that is named, by her or by the wind", () => {
    expect(say("board her on the larboard quarter")).toEqual(lay({ at: "quarter", side: "larboard" }));
    expect(say("lay her aboard on the starboard bow")).toEqual(lay({ at: "bow", side: "starboard" }));
    expect(say("board her on the lee quarter")).toEqual(lay({ at: "quarter", of: "lee" }));
    expect(say("board her on the weather side")).toEqual(lay({ of: "weather" }));
  });
  it("takes a plain 'board her' for it, since she is not alongside", () => {
    for (const s of ["board her", "board the hermine", "let's board her", "we'll board her", "run her aboard", "run us alongside her", "close and board her", "get alongside and board her", "ram her and board"]) expect(say(s), s).toEqual(lay());
  });
  it("tells off who is to board, and who is to repel boarders", () => {
    expect(say("stand by to board")).toMatchObject({ kind: "deck-fight", what: "stand-by" });
    expect(say("call the second party")).toMatchObject({ kind: "deck-fight", what: "stand-by", who: "second" });
    expect(say("repel boarders")).toMatchObject({ kind: "deck-fight", what: "post" });
    expect(say("i'll lead the boarders myself")).toMatchObject({ kind: "deck-fight", what: "lead" });
  });
  it("leaves the guns and the sails alone", () => {
    for (const s of ["fire", "fire at her quarterdeck", "fire as they bear", "load with grape", "cease firing", "haul aboard the fore tack", "steer north", "keep her on our quarter", "close her", "rake her", "how do they do", "bring the ship to the wind", "send a boat to board the brig", "strike", "cut away the wreck"]) expect(say(s), s).toBeNull();
    expect(readLayingOn("board her", { marks: [] } as unknown as ParseContext)).toBeNull();
  });
});

describe("the plain words of one who has never boarded anything (the lesson in boarding, T315)", () => {
  const ctx = { marks: [{ id: "hermine", name: "the Hermine", aliases: ["hermine", "brig"] }], quarry: "hermine", foe: "hermine" } as unknown as ParseContext;
  const say = (s: string) => readLayingOn(s, ctx);
  it("asked whether it is time, he is answered, and nobody runs the ship aboard of her for it", () => {
    for (const s of ["can we board her", "can we board her now", "could we board her yet", "may we board her", "shall we board", "shall we board her now", "should we board her", "should i board her", "is it time to board her", "is it time to board", "is she ready to be boarded", "can she be boarded", "when can we board her", "when should we board", "is it safe to board her", "are we ready to board her"])
      expect(say(s), s).toEqual({ kind: "ask", about: "task" });
  });
  it("sends her alongside by any way of saying it", () => {
    for (const s of ["take her by boarding", "jump aboard her", "storm her", "run into her", "tie up to her", "get next to her and board", "capture her", "get us onto her deck"]) expect(say(s), s).toMatchObject({ kind: "lay-aboard", target: "hermine" });
  });
  it("loads with grape, and holds it till she touches", () => { for (const s of ["load with grape and hold it", "load grape and hold it till we touch", "load with grape and hold it for the moment she touches"]) expect(say(s), s).toEqual({ kind: "load", shot: "grape" }); });
  it("with her fast, sends them over, gets them ready, ties her up and asks who is winning", () => {
    for (const s of ["send the men over", "send the men across", "send our people over", "send them over", "send them across", "send everyone", "get over there", "attack her deck", "jump aboard her", "send the people across", "capture her", "men over"]) expect(read(s), s).toMatchObject({ what: "away" });
    for (const s of ["get the men ready", "arm the men", "get the men ready to board", "get the people ready to go across"]) expect(read(s), s).toMatchObject({ what: "stand-by" });
    for (const s of ["tie her up", "tie her to us", "don't let go of her"]) expect(read(s), s).toMatchObject({ what: "keep-fast" });
    for (const s of ["who is winning", "are we winning", "are they winning", "how are our men doing"]) expect(read(s), s).toMatchObject({ what: "how" });
    for (const s of ["can we board her now", "should i send them over", "shall we board", "is it time to send the men over"]) expect(read(s), s).toEqual({ kind: "ask", about: "task" });
  });
  it("and is none of these when it is of something else", () => {
    for (const s of ["can we reach her", "shall we tack", "capture the hoy", "get the men ready to make sail", "get the guns ready", "send the cutter over", "can the guns bear"]) expect(say(s), s).toBeNull();
    for (const s of ["send the wounded below", "send a boat", "arm the cutter", "how many men have we lost"]) expect(read(s), s).toBeNull();
  });
});

describe("the orders to soldiers carried in the ship (B8)", () => {
  const troops = { ...fast, troops: true } as ParseContext, guns = { marks: [], foe: "hermine", troops: true } as unknown as ParseContext;
  const LINES: [string, object][] = [
    ["soldiers below", { what: "below" }], ["keep the soldiers below", { what: "below" }], ["send the soldiers down the hatches", { what: "below" }], ["get the soldiers out of sight", { what: "below" }],
    ["soldiers on deck", { what: "stand-by" }], ["bring the soldiers up", { what: "stand-by" }], ["call up the soldiers from below", { what: "stand-by" }], ["have the soldiers stand by to board", { what: "stand-by" }],
    ["soldiers lie down", { what: "lie-down" }], ["tell the soldiers to keep their heads down", { what: "lie-down" }],
    ["soldiers to the rail", { what: "stand-up" }], ["line the rail with the soldiers", { what: "stand-up" }], ["soldiers stand up", { what: "stand-up" }],
    ["soldiers fire at her waist", { what: "muskets", at: "waist" }], ["soldiers, give her a volley", { what: "muskets" }], ["the troops are to fire into her quarterdeck", { what: "muskets", at: "quarterdeck" }],
    ["soldiers to the quarterdeck", { what: "post", at: "quarterdeck" }], ["soldiers to the forecastle", { what: "post", at: "forecastle" }],
    ["soldiers over", { what: "away" }], ["soldiers away", { what: "away" }], ["send the soldiers after him", { what: "away" }], ["soldiers to her forecastle", { what: "away", at: "forecastle" }], ["soldiers board her", { what: "away" }], ["soldiers over the side", { what: "away" }],
    ["how are the soldiers", { what: "how" }], ["where are the soldiers", { what: "how" }], ["how many soldiers have we left", { what: "how" }], ["soldiers hold what you have", { what: "hold" }], ["recall the soldiers", { what: "recall" }],
  ];
  it("each by any way of saying it, with her fast and at the guns alike", () => {
    for (const [line, want] of LINES) { expect(readDeckFight(line, troops), line).toMatchObject({ who: "soldiers", ...want }); expect(readLayingOn(line, guns), line).toMatchObject({ who: "soldiers", ...want }); }
  });
  it("hers are not ours, and with none aboard the soldiers are the marines, as they always were", () => {
    expect(readDeckFight("fire at her soldiers", troops)?.who).not.toBe("soldiers");
    expect(readDeckFight("soldiers fire at her waist", fast)).toMatchObject({ what: "muskets", at: "waist" });
    expect(readDeckFight("marines, fire at her waist", troops)).toEqual({ kind: "deck-fight", what: "muskets", at: "waist" });
    expect(readLayingOn("soldiers on deck", { ...guns, troops: undefined } as unknown as ParseContext)).toBeNull();
  });
});
