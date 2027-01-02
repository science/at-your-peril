import { describe, expect, it } from "vitest";
import { STATIONS, SHROUDS, stationForKey, stationKey, weatherSide, nextStation, aloftAt, aloftSide, sideFor, stationAt, goWords, shroudsStep, onDeckPlaces } from "../../tools/deck/src/stations.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import { shapeOf } from "../../src/ship/shape.ts";
import { standingRigging } from "../../tools/deck/src/rigging.ts";
import { halfBreadthAt } from "../../src/core/shapes.ts";
import { heightsOf } from "../../src/ship/heights.ts";

const key = (code: string, mods: Partial<{ altKey: boolean; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean }> = {}) =>
  ({ code, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, ...mods });

describe("the captain's places on deck and the keys that take him there", () => {
  it("names the five places: the larboard and starboard sides of the quarterdeck, the taffrail, the forecastle, the weather shrouds (T119)", () => {
    expect(STATIONS).toEqual([
      "the larboard side of the quarterdeck",
      "the starboard side of the quarterdeck",
      "the taffrail",
      "the forecastle",
      "the weather shrouds",
    ]);
    expect(SHROUDS).toBe(4);
    expect(goWords(0)).toBe("(You go to the larboard side of the quarterdeck.)");
    expect(goWords(SHROUDS)).toBe("(You go up into the weather shrouds.)");
  });

  it("takes him there with Alt and W (forward), A (larboard), S (aft to the taffrail) and D (starboard), typing or not", () => {
    expect(stationForKey(key("KeyW", { altKey: true }), true)).toBe(3);
    expect(stationForKey(key("KeyA", { altKey: true }), true)).toBe(0);
    expect(stationForKey(key("KeyS", { altKey: true }), false)).toBe(2);
    expect(stationForKey(key("KeyD", { altKey: true }), false)).toBe(1);
  });

  it("names the key for each place, as it is told to him", () => {
    expect([0, 1, 2, 3, 4].map(stationKey)).toEqual(["Alt+A", "Alt+D", "Alt+S", "Alt+W", "Alt+E"]);
  });

  it("leaves the plain letters, and Ctrl or Cmd with them, to the order line", () => {
    expect(stationForKey(key("KeyW"), true)).toBeNull();
    expect(stationForKey(key("KeyA", { altKey: true, ctrlKey: true }), true)).toBeNull();
    expect(stationForKey(key("KeyS", { altKey: true, metaKey: true }), true)).toBeNull();
  });

  it("takes him there with the number pad's 8, 4, 5 and 6 while the order line is empty, and types the digits once it is not", () => {
    expect(stationForKey(key("Numpad8"), true)).toBe(3);
    expect(stationForKey(key("Numpad4"), true)).toBe(0);
    expect(stationForKey(key("Numpad5"), true)).toBe(2);
    expect(stationForKey(key("Numpad6"), true)).toBe(1);
    expect(stationForKey(key("Numpad8"), false)).toBeNull();
    expect(stationForKey(key("Digit8"), true)).toBeNull();
  });

  it("starts him on the weather side: the wind's side of her deck", () => {
    expect(weatherSide(40)).toBe(1);
    expect(weatherSide(-40)).toBe(0);
  });

  it("takes him up into the weather shrouds with Alt and E, or the number pad's 9 while the order line is empty (T119)", () => {
    expect(stationForKey(key("KeyE", { altKey: true }), false)).toBe(SHROUDS);
    expect(stationForKey(key("Numpad9"), true)).toBe(SHROUDS);
    expect(stationForKey(key("Numpad9"), false)).toBeNull();
    expect(stationForKey(key("KeyE"), true)).toBeNull();
  });

  it("walks the five places in turn with Page Up and Page Down, the shrouds after the forecastle", () => {
    expect(nextStation(0, 1)).toBe(1);
    expect(nextStation(3, 1)).toBe(SHROUDS);
    expect(nextStation(SHROUDS, 1)).toBe(0);
    expect(nextStation(0, -1)).toBe(SHROUDS);
  });

  it("stands the captain's eye well inboard of her side (in a narrow vessel, more than half her half-breadth) at every place, on every class, the quarterdeck's sides each on their own side", () => {
    for (const cls of SHIP_CLASSES.filter((c) => !c.boat)) {
      const shape = shapeOf(cls), eye = heightsOf(cls).eye;
      for (const st of onDeckPlaces()) {
        const p = stationAt(shape, st, eye);
        const half = halfBreadthAt(shape.hull.outline, p.x), room = half - Math.abs(p.y);
        expect(room, `${cls.id} at ${STATIONS[st]}`).toBeGreaterThanOrEqual(Math.min(1.5, 0.55 * half));
      }
      expect(stationAt(shape, 0, eye).y).toBeLessThan(0);
      expect(stationAt(shape, 1, eye).y).toBeGreaterThan(0);
    }
  });

  it("puts him in the weather shrouds of the main (the mizzen in a ship with one), outboard of her side, his feet about 3 m above her deck, on every decked class (T119)", () => {
    for (const cls of SHIP_CLASSES.filter((c) => !c.boat)) {
      const shape = shapeOf(cls), eye = heightsOf(cls).eye;
      const mizzen = shape.masts.find((m) => m.id === "mizzen" && m.tops.length >= 3);
      const mast = mizzen ?? shape.masts.find((m) => m.id === "main") ?? shape.masts.reduce((a, b) => (b.x < a.x ? b : a));
      for (const side of [1, -1] as const) {
        const p = stationAt(shape, SHROUDS, eye, side);
        expect(Math.abs(p.x - mast.x), `${cls.id}: by the ${mast.id}`).toBeLessThan(3);
        expect(Math.sign(p.y), cls.id).toBe(side);
        expect(Math.abs(p.y), `${cls.id}: outboard of her side`).toBeGreaterThan(halfBreadthAt(shape.hull.outline, p.x));
        const r = shape.hull.raised, deck = r && (p.x < r.aftOf || p.x > r.foreOf) ? r.deck : shape.hull.deck;
        expect(p.z - deck, `${cls.id}: his eye over her deck`).toBeCloseTo(3 + 1.6, 1);
      }
    }
  });

  it("brings him down to the weather side of the quarterdeck when she tacks or wears, and not while the wind is nearly ahead or astern (T119)", () => {
    // Gone up with the wind on the starboard side: the starboard shrouds.
    let st = shroudsStep({ station: SHROUDS, side: null }, 50);
    expect(st).toEqual({ station: SHROUDS, side: 1 });
    // Head to wind in stays, the wind's side not yet settled: he stays up.
    st = shroudsStep(st, -5);
    expect(st).toEqual({ station: SHROUDS, side: 1 });
    // Round on the other tack: down to the larboard side of the quarterdeck, and told.
    const down = shroudsStep(st, -45);
    expect(down).toEqual({ station: 0, side: null, words: "(You come down to the larboard side of the quarterdeck.)" });
    // Anywhere else, nothing changes.
    expect(shroudsStep({ station: 2, side: null }, -45)).toEqual({ station: 2, side: null });
  });
});

describe("the captain at the crosstrees (T312)", () => {
  it("has his eye where the rule of sight has it, beside the mast and clear of it, on the side that he chooses", () => {
    for (const cls of SHIP_CLASSES.filter((c) => !c.boat)) {
      const shape = shapeOf(cls), h = heightsOf(cls);
      for (const side of [1, -1] as const) {
        const p = aloftAt(shape, side, 1, h.masthead);
        expect(p.z, cls.id).toBeCloseTo(h.masthead, 9);
        expect(Math.sign(p.y), cls.id).toBe(side);
        expect(Math.abs(p.y), cls.id).toBeGreaterThan(0.6);
        expect(Math.abs(p.y), cls.id).toBeLessThan(1.5);
      }
    }
  });

  it("puts his head to the side of the mast that he looks out on, and leaves it there when he looks ahead or astern", () => {
    expect(sideFor(90, -1)).toBe(1); expect(sideFor(-45, 1)).toBe(-1); expect(sideFor(-135, 1)).toBe(-1);
    for (const ahead of [0, 10, -10, 175, -175]) { expect(sideFor(ahead, 1)).toBe(1); expect(sideFor(ahead, -1)).toBe(-1); }
    // On his way round he goes abaft the mast, and not through it.
    const shape = shapeOf(SHIP_CLASSES.find((c) => c.id === "albatross")!), a = aloftAt(shape, 1, 1, 24), b = aloftAt(shape, 0, 1, 24);
    expect(b.x).toBeLessThan(a.x - 0.5);
  });

  it("has nothing of the rigging within a foot of his eye in the way he looks, at the crosstrees", () => {
    const shape = shapeOf(SHIP_CLASSES.find((c) => c.id === "albatross")!), lines = standingRigging(shape).lines;
    for (const yaw of [-150, -120, -90, -60, -30, 30, 60, 90, 120, 150]) {
      const e = aloftAt(shape, sideFor(yaw, 1), 1, 24), g = [Math.cos((yaw * Math.PI) / 180), Math.sin((yaw * Math.PI) / 180)];
      for (let i = 0; i + 1 < lines.length; i += 2) for (let k = 0; k <= 60; k++) {
        const t = k / 60, p = lines[i]!.map((v, j) => v + (lines[i + 1]![j]! - v) * t), d = [p[0]! - e.x, p[1]! - e.y, p[2]! - e.z] as const, far = Math.hypot(...d);
        if ((d[0] * g[0]! + d[1] * g[1]!) / far > Math.cos((40 * Math.PI) / 180)) expect(far, `${yaw}`).toBeGreaterThan(1);
      }
    }
  });

  it("climbs the shrouds from the rail, always upward and inward", () => {
    for (const cls of SHIP_CLASSES.filter((c) => !c.boat)) {
      const shape = shapeOf(cls), h = heightsOf(cls), at = [0, 0.2, 0.4, 0.6, 0.8, 1].map((u) => aloftAt(shape, 1, u, h.masthead));
      for (let i = 1; i < at.length; i++) {
        expect(at[i]!.z, cls.id).toBeGreaterThan(at[i - 1]!.z);
        expect(at[i]!.y, cls.id).toBeLessThanOrEqual(at[i - 1]!.y + 1e-9);
      }
      expect(at[0]!.y, cls.id).toBeGreaterThan(halfBreadthAt(shape.hull.outline, at[0]!.x));
    }
  });

  it("shifts across with the keys for the two sides, and has no other place up there", () => {
    expect([0, 1, 2, 3, 4].map(aloftSide)).toEqual([-1, 1, null, null, null]);
  });
});
