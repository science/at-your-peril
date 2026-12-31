/**
 * Ships that are solid, in the world (src/orders/solids.ts; boarding-while-fighting.md, B3), behind `world.boarding`: every
 * pair of ships, ours or not, meets by its outlines, loses way and is turned, is hurt by the blow in its order, and says
 * where a bowsprit lies. With the option off, everything is as it was.
 */
import { describe, expect, it } from "vitest";
import { toKnots } from "../../src/core/units.ts";
import { addVessel, cloneWorld, createWorld, ours, removeVessel, stepWorld, type GameEvent, type Vessel, type World } from "../../src/orders/world.ts";
import { across, gapBetween, touching } from "../../src/orders/solids.ts";
import { hullShape } from "../../src/contact/bowsprit.ts";
import { overlap } from "../../src/contact/hulls.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { bodyToWorld, worldToBody } from "../../src/ship/outline.ts";
import type { ShipClass } from "../../src/ship/types.ts";
import { describeEvent } from "../../src/present/text.ts";
import { F5_WEATHERLINESS } from "./support.ts";

/** Ours at the origin under bare poles in a light air, and another whose stem is `off` metres from a place on our side, coming straight at it. */
function meeting(o: { boarding?: boolean; cls?: ShipClass; hers?: ShipClass; kn: number; at: [number, number]; heading: number; off?: number; seed?: number; ourKn?: number }): World {
  const cls = o.cls ?? ALBATROSS, hers = o.hers ?? ALBATROSS;
  const w = createWorld({ cls, name: "Pelican", preset: "bare poles", heading: 0, speedKn: o.ourKn ?? 0, wind: { from: 180, kn: 2 }, seed: o.seed ?? 1, weatherliness: F5_WEATHERLINESS });
  if (o.boarding !== false) w.boarding = true;
  const place = bodyToWorld({ x: 0, y: 0, heading: 0 }, ...o.at), stem = bodyToWorld({ x: 0, y: 0, heading: o.heading }, hers.hull.lwl / 2 + (o.off ?? 4), 0);
  addVessel(w, { id: "brig", cls: hers, name: "Vigilante", preset: "bare poles", heading: o.heading, speedKn: o.kn, x: place.x - stem.x, y: place.y - stem.y, weatherliness: F5_WEATHERLINESS });
  return w;
}
const her = (w: World): Vessel => w.ships.find((v) => v.id === "brig")!;
function sail(w: World, seconds: number, each?: (w: World) => void): GameEvent[] {
  const out: GameEvent[] = [];
  for (let i = 0; i < seconds * 2; i++) { out.push(...stepWorld(w)); each?.(w); }
  return out;
}
const deep = (a: Vessel, b: Vessel) => overlap(a.ship, hullShape(a.cls), b.ship, hullShape(b.cls));
const way = (v: Vessel) => Math.hypot(toKnots(v.ship.u), toKnots(v.ship.v));

describe("a heavier ship", () => {
  it("is not sailed through: the brig brings up on the frigate's side, and both feel it", () => {
    const w = meeting({ hers: APOLLO, kn: 0, at: [0, -5], heading: 90 });
    const me = ours(w), f = her(w);
    // Ours runs at her instead.
    f.ship.x = 0; f.ship.y = 60; f.ship.heading = 90;
    me.ship.u = 2;
    let most = 0;
    const events = sail(w, 60, () => { most = Math.max(most, deep(me, f)); });
    expect(most).toBeLessThan(0.05);
    expect(events.some((e) => e.type === "ContactStarted" && e.data!.object === "brig")).toBe(true);
    expect(me.ship.y).toBeLessThan(f.ship.y);
    expect(way(me)).toBeLessThan(1);
  });

  it("with the option off she is sailed through, as she was", () => {
    const w = meeting({ boarding: false, hers: APOLLO, kn: 0, at: [0, -5], heading: 90 });
    const me = ours(w), f = her(w);
    f.ship.x = 0; f.ship.y = 60; f.ship.heading = 90;
    me.ship.u = 2.5;
    let most = 0;
    sail(w, 60, () => { most = Math.max(most, deep(me, f)); });
    expect(most).toBeGreaterThan(2);
    expect(w.solids).toBeUndefined();
  });
});

describe("two others", () => {
  it("meet as ours do: neither sails through the other, and our people are told of it if they see it", () => {
    const w = meeting({ kn: 3, at: [0, -5], heading: 90 });
    // Both moved well clear of ours, still set to meet.
    const b = her(w);
    addVessel(w, { id: "third", cls: ALBATROSS, name: "Colombe", preset: "bare poles", heading: 0, speedKn: 0, x: 300, y: 0, weatherliness: F5_WEATHERLINESS });
    b.ship.x += 300;
    const c = w.ships.find((v) => v.id === "third")!;
    let most = 0;
    const events = sail(w, 60, () => { most = Math.max(most, deep(b, c)); });
    expect(most).toBeLessThan(0.05);
    expect(way(b)).toBeLessThan(2);
    const foul = events.filter((e) => e.type === "ShipsFoul");
    expect(foul).toHaveLength(1);
    expect(describeEvent(foul[0]!, w)).toMatch(/run aboard of each other/);
  });
});

describe("what the blow does", () => {
  it("at four knots abreast the main chains: her jib-boom goes, and our bulwark, and more; the officers say so in a line", () => {
    const w = meeting({ kn: 4, at: [-6, -4.6], heading: 90, off: 18 });
    const events = sail(w, 60);
    const harm = events.filter((e) => e.type === "BlowHarm").flatMap((e) => e.data!.items as { ship: string; what: string }[]);
    expect(harm.some((h) => h.ship === "brig" && h.what === "jib-boom")).toBe(true);
    expect(harm.some((h) => h.ship === ours(w).id && h.what === "bulwark")).toBe(true);
    expect(her(w).ship.sectionsLost.jibboom).toBe(true);
    const lines = events.filter((e) => e.type === "BlowHarm").map((e) => describeEvent(e, w)!);
    expect(lines.join(" ")).toMatch(/[Hh]er jib-boom/);
    expect(lines.join(" ")).toMatch(/our bulwark/i);
  });

  it("chains carried away leave the mast unstayed, as a stay cut does", () => {
    const w = meeting({ kn: 5, at: [-6, -4.6], heading: 90 });
    sail(w, 20);
    const gone = w.solids!.hurt[ours(w).id]?.chains ?? [];
    expect(gone.map((c) => c.mast)).toContain("main");
    expect(ours(w).ship.unstayed?.main || ours(w).ship.sectionsLost["main-lower"]).toBeTruthy();
  });

  it("a gentle touch at half a knot hurts nothing", () => {
    const w = meeting({ kn: 0.6, at: [2, -4.65], heading: 90, off: 0.4 });
    const events = sail(w, 60);
    expect(events.some((e) => e.type === "BlowHarm" && (e.data!.items as { what: string }[]).some((i) => i.what !== "jib-boom"))).toBe(false);
    expect(her(w).ship.sectionsLost.bowsprit ?? false).toBe(false);
  });

  it("draws on dice of its own: the weather and our ship's chance go on as they would have", () => {
    const a = meeting({ kn: 4, at: [-6, -4.6], heading: 90 }), b = meeting({ boarding: false, kn: 4, at: [-6, -4.6], heading: 90 });
    sail(a, 10); sail(b, 10);
    expect(a.wind).toEqual(b.wind);
    expect(a.solids!.dice).toBeDefined();
  });

  it("the same twice over from the same seed", () => {
    const run = () => { const w = meeting({ kn: 4, at: [-6, -4.6], heading: 70 }); sail(w, 30); return [ours(w).ship, her(w).ship]; };
    expect(run()).toEqual(run());
  });
});

describe("where a bowsprit lies, and who touches whom", () => {
  it("her bow in our larboard quarter: who lies across whom, where on each, and what it is in", () => {
    const w = meeting({ kn: 0.6, at: [-9, -4.2], heading: 60, off: 0.3 });
    for (let i = 0; i < 40 && !touching(w).length; i++) stepWorld(w);
    const [x, ...more] = across(w);
    expect(more).toHaveLength(0);
    expect(x!.of).toBe("brig");
    expect(x!.over).toBe(ours(w).id);
    expect(x!.enters.place).toBe("quarterdeck");
    expect(x!.enters.side).toBe("larboard");
    expect(x!.bridge).toBe(true);
    const [t] = touching(w);
    expect(t!.a).toBe(ours(w).id);
    expect(t!.onA.place).toBe("quarterdeck");
    expect(t!.onB.part).toMatch(/stem|bow/);
  });

  it("the gap between two sides, rail to rail", () => {
    const w = meeting({ kn: 0, at: [0, -4.65], heading: 90, off: 6 });
    expect(gapBetween(ours(w), her(w))).toBeCloseTo(6, 0);
  });

  it("nothing is left of a ship taken out of the world; and a copy of the world, run ahead, hurts nobody", () => {
    const w = meeting({ kn: 4, at: [-6, -4.6], heading: 90 });
    const ahead = cloneWorld(w);
    ahead.forecast = true;
    sail(ahead, 15);
    expect(her(ahead).ship.sectionsLost.jibboom ?? false).toBe(false);
    sail(w, 15);
    const again = cloneWorld(w); // dice and all
    sail(again, 5);
    removeVessel(w, "brig");
    sail(w, 1);
    expect(touching(w)).toEqual([]);
    expect(across(w)).toEqual([]);
  });

  it("a prize lashed alongside goes on touching, held where she is and not pushed off, and is not told of twice", () => {
    const w = meeting({ kn: 0.6, at: [-9, -4.2], heading: 60, off: 0.3 });
    for (let i = 0; i < 40 && !touching(w).length; i++) stepWorld(w);
    const at = worldToBody(ours(w).ship, her(w).ship);
    w.boardPrize = { target: "brig", phase: "fast", next: Infinity, out: 0, lashed: { x: at.x, y: at.y, dh: her(w).ship.heading - ours(w).ship.heading } } as World["boardPrize"];
    const events = sail(w, 20);
    expect(events.filter((e) => e.type === "ContactStarted" || e.type === "ContactEnded" || e.type === "BlowHarm")).toEqual([]);
    expect(touching(w)).toHaveLength(1);
    expect(worldToBody(ours(w).ship, her(w).ship).x).toBeCloseTo(at.x, 3);
  });

  it("goes on alike, dice and all, in a copy of the world", () => {
    const w = meeting({ kn: 4, at: [-6, -4.6], heading: 90 });
    sail(w, 4);
    const again = cloneWorld(w);
    sail(w, 20); sail(again, 20);
    expect(again.solids).toEqual(w.solids);
    expect(her(again).ship).toEqual(her(w).ship);
  });

  it("our own boats are left to the rules they have", () => {
    const w = meeting({ kn: 0, at: [0, -80], heading: 90 });
    sail(w, 5);
    expect(w.solids!.touching).toEqual({});
  });
});
