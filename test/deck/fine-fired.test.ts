import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { firedBy, firedClose, ourFire, type Firer } from "../../tools/deck/src/fine/fired.ts";
import { bitAt, Smoke, type Bit } from "../../tools/deck/src/fine/smoke.ts";
import type { Light } from "../../tools/deck/src/fine/light.ts";

const guns = (["larboard", "starboard"] as const).flatMap((side) => [-6, 0, 6].map((x) => ({ x, y: side === "starboard" ? 3 : -3, z: 2, side, length: 1.5, bore: 0.12 })));
const ours: Firer = { id: "own", dx: 0, dy: 0, heading: 0, length: 26, guns }, hers: Firer = { id: "her", dx: 360, dy: 0, heading: 0, length: 22, guns };

describe("which ship fired, in the new view", () => {
  it("gives a ball going away from us to our own starboard guns, though it was first seen nearer to her", () => {
    const f = firedBy([{ dx: 190, dy: 4 }, { dx: 185, dy: -3 }], 10, [{ dx: 340, dy: 8 }, { dx: 330, dy: -5 }], 10.5, [ours, hers]);
    expect(f.map((x) => x.ship)).toEqual(["own", "own"]);
    expect(f[0]!.east).toBeCloseTo(4.2, 1);
    expect(f[0]!.de).toBeCloseTo(1, 5);
    // Each from its own port, and fired before it was seen.
    expect(f[0]!.north).not.toBe(f[1]!.north);
    expect(f[0]!.t).toBeLessThan(10);
  });
  it("gives a ball coming at us to her larboard guns", () => {
    const [f] = firedBy([{ dx: 117, dy: 3 }], 10, [{ dx: -52, dy: 5 }], 10.5, [ours, hers]);
    expect(f!.ship).toBe("her");
    expect(f!.east).toBeCloseTo(360 - 4.2, 1);
  });
  it("tells when a ball will pass us and how near, and nothing of one going away or far wide", () => {
    const [f] = firedBy([{ dx: 200, dy: 12 }], 10, [{ dx: 40, dy: 12 }], 10.5, [ours, hers]);
    expect(f!.pass!.off).toBeCloseTo(12, 5); expect(f!.pass!.north).toBeCloseTo(12, 5); expect(f!.pass!.east).toBeCloseTo(0, 5); expect(f!.pass!.t).toBeCloseTo(10.5 + 40 / 320, 5);
    expect(firedBy([{ dx: 190, dy: 4 }], 10, [{ dx: 340, dy: 8 }], 10.5, [ours, hers])[0]!.pass).toBeUndefined();
    expect(firedBy([{ dx: 200, dy: 40 }], 10, [{ dx: 40, dy: 40 }], 10.5, [ours, { ...hers, dy: 40 }])[0]!.pass).toBeUndefined();
  });
  it("gives a ball from nobody in sight to nobody", () => {
    expect(firedBy([{ dx: 0, dy: 900 }], 10, [{ dx: 100, dy: 900 }], 10.5, [ours, hers])).toEqual([]);
  });
});

describe("a gale's spray, in the new view", () => {
  const own = { x: 0, z: 0, heading: 0, length: 28, beam: 8, speed: 3 }, eye = { x: 0, z: 9 }, flat = () => 0;
  /** What is thrown up in half a minute by such a wind out of the west. */
  const thrown = (force: number) => { const out: Bit[] = []; const s = Smoke.prototype as unknown as { weather: (...a: unknown[]) => void }, me = { bits: out, told: 0, nextSea: 0, drift: 0, driftAt: 0 }; for (let t = 1; t < 31; t += 0.05) s.weather.call(me, t, own, { x: 0, z: 0 }, { x: 15, z: 0 }, force, eye, flat); return out; };
  it("comes over the weather bow in a gale, and not in a fresh breeze", () => {
    expect(thrown(5)).toHaveLength(0);
    const g = thrown(8); expect(g.length).toBeGreaterThan(40);
    expect(g.every((b) => b.x < 0 && b.z < -5)).toBe(true); // to windward (west), and well forward (north)
    expect(g.every((b) => b.dx > -1.5)).toBe(true); // and is carried back over her
    const top = Math.max(...g.map((b) => b.y + b.dy ** 2 / 19.6)); expect(top).toBeGreaterThan(4); expect(top).toBeLessThan(11); // over the rail, and not over the tops
  });
  it("is drawn out in streaks, unlike the column where a ball falls, and is gone sooner", () => {
    const g = thrown(8), still = { x: 5, z: 0 }; expect(g.every((b) => (b.streak ?? 0) > 1)).toBe(true);
    const fallen: Bit = { ...g[0]!, dy: 14 }; delete fallen.streak;
    expect(bitAt(fallen, 1.9, still)).not.toBeNull(); expect(bitAt({ ...fallen, streak: 2 }, 1.9, still)).toBeNull();
  });
});

describe("powder smoke, in the new view", () => {
  const b = { kind: 0 as const, x: 0, y: 2, z: 0, dx: 1, dy: 0, dz: 0, reach: 9, size: 1.5, born: 0, seed: 3, k: 1 };
  it("is thrown out by the gun, then goes with the wind, swelling and thinning, and is gone", () => {
    const wind = { x: 0, z: 8 }, soon = bitAt(b, 0.5, wind)!, later = bitAt(b, 8, wind)!;
    expect(soon.x).toBeGreaterThan(7);
    expect(later.z).toBeGreaterThan(30);
    expect(later.r).toBeGreaterThan(soon.r);
    expect(later.a).toBeLessThan(soon.a);
    expect(bitAt(b, 40, wind)).toBeNull();
  });
  it("hides what is behind it: it is drawn by the wind and its age alone, and told nothing of the ships in sight (T195, the user, 2026-12-22)", () => {
    const smoke = new Smoke({ u: { uFlash: { value: new THREE.Vector4() } } } as unknown as Light, new THREE.Texture()), m = smoke.mesh.material as THREE.ShaderMaterial;
    expect(smoke.update.length).toBe(4); // the moment, the water's place, the wind, the eye
    expect(Object.keys(m.uniforms).filter((k) => /keep/i.test(k))).toEqual([]); expect(m.fragmentShader).not.toMatch(/uKeep/);
  });
  it("fires our own guns by which of them went back to loading, each from its own port", () => {
    const f = ourFire(["g1", "g5"], { ...ours, guns: ours.guns.map((g, i) => ({ ...g, id: `g${i}` })) }, 10);
    expect(f.map((g) => [g.ship, g.t, Math.round(g.north), Math.sign(g.east)])).toEqual([["own", 10, 0, -1], ["own", 10, 6, 1]]);
  });
  it("gives balls that struck us before they could be seen twice to the ship they came from, not to one beyond or aside", () => {
    const close: Firer = { ...hers, dx: 100 }, aside: Firer = { ...hers, id: "aside", dx: 0, dy: 120 };
    const f = firedClose([{ dx: 14, dy: 3 }, { dx: 11, dy: 1 }], [], 10, [ours, aside, close]);
    expect(f.map((g) => g.ship)).toEqual(["her", "her"]); expect(f[0]!.de).toBeCloseTo(-1); expect(f[0]!.north).not.toBe(f[1]!.north);
  });
  it("tells a broadside from its strikes alone when no ball was seen at all, and no more guns than she has on that side", () => {
    const close: Firer = { ...hers, dx: 60 }, struck = Array.from({ length: 12 }, (_, i) => ({ dx: 1, dy: i - 6 }));
    expect(firedClose([], struck, 10, [ours, close])).toHaveLength(3);
    expect(firedClose([], [struck[0]!], 10, [ours, close])).toHaveLength(1);
    expect(firedClose([], [], 10, [ours, close])).toEqual([]);
    expect(firedClose([], struck, 10, [ours])).toEqual([]);
  });
});
