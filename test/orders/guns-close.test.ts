/** The great guns with her side against ours (docs/design/boarding-while-fighting.md, B5): with --boarding, a gun with her before its port bears and strikes her; without it nothing is changed. */
import { describe, expect, it } from "vitest";
import { fireBroadside, setGunTarget } from "../../src/orders/firing.ts";
import { runOut } from "../../src/orders/guns.ts";
import { estimateWeatherliness } from "../../src/orders/orders.ts";
import { beatToQuarters, clearingTime } from "../../src/orders/quarters.ts";
import { addVessel, createWorld, ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";

const L = ALBATROSS.hull.lwl, B = ALBATROSS.hull.beam, lie = estimateWeatherliness(ALBATROSS, ALBATROSS.sailLadder[0]!, 12);

/** Two brigs with the guns run out, and held so far apart, the other so far ahead (m); one broadside. */
function broadside(o: { gap: number; ahead: number; boarding: boolean }): { w: World; fired: number; struck: GameEvent[]; again: number } {
  const w = createWorld({ cls: ALBATROSS, name: "Pelican", preset: "topsails", heading: 20, speedKn: 0, wind: { from: 300, kn: 12 }, seed: 1, weatherliness: lie });
  const v = addVessel(w, { id: "hermine", cls: ALBATROSS, name: "Hermine", preset: "topsails", heading: 20, speedKn: 0, x: 5000, y: 0, weatherliness: lie });
  w.officers.enabled = false; w.damage = "real";
  if (o.boarding) w.boarding = true;
  beatToQuarters(w);
  for (let t = 0; t < 2 * (clearingTime(w, ours(w)) + 2); t++) stepWorld(w);
  runOut(w, "starboard"); setGunTarget(w, "hermine");
  for (let t = 0; t < 120; t++) stepWorld(w);
  const place = () => {
    const me = ours(w).ship, h = (me.heading * Math.PI) / 180, y = B + o.gap;
    v.ship.heading = me.heading; v.ship.x = me.x + o.ahead * Math.sin(h) + y * Math.cos(h); v.ship.y = me.y + o.ahead * Math.cos(h) - y * Math.sin(h);
    me.u = v.ship.u = me.v = v.ship.v = 0;
  };
  place(); fireBroadside(w, "starboard");
  const said: GameEvent[] = [];
  for (let t = 0; t < 40; t++) { place(); said.push(...stepWorld(w)); }
  let again = 0;
  for (; again < 600 && !Object.entries(ours(w).guns!.state).some(([id, s]) => /starboard/.test(id) && s.loaded && s.fired); again++) { place(); stepWorld(w); }
  return { w, fired: said.reduce((n, e) => n + (e.type === "ShotsFired" ? Number(e.data!.guns) : 0), 0), struck: said.filter((e) => e.type === "ShotStruck"), again };
}

describe("the great guns with her side against ours", () => {
  it("strikes her with her side touching ours", () => {
    const r = broadside({ gap: 0.5, ahead: 0, boarding: true });
    expect(r.fired).toBe(9);
    expect(r.struck.filter((e) => e.data!.part === "hull").length).toBeGreaterThanOrEqual(8);
  });

  it("fires the guns that have her before their ports when she lies a third of her length ahead, and not those that have only water", () => {
    const r = broadside({ gap: 0.7, ahead: L / 3, boarding: true });
    expect(r.fired).toBeGreaterThanOrEqual(4);
    expect(r.fired).toBeLessThan(9);
    expect(r.struck.length).toBeGreaterThanOrEqual(r.fired - 1);
  });

  it("takes longer to load with the sides touching", () => {
    const near = broadside({ gap: 0.5, ahead: 0, boarding: true }).again, off = broadside({ gap: 20, ahead: 0, boarding: true }).again;
    expect(near / off).toBeGreaterThan(1.1);
  });

  it("changes nothing without --boarding", () => {
    expect(broadside({ gap: 0.7, ahead: L / 3, boarding: false }).fired).toBe(0);
  });
});
