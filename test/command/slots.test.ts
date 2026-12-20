import { describe, expect, it } from "vitest";
import {
  findAmount, findDistance, findMark, findPreset, findSailWork, findSide, parseAmount, parseMark, parsePreset, parseRelative,
} from "../../src/command/slots.ts";
import { loadCorpus } from "./corpus.ts";

const ctx = loadCorpus().context;

describe("amounts of a turn", () => {
  it.each([
    ["a point", 11.25], ["1 point", 11.25], ["2 points", 22.5], ["a couple of points", 22.5],
    ["10 degrees", 10], ["half a point", 5.625],
  ])("%s → %s°", (text, deg) => expect(parseAmount(text)).toBeCloseTo(deg));
  it("finds one in a longer line", () => expect(findAmount("ease her off 2 points")).toBeCloseTo(22.5));
  it("rejects other text", () => expect(parseAmount("2 miles")).toBeNull());
});

describe("relative turns", () => {
  it.each([
    ["2 points to starboard", 22.5], ["starboard 2 points", 22.5], ["2 points starboard", 22.5],
    ["a point to larboard", -11.25], ["larboard a point", -11.25], ["a point to port", -11.25],
    ["10 degrees to port", -10], ["20 degrees to starboard", 20],
  ])("%s → %s°", (text, deg) => expect(parseRelative(text)).toBeCloseTo(deg));
  it("needs a side", () => expect(parseRelative("2 points")).toBeNull());
});

describe("sides", () => {
  it.each([
    ["keeping it to starboard", "starboard"], ["on our larboard hand", "larboard"], ["leaving it to port", "larboard"],
    ["come right 20 degrees", "starboard"], ["bring her 10 degrees left", "larboard"],
  ])("%s → %s", (text, side) => expect(findSide(text)).toBe(side));
  it("none, or both, is no side", () => {
    expect(findSide("go about")).toBeNull();
    expect(findSide("larboard or starboard")).toBeNull();
  });
});

describe("sail plans", () => {
  it.each([
    ["topsails", "topsails"], ["the storm staysails", "storm staysails"], ["close reefed topsails", "close-reefed topsails"],
    ["single reefed topsails", "reefed topsails"], ["double reefed topsails and t'gallants", "double-reefed topsails and topgallants"],
  ])("%s → %s", (text, preset) => expect(parsePreset(text, ctx)).toBe(preset));
  it("finds the longest plan named in a longer line", () => {
    expect(findPreset("strip her to her topsails", ctx)).toBe("topsails");
    expect(findPreset("get the plain sail on her", ctx)).toBe("plain sail");
    expect(findPreset("make all plain sail now", ctx)).toBe("all plain sail");
  });
  it("rejects unknown plans", () => expect(parsePreset("more sail", ctx)).toBeNull());
});

describe("marks", () => {
  it.each([
    ["no 1", "1"], ["number 1", "1"], ["buoy number 1", "1"], ["the weather mark", "1"], ["2", "2"],
    ["the mark boat", "boat"], ["the boat", "boat"], ["the pin", "pin"],
  ])("%s → %s", (text, id) => expect(parseMark(text, ctx)).toBe(id));
  it("rejects what is not in sight", () => {
    expect(parseMark("no 7", ctx)).toBeNull();
    expect(parseMark("the buoy", ctx)).toBeNull();
  });
  it("finds the one mark named in a longer line", () => {
    expect(findMark("take no 1 on our larboard hand", ctx)).toBe("1");
    expect(findMark("go round the leeward mark", ctx)).toBe("3");
    expect(findMark("run down to the mark boat", ctx)).toBe("boat");
    expect(findMark("from no 1 to no 2", ctx)).toBeNull();
  });
});

describe("distances", () => {
  it.each([["5 miles to the north east", 5], ["beat to ne 5", 5], ["2.5 miles", 2.5], ["a mile", 1], ["5 cables to the ne", 0.5], ["ne 5 cables", 0.5]])(
    "%s → %s", (text, nm) => expect(findDistance(text)).toBe(nm),
  );
});

describe("work on named sails, found in a longer line", () => {
  it.each([
    ["get the t'gallants clewed up", { work: "clew-up", sails: "topgallants" }],
    ["douse the topgallant sails", { work: "furl", sails: "topgallants" }],
    ["let go the fore topsail sheets", { work: "let-fly", sails: "fore topsail" }],
    ["sheet home the courses again", { work: "set", sails: "courses" }],
    ["haul down the jib smartly", { work: "clew-up", sails: "jib" }],
    // T125's words, for Jev's handle_sail and the model's handle-sail.
    ["get the courses up out of the way of the guns", { work: "clew-up", sails: "courses" }],
    ["up courses", { work: "clew-up", sails: "courses" }],
    ["let fall the foresail and mainsail", { work: "set", sails: "courses" }],
    ["let fall the foresail", { work: "set", sails: "fore course" }],
    ["haul aboard the fore and main tacks", { work: "set", sails: "courses" }],
  ])("%s", (text, want) => expect(findSailWork(text)).toEqual(want));
  it("takes no sail but a course as hauled up by 'up'", () => {
    expect(findSailWork("get the topsails up")).toBeNull();
  });
  it("takes the fore and main together as the courses only when no other sail is named", () => {
    expect(findSailWork("clew up the fore and main topsails")).toEqual({ work: "clew-up", sails: "topsails" });
    expect(findSailWork("set the fore and main staysails")).toEqual({ work: "set", sails: "staysails" });
  });
  it("needs both the work and the sails", () => {
    expect(findSailWork("the topgallants")).toBeNull();
    expect(findSailWork("clew up")).toBeNull();
  });
});
