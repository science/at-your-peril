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
