/**
 * The master's approach to the start line keeps its ends clear (ticket T69). Placed close-hauled on the starboard
 * tack to cross the line's middle, a backing wind heads her toward the mark boat at its end; he stood on until a tack
 * for the middle was laid, some 50 m short of the line beside the boat, and the officer of the watch warned that her
 * course would touch it (seeds 6 and 18 of 1 to 32). Seeds 17 to 32 are in start-line-b.test.ts, so that the two halves
 * run side by side.
 */
import { describe, expect, it } from "vitest";
import { startWarnings } from "./masters-run.ts";

describe("the master starts windward and leeward with its ends clear (T69)", () => {
  it("at seeds 1 to 16 nobody warns of the mark boat or the pin buoy, and neither is touched", () => {
    expect(Array.from({ length: 16 }, (_, i) => startWarnings(i + 1)).filter((r) => r.lines.length)).toEqual([]);
  });
});
