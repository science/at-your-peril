/**
 * Relative orders read offline: a step of sail from what she carries, and a turn from her head or
 * from the wind. The plan or course is resolved when the order is compiled (test/orders/compile).
 */
import { describe, expect, it } from "vitest";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import type { Intent } from "../../src/orders/directive.ts";

const ctx = contextFor(createTrial("windward-leeward", 1, { par: false }));
const read = (line: string) => interpretOffline(line, ctx).reply;
const means = (intent: Intent) => ({ kind: "directive", directive: { intent } });

const cases: [string, Intent][] = [
  ["shorten sail", { kind: "shift-sail", by: "less" }],
  ["shorten sail to slow us down", { kind: "shift-sail", by: "less" }],
  ["shorten sail again", { kind: "shift-sail", by: "less" }],
  ["shorten sail a little", { kind: "shift-sail", by: "less" }],
  ["take in sail", { kind: "shift-sail", by: "less" }],
  ["take in some sail", { kind: "shift-sail", by: "less" }],
  ["reduce sail", { kind: "shift-sail", by: "less" }],
  ["take some sail off her", { kind: "shift-sail", by: "less" }],
  ["make more sail", { kind: "shift-sail", by: "more" }],
  ["set more sail", { kind: "shift-sail", by: "more" }],
  ["more sail", { kind: "shift-sail", by: "more" }],
  ["take in a reef", { kind: "shift-sail", by: "reef" }],
  ["take another reef", { kind: "shift-sail", by: "reef" }],
  ["take in another reef", { kind: "shift-sail", by: "reef" }],
  ["take another reef in the topsails", { kind: "shift-sail", by: "reef" }],
  ["shake out a reef", { kind: "shift-sail", by: "unreef" }],
  ["shake a reef out", { kind: "shift-sail", by: "unreef" }],
  ["let out a reef", { kind: "shift-sail", by: "unreef" }],
  ["shake out a reef in the topsails", { kind: "shift-sail", by: "unreef" }],
  ["steer port 15 degrees", { kind: "steer", course: { kind: "relative", deg: -15 } }],
  ["steer 15 degrees to port", { kind: "steer", course: { kind: "relative", deg: -15 } }],
  ["turn 10 degrees to starboard", { kind: "steer", course: { kind: "relative", deg: 10 } }],
  ["starboard 5 deg", { kind: "steer", course: { kind: "relative", deg: 5 } }],
  ["port 15", { kind: "steer", course: { kind: "relative", deg: -15 } }],
  ["fall off the wind 10 degrees", { kind: "steer", course: { kind: "wind", deg: -10 } }],
  ["fall off the wind 10", { kind: "steer", course: { kind: "wind", deg: -10 } }],
  ["fall off", { kind: "steer", course: { kind: "wind", deg: -11.25 } }],
  ["let her fall off two points", { kind: "steer", course: { kind: "wind", deg: -22.5 } }],
  ["head up 5 degrees", { kind: "steer", course: { kind: "wind", deg: 5 } }],
  ["luff 5", { kind: "steer", course: { kind: "wind", deg: 5 } }],
];

describe("relative orders, read offline", () => {
  for (const [line, intent] of cases) {
    it(line, () => expect(read(line)).toEqual(means(intent)));
  }
});

describe("what stays as it was", () => {
  it("an order to the master is still his", () => {
    expect(read("make more sail, master")).toEqual({ kind: "directive", directive: { to: "master", intent: { kind: "shift-sail", by: "more" } } });
  });
  it("a plan named is that plan, whatever the verb", () => {
    expect(read("reef topsails")).toEqual(means({ kind: "make-sail", preset: "reefed topsails" }));
    expect(read("shorten sail to reefed topsails")).toEqual(means({ kind: "make-sail", preset: "reefed topsails" }));
  });
  it("make sail alone still asks which", () => {
    expect(read("make sail")).toEqual({ kind: "clarify", verb: "make-sail", question: "What sail shall I make, sir?" });
  });
  it("a bare number is a course, not a turn, unless a side or the wind is named", () => {
    expect(read("steer 15")).toEqual(means({ kind: "steer", course: { kind: "absolute", deg: 15 } }));
  });
});
