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
