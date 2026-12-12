/**
 * Keeping station on a ship lost in fog (the user, 2026-12-11): the station was kept by her true place after she
 * was lost. Now the master keeps it by the ship's book (`src/orders/known.ts`, through `sightOf`): "I've lost her
 * in the fog, sir", then steering for where she would be by her last course and speed, and said once more when
 * she is seen again, as the chase does (`src/orders/chase.ts`).
 */
import { describe, expect, it } from "vitest";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { addVessel, ours } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { F5_WEATHERLINESS, frigateAtSea, sail } from "./support.ts";

describe("keeping station on a ship lost in fog", () => {
  it("he says he has lost her, keeps station on her reckoned place, and says when she is seen again", () => {
    const w = frigateAtSea({ heading: 90, speedKn: 6 });
    const me = ours(w).ship;
    const her = addVessel(w, { id: "chase", cls: APOLLO, name: "Chase", preset: "close-reefed topsails", heading: 90, speedKn: 6, x: me.x + 600, y: me.y, weatherliness: F5_WEATHERLINESS });
    for (const v of w.ships) delete v.known;
    sail(w, 6); // the first look
    issueOrder(w, { kind: "keep-station", target: "chase", name: "Chase", mode: "station", at: { bearing: 180, range: 400 } });
    sail(w, 120);
    // Fog over her alone, and she turns away south unseen.
    w.visibility = { clear: 8 * NAUTICAL_MILE, fog: { banks: [{ x: her.ship.x, y: her.ship.y, radius: 1500 }], thick: 50, edge: 50, drift: { east: 0, north: 0 } } };
    issueOrder(w, { kind: "steer", heading: 180 }, her);
    const events = sail(w, 300);
    const lost = events.filter((e) => e.type === "StationLostInFog");
    expect(lost).toHaveLength(1);
    expect(describeEvent(lost[0]!, w)).toMatch(/lost Chase in the fog, sir/);
    // His station is on where she would be, not where she is.
    const st = ours(w).crew.station!;
    expect(st).not.toBeNull();
    expect(Math.hypot(st.target.x - her.ship.x, st.target.y - her.ship.y)).toBeGreaterThan(200);
    // The fog lifts: she is seen again, and said so.
    w.visibility = { clear: 8 * NAUTICAL_MILE };
    const again = sail(w, 120).filter((e) => e.type === "StationSightedAgain");
    expect(again).toHaveLength(1);
    expect(describeEvent(again[0]!, w)).toMatch(/Chase in sight again, sir/);
  });
});
