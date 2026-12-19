/**
 * T125, fighting sail (the user, 2026-12-19; docs/references/fighting-sail.md): the period's words for hauling up the
 * courses and letting them fall again, and the player's own "fighting sail", "fighting tops" and "battle sails" taken
 * and answered in the period's words (as T108's landsman words are).
 */
import { describe, expect, it } from "vitest";
import { interpretOffline } from "../../src/command/interpret.ts";
import { seaLine } from "../../src/command/landsman.ts";
import { contextOf, loadCorpus } from "./corpus.ts";

const corpus = loadCorpus();
const ctx = contextOf(corpus, corpus.groups.find((g) => g.id === "steer-quarter-point")!);
const read = (line: string) => interpretOffline(line, ctx).reply;
const work = (w: string, sails: string) => ({ kind: "directive", directive: { intent: { kind: "handle-sail", work: w, sails } } });

describe("the courses hauled up and let fall, in the period's words", () => {
  it("up courses, and haul up or clew up the courses, as before", () => {
    for (const line of ["up courses", "haul up the courses", "clew up the courses"]) expect(read(line), line).toEqual(work("clew-up", "courses"));
    expect(read("up foresail")).toEqual(work("clew-up", "fore course"));
  });
  it("let fall the courses, or one of them; haul aboard the tacks", () => {
    expect(read("let fall the courses")).toEqual(work("set", "courses"));
    expect(read("let fall the foresail")).toEqual(work("set", "fore course"));
    expect(read("haul aboard the tacks")).toEqual(work("set", "courses"));
    expect(read("haul aboard the fore tack")).toEqual(work("set", "fore course"));
    expect(read("haul aboard the main tack")).toEqual(work("set", "main course"));
  });
  it("up is no order alone, nor up helm a sail's", () => {
    expect(read("up helm")).not.toEqual(work("clew-up", "courses"));
  });
});

describe("the player's own words for it", () => {
  it("fighting sail, fighting tops, battle sails: the courses hauled up and the topgallants taken in", () => {
    for (const line of ["make fighting sail", "set fighting sail", "fighting sail", "fighting tops", "set fighting tops", "battle sails", "set battle sails", "go to fighting sail"]) {
      expect(seaLine(line)?.text, line).toBe("haul up the courses and take in the topgallants");
      const r = read(line);
      expect(r.kind, line).toBe("directive");
      if (r.kind !== "directive") continue;
      expect(r.directive.intent).toEqual({ kind: "handle-sail", work: "clew-up", sails: "courses" });
      expect(r.directive.then?.intent).toEqual({ kind: "handle-sail", work: "furl", sails: "topgallants" });
    }
  });
});
