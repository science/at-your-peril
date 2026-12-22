/**
 * The land from the quarterdeck in the scene (docs/design/the-coast.md, section 8; CS11): the mesh from the land sheet,
 * placed each frame where the frame says it lies from her, its heights worked again when she has moved far enough or
 * the tide has risen or fallen, and the rocks near the surface shown above it or breaking the sea. The pure parts are
 * in land.ts. The scene's fog and light fall on it as on everything else.
 */
import * as THREE from "three";
import type { LandPlace, LandSheet } from "../../../src/present/land.ts";
import { landHeights, landMesh, rockLooks } from "./land.ts";

/** Work the heights again when she has run this far (m) since, or the tide has changed by this (m). */
const AGAIN_RUN = 60, AGAIN_TIDE = 0.05;

export class LandView {
  private mesh: THREE.Mesh | null = null;
  private positions: Float32Array | null = null;
  private sheet: LandSheet | null = null;
  private worked: LandPlace | null = null;
  private showing: THREE.InstancedMesh | null = null;
  private breaking: THREE.InstancedMesh | null = null;
  /** How many rocks show and break now (the browser test). */
  shown = { showing: 0, breaking: 0 };

  constructor(private readonly scene: THREE.Scene) {}

  /** A new sheet (or none, on the open sea): the old mesh goes. */
  set(sheet: LandSheet | null): void {
    this.dispose();
    this.sheet = sheet;
    if (!sheet) return;
    const m = landMesh(sheet);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(m.positions, 3));
    g.setAttribute("color", new THREE.BufferAttribute(m.colours, 3));
    g.setIndex(new THREE.BufferAttribute(m.indices, 1));
    this.positions = m.positions;
    this.mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
    const n = Math.max(1, sheet.rocks.length);
    this.showing = new THREE.InstancedMesh(new THREE.ConeGeometry(3, 2.5, 7), new THREE.MeshLambertMaterial({ color: 0x3a3530 }), n);
    this.breaking = new THREE.InstancedMesh(new THREE.CircleGeometry(6, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf2f5f7, transparent: true, opacity: 0.85 }), n);
    for (const r of [this.showing, this.breaking]) { r.count = 0; r.frustumCulled = false; this.scene.add(r); }
  }

  /** The land's meshes, for the new view to dress (docs/design/the-naval-view.md). */
  get wide(): THREE.Mesh | null { return this.mesh; }
  get rocks(): THREE.Mesh | null { return this.showing; }
  get sent(): LandSheet | null { return this.sheet; }

  /** Lay the land where this frame says it lies; nothing on the open sea. */
  place(at: LandPlace | undefined): void {
    if (!this.mesh || !this.sheet || !at) { if (this.mesh) this.mesh.visible = false; return; }
    this.mesh.visible = true;
    const w = this.worked;
    if (!w || Math.hypot(at.dx - w.dx, at.dy - w.dy) > AGAIN_RUN || Math.abs(at.tide - w.tide) > AGAIN_TIDE) this.work(at);
    this.mesh.position.set(at.dx, 0, -at.dy);
    this.showing!.position.set(at.dx, 0, -at.dy);
    this.breaking!.position.set(at.dx, 0, -at.dy);
  }

  /** The heights for where she is and the tide, and the rocks seen at that tide. */
  private work(at: LandPlace): void {
    const sheet = this.sheet!, g = this.mesh!.geometry, pos = g.getAttribute("position") as THREE.BufferAttribute;
    const y = landHeights(sheet, this.positions!, at);
    for (let k = 0; k < y.length; k++) pos.setY(k, y[k]!);
    pos.needsUpdate = true;
    g.computeVertexNormals();
    const looks = rockLooks(sheet, at.tide), m = new THREE.Matrix4();
    let s = 0, b = 0;
    for (const r of looks) {
      if (r.kind === "showing") { m.makeTranslation(r.x, 1, -r.y); this.showing!.setMatrixAt(s++, m); }
      else { m.makeTranslation(r.x, 0.15, -r.y); this.breaking!.setMatrixAt(b++, m); }
    }
    this.showing!.count = s; this.breaking!.count = b;
    this.showing!.instanceMatrix.needsUpdate = true; this.breaking!.instanceMatrix.needsUpdate = true;
    this.shown = { showing: s, breaking: b };
    this.worked = { ...at };
  }

  dispose(): void {
    for (const o of [this.mesh, this.showing, this.breaking]) {
      if (!o) continue;
      this.scene.remove(o);
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
    this.mesh = null; this.showing = null; this.breaking = null; this.positions = null; this.worked = null;
    this.shown = { showing: 0, breaking: 0 };
  }
}
