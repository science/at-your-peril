/**
 * The shot in flight (docs/design/gunnery.md, model 4; D5): gravity and air drag, calibrated against
 * Adye's first grazes and Douglas's carronade; the graze and the ricochet.
 */
import { describe, expect, it } from "vitest";
import { advance, grazeOf, launch, meetWater } from "../../src/ballistics/flight.ts";
import { GUN_KINDS, type ShotKind } from "../../src/ship/guns.ts";

const YD = 0.9144;
const H = 2.6; // a frigate's upper-deck gun above the water (m)
const k = (id: string) => GUN_KINDS[id]!;

describe("the shot in flight", () => {
  it("grazes a long 18-pounder's round shot, a full charge, within 6% of Adye's ranges (1796): 1,200 yd at 2 degrees, 1,600 at 4, 2,150 at 7", () => {
    for (const [e, yd] of [[2, 1200], [4, 1600], [7, 2150]] as const) {
      expect(Math.abs(grazeOf(k("long-18"), "round", e, H) / (yd * YD) - 1)).toBeLessThan(0.06);
    }
  });

  it("grazes a long 18-pounder laid level about 400 yd off, as the gunner's table has it", () => {
    expect(grazeOf(k("long-18"), "round", 0, H) / YD).toBeGreaterThan(330);
    expect(grazeOf(k("long-18"), "round", 0, H) / YD).toBeLessThan(450);
  });

  it("carries a 24-pounder carronade's point blank about 218 yd (Douglas), and never as far as Adye's carronade table claims", () => {
    expect(Math.abs(grazeOf(k("carronade-24"), "round", 0, 4.3) / (218 * YD) - 1)).toBeLessThan(0.05);
    for (const [e, yd] of [[1, 500], [2, 780], [3, 870], [4, 920], [5, 1050]] as const) {
      expect(grazeOf(k("carronade-24"), "round", e, 4.3)).toBeLessThan(yd * YD);
    }
  });

  it("ranges the lighter long guns a little shorter, their balls slowed more by the air", () => {
    const r = (id: string) => grazeOf(k(id), "round", 2, H);
    expect(r("long-12")).toBeLessThan(r("long-18"));
    expect(r("long-9")).toBeLessThan(r("long-12"));
    expect(r("long-9")).toBeGreaterThan(0.85 * r("long-18"));
  });

  it("ranges other shot by Adye's ratios to round shot: double about half, bar and chain about 0.8, grape about two thirds, canister less", () => {
    const ratio = (s: ShotKind, e: number) => grazeOf(k("long-18"), s, e, H) / grazeOf(k("long-18"), "round", e, H);
    expect(ratio("double", 2)).toBeGreaterThan(0.38);
    expect(ratio("double", 2)).toBeLessThan(0.62);
    expect(Math.abs(ratio("bar", 2) - 0.8)).toBeLessThan(0.1);
    expect(Math.abs(ratio("chain", 2) - 0.8)).toBeLessThan(0.1);
    expect(Math.abs(ratio("grape", 4) - 0.67)).toBeLessThan(0.1);
    expect(ratio("canister", 2)).toBeLessThan(ratio("grape", 2));
  });

  it("ricochets a shot that strikes the water at a low angle, and sinks one that falls steeply", () => {
    const fly = (e: number) => {
      const f = launch(k("long-18"), "round", { x: 0, y: 0, z: H }, 90, e);
      const landings = [];
      for (let i = 0; i < 2000 && f.alive; i++) {
        const seg = advance(f, 0.02);
        const l = meetWater(f, seg);
        if (l) landings.push(l);
      }
      return landings;
    };
    const low = fly(0);
    expect(low[0]!.kind).toBe("graze");
    expect(low.length).toBeGreaterThan(1);
    expect(low.at(-1)!.x).toBeGreaterThan(low[0]!.x);
    const steep = fly(9);
    expect(steep).toHaveLength(1);
    expect(steep[0]!.kind).toBe("sink");
  });

  it("a ball keeps the more of its way in a skip the flatter it meets the water (HMS Excellent, 1838, and the Leviathan's side: Douglas, 1855, arts. 139, 161, 162)", () => {
    const kept = (angle: number, speed = 300) => {
      const f = launch(k("long-18"), "round", { x: 0, y: 0, z: 0 }, 90, 0), a = (angle * Math.PI) / 180;
      Object.assign(f, { vx: speed * Math.cos(a), vy: 0, vz: -speed * Math.sin(a) });
      const l = meetWater(f, { from: { x: 0, y: 0, z: 0 }, to: { x: 5, y: 0, z: -0.1 } })!;
      return { kind: l.kind, share: f.vx / (speed * Math.cos(a)) };
    };
    expect(kept(1)).toMatchObject({ kind: "graze", share: expect.closeTo(0.93, 2) });
    expect(kept(3).share).toBeCloseTo(0.79, 2);
    expect(kept(5.9).share).toBeCloseTo(0.59, 2); // near the steepest it skips at, as it always was
    expect(kept(1, 150).share).toBeCloseTo(kept(1, 300).share, 6);
    expect(kept(6.5).kind).toBe("sink");
  });
  it("a ball that no longer rises clear of the water has skipped its last: it does not lie skipping in one place for seconds together", () => {
    for (const e of [0, 0.5, 1]) {
      const f = launch(k("long-18"), "round", { x: 0, y: 0, z: H }, 90, e), at: number[] = [];
      for (let i = 0; i < 2000 && f.alive; i++) { const l = meetWater(f, advance(f, 0.02)); if (l) at.push(l.x); }
      expect(f.alive).toBe(false);
      expect(at.length).toBeGreaterThan(2); expect(at.length).toBeLessThan(8);
      for (let i = 1; i < at.length; i++) expect(at[i]! - at[i - 1]!).toBeGreaterThan(1);
    }
  });

  it("carries the ship's own motion with the shot", () => {
    const still = launch(k("long-18"), "round", { x: 0, y: 0, z: H }, 90, 0);
    const moving = launch(k("long-18"), "round", { x: 0, y: 0, z: H }, 90, 0, { east: 0, north: 4 });
    expect(moving.vy - still.vy).toBeCloseTo(4, 6);
    expect(moving.vx).toBeCloseTo(still.vx, 6);
  });

  it("flies grape and canister as a spreading cone of balls, round shot as one", () => {
    expect(launch(k("long-18"), "round", { x: 0, y: 0, z: H }, 90, 0)).toMatchObject({ pellets: 1, spread: 0 });
    const grape = launch(k("long-18"), "grape", { x: 0, y: 0, z: H }, 90, 0), can = launch(k("long-18"), "canister", { x: 0, y: 0, z: H }, 90, 0);
    expect(grape.pellets).toBe(9);
    expect(can.pellets).toBeGreaterThan(grape.pellets);
    expect(can.spread).toBeGreaterThan(grape.spread);
  });
});
