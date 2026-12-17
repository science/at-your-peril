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
import { createWorld, ours, stepWorld, type World } from "../../src/orders/world.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { showColours } from "../../src/orders/colours.ts";
import { FIXTURE_ORIGIN, FIXTURE_POINTS, fixtureBay } from "../coast/support.ts";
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

/** The cove behind the fixture bay's east point: out of the point battery's arc (raid-ashore.test.ts). */
export const RAID_COVE = { id: "cove", name: "the cove", x: 0, y: -600, seaward: 0 };

/**
 * The sloop a mile off the fixture bay (T77's `fixtureBay`), by day under French colours (so the battery is not
 * alarmed), her cutter on the boat rope; a battery of two French 24-pounders on the east point, 25 m up, facing the
 * sea; the cove behind the point a 25-minute climb from it; a company of troops twenty minutes' march off. With
 * `night`, the same hour falls at ten past one in the morning, in the dark.
 */
export function offErquyPoint(opts: { seed?: number; night?: boolean } = {}): World {
  const w = createWorld({
    cls: ALBATROSS, name: "Albatross", preset: "bare poles", heading: 270, speedKn: 0, wind: { from: 200, kn: 6 }, seed: opts.seed ?? 1,
    weatherliness: F5_WEATHERLINESS, origin: FIXTURE_ORIGIN, coast: fixtureBay(), t: 5 * 3600, epoch: opts.night ? Date.UTC(1796, 2, 16, 20, 10) : Date.UTC(1796, 2, 17, 8, 10),
    waveHeight: 0.3,
  });
  ours(w).ship.y = 1200;
  showColours(ours(w), "french");
  w.officers.enabled = false;
  w.shorePlaces = [RAID_COVE];
  placeBattery(w, { id: "battery", name: "the battery on the point", x: FIXTURE_POINTS.east.x, y: 300, platform: FIXTURE_POINTS.east.height, facing: 0, arc: 60, works: "earthwork", guns: [{ id: "g1", kind: "french-long-24", along: -5 }, { id: "g2", kind: "french-long-24", along: 5 }], gunners: 22 });
  w.raidGround = { climbS: { cove: 25 * 60 }, marchS: 20 * 60, troops: 60 };
  if (!hoistOut(w).ok) throw new Error("no boat");
  for (let i = 0; i < 3600 && ours(w).boats.boats["first-cutter"]?.stage !== "afloat"; i++) stepWorld(w);
  return w;
}
