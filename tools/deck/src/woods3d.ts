/** The trees of a wild shore in the scene (docs/design/the-pilots-channel.md, "The land"; T255), for both views of the deck; the pure parts are in woods.ts. */
import * as THREE from "three";
import { TREE_KINDS, type TreeKind } from "../../../src/coast/pilots-woods.ts";
import type { LandPlace, LandSheet } from "../../../src/present/land.ts";
import { colourOf, LEANS, lumps, SPREAD, stood, treesOf, type Plain, type TreeAt } from "./woods.ts";

/** Stood again when she has run this far (m): which are near changes, and the earth's curve under them. */
const AGAIN = 250;
/** The foot goes this far into the ground (m), which the page draws a little out from one point to the next. */
const SUNK = 0.8;

/** The three ways of drawing one (woods.ts). */
const WAYS: readonly Plain[] = [0, 1, 2];

/** A tree one metre high and one broad, of rough lumps shaded as if round, dark underneath, on a trunk if near or a thorn. */
export function treeShape(kind: TreeKind, plain: Plain): THREE.BufferGeometry {
  const near = plain === 0;
  const pos: number[] = [], nor: number[] = [], col: number[] = [];
  const add = (g: THREE.BufferGeometry, shade: (y: number) => [number, number, number]) => {
    const p = g.getAttribute("position"), n = g.getAttribute("normal"), ix = g.index;
    for (let k = 0; k < (ix ? ix.count : p.count); k++) {
      const i = ix ? ix.getX(k) : k, y = p.getY(i);
      pos.push(p.getX(i) + LEANS[kind] * y, y, p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(...shade(y));
    }
    g.dispose();
  };
  for (const [k, l] of lumps(kind, near).entries()) {
    const g = new THREE.IcosahedronGeometry(1, plain < 2 && kind !== "gorse" ? 1 : 0), p = g.getAttribute("position"), n = g.getAttribute("normal"), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const rough = (near ? 1 : 1.02) + 0.22 * Math.sin(v.x * 5.1 + k * 2.3) * Math.sin(v.y * 4.3 + k) + 0.14 * Math.sin(v.z * 9.7 + v.x * 6.1 + k);
      n.setXYZ(i, v.x, v.y + 0.25, v.z);
      p.setXYZ(i, l.at[0] + v.x * l.r[0] * rough, l.at[1] + v.y * l.r[1] * rough, l.at[2] + v.z * l.r[2] * rough);
    }
    add(g, (y) => { const s = 0.62 + 0.55 * Math.min(1, Math.max(0, (y - 0.3) / 0.6)); return [s, s, s]; });
  }
  // A thorn's leaf is all at its head: without a trunk it hangs in the air, however far off. There it is drawn stouter, to be seen at all.
  const stout = near ? 1 : 2;
  if (kind !== "gorse" && (near || kind === "thorn")) add(new THREE.CylinderGeometry(0.022 * stout, 0.05 * stout, 0.75, near ? 5 : 3, 1, true).translate(0, 0.3, 0), () => [0.55, 0.52, 0.55]);
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return out;
}

export class WoodsView {
  readonly root = new THREE.Group();
  private trees: TreeAt[] = [];
  private meshes = new Map<string, THREE.InstancedMesh>();
  private sheet: LandSheet | null = null;
  private from: LandPlace | null = null;

  /** `ground` gives the height of the ground as this view draws it. */
  constructor(private readonly ground: (sheet: LandSheet) => (x: number, y: number) => number) { this.root.visible = false; }

  /** How many are drawn now (the browser test). */
  get shown(): number { return this.root.visible ? [...this.meshes.values()].reduce((n, m) => n + m.count, 0) : 0; }

  place(sheet: LandSheet | null, at: LandPlace | undefined): void {
    if (sheet !== this.sheet) this.set(sheet);
    this.root.visible = !!at && this.trees.length > 0;
    if (!at || !this.trees.length) return;
    if (!this.from || Math.hypot(at.dx - this.from.dx, at.dy - this.from.dy) > AGAIN) this.stand(at);
    this.root.position.set(at.dx, -at.tide, -at.dy);
  }

  private set(sheet: LandSheet | null): void {
    for (const m of this.meshes.values()) { this.root.remove(m); m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.dispose(); }
    this.meshes.clear(); this.sheet = sheet; this.from = null; this.trees = sheet ? treesOf(sheet) : [];
    for (const kind of TREE_KINDS) for (const plain of WAYS) {
      const n = this.trees.filter((t) => t.kind === kind).length;
      if (!n) continue;
      const m = new THREE.InstancedMesh(treeShape(kind, plain), new THREE.MeshLambertMaterial({ vertexColors: true }), n);
      m.count = 0; m.frustumCulled = false; m.setColorAt(0, new THREE.Color(1, 1, 1));
      this.meshes.set(`${kind}${plain}`, m); this.root.add(m);
    }
  }

  private stand(at: LandPlace): void {
    this.from = { ...at };
    const { up, plain } = stood(this.trees, this.ground(this.sheet!), at), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), p = new THREE.Vector3(), s = new THREE.Vector3(), axis = new THREE.Vector3(0, 1, 0);
    for (const x of this.meshes.values()) x.count = 0;
    this.trees.forEach((t, k) => {
      const mesh = this.meshes.get(`${t.kind}${plain[k]}`)!, i = mesh.count++, wide = t.tall * SPREAD[t.kind] * (0.85 + 0.3 * ((t.own * 37) % 1));
      // One that leans keeps to the wind's quarter; another is turned any way.
      q.setFromAxisAngle(axis, LEANS[t.kind] > 0.2 ? (t.own - 0.5) * 0.9 : t.own * 6.283);
      mesh.setMatrixAt(i, m.compose(p.set(t.x, up[k]! - SUNK, -t.y), q, s.set(wide, t.tall + SUNK, wide)));
      mesh.setColorAt(i, c.setRGB(...colourOf(t), THREE.SRGBColorSpace));
    });
    for (const x of this.meshes.values()) { x.instanceMatrix.needsUpdate = true; if (x.instanceColor) x.instanceColor.needsUpdate = true; }
  }
}
