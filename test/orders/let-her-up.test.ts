/** She coming up from astern on our own course, the master eases sail and lets her come, whichever way the captain has told him to close her (level-3-the-fight.md). */
import { describe, expect, it } from "vitest";
import { FRIENDS, picketLevel } from "../../src/cli/picket-level.ts";
import { norm180 } from "../../src/core/angles.ts";
import { bearingTo, rangeTo } from "../../src/core/relative.ts";
import { CABLE, KNOT, NAUTICAL_MILE } from "../../src/core/units.ts";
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
  // The sham fight over twelve seeds (2027-01-01): he let the Circe "come up astern" when she was right ahead and meeting us, and when she was crossing us on our beam, and said it six times of one order.
  /** She sails a straight track by hand, so as to lie at this bearing from our head and this far off when the order is given, steering so much off our own course. */
  const crossing = (rel: number, off: number, turn: number, kn: number): { told: number; lets: number } => {
    const w = astern(10), me = ours(w).ship, v = w.ships[1]!, rad = (d: number) => (d * Math.PI) / 180, b = rad(me.heading + rel), c = me.heading + turn, u = kn * KNOT, t = 150;
    const at = { x: me.x + me.u * t * Math.sin(rad(me.heading)) + off * Math.sin(b) - u * t * Math.sin(rad(c)), y: me.y + me.u * t * Math.cos(rad(me.heading)) + off * Math.cos(b) - u * t * Math.cos(rad(c)) };
    const sail = (): GameEvent[] => { at.x += (u / 2) * Math.sin(rad(c)); at.y += (u / 2) * Math.cos(rad(c)); Object.assign(v.ship, { ...at, heading: c, u, v: 0, r: 0 }); return stepWorld(w); };
    for (let i = 0; i < 2 * t; i++) sail();
    issueOrder(w, ORDERS[0]![2]); let told = 0, lets = 0;
    for (let i = 0; i < 120; i++) { told += sail().filter((e) => e.type === "LetsHerUp").length; if (ours(w).crew.station?.herUp) lets++; }
    return { told, lets };
  };
  it("she astern on our course is let come up; right ahead and meeting us she is not, nor crossing us on our beam", () => {
    expect(crossing(170, 1500, -5, 8).lets).toBeGreaterThan(0);
    expect(crossing(0, 1800, 180, 7)).toEqual({ told: 0, lets: 0 });
    expect(crossing(-88, 800, 100, 7)).toEqual({ told: 0, lets: 0 });
  });
  it("she turning across our stern to rake us, he leaves off at once, and within her guns' reach does not begin it again", () => {
    const w = astern(10), me = ours(w).ship, v = w.ships[1]!, rad = (d: number) => (d * Math.PI) / 180;
    const at = { x: me.x - 900 * Math.sin(rad(me.heading - 12)), y: me.y - 900 * Math.cos(rad(me.heading - 12)) }; let c = me.heading;
    const sail = (secs: number, turn: number, kn: number): boolean[] => { const on: boolean[] = []; for (let i = 0; i < 2 * secs; i++) { c += turn / 2; const u = kn * KNOT; at.x += (u / 2) * Math.sin(rad(c)); at.y += (u / 2) * Math.cos(rad(c)); Object.assign(v.ship, { ...at, heading: c, u, v: 0, r: 0 }); stepWorld(w); on.push(!!ours(w).crew.station?.herUp); } return on; };
    sail(60, 0, 7); issueOrder(w, ORDERS[0]![2]); expect(sail(60, 0, 7).at(-1)).toBe(true); expect(rangeTo(me, v.ship)).toBeLessThan(900);
    sail(30, 2, 6); expect(sail(60, 0, 6).at(-1)).toBe(false); // sixty degrees off our course, across our stern
    expect(sail(30, -2, 7).concat(sail(150, 0, 7)).some(Boolean)).toBe(false);
  });
  it("he says it once for an order, though she drops back and comes up again", () => {
    const w = astern(10), me = ours(w).ship, v = w.ships[1]!; let told = 0, spells = 0, was = false, back = 3200; // (beyond her guns)
    issueOrder(w, ORDERS[0]![2]);
    for (let i = 0; i < 4600; i++) {
      back += i < 1000 ? -0.95 : i < 2000 ? 1.4 : -0.95; const a = (me.heading * Math.PI) / 180;
      Object.assign(v.ship, { x: me.x - back * Math.sin(a) + 150 * Math.cos(a), y: me.y - back * Math.cos(a) - 150 * Math.sin(a), heading: me.heading, u: 4.5, v: 0, r: 0 });
      told += stepWorld(w).filter((e) => e.type === "LetsHerUp").length; const now = !!ours(w).crew.station?.herUp; if (now && !was) spells++; was = now;
    }
    expect(spells).toBeGreaterThan(1); expect(told).toBe(1);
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
