/**
 * Par fought again (the user, 2026-12-08): a lucky ball may lose the master and first lieutenant's own
 * sham fight, as it may lose the player's; par is then worked out again with fresh dice, so that it is
 * always a winning time by the doctrine. At seed 13 the first fight is lost: her wheel shot away and
 * two sets of braces cut ("unmanageable").
 */
import { describe, expect, it } from "vitest";
import { allowedFor, createTrial } from "../../src/exercise/trials.ts";

describe("par, when the master's own fight is lost", () => {
  it("is fought again with fresh dice and taken from the first one won", () => {
    const w = createTrial("sham-fight", 13);
    expect(w.exercise!.par).not.toBeNull();
    expect(w.exercise!.limit).toBe(allowedFor(w.exercise!.par));
  }, 600_000);
});
