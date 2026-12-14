/**
 * The pilot wears where a wear serves (tickets.md, T46): going onto the other tack he tacks where the tack is the
 * shorter turn and she will stay, and wears where the wear is the shorter turn (she lies far off the wind) or the
 * surer (she would miss stays). Found in T41: a cutter running for a point to windward on the other tack's side was
 * luffed up on the tack she was on and then tacked with a knot and a half of way, close by her ship.
 */
import { describe, expect, it } from "vitest";
import { createCrew } from "../../src/crew/master.ts";
import { goAbout } from "../../src/crew/manoeuvres.ts";
import { windward } from "../../src/crew/pilot.ts";
import { norm360 } from "../../src/core/angles.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { CLOSE_HAULED, closeHauled, envOf, runScenario, type Scenario } from "./support.ts";

const WIND = CLOSE_HAULED; // the scenario's wind comes from here (067.5 degrees)

/** The frigate of `closeHauled`, put onto `twa` (+: the wind on her starboard side) and settled there for three minutes. */
function lying(twa: number): Scenario {
  const s = closeHauled({ preset: "plain sail", windKn: 16, steadyWind: true });
  s.helm.order = { kind: "wind", twa };
  runScenario(s, 180);
  return s;
}

describe("going about: the quicker turn (T46)", () => {
  it("close-hauled, and on a reach, he tacks: through the wind is the shorter way", () => {
    for (const twa of [CLOSE_HAULED, 100]) {
      const s = lying(twa);
      expect(goAbout(s.ship, s.helm, APOLLO, envOf(s), CLOSE_HAULED).kind, `twa ${twa}`).toBe("tack");
    }
  });

  it("running, or on a broad reach, he wears: through the stern is the shorter way, and it is not for fear of missing stays", () => {
    for (const twa of [130, 160]) {
      const s = lying(twa);
      const m = goAbout(s.ship, s.helm, APOLLO, envOf(s), CLOSE_HAULED);
      expect(m.kind, `twa ${twa}`).toBe("wear");
      expect(m.insteadOfTack).toBeUndefined();
    }
  });
});

describe("working up to a point on the other tack's side, from off the wind (T46)", () => {
  // A point 2 km off, 20 degrees on the larboard-tack side of the wind's eye: in the dead angle, and on the other side
  // of the wind from the tack she is on. 684 m across the wind's line through it.
  const b = (norm360(WIND + 20) * Math.PI) / 180;
  const ahead = (s: Scenario) => ({ x: s.ship.x + 2000 * Math.sin(b), y: s.ship.y + 2000 * Math.cos(b) });

  it("running, out of her lane, she must go onto the other tack: he wears her, the shorter turn", () => {
    const s = lying(160);
    const crew = createCrew({ closeHauledTwa: CLOSE_HAULED, madeGoodTwa: 70 }, s.helm.order);
    crew.helm = s.helm;
    windward(crew, s.ship, envOf(s), ahead(s), 500, APOLLO);
    expect(crew.manoeuvre?.kind).toBe("wear");
  });

  it("running, within her lane, he luffs up on the tack she is on: one tack is wanted either way, and the luff is the shorter turn", () => {
    const s = lying(160);
    const crew = createCrew({ closeHauledTwa: CLOSE_HAULED, madeGoodTwa: 70 }, s.helm.order);
    crew.helm = s.helm;
    windward(crew, s.ship, envOf(s), ahead(s), 1500, APOLLO);
    expect(crew.manoeuvre).toBeNull();
    expect(crew.helm.order).toEqual({ kind: "wind", twa: CLOSE_HAULED });
  });

  it("close-hauled on the tack she is on, within the lane, he stands on as before", () => {
    const s = lying(CLOSE_HAULED);
    const crew = createCrew({ closeHauledTwa: CLOSE_HAULED, madeGoodTwa: 70 }, s.helm.order);
    crew.helm = s.helm;
    windward(crew, s.ship, envOf(s), ahead(s), 1500, APOLLO);
    expect(crew.manoeuvre).toBeNull();
    expect(crew.helm.order).toEqual({ kind: "wind", twa: CLOSE_HAULED });
  });
});
