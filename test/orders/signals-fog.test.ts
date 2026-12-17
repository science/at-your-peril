import { describe, expect, it } from "vitest";
import { F5_WEATHERLINESS, frigateAtSea } from "./support.ts";
import { addVessel, ours } from "../../src/orders/world.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { GLASS, inSight, legible } from "../../src/orders/signals.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";

describe("a hoist in thick weather (the-captains-view.md, CV3)", () => {
  /** Ours, and the Circe a mile to the east: the wind from the north streams her flags broadside on to us. */
  function twoShips() {
    const w = frigateAtSea();
    const me = ours(w).ship;
    const her = addVessel(w, { id: "circe", cls: APOLLO, name: "Circe", preset: "plain sail", heading: 270, speedKn: 0, x: me.x + NAUTICAL_MILE, y: me.y, weatherliness: F5_WEATHERLINESS });
    return { w, her };
  }

  it("is read with a glass a mile off in the usual weather", () => {
    const { w, her } = twoShips();
    expect(legible(w, her, ours(w), GLASS).ok).toBe(true);
    expect(inSight(w, her, ours(w), GLASS)).toBe(true);
  });

  it("cannot be read, nor noticed, through a fog bank between", () => {
    const { w, her } = twoShips();
    const me = ours(w).ship;
    w.visibility = { clear: 8 * NAUTICAL_MILE, fog: { banks: [{ x: me.x + NAUTICAL_MILE / 2, y: me.y, radius: 400 }], thick: 150, edge: 150, drift: { east: 0, north: 0 } } };
    expect(legible(w, her, ours(w), GLASS)).toMatchObject({ ok: false, why: "thick-weather" });
    expect(inSight(w, her, ours(w), GLASS)).toBe(false);
  });

  it("cannot be read at night on a dark night, and the reason is the dark, not the weather (NB9b)", () => {
    const { w, her } = twoShips();
    w.epoch = Date.UTC(1796, 10, 29, 8, 10); // the dark of the moon, at Erquy's 08:00
    w.origin = { lat: 48.636, lon: -2.47 };
    w.t = 13 * 3600; // 21:00
    expect(legible(w, her, ours(w), GLASS)).toMatchObject({ ok: false, why: "dark" });
  });
});
