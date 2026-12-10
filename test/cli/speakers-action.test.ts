/**
 * Every line spoken to the captain names its speaker (the user, 2026-12-09), in the scenarios of
 * action: the hoy, the boat ahead, the mark and the sham fight. The rest in speakers.test.ts.
 */
import { describe, expect, it } from "vitest";
import { ACTION, unattributed } from "../support/speakers.ts";

describe("who is speaking, in action", () => {
  for (const name of ACTION) {
    it(`is said in every line of ${name}`, () => {
      expect(unattributed(name)).toEqual([]);
    });
  }
});
