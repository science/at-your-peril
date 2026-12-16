/** The master's start, seeds 17 to 32 (start-line.test.ts has the reason). */
import { describe, expect, it } from "vitest";
import { startWarnings } from "./masters-run.ts";

describe("the master starts windward and leeward with its ends clear (T69, seeds 17 to 32)", () => {
  it("at seeds 17 to 32 nobody warns of the mark boat or the pin buoy, and neither is touched", () => {
    expect(Array.from({ length: 16 }, (_, i) => startWarnings(i + 17)).filter((r) => r.lines.length)).toEqual([]);
  });
});
