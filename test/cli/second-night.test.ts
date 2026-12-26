/** A second night at the cove is known for one (a playtest, 2026-12-26): the pilot does not tell his chart over again, and the land she last lost is not Jersey. */
import { describe, expect, it } from "vitest";
import { landingLevel, pickupLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { coveNightOf, newCareer } from "../../src/exercise/career.ts";
import type { World } from "../../src/orders/world.ts";

const evening = (w: World) => { const s = createSession(w, { scenario: "landing", seed: 1, autoPause: "off" }); return `${execute(s, "where are we?").join("\n")}\n${[execute(s, "make for the cove"), execute(s, "wait 15")].flat().join("\n")}`; };

describe("the nights at the cove", () => {
  it("the first: he tells the captain what he has pencilled, and she comes from Jersey", () => {
    const said = evening(landingLevel(1, 28, "flood", { pilot: true, rough: true })); expect(said).toMatch(/I've pencilled your chart/); expect(said).toMatch(/lost Jersey/);
  });
  it("the next, and the pickup's: neither", () => {
    for (const w of [landingLevel(1, 29, "flood", { pilot: true, again: true }), pickupLevel(1, 6, {}, { pilot: true })]) {
      const said = evening(w); expect(said).not.toMatch(/pencilled your chart|Jersey/); expect(said).toMatch(/lost the land/);
    }
  });
  it("the career says which it is", () => {
    const c = newCareer("Thomas Hale"); expect(coveNightOf(c)).toBeNull();
    expect(coveNightOf({ ...c, service: { landingNight: 29, refused: true } })).toEqual({ again: true });
  });
});
