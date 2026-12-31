/** How the new view's people hold themselves (tools/deck/src/fine/pose.ts, docs/design/the-naval-view.md). */
import { readFileSync } from "node:fs";
import { Matrix4, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { heldBy } from "../../tools/deck/src/fine/band.ts";
import type { Fighter } from "../../tools/deck/src/melee.ts";
import { BONES, Bones, pose, type Stance } from "../../tools/deck/src/fine/pose.ts";

const made = JSON.parse(readFileSync(new URL("../../tools/deck/public/people/people.json", import.meta.url), "utf8")) as { bones: { name: string; parent: number; at: [number, number, number] }[] };
const bones = new Bones(made.bones);
const easy: Stance = { kind: "easy", t: 3, seed: 0.4, up: new Vector3(0, 1, 0), stride: 0, phase: 0, low: 0, work: 0, look: 0, hands: null, curl: 0.4 };

/** Where a bone's joint, or another point of the man as he was made, comes to. */
function at(s: Partial<Stance>, name: string, point?: Vector3): Vector3 {
  const out = new Float32Array(BONES * 12); pose(bones, { ...easy, ...s }, out, 0);
  const i = made.bones.findIndex((b) => b.name === name), o = i * 12, p = point ?? new Vector3(...made.bones[i]!.at);
  return p.clone().applyMatrix4(new Matrix4().set(...(Array.from(out.subarray(o, o + 12)) as [number, number, number, number, number, number, number, number, number, number, number, number]), 0, 0, 0, 1));
}
const kinds: Stance["kind"][] = ["easy", "folded", "hips", "behind", "musket", "glass", "aloft", "gun", "wheel"];

describe("a man on deck", () => {
  it("keeps his feet on the deck whatever he does and however she lies", () => {
    for (const kind of kinds) for (const low of [0, 1]) for (const heel of [-0.2, 0, 0.2]) for (const foot of ["footL", "footR"]) {
      const f = at({ kind, low, up: new Vector3(0.03, 1, heel).normalize() }, foot), was = new Vector3(...made.bones.find((b) => b.name === foot)!.at);
      expect(f.y, `${kind} ${low} ${heel} ${foot}`).toBeGreaterThan(was.y - 0.012); expect(f.y).toBeLessThan(was.y + 0.09);
    }
  });
  it("stands upright on a sloping deck: his head over his feet as the world hangs, not as the deck does", () => {
    const up = new Vector3(0, 1, 0.2).normalize(), head = at({ up }, "head"), feet = at({ up }, "footL").add(at({ up }, "footR")).multiplyScalar(0.5);
    expect(head.sub(feet).normalize().angleTo(up)).toBeLessThan(0.07);
  });
  it("sits with his hips at the thwart's height, his knees bent before him, and his hands where the oar is", () => {
    for (const lean of [-0.15, 0.27, 0.69]) {
      const l = new Vector3(0.5 * Math.sin(lean) + 0.36, 0.95, -0.12), r = l.clone().setZ(0.12), s: Partial<Stance> = { sit: { height: 0.54, lean }, hands: [l, r] };
      expect(at(s, "root").y).toBeGreaterThan(0.48); expect(at(s, "root").y).toBeLessThan(0.56);
      for (const k of ["shinL", "shinR"]) { expect(at(s, k).x).toBeGreaterThan(0.25); expect(at(s, k).y).toBeGreaterThan(0.45); }
      expect(at(s, "fingL").distanceTo(l)).toBeLessThan(0.08); expect(at(s, "fingR").distanceTo(r)).toBeLessThan(0.08);
    }
  });
  it("fights as he is told: his hips where they are to be, his palms on his weapon, a foot on the deck and neither under it (B9)", () => {
    const man = (o: Partial<Fighter>): Fighter => ({ id: "a", side: "ours", look: "seamen", officer: false, x: 0, y: 0, z: 0, facing: 0, act: "fight", arms: "pike", seed: 0.3, speed: 0, gone: 0, down: 0, beat: 0.6, ...o });
    for (const act of ["fight", "guard", "aim", "load", "axe", "kneel", "gun", "haul", "stand", "yield", "sit", "over", "climb"] as const) for (const arms of ["pike", "cutlass", "musket", "none"] as const) for (const beat of [0, 0.4, 0.7]) {
      const f = man({ act, arms, beat }), h = heldBy(f, 3), s: Partial<Stance> = { held: h, hands: h.hands };
      const feet = [at(s, "footL").y, at(s, "footR").y], rest = new Vector3(...made.bones.find((b) => b.name === "footL")!.at).y;
      expect(Math.min(...feet), `${act} ${arms} ${beat}`).toBeGreaterThan(rest - 0.05); if (act !== "over" && act !== "climb") expect(Math.min(...feet), `${act} ${arms} ${beat}`).toBeLessThan(rest + 0.09);
      if (act !== "sit") expect(at(s, "fingR").distanceTo(h.hands[1]), `${act} ${arms} ${beat}`).toBeLessThan(0.16);
      if (act === "kneel") expect(at(s, "root").y).toBeLessThan(0.62);
    }
  });
  it("keeps his bones the length they are", () => {
    for (const kind of kinds) for (const low of [0, 0.5, 1]) for (const [a, b] of [["uarmL", "farmL"], ["farmR", "handR"], ["thigL", "shinL"], ["shinR", "footR"]] as const) {
      const j = (n: string) => new Vector3(...made.bones.find((x) => x.name === n)!.at);
      expect(at({ kind, low }, a).distanceTo(at({ kind, low }, b))).toBeCloseTo(j(a).distanceTo(j(b)), 3);
    }
  });
  it("closes his hands on the spokes, and not on the air beyond them", () => {
    // Where a palm is: most of the way from the wrist to the roots of the fingers.
    const palm = (hands: [Vector3, Vector3], X: "L" | "R") => at({ kind: "wheel", hands }, `hand${X}`).lerp(at({ kind: "wheel", hands }, `fing${X}`), 0.8);
    for (const [l, r] of [[new Vector3(0.23, 1.45, -0.05), new Vector3(0.23, 1.18, 0.22)], [new Vector3(0.23, 1.25, 0.05), new Vector3(0.23, 0.95, 0.27)]] as const) {
      expect(palm([l.clone(), r.clone()], "L").distanceTo(l)).toBeLessThan(0.03); expect(palm([l.clone(), r.clone()], "R").distanceTo(r)).toBeLessThan(0.03);
    }
  });
  it("puts his hands on the wheel", () => {
    const l = new Vector3(0.34, 1.35, -0.12), r = new Vector3(0.34, 1.05, 0.2), hands: [Vector3, Vector3] = [l, r];
    expect(at({ kind: "wheel", hands }, "handL").distanceTo(l)).toBeLessThan(0.1); expect(at({ kind: "wheel", hands }, "handR").distanceTo(r)).toBeLessThan(0.1);
  });
  it("stands ready at quarters with the gun's tackle in his hands before him, and still", () => {
    for (const X of ["handL", "handR"] as const) {
      const h = at({ kind: "gun", ready: 1 }, X), idle = at({ kind: "gun" }, X), later = at({ kind: "gun", ready: 1, t: 4 }, X);
      expect(h.x).toBeGreaterThan(idle.x + 0.25); expect(h.y).toBeGreaterThan(0.75); expect(h.y).toBeLessThan(1.15); expect(later.distanceTo(h)).toBeLessThan(0.05);
    }
    for (const f of ["footL", "footR"]) expect(at({ kind: "gun", ready: 1 }, f).y).toBeLessThan(new Vector3(...made.bones.find((b) => b.name === f)!.at).y + 0.05);
  });
  it("hauls with the rope across his palms: they face each other, his fingers go under it and his thumbs lie toward the gun", () => {
    for (const s of [{ kind: "gun", ready: 1 }, { kind: "gun", work: 1 }] as const) for (const [X, side, i] of [["L", -1, 0], ["R", 1, 1]] as const) {
      const way = (d: Vector3) => { const h = made.bones.find((b) => b.name === `hand${X}`)!, p = new Vector3(...h.at); return at(s, `hand${X}`, p.clone().add(d)).sub(at(s, `hand${X}`)); };
      const rest = (n: string) => new Vector3(...made.bones.find((b) => b.name === n + X)!.at);
      const fingers = way(rest("fing").sub(rest("hand")).normalize()), thumb = way(rest("thum").sub(rest("hand")).normalize()), inward = way(bones.inward[i]);
      expect(inward.z * side, "palm").toBeLessThan(-0.8); expect(fingers.y, "fingers").toBeLessThan(-0.75); expect(thumb.x, "thumb").toBeGreaterThan(0.3);
    }
  });
  it("goes down on his hams by the gun, to little more than half his height", () => {
    const top = new Vector3(0.03, 1.71, 0); expect(at({ low: 1 }, "head", top).y).toBeLessThan(1.71 * 0.62); expect(at({ low: 1 }, "head", top).y).toBeGreaterThan(0.75);
  });
  it("steps: one foot down while the other swings, and neither slides", () => {
    const step = (phase: number, n: string) => at({ stride: 1, phase }, n);
    for (let k = 0; k < 20; k++) { const l = step(k / 20, "footL").y, r = step(k / 20, "footR").y; expect(Math.min(l, r)).toBeLessThan(0.1); }
    // The foot that bears him goes back under him as fast as he goes forward: 1.4 m to a full pace.
    const a = step(0.1, "footL"), b = step(0.15, "footL"); expect(a.x - b.x).toBeCloseTo(0.07, 2);
  });
  it("is never a bad number", () => {
    for (const kind of kinds) for (let k = 0; k < 40; k++) { const out = new Float32Array(BONES * 12); pose(bones, { ...easy, kind, t: k * 7.3, seed: k / 40, low: (k % 5) / 4, stride: (k % 3) / 2, phase: k / 11, work: (k % 4) / 3 }, out, 0); expect(out.every(Number.isFinite)).toBe(true); }
  });
});
