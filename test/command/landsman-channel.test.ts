/**
 * What two newcomers typed in the pilot's channel and nobody understood (docs/review/mission-2-newcomer-3.md, 2026-12-30), exactly as they typed it, read without Jev.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const read = (line: string): unknown => {
  const r = interpretOffline(line, contextFor(start()));
  return r.unresolved || r.reply.kind !== "directive" ? null : r.reply.directive.intent;
};

describe("a landsman's questions in the channel", () => {
  it.each<[string, object]>([
    ["are we going to get out in time?", { kind: "measure", what: "weigh-by" }],
    ["what happens if we stay for the rest of them?", { kind: "measure", what: "weigh-by" }],
    ["can the boats go on after we leave?", { kind: "measure", what: "meet-out" }],
    ["are we going to stop short of the pool?", { kind: "measure", what: "pool" }],
    ["won't we be too early?", { kind: "ask", about: "tide", of: "early" }],
    ["how do we get the jolly boat back?", { kind: "measure", what: "jolly-boat" }],
    ["how are the wounded?", { kind: "ask", about: "party", of: "soldiers" }],
    ["are they ready on the beach?", { kind: "ask", about: "party", of: "soldiers" }],
    ["should we just carry on like this?", { kind: "ask", about: "advice" }],
    ["Mr Penhallow, are we going the right way?", { kind: "ask", about: "advice" }],
    ["what sail should we set?", { kind: "ask", about: "advice" }],
    ["send the cutter in once more for the soldiers", { kind: "take-off", boat: "first-cutter" }],
    ["bring off the hurt first", { kind: "take-off" }],
    ["keep the rock and the mill in one", { kind: "stand-in" }],
    ["make north by west", { kind: "steer", course: { kind: "absolute", deg: 348.75 } }],
  ])("%s", (line, intent) => expect(read(line)).toMatchObject(intent));

  it("and nothing else is taken for them", () => {
    for (const line of ["make for the entry", "make sail"]) expect(read(line)).not.toMatchObject({ kind: "steer" });
  });
});

/** With the passengers ashore she is on her way out again, by the same two marks. */
const readOut = (line: string): unknown => {
  const r = interpretOffline(line, { ...contextFor(start()), outward: true });
  return r.unresolved || r.reply.kind !== "directive" ? null : r.reply.directive.intent;
};

describe("the rock and the mill in one, whichever way she is going", () => {
  const LINES = ["keep the rock and the mill in one", "keep the white rock and the mill in line", "steer with the rock and the mill in one", "hold the marks in line", "keep the mill and the rock together"];
  it.each(LINES)("%s, on the way in", (line) => expect(read(line)).toEqual({ kind: "stand-in" }));
  it.each(LINES)("%s, on the way out, never takes her in", (line) => expect(readOut(line)).toEqual({ kind: "stand-out" }));
});

describe("what was left of the newcomers' lines", () => {
  it.each<[string, object]>([
    ["are the soldiers ready?", { kind: "ask", about: "party", of: "soldiers" }],
    ["are the men down?", { kind: "ask", about: "party", of: "soldiers" }],
    ["send the cutter in for soldiers and the wounded", { kind: "take-off", boat: "first-cutter" }],
    ["send the cutter for the wounded and the soldiers", { kind: "take-off", boat: "first-cutter" }],
    ["when does the water leave the bar?", { kind: "measure", what: "weigh-by" }],
    ["how long have we till the bar shuts?", { kind: "measure", what: "weigh-by" }],
    ["We shall come back tomorrow night", { kind: "another-night" }],
  ])("%s", (line, intent) => expect(read(line)).toMatchObject(intent));
});
