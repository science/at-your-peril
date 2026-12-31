/**
 * The men of a fight on deck in the new view (docs/design/boarding-while-fighting.md, B9): the same men in the same places as the plain view's (../band.ts), with the
 * tailor's bodies and clothes (folk.ts). What each is about is one rule for both views (../band-pose.ts, `hold`); here it is laid on a man's bones (pose.ts). A man far off,
 * or lying still, is posed seldom: posing is what costs.
 */
import * as THREE from "three";
import { armed, ARM, hold, pointed, SHOULDER, wholeOf } from "../band-pose.ts";
import { Weapons } from "../band.ts";
import type { Role } from "../crew.ts";
import type { Fighter } from "../melee.ts";
import { muster, type Man } from "./dress.ts";
import { folkStuff, MIDDLE, NEAR, painted, WIDE, type Wardrobe } from "./folk.ts";
import { BONES, pose, type Stance } from "./pose.ts";

const ROOM = 320;
const V = THREE.Vector3;
/** What he is about as a stance of the tailor's man: with where his palms are (his own axes), and which way what he holds points. */
export function heldBy(f: Fighter, wall: number): NonNullable<Stance["held"]> & { hands: [THREE.Vector3, THREE.Vector3]; along: THREE.Vector3 } {
  const h = hold(f, wall), shoulder = (k: 0 | 1) => new V(0, SHOULDER.y, k ? 0.19 : -0.19).applyAxisAngle(new V(0, 0, 1), -h.lean).add(new V(h.on, h.hip + 0.02, 0));
  const right = shoulder(1).addScaledVector(new V(...h.arms[1]).normalize(), ARM * 0.94), along = pointed(f, h.weapon, right.y), left = h.both ? right.clone().addScaledVector(along, 0.40) : shoulder(0).addScaledVector(new V(...h.arms[0]).normalize(), ARM * 0.94);
  for (const p of [left, right]) p.y = Math.max(0.06, p.y);
  return { hip: h.hip, on: h.on, lean: h.lean, legs: h.legs, hands: [left, right], along };
}

/** Clothes for them all: the seamen of both sides from one chest, for they bought what they wore; and the soldiers' and marines' coats. */
const POOL = 60;
function chests(): Record<"seamen" | "officer" | "marines" | "soldiers", Man[]> {
  const of = (role: Role, n: number) => muster(Array.from({ length: n }, (_, i) => ({ id: `fray-${role}-${i}`, role, x: 0, y: 0, z: 0, facing: 0, fixed: false })));
  const less = (m: Man, dress: number, not: string[], swap: Record<string, string> = {}): Man => ({ ...m, dress, pieces: m.pieces.filter((p) => !not.includes(p)).map((p) => swap[p] ?? p) });
  const marines = of("marine", 12).map((m) => less(m, 201, ["musket"]));
  return { seamen: of("hand", POOL), officer: of("officer", 4).map((m) => less(m, 200, ["telescope"])), marines, soldiers: marines.map((m) => ({ ...less(m, 202, [], { marinehat: "cocked" }), tones: { ...m.tones, top: [0.022, 0.040, 0.135, 4] } })) };
}

interface Posed { row: number; at: number; bones: Float32Array; palm: THREE.Vector3; along: THREE.Vector3; still: string }

export class FineBand {
  readonly root = new THREE.Group();
  private readonly stuff = folkStuff(); private readonly meshes = new Map<string, { mesh: THREE.Mesh<THREE.InstancedBufferGeometry>; who: THREE.InstancedBufferAttribute }>();
  private readonly data = new Float32Array(WIDE * 4 * ROOM); private readonly posed = new Map<string, Posed>(); private readonly free: number[] = Array.from({ length: ROOM }, (_, i) => ROOM - 1 - i);
  private readonly chest = chests(); private readonly weapons = new Weapons({ shadows: true }); private turn = 0;
  constructor(private readonly o: { shadows?: boolean }, private readonly w: Wardrobe) {
    const t = new THREE.DataTexture(this.data, WIDE, ROOM, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; this.stuff.u.uMen.value = t; this.root.add(this.weapons.root);
  }
  private man(f: Fighter): Man { const c = this.chest, l = f.officer && f.look !== "marines" && f.look !== "soldiers" ? c.officer : f.look === "marines" ? c.marines : f.look === "soldiers" ? c.soldiers : c.seamen; return l[Math.floor(f.seed * 9973) % l.length]!; }

  /** `eye`: the captain's, in this ship's own axes (x forward, y to starboard). */
  update(men: readonly Fighter[], clock: number, eye: { x: number; y: number }): void {
    for (const x of this.meshes.values()) x.mesh.geometry.instanceCount = 0; this.weapons.begin(); this.stuff.u.uNow.value = clock % 3600; this.turn++;
    const here = new Set(men.map((f) => f.id)); for (const [id, p] of this.posed) if (!here.has(id)) { this.free.push(p.row); this.posed.delete(id); }
    const place = new THREE.Matrix4(), size = new V(), hand = new THREE.Matrix4();
    for (const f of men) {
      const m = this.man(f), dist = Math.hypot(f.x - eye.x, f.y - eye.y); let p = this.posed.get(f.id);
      if (!p) { const row = this.free.pop(); if (row === undefined) continue; p = { row, at: -99, bones: new Float32Array(BONES * 12), palm: new V(), along: new V(1, 0, 0), still: "" }; this.posed.set(f.id, p); painted(this.data, row, m, this.w); }
      const every = dist < 7 ? 1 : dist < 14 ? 2 : dist < 26 ? 4 : 7, down = (f.act === "fallen" || f.act === "lie") && f.down >= 1, still = down ? f.act : "";
      if (still ? p.still !== still : (this.turn + p.row) % every === 0 || p.at < 0) { this.stand(f, m, p, clock); p.still = still; p.at = this.turn; }
      const w = wholeOf(f); place.compose(w.at, w.turn, size.set(m.tall * m.stout, m.tall, m.tall * m.stout));
      const e = place.elements, o = p.row * WIDE * 4, q = p.bones, d = this.data;
      for (let i = 0; i < BONES * 12; i += 12) for (let r = 0; r < 3; r++) for (let j = 0; j < 4; j++) d[o + i + r * 4 + j] = e[r]! * q[i + j]! + e[r + 4]! * q[i + 4 + j]! + e[r + 8]! * q[i + 8 + j]! + (j === 3 ? e[r + 12]! : 0);
      if (armed(f)) this.weapons.put(f.arms, hand.compose(p.palm.clone().applyMatrix4(place), w.turn.clone().multiply(new THREE.Quaternion().setFromUnitVectors(new V(1, 0, 0), p.along)), new V(1, 1, 1)));
      const x = this.mesh(m, dist < NEAR ? 0 : dist < MIDDLE ? 1 : 2), g = x.mesh.geometry; x.who.array[g.instanceCount++] = p.row; x.who.needsUpdate = true;
    }
    for (const x of this.meshes.values()) x.mesh.visible = x.mesh.geometry.instanceCount > 0; this.weapons.end(); this.stuff.u.uMen.value!.needsUpdate = true;
  }
  private stand(f: Fighter, m: Man, p: Posed, clock: number): void {
    const b = this.w.bones!, h = heldBy(f, clock), run = f.act === "run" ? Math.min(1, f.speed / 1.2) : 0, sit = f.act === "sit";
    pose(b, { kind: "easy", t: clock, seed: f.seed, up: new V(0, 1, 0), stride: run, phase: (f.gone / (f.speed > 2 ? 2 : 1.45) + f.seed) % 1, low: 0, work: 0, look: 0, curl: 0.5, hands: sit ? null : h.hands, held: h, ...(sit ? { sit: { height: 0.16, lean: 0.35 } } : {}) }, p.bones, 0);
    const k = b.of("handR") * 12, q = p.bones, c = b.palm[1]; p.palm.set(...([0, 4, 8].map((r) => q[k + r]! * c.x + q[k + r + 1]! * c.y + q[k + r + 2]! * c.z + q[k + r + 3]!) as [number, number, number])); p.along.copy(h.along);
  }
  private mesh(m: Man, far: 0 | 1 | 2) {
    const key = `${far}:${m.dress}`; let x = this.meshes.get(key); if (x) return x;
    const from = this.w.dress(m.pieces, far), g = new THREE.InstancedBufferGeometry(); for (const n of ["position", "normal", "aBone", "aHold", "aOf"]) g.setAttribute(n, from.getAttribute(n)); g.setIndex(from.getIndex());
    const who = new THREE.InstancedBufferAttribute(new Float32Array(ROOM), 1); who.setUsage(THREE.DynamicDrawUsage); g.setAttribute("aMan", who); g.instanceCount = 0;
    const mesh = new THREE.Mesh(g, this.stuff.mat); mesh.frustumCulled = false; mesh.castShadow = !!this.o.shadows; mesh.receiveShadow = true; mesh.customDepthMaterial = this.stuff.shade; this.root.add(mesh); this.meshes.set(key, x = { mesh, who }); return x;
  }
  fade(): void { /* the haze is the new view's own */ }
  dispose(): void { this.weapons.dispose(); for (const x of this.meshes.values()) x.mesh.geometry.dispose(); this.stuff.u.uMen.value?.dispose(); this.stuff.mat.dispose(); this.stuff.shade.dispose(); }
}
