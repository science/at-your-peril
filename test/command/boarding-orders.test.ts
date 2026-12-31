/** The orders of a captain with an enemy fast alongside (src/command/boarding-orders.ts): words that mean something else at any other time, and those that are left alone. */
import { describe, expect, it } from "vitest";
import { readDeckFight } from "../../src/command/boarding-orders.ts";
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
