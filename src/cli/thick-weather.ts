/**
 * Thick weather (docs/design/the-captains-view.md, demo script): a UAT level for the captain's
 * view, until the first command exists. HMS Apollo on a short buoy course off the Start on a clear
 * day with fog about: a bank drifts down across her course on a moderate breeze from the north,
 * and a brig is coming up from the west-south-west, far beyond the deck's horizon.
 *
 * It is a level to look about in, not a trial: there is no judging and no par.
 */
import * as Maths from "../core/maths.ts";
import { APOLLO } from "../ship/classes/apollo.ts";
import { ALBATROSS } from "../ship/classes/albatross.ts";
import { showColours } from "../orders/colours.ts";
import { addVessel, createWorld, ours, type World } from "../orders/world.ts";
import { estimateWeatherliness, issueOrder } from "../orders/orders.ts";
import { createObject } from "../objects/objects.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import type { Visibility } from "../weather/visibility.ts";

const WIND_KN = 13;
/** A point `nm` miles off on bearing `deg` from (0, 0) (m). */
const at = (deg: number, nm: number) => ({ x: Maths.sin((deg * Math.PI) / 180) * nm * NAUTICAL_MILE, y: Maths.cos((deg * Math.PI) / 180) * nm * NAUTICAL_MILE });

/**
 * The day: twenty-five miles in the clear, so that the masthead sees a sail the deck cannot; three
 * banks, thick at their hearts (150 m), drifting south at 5 knots (two fifths of the wind), the
 * first across the way to No. 1, the second across the brig's.
 */
export const THICK_WEATHER_SKY: Visibility = {
  clear: 25 * NAUTICAL_MILE,
  fog: {
    banks: [
      { x: -1500, y: 750, radius: 750 },
      { x: -12500, y: 8000, radius: 2000 },
      { x: 2600, y: 6200, radius: 1800 },
    ],
    thick: 150,
    edge: 300,
    drift: { east: 0, north: -2.5 },
  },
};

export function thickWeather(seed = 1): World {
  const world = createWorld({
    cls: APOLLO, name: "Apollo", preset: "topsails", heading: 260, speedKn: 4,
    wind: { from: 0, kn: WIND_KN }, seed,
    weatherliness: estimateWeatherliness(APOLLO, "plain sail", WIND_KN),
    objects: [
      createObject("can", { id: "no1", name: "No. 1 buoy", ...at(245, 1.2), aliases: ["no 1", "number one", "1"] }),
      createObject("nun", { id: "no2", name: "No. 2 buoy", ...at(255, 3), aliases: ["no 2", "number two", "2"] }),
    ],
  });
  world.visibility = structuredClone(THICK_WEATHER_SKY);
  const brig = addVessel(world, {
    id: "sylphe", cls: ALBATROSS, name: "Sylphe", preset: "plain sail", heading: 70, speedKn: 6, ...at(250, 24.6),
    weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", WIND_KN),
  });
  // A French brig under her own colours: as she closes, her rig, colours and force are made out (model 4).
  brig.nation = "french";
  showColours(brig, "french");
  issueOrder(world, { kind: "steer", heading: 70 }, brig);
  issueOrder(world, { kind: "steer", heading: 260 }, ours(world));
  // The briefing's aims (the-chart-table.md, model 5): there is no judging here, so they stand.
  world.aims = ["Make for the buoys", "Keep a lookout"];
  return world;
}
