/**
 * A ship's fittings in the deck view (docs/design/the-deck-drawn.md, model 4): the guns on their
 * carriages, the wheel, the binnacle, the capstan, the gratings, the boats on the booms, the
 * lantern. Each is made of a few plain shapes; a `Kit` gathers them by material and merges them, so
 * a whole ship's fittings are a handful of draw calls.
 *
 * Body axes in (x forward, y to starboard, z up); the meshes in the ship's local axes (x forward,
 * y up, z to starboard).
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BROAD_BY, DEEP_BY, type GunShape } from "../../../src/ship/shape.ts";

export type Stuff = "darkWood" | "wood" | "paleWood" | "iron" | "ochre" | "canvas" | "brass" | "paint" | "rope" | "grating" | "glass" | "tar" | "ochreYellow" | "lamp";

export const STUFF: Record<Stuff, number> = {
  darkWood: 0x3b2a1b, wood: 0x7d5c38, paleWood: 0xa88d66, iron: 0x37373b, ochre: 0x8c3b26,
  canvas: 0xcfc5ad, brass: 0xb8913f, paint: 0xe3ddcf, rope: 0x6e5c40, grating: 0xffffff, glass: 0xffe2a0, tar: 0x1b1a18, ochreYellow: 0xc39a45, lamp: 0xffe2a1,
};

/** Shapes gathered by what they are made of, to be merged into one mesh each. */
export class Kit {
  readonly parts = new Map<Stuff, THREE.BufferGeometry[]>();
  /** Add a geometry, placed by body coordinates and turned about the ship's up (yaw, rad) and her fore-and-aft axis (roll, rad). */
  add(stuff: Stuff, geo: THREE.BufferGeometry, bx = 0, by = 0, bz = 0, yaw = 0, roll = 0, pitch = 0): void {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    if (!g.getAttribute("uv")) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute("position").count * 2), 2));
    if (!g.getAttribute("normal")) g.computeVertexNormals();
    for (const name of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(name)) g.deleteAttribute(name);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(bx, bz, by), new THREE.Quaternion().setFromEuler(new THREE.Euler(roll, yaw, pitch, "YXZ")), new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(m);
    let list = this.parts.get(stuff);
    if (!list) { list = []; this.parts.set(stuff, list); }
    list.push(g);
  }
  /** One merged geometry for each material. */
  merged(): [Stuff, THREE.BufferGeometry][] {
    const out: [Stuff, THREE.BufferGeometry][] = [];
    for (const [stuff, list] of this.parts) {
      const g = mergeGeometries(list, false);
      for (const p of list) p.dispose();
      if (g) out.push([stuff, g]);
    }
    this.parts.clear();
    return out;
  }
}

/** A box `l` long (x), `w` wide (body y), `h` high (z), its foot at the point given. */
export function box(kit: Kit, stuff: Stuff, l: number, w: number, h: number, bx: number, by: number, bz: number, yaw = 0): void {
  const g = new THREE.BoxGeometry(l, h, w);
  g.translate(0, h / 2, 0);
  kit.add(stuff, g, bx, by, bz, yaw);
}

/** A round post from `z0` to `z1` at (bx, by). */
export function post(kit: Kit, stuff: Stuff, r: number, bx: number, by: number, z0: number, z1: number, segments = 8): void {
  const g = new THREE.CylinderGeometry(r, r, z1 - z0, segments);
  g.translate(0, (z1 - z0) / 2, 0);
  kit.add(stuff, g, bx, by, z0);
}

/** A rod from one body point to another. */
export function rod(kit: Kit, stuff: Stuff, r: number, a: [number, number, number], b: [number, number, number], segments = 6): void {
  const A = new THREE.Vector3(a[0], a[2], a[1]), B = new THREE.Vector3(b[0], b[2], b[1]);
  const len = A.distanceTo(B);
  if (len < 1e-6) return;
  const g = new THREE.CylinderGeometry(r, r, len, segments);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  g.applyQuaternion(q);
  const mid = A.add(B).multiplyScalar(0.5);
  g.translate(mid.x, mid.y, mid.z);
  kit.add(stuff, g);
}

/**
 * A gun on its carriage: a long gun on a truck carriage, a carronade on its slide. `out` runs it out
 * through its port: its muzzle beyond the side.
 */
export function gun(kit: Kit, g: GunShape, out: boolean): void {
  const side = g.y >= 0 ? 1 : -1;
  const shift = out ? side * Math.min(0.55, 0.3 * g.length) : 0;
  const y = g.y + shift;
  const breech = g.bore * 1.45, muzzle = g.bore * 1.0;
  // The barrel along the ship's athwartships axis, its muzzle outboard.
  const barrel = new THREE.CylinderGeometry(muzzle, breech, g.length, 10);
  barrel.rotateX(side * Math.PI / 2);
  kit.add("iron", barrel, g.x, y, g.z);
  const cascabel = new THREE.SphereGeometry(breech * 0.75, 8, 6);
  kit.add("iron", cascabel, g.x, y - side * g.length / 2, g.z);
  // The swell of the muzzle: a ring round the bore's axis (athwartships, local z).
  const lip = new THREE.TorusGeometry(muzzle * 1.08, muzzle * 0.18, 6, 12);
  kit.add("iron", lip, g.x, y + side * g.length / 2, g.z);
  const height = g.z - g.deck;
  if (g.carronade) {
    // The slide on the deck, the bed on it.
    box(kit, "darkWood", 0.45, g.length * 1.3, Math.max(0.1, height - 0.3), g.x, g.y + side * 0.1, g.deck);
    box(kit, "wood", 0.35, g.length * 0.8, 0.2, g.x, y, g.z - 0.35);
  } else {
    // The cheeks and the trucks.
    const cheekLen = 0.55 * g.length, cy = y - side * 0.1 * g.length;
    for (const k of [-1, 1]) box(kit, "darkWood", 0.09, cheekLen, Math.max(0.2, height - 0.05), g.x + k * 0.28, cy, g.deck + 0.12);
    box(kit, "darkWood", 0.6, 0.25, 0.12, g.x, cy - side * cheekLen * 0.35, g.deck + 0.2);
    for (const k of [-1, 1]) for (const e of [-0.38, 0.38]) {
      const truck = new THREE.CylinderGeometry(0.17, 0.17, 0.1, 10);
      truck.rotateZ(Math.PI / 2);
      kit.add("darkWood", truck, g.x + k * 0.34, cy + e * cheekLen, g.deck + 0.17);
    }
  }
}

/** The double wheel: two wheels on one barrel between its standards; returns the wheels, to turn with the helm. */
export function wheel(radius: number): { fixed: Kit; wheels: THREE.Group } {
  const fixed = new Kit();
  const gap = 0.9;
  // The barrel's standards and the barrel.
  for (const k of [-1, 1]) box(fixed, "darkWood", 0.12, 0.2, radius + 0.35, k * (gap / 2 + 0.14), 0, 0);
  const wheels = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: STUFF.wood });
  const brass = new THREE.MeshLambertMaterial({ color: STUFF.brass });
  for (const k of [-1, 1]) {
    const w = new THREE.Group();
    const rim = new THREE.TorusGeometry(radius * 0.8, 0.045, 6, 28);
    w.add(new THREE.Mesh(rim, wood));
    const hub = new THREE.CylinderGeometry(0.11, 0.11, 0.14, 10);
    hub.rotateX(Math.PI / 2);
    w.add(new THREE.Mesh(hub, brass));
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const spoke = new THREE.CylinderGeometry(0.025, 0.035, radius, 6);
      spoke.translate(0, radius / 2, 0);
      spoke.rotateZ(a);
      w.add(new THREE.Mesh(spoke, wood));
    }
    // Each wheel's plane is across the ship (local x-y), turning about the ship's athwartships axis (local z).
    w.position.set(0, 0, k * gap / 2);
    wheels.add(w);
  }
  const barrel = new THREE.CylinderGeometry(0.16, 0.16, gap, 10);
  barrel.rotateX(Math.PI / 2);
  wheels.add(new THREE.Mesh(barrel, wood));
  wheels.position.y = radius + 0.15;
  wheels.rotation.y = Math.PI / 2; // the wheels stand athwartships, the helmsman facing forward
  return { fixed, wheels };
}

/** The binnacle: a cabinet with its hood, the compass lit within. */
export function binnacle(kit: Kit, bx: number, by: number, bz: number, hoodOf: Stuff = "brass"): void {
  box(kit, "paleWood", 0.55, 0.9, 1.0, bx, by, bz);
  const hood = new THREE.CylinderGeometry(0.28, 0.28, 0.9, 10, 1, false, 0, Math.PI);
  hood.rotateX(Math.PI / 2);
  hood.rotateY(Math.PI / 2);
  kit.add(hoodOf, hood, bx, by, bz + 1.0);
  box(kit, "glass", 0.4, 0.3, 0.12, bx + 0.05, by, bz + 0.95);
}

/** The capstan: its barrel, the drumhead with its sockets, the whelps. */
export function capstan(kit: Kit, bx: number, by: number, bz: number, scale = 1): void {
  const s = scale;
  const barrel = new THREE.CylinderGeometry(0.42 * s, 0.55 * s, 0.85 * s, 12);
  barrel.translate(0, 0.42 * s, 0);
  kit.add("darkWood", barrel, bx, by, bz);
  const head = new THREE.CylinderGeometry(0.75 * s, 0.75 * s, 0.25 * s, 16);
  head.translate(0, 0.98 * s, 0);
  kit.add("wood", head, bx, by, bz);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    box(kit, "darkWood", 0.12 * s, 0.12 * s, 0.75 * s, bx + Math.cos(a) * 0.52 * s, by + Math.sin(a) * 0.52 * s, bz + 0.05);
  }
}

/** A hatch: its coaming and a grating over it. */
export function hatch(kit: Kit, bx: number, by: number, bz: number, l: number, w: number): void {
  for (const k of [-1, 1]) {
    box(kit, "darkWood", l, 0.12, 0.35, bx, by + k * (w / 2 - 0.06), bz);
    box(kit, "darkWood", 0.12, w, 0.35, bx + k * (l / 2 - 0.06), by, bz);
  }
  const top = new THREE.PlaneGeometry(l - 0.2, w - 0.2);
  top.rotateX(-Math.PI / 2);
  // Its texture repeats every metre and a half of grating.
  const uv = top.getAttribute("uv") as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (l / 1.5), uv.getY(i) * (w / 1.5));
  kit.add("grating", top, bx, by, bz + 0.33);
}

/** A boat's breadth and depth (m) by her length: three tenths and an eighth of it for a cutter or a launch, and more for a smaller boat (shape.ts, `smallerBoat`). */
export function boatSize(length: number): { beam: number; depth: number } {
  return { beam: Math.max(0.29 * length, 2 * (length / 6.9) ** BROAD_BY), depth: Math.max(0.12 * length, 0.83 * (length / 6.9) ** DEEP_BY) };
}

/**
 * A ship's boat's hull, `length` m: pointed at the stem, a small transom aft, its sheer rising to the
 * ends; open, with thwarts. Built as a mesh of sections, its local x forward.
 */
export function boatHull(kit: Kit, length: number, bx: number, by: number, bz: number, yaw = 0, outside: Stuff = "paint", inside: Stuff = "paleWood"): void {
  const { beam, depth } = boatSize(length);
  const N = 16, M = 8;
  const at = (i: number, j: number): [number, number, number] => {
    const s = i / N; // 0 stern, 1 stem
    const x = (s - 0.5) * length;
    const half = (beam / 2) * Math.pow(Math.sin(Math.PI * Math.min(0.98, 0.12 + 0.88 * s)), 0.7) * (s < 0.1 ? 0.75 + 2.5 * s : 1);
    const t = j / M; // 0 keel, 1 gunwale (round the bilge)
    const a = (t * Math.PI) / 2;
    const y = half * Math.sin(a);
    const sheer = 0.15 * depth * Math.pow(2 * s - 1, 2);
    const z = -depth * Math.cos(a) * (0.7 + 0.3 * Math.sin(Math.PI * s)) + depth + sheer;
    return [x, y, z];
  };
  // Each side a grid of points, indexed so its normals are smooth; the inside the same, turned the other way.
  const side = (sgn: 1 | -1, flip: boolean): THREE.BufferGeometry => {
    const pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const [x, y, z] = at(i, j); pos.push(x, z, sgn * y); }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
      const a = i * (M + 1) + j, b = a + M + 1, c = b + 1, d = a + 1;
      const out = (sgn > 0) === flip;
      if (out) idx.push(a, d, b, b, d, c); else idx.push(a, b, d, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  for (const sgn of [1, -1] as const) {
    kit.add(outside, side(sgn, false), bx, by, bz, yaw);
    kit.add(inside, side(sgn, true), bx, by, bz, yaw);
  }
  // The transom.
  const [tx, ty, tz] = at(0, M), keelZ = at(0, 0)[2];
  const transom = new THREE.PlaneGeometry(2 * ty, tz - keelZ);
  transom.rotateY(-Math.PI / 2);
  const c0 = Math.cos(yaw), s0 = Math.sin(yaw);
  kit.add(outside, transom, bx + tx * c0, by - tx * s0, bz + (tz + keelZ) / 2, yaw);
  // Thwarts.
  const c = c0, sn = s0;
  for (let k = 1; k <= 4; k++) {
    const sk = 0.1 + 0.8 * (k / 5), x = (sk - 0.5) * length;
    const width = 2 * Math.abs(at(Math.round(sk * N), M)[1]) * 0.92;
    const g = new THREE.BoxGeometry(0.2, 0.05, width);
    kit.add("paleWood", g, bx + x * c, by - x * sn, bz + depth * 0.72, yaw);
  }
}

/** The stern lantern on the taffrail. */
export function lantern(kit: Kit, bx: number, by: number, bz: number, size = 1): void {
  post(kit, "iron", 0.04, bx + 0.25 * size, by, bz, bz + 0.6 * size);
  const body = new THREE.CylinderGeometry(0.26 * size, 0.2 * size, 0.7 * size, 8);
  body.translate(0, 0.95 * size, 0);
  kit.add("glass", body, bx, by, bz);
  const cap = new THREE.ConeGeometry(0.3 * size, 0.35 * size, 8);
  cap.translate(0, 1.45 * size, 0);
  kit.add("brass", cap, bx, by, bz);
}
