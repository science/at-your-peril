/**
 * Every line spoken to the captain names its speaker (the user, 2026-12-09): "Master: Steady, sir:
 * ESE." The scenarios of sailing here; those of action in speakers-action.test.ts.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { attributed, spoken } from "../../src/present/speaker.ts";
import { ACTION, unattributed } from "../support/speakers.ts";

describe("who is speaking", () => {
  it("puts the speaker's name first, once", () => {
    expect(spoken("master", "Steady, sir: ESE.")).toBe("Master: Steady, sir: ESE.");
    expect(spoken("master", "First lieutenant: Very good, sir.")).toBe("First lieutenant: Very good, sir.");
    expect(attributed("[08:02] Lieutenant of the main deck: Starboard guns bear, sir.")).toBe(true);
    expect(attributed("Steady, sir.")).toBe(false);
  });

  for (const name of Object.keys(SCENARIOS).filter((n) => !ACTION.includes(n))) {
    it(`is said in every line of ${name}`, () => {
      expect(unattributed(name)).toEqual([]);
    });
  }
});
