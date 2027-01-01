/** She coming up from astern on our own course, the master eases sail and lets her come, whichever way the captain has told him to close her (level-3-the-fight.md). */
import { describe, expect, it } from "vitest";
import { FRIENDS, picketLevel } from "../../src/cli/picket-level.ts";
import { norm180 } from "../../src/core/angles.ts";
import { bearingTo, rangeTo } from "../../src/core/relative.ts";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import type { OrderSpec } from "../../src/orders/types.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { gunsAdvice } from "../../src/present/boarding-words.ts";
import { describeEvent } from "../../src/present/text.ts";

/** Level 3 at the hour it was played: the Hermine nine cables off at this bearing, running south for her fleet, and we ahead of her on her course. */
function astern(bearing: number): World {
  const w = picketLevel(1, { wind: { from: 45, kn: 14 }, soldiers: 0 }), a = (bearing * Math.PI) / 180, me = ours(w).ship;
  w.officers.enabled = false;
  w.t = 86_400 + 1800; w.picket!.next = w.picket!.friend.next = 0;
  Object.assign(w.ships[1]!.ship, { x: me.x + 0.9 * NAUTICAL_MILE * Math.sin(a), y: me.y + 0.9 * NAUTICAL_MILE * Math.cos(a), heading: FRIENDS });
  me.heading = 170; me.u = 4.4;
  issueOrder(w, { kind: "steer", heading: 190 }); issueOrder(w, { kind: "make-sail", preset: "plain sail" });
  for (let i = 0; i < 300; i++) stepWorld(w);
  return w;
}
const HER = { target: "hermine", name: "Hermine" };
const ORDERS: [string, number, OrderSpec][] = [
  ["keep her on our starboard beam, a cable off", 10, { kind: "keep-station", ...HER, mode: "station", at: { bearing: -90, range: CABLE } } as OrderSpec],
  ["close the brig to a cable", 10, { kind: "keep-station", ...HER, mode: "close", until: CABLE } as OrderSpec],
  ["lay her aboard", 35, { kind: "lay-aboard", ...HER } as OrderSpec],
];

describe("she coming up astern of us on our own course", () => {
  for (const [words, bearing, spec] of ORDERS) it(`"${words}": he keeps her course and lets her come up, and never turns back to meet her`, () => {
    const w = astern(bearing), me = ours(w).ship, v = w.ships[1]!, said: GameEvent[] = [], from = rangeTo(me, v.ship);
    issueOrder(w, spec);
    let most = 0;
    for (let i = 0; i < 1000; i++) { said.push(...stepWorld(w)); most = Math.max(most, Math.abs(norm180(me.heading - v.ship.heading))); }
    expect(most).toBeLessThan(60); // (he wore, and met her head on)
    expect(rangeTo(me, v.ship)).toBeLessThan(from - 4 * CABLE);
    const told = said.filter((e) => e.type === "LetsHerUp");
    expect(told.length).toBe(1);
    expect(describeEvent(told[0]!, w)).toMatch(/coming up astern.*her course.*knots.*let her come up on our (starboard|larboard) (side|quarter)/);
  });
  it("the first lieutenant offers her on the side she is on, and not always to starboard", () => {
    for (const rel of [60, -60]) {
      const w = astern(10), me = ours(w).ship, a = ((me.heading + rel) * Math.PI) / 180, v = w.ships[1]!.ship;
      w.handToHand = { enemy: "hermine", open: {}, guns: 1, band: {} } as unknown as World["handToHand"];
      Object.assign(v, { x: me.x + 500 * Math.sin(a), y: me.y + 500 * Math.cos(a) });
      expect(Math.sign(norm180(bearingTo(me, v) - me.heading))).toBe(Math.sign(rel));
      expect(gunsAdvice(w)).toContain(`keep her on our ${rel > 0 ? "starboard" : "larboard"} beam`);
    }
  });
});
