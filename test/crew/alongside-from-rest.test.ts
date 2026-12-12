/**
 * Ticket T21 (the playtest, seed 5 real, 11:31): laying a vessel aboard from hove to, her quarter across the
 * wind, the master put the ship about at once with no way on her ("Hands about ship!") and she lay in irons.
 * Going about on the chase is his judgement as on a route (`goAbout`): she would not stay from rest, so he
 * wears her; with way on her, close-hauled, he tacks.
 */
import { describe, expect, it } from "vitest";
import { knots } from "../../src/core/units.ts";
import { layAboard, stepAlongside, type AlongsideTask } from "../../src/crew/alongside.ts";
import { createCrew } from "../../src/crew/master.ts";
import type { Env } from "../../src/sailing/step.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { createShip } from "../../src/ship/ship.ts";

/** A frigate close-hauled on the starboard tack (the wind from the north, her head WNW) at `kn`, and a vessel two miles east running east at two knots. */
function goingAboutFor(kn: number) {
  const env: Env = { wind: { dir: 0, speed: knots(10) }, waveHeight: 0, current: { east: 0, north: 0 } };
  const ship = createShip(APOLLO, { name: "Test", preset: "topsails", heading: 298, speed: knots(kn) });
  const crew = createCrew({ closeHauledTwa: 62, madeGoodTwa: 68 }, { kind: "wind", twa: 62 });
  layAboard(crew, "prize", { x: 3700, y: 0, heading: 90, speed: knots(2), halfBeam: 3 }, "starboard", APOLLO.hull.beam / 2);
  stepAlongside(crew, crew.task as AlongsideTask, ship, env, 0.5, APOLLO);
  return crew.manoeuvre;
}

describe("going about on the chase to lay her aboard (T21)", () => {
  it("with no way on her he wears, not tacks: she would not stay", () => {
    expect(goingAboutFor(0.1)).toMatchObject({ kind: "wear", insteadOfTack: true });
  });

  it("close-hauled with way on her he tacks", () => {
    expect(goingAboutFor(6)).toMatchObject({ kind: "tack" });
  });
});
