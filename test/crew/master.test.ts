import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { knots, NAUTICAL_MILE } from "../../src/core/units.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { createShip } from "../../src/ship/ship.ts";
import { stepShip } from "../../src/sailing/step.ts";
import { createWind, currentWind, stepWind } from "../../src/weather/wind.ts";
import { probableWaveHeight } from "../../src/weather/beaufort.ts";
import { beatTo, createCrew, makeSail, orderHelmRound, orderManoeuvre, stepCrew, type CrewState } from "../../src/crew/master.ts";
import type { CrewEvent } from "../../src/crew/events.ts";
import type { ShipState } from "../../src/ship/types.ts";
import { CLOSE_HAULED, DT } from "./support.ts";

const MADE_GOOD = 68; // close-hauled plus leeway, force 5 (npm run trials)

function voyage(ship: ShipState, crew: CrewState, windKn: number, seconds: number, until?: (e: CrewEvent[]) => boolean) {
  const wind = createWind({ dirFrom: 0, speed: knots(windKn) });
  const rng = new Rng(7);
  const events: CrewEvent[] = [];
  let t = 0;
  for (; t < seconds; t += DT) {
    stepWind(wind, t, DT, rng);
    const env = { wind: currentWind(wind), waveHeight: probableWaveHeight(windKn), current: { east: 0, north: 0 } };
    events.push(...stepCrew(crew, ship, env, DT, rng));
    stepShip(ship, APOLLO, env, DT, rng);
    if (until?.(events)) break;
  }
  return { events, t };
}

describe("the sailing master", () => {
  it("beats up to a mark five miles dead to windward, tacking on the lay lines", () => {
    // Wind from the north; start close-hauled on the starboard tack.
    const ship = createShip(APOLLO, { name: "Test", preset: "plain sail", heading: 360 - CLOSE_HAULED, speed: knots(6) });
    const crew = createCrew({ closeHauledTwa: CLOSE_HAULED, madeGoodTwa: MADE_GOOD }, { kind: "wind", twa: CLOSE_HAULED });
    beatTo(crew, { x: 0, y: 5 * NAUTICAL_MILE });
    const { events, t } = voyage(ship, crew, 19, 5 * 3600, (e) => e.some((x) => x.type === "MarkReached"));
    expect(events.some((e) => e.type === "MarkReached")).toBe(true);
    const tacks = events.filter((e) => e.type === "ManoeuvreCompleted").length;
    expect(tacks).toBeGreaterThanOrEqual(2);
    // Distance sailed ≈ 5 nm / cos(68°) ≈ 13 nm at ~6 kn ≈ 2¼ h, plus tacks and lane-keeping.
    expect(t).toBeLessThan(4 * 3600);
    expect(Math.hypot(ship.x, ship.y - 5 * NAUTICAL_MILE)).toBeLessThan(2 * 185.2);
  });

  it("carries out a sail-plan order while she sails", () => {
    const ship = createShip(APOLLO, { name: "Test", preset: "plain sail", heading: 90, speed: knots(8) });
    const crew = createCrew({ closeHauledTwa: CLOSE_HAULED, madeGoodTwa: MADE_GOOD }, { kind: "course", heading: 90 });
    makeSail(crew, ship, APOLLO, "double-reefed topsails", 19);
    const { events } = voyage(ship, crew, 19, 1800, (e) => e.some((x) => x.type === "SailPlanSet"));
    expect(events.at(-1)).toEqual({ type: "SailPlanSet", preset: "double-reefed topsails" });
  });

  it("tacks on order and then keeps her full and by on the new tack", () => {
    const ship = createShip(APOLLO, { name: "Test", preset: "plain sail", heading: 360 - CLOSE_HAULED, speed: knots(6) });
    const crew = createCrew({ closeHauledTwa: CLOSE_HAULED, madeGoodTwa: MADE_GOOD }, { kind: "wind", twa: CLOSE_HAULED });
    orderManoeuvre(crew, ship, { wind: { dir: 0, speed: knots(19) }, waveHeight: 2, current: { east: 0, north: 0 } }, "tack");
    const { events } = voyage(ship, crew, 19, 600, (e) => e.some((x) => x.type === "ManoeuvreCompleted"));
    expect(events.at(-1)).toEqual({ type: "ManoeuvreCompleted", kind: "tack" });
    expect(crew.manoeuvre).toBeNull();
    expect(crew.helm.order).toEqual({ kind: "wind", twa: -CLOSE_HAULED });
  });
});

describe("the opposite course, as long one way round as the other (played on the page, 2026-12-30)", () => {
  it("he wears her for it, and does not leave it to a yaw at the wheel to take her up through the wind", () => {
    for (const off of [-3, -1, 0, 1, 3]) {
      const ship = createShip(APOLLO, { name: "Test", preset: "topsails", heading: 62, speed: knots(4) }), crew = createCrew({ closeHauledTwa: CLOSE_HAULED, madeGoodTwa: MADE_GOOD }, { kind: "course", heading: 62 });
      const env = { wind: { dir: 0, speed: knots(10) }, waveHeight: 0.5, current: { east: 0, north: 0 } };
      expect(orderHelmRound(crew, ship, env, { kind: "course", heading: 242 + off })?.kind, `${off}`).toBe("wear");
    }
  });
});

describe("a close-hauled course on the other tack, ordered in a puff that heads it", () => {
  // The cable slipped and "stand out to sea", 2027-01-02: the wind veered eight degrees in the second that he got the order. He thought it a course that she could not lie, left it to the helm, and was taken aback and in irons.
  const ordered = (short: number, kn = 4) => {
    const ship = createShip(APOLLO, { name: "Test", preset: "topsails", heading: 290, speed: knots(kn) }), crew = createCrew({ closeHauledTwa: CLOSE_HAULED, madeGoodTwa: MADE_GOOD }, { kind: "course", heading: 290 });
    const env = { wind: { dir: 0, speed: knots(12) }, waveHeight: 0.5, current: { east: 0, north: 0 } };
    return orderHelmRound(crew, ship, env, { kind: "course", heading: CLOSE_HAULED - short }, APOLLO)?.kind;
  };
  it("he goes about for it", () => { for (const short of [0, 4, 8, 11]) expect(ordered(short), `${short}`).toMatch(/^(?:tack|wear)$/); });
  it("without way on her it is the captain's own helm, as it was", () => { for (const kn of [-1, 0, 1]) expect(ordered(8, kn), `${kn}`).toBeUndefined(); });
  it("but not for a course in the wind's eye, which is no other tack", () => { for (const short of [20, 40]) expect(ordered(short), `${short}`).toBeUndefined(); });
});
