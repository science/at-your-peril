import { describe, expect, it } from "vitest";
import { F5_WEATHERLINESS, frigateAtSea, sail } from "./support.ts";
import { addVessel, ours, type World } from "../../src/orders/world.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { sightOf } from "../../src/orders/sight.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";

const miles = (n: number) => n * NAUTICAL_MILE;

/** Ours hove to, a stranger `nm` miles north of her standing west at 4 knots. */
function setup(nm: number) {
  const w = frigateAtSea({ preset: "bare poles", speedKn: 0 });
  const me = ours(w).ship;
  const her = addVessel(w, { id: "stranger", cls: APOLLO, name: "Hermione", preset: "topsails", heading: 270, speedKn: 4, x: me.x, y: me.y + miles(nm), weatherliness: F5_WEATHERLINESS });
  return { w, her };
}

/** A bank of thick fog over everything within `radius` of the stranger as she lies now. */
function fogOver(w: World, x: number, y: number, radius: number): void {
  w.visibility = { clear: miles(8), fog: { banks: [{ x, y, radius }], thick: 50, edge: 50, drift: { east: 0, north: 0 } } };
}

describe("how a commander sees another ship (fog-for-every-ship.md, model 1 to 3)", () => {
  it("sees the truth of a ship in sight, and always of his own", () => {
    const { w, her } = setup(1);
    sail(w, 30);
    const seen = sightOf(w, ours(w), her)!;
    expect(seen.x).toBeCloseTo(her.ship.x, 6);
    expect(seen.heading).toBeCloseTo(her.ship.heading, 6);
    expect(seen.lost).toBeUndefined();
    expect(sightOf(w, her, her)!.x).toBe(her.ship.x);
  });

  it("remembers a ship lost in the fog where she was last seen, with when she was lost, and does not follow her", () => {
    const { w, her } = setup(1);
    sail(w, 30);
    fogOver(w, her.ship.x, her.ship.y, 1200);
    sail(w, 10);
    const lost = sightOf(w, ours(w), her)!;
    expect(lost.lost).toBeDefined();
    const at = { x: lost.x, y: lost.y };
    sail(w, 120); // she sails on two hundred metres and more
    const later = sightOf(w, ours(w), her)!;
    expect(later.x).toBe(at.x);
    expect(later.y).toBe(at.y);
    expect(Math.hypot(her.ship.x - at.x, her.ship.y - at.y)).toBeGreaterThan(200);
    expect(Math.abs(later.heading - 270)).toBeLessThan(5);
    expect(Math.hypot(later.east, later.north)).toBeGreaterThan(1);
  });

  it("keeps a book for the other ship too: she loses ours in the fog as we lose her", () => {
    const { w, her } = setup(1);
    sail(w, 30);
    const me = ours(w).ship;
    fogOver(w, her.ship.x, her.ship.y, 1200);
    sail(w, 10);
    const ofUs = sightOf(w, her, ours(w))!;
    expect(ofUs.lost).toBeDefined();
    expect(ofUs.x).toBeCloseTo(me.x, -1);
    // The fog lifts: she sees us again, and the truth.
    delete w.visibility;
    sail(w, 10);
    expect(sightOf(w, her, ours(w))!.lost).toBeUndefined();
  });

  it("gives nothing for a ship his people have never seen", () => {
    const { w, her } = setup(1);
    fogOver(w, her.ship.x, her.ship.y, 1500);
    sail(w, 30);
    expect(sightOf(w, ours(w), her)).toBeNull();
  });
});
