/**
 * The orders Jev is taught at the re-record that follows the boats' work of 2026-12-29 and 30 (docs/review/rerecord-queue.md): people put down into a boat, a boat asked
 * after, the carronade in the launch, the sound men before the hurt, and her heading. Jev names the order and the words give its values, with stubbed answers.
 */
import { describe, expect, it } from "vitest";
import type { ParseContext } from "../../src/command/context.ts";
import { decide } from "../../src/command/decide.ts";
import { VERBS, type JevAnswers, type Verb } from "../../src/command/jev.ts";
import { normalise } from "../../src/command/normalise.ts";

const NIGHT: ParseContext = { presets: ["topsails"], marks: [{ id: "entry", name: "the entry", aliases: [], place: true }], service: "land", soldiers: true };
const read = (line: string, verb: Verb, question = 0.01) => {
  const a: JevAnswers = {
    verb: { choice: verb, probabilities: Object.fromEntries(VERBS.map((v) => [v, v === verb ? 0.96 : 0.04 / (VERBS.length - 1)])) as Record<Verb, number> },
    question, negated: 0.01, offTopic: 0.01, multi: 0.01,
  };
  return decide(normalise(line).text, a, NIGHT, { single: true });
};

describe("the verbs of the boats", () => {
  it.each<[string, Verb, unknown]>([
    ["see our guests down over the side and settled in the cutter", "embark", { kind: "embark", boat: "first-cutter", party: "passengers", named: true }],
    ["see the gentlemen up out of the cutter again", "embark", { kind: "embark", boat: "first-cutter", party: "passengers", out: true, named: true }],
    ["her own people are to get down into the launch, and nobody besides the crew", "embark", { kind: "embark", boat: "launch", crew: true }],
    ["the cutter is to pull for the beach now and our passengers stay behind", "take_off_party", { kind: "take-off", boat: "first-cutter", party: "soldiers", without: true, named: true }],
    ["I want that twelve-pounder in the launch before she goes", "boat_gun", { kind: "boat-gun", boat: "launch" }],
    ["get that gun out of the launch, she'll want the room", "boat_gun", { kind: "boat-gun", boat: "launch", out: true }],
    ["those who can still stand and hold a musket are to have the next boat", "sound_men_first", { kind: "sound-first" }],
    ["could those fellows ashore hang a lamp on the white rock for us", "rock_light", { kind: "rock-light" }],
    ["could they hang a lamp by the mill", "rock_light", { kind: "rock-light", mill: true }],
  ])("%s", (line, verb, intent) => expect(read(line, verb)).toEqual({ status: "exact", intent }));

  it.each<[string, Verb, unknown]>([
    ["where is her head just at present", "ask_heading", { kind: "ask", about: "heading" }],
    ["what on earth is keeping the cutter", "ask_boat", { kind: "ask", about: "boat", of: "first-cutter" }],
    ["what on earth is keeping the jolly boat", "ask_boat", { kind: "ask", about: "boat", of: "jolly-boat" }],
    // The finer thing asked goes by the words.
    ["and supposing the sun comes up with us still lying here", "ask_hidden", { kind: "ask", about: "hidden", of: "day" }],
    ["could anybody on that shore make us out", "ask_hidden", { kind: "ask", about: "hidden" }],
    ["is what daylight we have left enough for the job", "ask_hour", { kind: "ask", about: "hour", of: "light" }],
    ["and supposing we fetch up at the bar an hour too soon", "ask_tide", { kind: "ask", about: "tide", of: "early" }],
    ["what number of the poor fellows are wounded", "ask_party", { kind: "ask", about: "party", of: "soldiers" }],
    // No boat named: all of them.
    ["what on earth is keeping them out there", "ask_boat", { kind: "ask", about: "boats" }],
  ])("%s", (line, verb, intent) => expect(read(line, verb, 0.97)).toEqual({ status: "exact", intent }));

  it("asks into what boat the gun is to go, when none is named: the ship's own guns are carronades", () => {
    expect(read("get that carronade shifted", "boat_gun").status).toBe("clarify");
  });
});
