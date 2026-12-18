/**
 * What the master makes of a vessel's force as she closes (the user's UAT of the first command, 2026-12-17): her rig,
 * then her ports a side and what she looks to be within two miles in clear air, then a guess at her guns' weight
 * within a mile, carronades told apart within four cables. Nothing of it hull down or in thick air.
 */
import { describe, expect, it } from "vitest";
import { forceWords } from "../../src/orders/force.ts";
import { addVessel, ours, type World } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { CHASSE_MAREE } from "../../src/ship/classes/chasse-maree.ts";
import { GUN_BRIG } from "../../src/ship/classes/gun-brig.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import type { ShipClass } from "../../src/ship/types.ts";
import { F5_WEATHERLINESS, frigateAtSea } from "./support.ts";

/** Our frigate, and a vessel of `cls` `miles` to the south of her, broadside on (both heading east), on a clear day (ten miles). */
function lying(cls: ShipClass, miles: number, visibleMiles = 10): World {
  const w = frigateAtSea({ preset: "bare poles", speedKn: 0, heading: 90 });
  w.visibility = { clear: visibleMiles * NAUTICAL_MILE };
  const me = ours(w).ship;
  addVessel(w, { id: "her", cls, name: "Her", preset: "bare poles", heading: 90, speedKn: 0, x: me.x, y: me.y - miles * NAUTICAL_MILE, weatherliness: F5_WEATHERLINESS });
  return w;
}
const words = (w: World) => forceWords(w, ours(w), w.ships.find((v) => v.id === "her")!);

describe("what the master makes of her force (the first command's UAT)", () => {
  it("hull down: nothing of it", () => {
    expect(words(lying(GUN_BRIG, 14))).toBeNull();
  });

  it("her rig made out, beyond two miles: her rig only", () => {
    expect(words(lying(GUN_BRIG, 3))).toBe("She's brig-rigged.");
    expect(words(lying(APOLLO, 4))).toBe("She's ship-rigged.");
  });

  it("within two miles: her ports a side, and what she looks to be", () => {
    expect(words(lying(GUN_BRIG, 1.5))).toBe("She's brig-rigged, with six ports a side: a man-of-war, by her look: her ports painted, and a crowd on deck.");
    expect(words(lying(APOLLO, 1.5))).toBe("She's ship-rigged, with thirteen ports a side, and nine more on her quarterdeck and forecastle: a man-of-war, by her look: her ports painted, and a crowd on deck.");
    expect(words(lying(CHASSE_MAREE, 1.5))).toBe("She's a lugger, and shows no guns: a merchantman, by her look.");
  });

  it("in haze, nearer: at a mile and a third in two-and-a-half-mile air, her rig only", () => {
    expect(words(lying(GUN_BRIG, 1.3, 2.5))).toBe("She's brig-rigged.");
    expect(words(lying(GUN_BRIG, 0.5, 2.5))).toMatch(/six ports a side/);
  });

  it("within a mile: a guess at her guns' weight, never under the truth; carronades told apart within four cables", () => {
    expect(words(lying(GUN_BRIG, 0.8))).toMatch(/: a man-of-war, by her look: her ports painted, and a crowd on deck\. I'd guess sixes or eights, long guns\.$/);
    expect(words(lying(ALBATROSS, 0.8))).toMatch(/with nine ports a side: .* I'd guess sixes or nines, long guns, and short guns among them: carronades, I should think\.$/);
    expect(words(lying(ALBATROSS, 0.3))).toMatch(/I'd guess sixes or nines, long guns, and carronades, thirty-twos by the look of them\.$/);
  });
});
