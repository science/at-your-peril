/** How the plain view's fighting men hold themselves (tools/deck/src/band-pose.ts): on their feet they stand on the deck, and down they lie on it. */
import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { ARM, HIP, LEG, limbs, WEAPONS } from "../../tools/deck/src/band-pose.ts";
import type { Act, Arms, Fighter } from "../../tools/deck/src/melee.ts";

const man = (act: Act, arms: Arms = "cutlass", o: Partial<Fighter> = {}): Fighter => ({ id: "a", side: "ours", look: "seamen", officer: false, x: 3, y: 2, z: 1, facing: 0.6, act, arms, seed: 0.3, speed: 0, gone: 0, down: act === "fallen" || act === "lie" ? 1 : 0, beat: 0, ...o });
const ends = (f: Fighter, wall = 0) => {
  const l = limbs(f, wall), at = (m: typeof l.trunk, x: number, y: number, z = 0) => new Vector3(x, y, z).applyMatrix4(m);
  return { l, hip: at(l.trunk, 0, 0), head: at(l.trunk, 0, 0.75), feet: l.legs.map((m) => at(m, 0, -LEG)), hands: l.arms.map((m) => at(m, 0, -ARM)), tip: l.weapon && at(l.weapon, WEAPONS[f.arms as keyof typeof WEAPONS].to, 0), butt: l.weapon && at(l.weapon, WEAPONS[f.arms as keyof typeof WEAPONS].from, 0) };
};

describe("a fighting man in the plain view", () => {
  it("has a foot on the deck and nothing under it, whatever he is about", () => {
    for (const act of ["stand", "gun", "guard", "fight", "aim", "load", "run", "kneel", "yield", "sit", "haul", "axe"] as Act[]) for (const arms of ["cutlass", "pike", "musket", "handspike", "axe", "none"] as Arms[]) for (let k = 0; k < 10; k++) {
      const e = ends(man(act, arms, { beat: k / 10, gone: k * 0.3, speed: act === "run" ? 2 : 0 }), k * 0.37), low = Math.min(...e.feet.map((f) => f.y));
      expect(low, `${act} ${arms} feet`).toBeGreaterThan(0.95); expect(low, `${act} ${arms} feet`).toBeLessThan(1.16);
      for (const p of [e.head, ...e.hands, ...(e.tip ? [e.tip, e.butt!] : [])]) expect(p.y, `${act} ${arms} ${k}`).toBeGreaterThan(0.98);
    }
  });
  it("stands where he is put, and looks the way he faces", () => {
    const e = ends(man("guard")); expect(Math.hypot(e.hip.x - 3, e.hip.z - 2)).toBeLessThan(0.25); expect(e.hip.y).toBeCloseTo(1 + HIP, 1);
    expect(Math.atan2(e.tip!.z - 2, e.tip!.x - 3)).toBeCloseTo(0.6, 0);
  });
  it("lies on the deck when he is down, his head the way he faces", () => {
    for (const act of ["fallen", "lie"] as Act[]) for (const seed of [0.2, 0.8]) { const e = ends(man(act, "none", { seed, facing: 0 })); expect(e.head.y).toBeLessThan(1.45); expect(e.head.y).toBeGreaterThan(1.05); expect(e.head.x).toBeGreaterThan(4.2); for (const h of [...e.hands, ...e.feet]) { expect(h.y).toBeGreaterThan(0.98); expect(h.y).toBeLessThan(1.6); } }
  });
  it("brings his cutlass down in a stroke, and thrusts with a pike", () => {
    const reach = (arms: Arms, beat: number) => ends(man("fight", arms, { beat, facing: 0 })).tip!;
    expect(reach("cutlass", 0.45).y - reach("cutlass", 0.68).y).toBeGreaterThan(0.5);
    expect(reach("pike", 0.68).x - reach("pike", 0.3).x).toBeGreaterThan(0.3);
  });
});
