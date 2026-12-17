/**
 * A headland with a battery on it, for the battery's tests (batteries.md, BA1), until the fixture bay of T77's NB5
 * is on main and the battery is folded into it.
 *
 * The coast: sea 15 m deep south of y = 0, and a cliff of rock rising to a plateau 45 m above datum north of it,
 * in 25 m cells about the test origin. The battery stands at the cliff's edge at (0, 20), facing south, its two
 * French 24-pounders 10 m apart. The tide stands at datum (no tide given), so heights above datum are heights above
 * the water.
 */
import { BOTTOMS, type Coast } from "../../src/coast/coast.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { createWorld, type World } from "../../src/orders/world.ts";
import { placeBattery, type BatterySpec } from "../../src/orders/battery.ts";
import { runOutAndFire, setGunTarget, sideToFight } from "../../src/orders/firing.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { F5_WEATHERLINESS, sail } from "./support.ts";
import { TEST_ORIGIN } from "../coast/support.ts";

export const CLIFF = { top: 45, sea: 15 };

export function cliffCoast(): Coast {
  const cell = 25, cols = 80, rows = 160, x0 = -1000, y0 = -3500;
  const depth = new Int16Array(cols * rows), bottom = new Uint8Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    const y = y0 + (j + 0.5) * cell;
    for (let i = 0; i < cols; i++) {
      depth[j * cols + i] = Math.round((y < 0 ? CLIFF.sea : -CLIFF.top) * 10);
      bottom[j * cols + i] = BOTTOMS.indexOf(y < 0 ? "sand" : "rock");
    }
  }
  return { name: "test headland", origin: TEST_ORIGIN, cell, cols, rows, x0, y0, depth, bottom, dangers: [] };
}

export const HEADLAND_BATTERY: BatterySpec = {
  id: "battery", name: "the battery", x: 0, y: 20, platform: CLIFF.top, facing: 180, arc: 60, works: "earthwork",
  guns: [{ id: "g1", kind: "french-long-24", along: -5 }, { id: "g2", kind: "french-long-24", along: 5 }],
  gunners: 22,
};

/** The sloop `south` m off the headland, heading east (under plain sail, or lying still under bare poles), the battery on the cliff. */
export function underTheBattery(opts: { south?: number; seed?: number; still?: boolean } = {}): World {
  const w = createWorld({
    cls: ALBATROSS, name: "Albatross", preset: opts.still ? "bare poles" : "plain sail", heading: 90, speedKn: opts.still ? 0 : 4,
    wind: { from: 0, kn: opts.still ? 6 : 12 }, seed: opts.seed ?? 1, weatherliness: F5_WEATHERLINESS, origin: TEST_ORIGIN, coast: cliffCoast(),
  });
  w.ships[0]!.ship.x = 0;
  w.ships[0]!.ship.y = -(opts.south ?? 1852);
  placeBattery(w, HEADLAND_BATTERY);
  return w;
}

/** At quarters and cleared for action, lying still `south` m off, her guns' target the battery, run out and firing as they bear. */
export function engagingTheBattery(opts: { south?: number; seed?: number } = {}): World {
  const w = underTheBattery({ ...opts, still: true });
  beatToQuarters(w);
  sail(w, 10 * 60, (types) => types.includes("ClearedForAction"));
  setGunTarget(w, "battery");
  runOutAndFire(w, sideToFight(w), "as-they-bear");
  return w;
}
