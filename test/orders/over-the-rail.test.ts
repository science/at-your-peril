/**
 * Grape over a low rail (T105 item 6, the user's decision 2026-12-18; docs/review/mast-hits-2026-12-18.md): her hull
 * stands from her keel to her rail, and a grape ball passing over it went on untouched by anything but her rigging and
 * sails, though her people stand on her deck with their heads and shoulders above it. Now a band OVER_RAIL above the
 * rail is her men on deck: grape and canister through it put out SPLINTERS.ball men a ball, as through her side, among
 * the groups near where it crossed. Round shot over the rail is left out (an idea only).
 */
import { describe, expect, it } from "vitest";
import { bodyOf, OVER_RAIL, strikes } from "../../src/ballistics/strike.ts";
import { rule, rulingsOf } from "../../src/orders/rulings.ts";
import { ours, type Vessel, type World } from "../../src/orders/world.ts";
import { engaged } from "./support.ts";

const target = (w: World): Vessel => w.ships.find((v) => v.id === "target")!;
/** A point of her frame (ahead, to starboard, up) in the world. */
function inHerFrame(v: Vessel, ahead: number, across: number, z: number) {
  const h = (v.ship.heading * Math.PI) / 180;
  return { x: v.ship.x + ahead * Math.sin(h) + across * Math.cos(h), y: v.ship.y + ahead * Math.cos(h) - across * Math.sin(h), z };
}
/** What a cone of grape from abeam to larboard, at height z, strikes on her. */
function across(v: Vessel, z: number, radius: number) {
  return strikes(bodyOf(v.cls, v.ship), inHerFrame(v, 0, -30, z), inHerFrame(v, 0, 30, z), { radius, pellets: 9 });
}
function struck(w: World, part: Record<string, unknown>, shot: string) {
  return { by: ours(w).id, gun: "upper-starboard-7", target: "target", shot, notional: true, speed: 400, from: { x: ours(w).ship.x, y: ours(w).ship.y }, pellets: 1, ...part };
}

describe("grape over her rail (T105 item 6)", () => {
  const w = engaged({ south: 300 }), v = target(w), rail = bodyOf(v.cls, v.ship).hull.z1;

  it("strikes her men on deck within a band above her rail, and not above it", () => {
    const over = across(v, rail + OVER_RAIL / 2, 0.2);
    expect(over.map((s) => s.part)).toContain("deck");
    expect(over.find((s) => s.part === "deck")!.pellets).toBe(9);
    expect(across(v, rail + OVER_RAIL + 2, 0.2).some((s) => s.part === "deck")).toBe(false);
  });

  it("a cone across her rail: the balls below it strike her side, those above it her men; the side stops only its own", () => {
    const parts = across(v, rail, 0.6);
    const hull = parts.find((s) => s.part === "hull"), deck = parts.find((s) => s.part === "deck");
    expect(hull).toBeDefined();
    expect(deck).toBeDefined();
    expect(hull!.pellets + deck!.pellets).toBeLessThanOrEqual(9);
  });

  it("puts out about 0.4 men a grape ball, among her people near where it crossed; round shot over the rail is not ruled", () => {
    const men: number[] = [];
    for (let i = 0; i < 20; i++) men.push(rule(w, v, struck(w, { part: "deck", u: 0, w: -5, z: rail + 0.4, pellets: 9 }, "grape") as never)!.men);
    const mean = men.reduce((a, b) => a + b, 0) / men.length;
    expect(mean).toBeGreaterThan(2.4);
    expect(mean).toBeLessThan(4.8);
    const before = Object.values(rulingsOf(v).out).reduce((a, b) => a + b, 0);
    expect(rule(w, v, struck(w, { part: "deck", u: 0, w: -5, z: rail + 0.4, pellets: 1 }, "round") as never)).toBeNull();
    expect(Object.values(rulingsOf(v).out).reduce((a, b) => a + b, 0)).toBe(before);
  });
});
