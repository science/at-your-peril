/** The plain questions of a captain who knows little of the sea (docs/review/pilots-channel-newcomer.md, "Left, and why"), as the lexicon reads them. */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const read = (line: string) => { const r = interpretOffline(line, contextFor(start())).reply; return r.kind === "directive" ? r.directive.intent : r.kind; };

const ASKED: Record<string, string[]> = {
  "party trips": ["how many trips can we make?", "how many trips can the boats make before the bar shuts?", "how many trips have we time for?", "how many more trips can we make tonight?", "how many trips will it take?", "how many trips do we need?", "have we time for another trip?", "is there time for one more load?", "can we get them all off?", "can we bring all of them off before the ebb?"],
  "party trip": ["how long will the boats take?", "how long will the boat take?", "how long does a trip take?", "how long is a trip?", "how long does the cutter take there and back?", "how long will the jolly boat be?", "how long will the boats be gone?", "how long will each trip take?"],
  "party holds": ["how many can the boats carry?", "how many men can the boats carry?", "how many can the cutter hold?", "how many men does the cutter hold?", "how many will the jolly boat take?", "how many can we take at a time?", "how many can they carry each?"],
  "weather hold": ["will the wind hold?", "Will the wind change?", "is the wind going to drop?", "will the wind last?", "will this wind hold?", "how long will the wind hold?", "will the wind hold till morning?", "what does the glass say?", "how is the glass?", "is it going to blow tonight?", "Renouf, will the wind hold?"],
  "weather stays": ["can we tack at this speed?", "can we tack?", "will she tack?", "can she tack now?", "will she stay?", "have we way enough to tack?", "has she enough way on to go about?", "are we going fast enough to tack?", "will she miss stays?"],
  "tide high": ["how long till high water?", "how long until high tide?", "how long is it till high water?", "how long until the ebb?", "when does the ebb start?"],
  "tide low": ["how long till low water?", "how long until low tide?", "when does the flood make?"],
  "tide turn": ["how long until the tide turns?", "how long before the tide turns?", "how much longer will the flood run?"],
  "hour day": ["when does it get light?", "when will it be light?", "when is dawn?", "when is sunrise?", "what time is daybreak?", "how long until daylight?", "how long till morning?", "when does the sun come up?", "how long till it gets light?"],
};

describe("what he asks", () => {
  // The user's UAT, 2026-12-28: he was told that there was sand on the arming.
  it.each(["how much bottom", "how much bottom have we?", "how much under our keel?", "how much water under the keel?"])("%s: the depth, and not what the bottom is made of", (line) => expect(read(line)).toEqual({ kind: "ask", about: "depth" }));

  for (const [what, lines] of Object.entries(ASKED)) it.each(lines)(`%s: ${what}`, (line) => { const [about, of] = what.split(" "); expect(read(line)).toEqual({ kind: "ask", about, of }); });

  it.each([["when is high water?", { about: "tide" }], ["when do they show the light?", { about: "light" }], ["when is the light?", { about: "light" }], ["when will it be dark?", { about: "hidden" }], ["how many are left?", { about: "party", of: "soldiers" }],
    ["will the weather hold?", { about: "weather" }], ["what time is it?", { about: "hour" }]])("%s is read as before", (line, want) => expect(read(line)).toEqual({ kind: "ask", ...want }));
});
