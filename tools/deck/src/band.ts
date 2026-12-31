/**
 * The men of a fight on deck drawn in the plain view (docs/design/boarding-while-fighting.md, B9): figures of a few straight pieces, like the ship's own people
 * (figures.ts), but with arms and legs that move. Each piece is one instanced mesh for all of them, so that two hundred men are about twenty draw calls. Red
 * coats are our marines, blue coats with white crossbelts the French soldiers, long blue coats and cocked hats the officers of both; the seamen of both dressed as
 * they pleased, as they did, and are told apart by where they stand.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ARM, LEG, limbs, WEAPONS } from "./band-pose.ts";
import type { Fighter } from "./melee.ts";

const SKIN = [0xd9a77e, 0xc98f68, 0xe2b48f, 0xa8704a, 0xd29a74], SHIRTS = [0x5b6f8c, 0xdedad0, 0x9a3b2e, 0x4d5a48, 0xc9c2ae, 0x7a8ca6, 0x31405e, 0x6e5a44], TROUSERS = [0xd8d2c0, 0x5a6270, 0xcfc8b4, 0x3f4656, 0x8a7a5e];
const WHITE = 0xffffff, BLACK = 0x17171a, STEEL = 0xc6ccd2, WOOD = 0x3d2817, ASH = 0x8d744c, BRASS = 0xb08a3c;
/** The most men a mesh is made for. */
const ROOM = 280;

function piece(g: THREE.BufferGeometry, colour: number, x = 0, y = 0, z = 0): THREE.BufferGeometry {
  const n = g.index ? g.toNonIndexed() : g; if (n !== g) g.dispose();
  n.translate(x, y, z); n.deleteAttribute("uv");
  const c = new THREE.Color(colour), col = new Float32Array(n.getAttribute("position").count * 3); for (let i = 0; i < col.length; i += 3) col.set([c.r, c.g, c.b], i);
  n.setAttribute("color", new THREE.BufferAttribute(col, 3)); return n;
}
const joined = (...l: THREE.BufferGeometry[]) => { const g = mergeGeometries(l, false)!; for (const x of l) x.dispose(); return g; };
const tube = (r0: number, r1: number, h: number, n = 6) => new THREE.CylinderGeometry(r0, r1, h, n);
/** A bar along x from `a` to `b`. */
const bar = (a: number, b: number, r: number, colour: number, y = 0, n = 5) => { const g = tube(r, r, b - a, n); g.rotateZ(-Math.PI / 2); return piece(g, colour, (a + b) / 2, y, 0); };
/** A musket's butt: as thick as the hand at the lock, and three times as deep at the shoulder. */
const butt = () => { const g = new THREE.BoxGeometry(0.42, 0.12, 0.04), p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) if (p.getX(i) > 0) p.setY(i, p.getY(i) * 0.36 + 0.02); return g; };
const head = () => piece(new THREE.SphereGeometry(0.115, 8, 6), WHITE, 0.01, 0.745, 0);

/** Every piece there is: white where it takes the man's own colour. */
const PIECES: Record<string, () => THREE.BufferGeometry> = {
  shirt: () => piece(tube(0.19, 0.17, 0.64, 7), WHITE, 0, 0.31, 0),
  coat: () => joined(piece(tube(0.2, 0.19, 0.6, 7), WHITE, 0, 0.32, 0), piece(tube(0.19, 0.25, 0.36, 7), WHITE, -0.02, -0.12, 0)),
  // Two white belts crossed on his breast and on his back.
  belts: () => joined(...[-1, 1].flatMap((side) => [-1, 1].map((k) => { const g = new THREE.BoxGeometry(0.012, 0.055, 0.5); g.rotateX(0.95 * k); return piece(g, 0xe9e4d6, side * 0.196, 0.36, 0); }))),
  bare: () => joined(head(), piece(new THREE.SphereGeometry(0.121, 8, 4, 0, Math.PI * 2, 0, 1.5), 0x4a3524, -0.015, 0.755, 0)),
  round: () => joined(head(), piece(tube(0.115, 0.12, 0.1, 8), BLACK, 0, 0.845, 0), piece(tube(0.17, 0.17, 0.018, 10), BLACK, 0, 0.8, 0)),
  kerchief: () => joined(head(), piece(new THREE.SphereGeometry(0.123, 8, 4, 0, Math.PI * 2, 0, 1.45), 0x8a3a30, 0, 0.755, 0)),
  cap: () => joined(head(), piece(new THREE.SphereGeometry(0.125, 8, 5, 0, Math.PI * 2, 0, 1.4), 0x4b5768, 0, 0.765, 0)),
  marine: () => joined(head(), piece(tube(0.12, 0.13, 0.17, 8), BLACK, 0, 0.88, 0), piece(tube(0.165, 0.165, 0.018, 10), BLACK, 0, 0.8, 0)),
  cocked: () => { const g = tube(0.21, 0.21, 0.08, 12); g.rotateX(Math.PI / 2); g.scale(1, 0.6, 1); g.rotateY(Math.PI / 2); return joined(head(), piece(g, BLACK, 0, 0.85, 0)); },
  leg: () => joined(piece(tube(0.078, 0.062, LEG - 0.1), WHITE, 0, -(LEG - 0.1) / 2, 0), piece(new THREE.BoxGeometry(0.24, 0.09, 0.09), 0x231c17, 0.045, -LEG + 0.045, 0)),
  arm: () => joined(piece(tube(0.058, 0.048, ARM - 0.1), WHITE, 0, -(ARM - 0.1) / 2, 0), piece(new THREE.SphereGeometry(0.052, 5, 4), 0xc99670, 0, -ARM + 0.05, 0)),
  cutlass: () => { const g = new THREE.BoxGeometry(WEAPONS.cutlass.to - 0.05, 0.045, 0.012); return joined(piece(g, STEEL, WEAPONS.cutlass.to / 2 + 0.03, 0.01, 0), bar(WEAPONS.cutlass.from, 0.05, 0.022, BLACK), piece(new THREE.BoxGeometry(0.03, 0.12, 0.09), BRASS, 0.06, 0, 0)); },
  pike: () => joined(bar(WEAPONS.pike.from, WEAPONS.pike.to - 0.22, 0.02, ASH), (() => { const g = new THREE.ConeGeometry(0.032, 0.24, 5); g.rotateZ(-Math.PI / 2); return piece(g, STEEL, WEAPONS.pike.to - 0.12, 0, 0); })()),
  musket: () => joined(bar(-0.05, 0.98, 0.022, WOOD), piece(butt(), WOOD, -0.19, -0.03, 0), bar(0.0, 1.06, 0.013, 0x8b9096, 0.03), bar(1.02, WEAPONS.musket.to, 0.01, STEEL, 0.03, 4)),
  pistol: () => joined(bar(0, WEAPONS.pistol.to, 0.017, 0x7d8288, 0.03), piece(new THREE.BoxGeometry(0.1, 0.13, 0.035), WOOD, 0, -0.03, 0)),
  handspike: () => bar(WEAPONS.handspike.from, WEAPONS.handspike.to, 0.032, ASH),
  axe: () => joined(bar(WEAPONS.axe.from, WEAPONS.axe.to, 0.019, ASH), piece(new THREE.BoxGeometry(0.1, 0.2, 0.025), STEEL, WEAPONS.axe.to - 0.06, -0.04, 0)),
};
const pick = <T>(l: readonly T[], seed: number, k: number): T => l[Math.floor(((seed * k) % 1) * l.length)]!;

/** What of him is which piece and which colour. */
export function dressed(f: Fighter): { trunk: "shirt" | "coat"; belts: boolean; head: string; coat: number; sleeve: number; legs: number; skin: number } {
  const skin = pick(SKIN, f.seed, 17), shirt = pick(SHIRTS, f.seed, 101);
  if (f.look === "marines") return { trunk: "coat", belts: true, head: f.officer ? "cocked" : "marine", coat: 0xa82420, sleeve: 0xa82420, legs: 0xe6e1d3, skin };
  if (f.look === "soldiers") return { trunk: "coat", belts: true, head: "cocked", coat: 0x2a3f78, sleeve: 0x2a3f78, legs: 0xe6e1d3, skin };
  if (f.officer) return { trunk: "coat", belts: false, head: "cocked", coat: 0x1c2541, sleeve: 0x1c2541, legs: 0xe6e1d3, skin };
  return { trunk: "shirt", belts: false, head: pick(["bare", "round", "kerchief", "cap", "round", "bare"], f.seed, 37), coat: shirt, sleeve: f.seed * 53 % 1 < 0.35 ? skin : shirt, legs: pick(TROUSERS, f.seed, 71), skin };
}

/** What they hold, one mesh to each kind: for both views. */
export class Weapons {
  readonly root = new THREE.Group(); readonly mat = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }); private readonly meshes = new Map<string, THREE.InstancedMesh>();
  constructor(private readonly o: { shadows?: boolean } = {}) {}
  begin(): void { for (const x of this.meshes.values()) x.count = 0; }
  put(name: string, m: THREE.Matrix4): void {
    let x = this.meshes.get(name); if (!x) { x = new THREE.InstancedMesh(PIECES[name]!(), this.mat, ROOM); x.geometry.computeVertexNormals(); x.count = 0; x.frustumCulled = false; x.castShadow = !!this.o.shadows; x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.meshes.set(name, x); this.root.add(x); }
    if (x.count < ROOM) x.setMatrixAt(x.count++, m);
  }
  end(): void { for (const x of this.meshes.values()) { x.visible = x.count > 0; x.instanceMatrix.needsUpdate = true; } }
  dispose(): void { for (const x of this.meshes.values()) { x.geometry.dispose(); x.dispose(); } this.mat.dispose(); }
}

export class Band {
  readonly root = new THREE.Group();
  private readonly mat = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }); private readonly meshes = new Map<string, THREE.InstancedMesh>(); private readonly c = new THREE.Color();
  private readonly weapons: Weapons;
  constructor(private readonly o: { shadows?: boolean } = {}) { this.weapons = new Weapons(o); this.root.add(this.weapons.root); }

  private put(name: string, m: THREE.Matrix4, colour: number): void {
    let x = this.meshes.get(name);
    if (!x) { x = new THREE.InstancedMesh(PIECES[name]!(), this.mat, name === "leg" || name === "arm" ? ROOM * 2 : ROOM); x.geometry.computeVertexNormals(); x.count = 0; x.frustumCulled = false; x.castShadow = !!this.o.shadows; x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.meshes.set(name, x); this.root.add(x); }
    if (x.count >= x.instanceMatrix.count) return;
    x.setMatrixAt(x.count, m); x.setColorAt(x.count, this.c.setHex(colour)); x.count++;
  }

  update(men: readonly Fighter[], clock: number, _eye?: { x: number; y: number }): void {
    for (const x of this.meshes.values()) x.count = 0; this.weapons.begin();
    for (const f of men) {
      const l = limbs(f, clock), d = dressed(f);
      this.put(d.trunk, l.trunk, d.coat); if (d.belts) this.put("belts", l.trunk, WHITE); this.put(d.head, l.trunk, d.skin);
      for (const m of l.legs) this.put("leg", m, d.legs); for (const m of l.arms) this.put("arm", m, d.sleeve);
      if (l.weapon) this.weapons.put(f.arms, l.weapon);
    }
    for (const x of this.meshes.values()) { x.visible = x.count > 0; x.instanceMatrix.needsUpdate = true; if (x.instanceColor) x.instanceColor.needsUpdate = true; }
    this.weapons.end();
  }
  fade(air: number, toward: THREE.Color): void { for (const m of [this.mat, this.weapons.mat]) m.color.set(WHITE).lerp(toward, 1 - Math.max(0, Math.min(1, air))); }
  dispose(): void { this.weapons.dispose(); for (const x of this.meshes.values()) { x.geometry.dispose(); x.dispose(); } this.mat.dispose(); }
}
