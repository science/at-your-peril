/**
 * What a captain waits for, in his own words (docs/review/misread-orders.md, "What newcomers ask for that the game has no order for"): the bar, the tide, the
 * moon, both boats, the surf, the flood to float her. What was read before is read as it was.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { waitValues } from "../../src/command/service-words.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const read = (line: string) => { const r = interpretOffline(line, contextFor(start())).reply; return r.kind === "directive" ? r.directive : r.kind; };

const WAITS: Record<string, string[]> = {
  bar: ["wait until there's water on the bar", "heave to until there's water on the bar", "wait for water on the bar", "wait till there is enough water on the bar", "wait until the bar opens", "wait until we can cross the bar", "lie to till there's water over the bar", "wait until there's enough water to go in"],
  "high-water": ["wait till high water", "wait for high tide", "wait here until high water", "wait until the tide is high", "wait for the top of the tide", "wait until the tide is in"],
  "low-water": ["wait for low water", "wait until low tide", "wait until the tide is out"],
  tide: ["wait until the tide turns", "wait for the turn of the tide", "wait for the tide to turn", "wait for slack water"],
  ebb: ["wait for the ebb", "wait until the ebb makes", "wait till the ebb", "wait until the tide goes out", "wait until the tide starts to fall"],
  flood: ["wait for the flood", "wait until the flood makes", "wait until the tide comes in", "wait until the tide starts rising"],
  moonset: ["wait until the moon sets", "wait until the moon is down", "wait till the moon goes down", "wait until the moon's down", "wait for the moon to set", "wait for moonset"],
  moonrise: ["wait until the moon rises", "wait for the moon to rise", "wait until the moon is up", "wait for the moon to come up", "wait for moonrise"],
  boats: ["wait until the boats are back", "wait for both boats", "wait till both boats are back", "wait for the boats to come back", "wait for the boats", "wait until both the boats are alongside"],
  surf: ["wait until the surf goes down", "wait for the sea to go down", "wait till the surf dies down", "wait until the waves are smaller", "wait until the sea is calmer", "wait until it is safe to land", "wait until the surf eases"],
  rock: ["tell me when you see the white rock", "call me when the white rock shows", "let me know when you can make out the white rock", "wait until we see the rock", "tell me when the white rock can be seen again"],
  light: ["tell me when there's a light on the beach", "let me know when you see a light ashore", "call me when a light shows on the beach", "tell me as soon as there is a signal from the shore"],
  afloat: ["wait until she floats", "wait for the tide to lift us", "wait until we are afloat", "wait till she's off", "wait until she is off the sand"],
};

describe("what is waited for", () => {
  for (const [what, lines] of Object.entries(WAITS)) it.each(lines)(`%s: ${what}`, (line) => expect(read(line)).toEqual({ intent: { kind: "wait-for", what } }));

  it.each([["wait until dark", "dark"], ["wait for daylight", "daylight"], ["wait till morning", "daylight"], ["wait for the light", "light"], ["wait for the boat", "boat"], ["wait until the boat is back", "boat"], ["wait here until half past five", "hour"]])("%s is read as before", (line, what) =>
    expect(read(line)).toMatchObject({ intent: { kind: "wait-for", what } }));

  it("an order after it is kept for when it has come", () =>
    expect(read("wait until there's water on the bar, then make for the entry")).toMatchObject({ intent: { kind: "wait-for", what: "bar" }, then: { intent: { kind: "make-for", target: "entry" } } }));

  it.each(["set the topsails when she's off", "set the topsails when she floats", "when she floats, set the topsails", "set the topsails as soon as she's afloat", "once we're off the sand set the topsails", "set the topsails once she comes off"])("an order for when she is off the ground: %s", (line) =>
    expect(read(line)).toMatchObject({ intent: { kind: "wait-for", what: "afloat" }, then: { intent: { kind: "make-sail" } } }));

  it.each([["let us bide till she can get over the bar", "bar"], ["we'll go when the tide has turned", "tide"], ["sit tight while that surf quietens", "surf"], ["we'll stop for the two boats", "boats"], ["till that moon's gone in", "moonset"], ["sing out if that white rock should show itself", "rock"], ["bide till that lantern on the white rock shows", "light"], ["hang about for Mr Lisle and the cutter", "boat"]])("from words in any order: %s", (line, what) =>
    expect(waitValues(line)).toEqual({ kind: "wait-for", what }));
});
