/**
 * The brig matching a vessel's speed (the-first-command.md, step 11, S6; the audit: "matching a vessel
 * at 4 knots she drifts about a knot off it, 300 to 360 m in ten minutes, against 80 allowed"). The
 * frigate's own test of matching (test/orders/station.test.ts), with the Albatross in her place.
 */
import { describe, expect, it } from "vitest";
import { issueOrder } from "../../src/orders/orders.ts";
import { createWorld, ours, type World } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import type { ShipClass } from "../../src/ship/types.ts";
import { F5_WEATHERLINESS, hoyUnderWay, sail } from "./support.ts";

const at = (cls: ShipClass, seed: number) => {
  const w = createWorld({ cls, name: "Test", preset: "topsails", heading: 90, speedKn: 5, wind: { from: 0, kn: 14 }, seed, weatherliness: F5_WEATHERLINESS });
  hoyUnderWay(w, { x: 0, y: -150, course: 90, kn: 4 });
  return w;
};
const ahead = (w: World) => w.objects.find((o) => o.id === "hoy")!.x - ours(w).ship.x;

/** Matched for five minutes, then how far she slides along the hoy's side in the next ten. */
function slide(cls: ShipClass, seed: number): number {
  const w = at(cls, seed);
  issueOrder(w, { kind: "steer", heading: 90 });
  issueOrder(w, { kind: "keep-station", target: "hoy", name: "the hoy", mode: "match" });
  sail(w, 300);
  const lay = ahead(w);
  sail(w, 600);
  return ahead(w) - lay;
}

describe("the brig matches a vessel's speed as the frigate does", () => {
  it("ten minutes at the hoy's speed: she slides along her side by no more than 80 m", () => {
    for (const seed of [1, 2, 3]) {
      const frigate = slide(APOLLO, seed), brig = slide(ALBATROSS, seed);
      expect(Math.abs(brig), `seed ${seed}: the brig slides ${brig.toFixed(0)} m, the frigate ${frigate.toFixed(0)} m`).toBeLessThan(80);
    }
  }, 120_000);
});
