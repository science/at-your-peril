/**
 * Ticket T8 (the user, 2026-12-11): "Separate should be separate to a distance where signals can still be read
 * by glass", and "Helm order belays strategies like 'make for' or 'separate' and other commands like that."
 */
import { describe, expect, it } from "vitest";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { GLASS, FLAG_HEIGHT, readRange } from "../../src/orders/signals.ts";
import { addVessel, ours, type World } from "../../src/orders/world.ts";
import type { OrderSpec } from "../../src/orders/types.ts";
import { F5_WEATHERLINESS, frigateAtSea, sail } from "./support.ts";

/** Us heading east at 6 knots, another frigate (ours) half a mile on our starboard beam, steering east. */
function consort(): World {
  const w = frigateAtSea({ heading: 90, speedKn: 6, preset: "plain sail" });
  const me = ours(w).ship;
  addVessel(w, { id: "con", cls: APOLLO, name: "Consort", preset: "reefed topsails", heading: 90, speedKn: 5, x: me.x, y: me.y - 900, weatherliness: F5_WEATHERLINESS });
  for (const v of w.ships) delete v.known;
  sail(w, 6);
  return w;
}
const range = (w: World) => { const a = ours(w).ship, b = w.ships[1]!.ship; return Math.hypot(a.x - b.x, a.y - b.y); };

describe("separate with no distance: as far as her flags can be read by glass", () => {
  const limit = readRange(FLAG_HEIGHT.ship, GLASS);

  it("in clear weather he opens to the glass's reach of her flags, and no farther", () => {
    const w = consort();
    issueOrder(w, { kind: "keep-station", target: "con", name: "Consort", mode: "separate" });
    sail(w, 90 * 60);
    expect(range(w)).toBeGreaterThan(limit * 0.85);
    expect(range(w)).toBeLessThan(limit * 1.1);
    expect(ours(w).crew.station?.mode).toBe("separate");
  });

  it("in thick weather he stops nearer, where the haze would hide her flags", () => {
    const w = consort();
    w.visibility = { clear: 1.5 * NAUTICAL_MILE };
    issueOrder(w, { kind: "keep-station", target: "con", name: "Consort", mode: "separate" });
    sail(w, 60 * 60);
    expect(range(w)).toBeLessThan(limit * 0.8);
    expect(range(w)).toBeGreaterThan(900 + 300);
  });
});

describe("a helm order belays the master's work on a vessel, whatever it is", () => {
  const orders: [string, OrderSpec][] = [
    ["make for", { kind: "chase", target: "con", name: "Consort", how: "pursue" }],
    ["intercept", { kind: "chase", target: "con", name: "Consort", how: "intercept" }],
    ["close", { kind: "keep-station", target: "con", name: "Consort", mode: "close" }],
    ["separate", { kind: "keep-station", target: "con", name: "Consort", mode: "separate" }],
    ["keep station", { kind: "keep-station", target: "con", name: "Consort", mode: "station", at: { bearing: 90, range: 370 } }],
  ];
  for (const [what, spec] of orders) {
    it(`${what}, then "steer south-south-east": belayed, and she steers it`, () => {
      const w = consort();
      const first = issueOrder(w, spec);
      sail(w, 60);
      issueOrder(w, { kind: "steer", heading: 158 });
      expect(first.status).toBe("belayed");
      expect(ours(w).crew.station).toBeNull();
      expect(ours(w).crew.route ?? null).toBeNull();
      sail(w, 120);
      expect(Math.abs(((ours(w).ship.heading - 158 + 540) % 360) - 180)).toBeLessThan(15);
    });
  }
});
