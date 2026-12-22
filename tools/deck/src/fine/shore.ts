/** The ground near at hand, kept round her as she sails (docs/design/the-naval-view.md): made by ground.ts a few milliseconds a picture, and shown when whole. */
import * as THREE from "three";
import type { LandPlace, LandSheet } from "../../../../src/present/land.ts";
import { groundNear, type GroundMade } from "./ground.ts";

/** How far it reaches (m), how close its points are, how far she runs before it is made again, and how far the tide goes. */
const HALF = 6400, NET = 25, AGAIN = 900, TIDE = 0.6;
/** Time given to it in one picture (ms). */
const AT_ONCE = 3;

export class Shore {
  readonly mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial());
  /** Where the coarse land leaves room for it: its middle in the sheet's scene plane (x, z) and half its breadth. */
  readonly hole = new THREE.Vector4(0, 0, -1, 0);
  private sheet: LandSheet | null = null;
  private making: Generator<void, GroundMade | null> | null = null;
  private from: LandPlace | null = null;

  constructor() { this.mesh.frustumCulled = false; this.mesh.visible = false; }

  update(sheet: LandSheet | null, at: LandPlace | undefined): void {
    if (sheet !== this.sheet) { this.sheet = sheet; this.making = null; this.from = null; this.mesh.visible = false; this.hole.z = -1; }
    if (!sheet || !at) { this.mesh.visible = false; return; }
    if (!this.from || Math.hypot(at.dx - this.from.dx, at.dy - this.from.dy) > AGAIN || Math.abs(at.tide - this.from.tide) > TIDE) { this.from = { ...at }; this.making = groundNear(sheet, this.from, HALF, NET); }
    for (const t0 = performance.now(); this.making && performance.now() - t0 < AT_ONCE;) {
      const r = this.making.next();
      if (r.done) { this.making = null; this.show(r.value); }
    }
    this.mesh.position.set(at.dx, -at.tide, -at.dy);
  }

  private show(m: GroundMade | null): void {
    this.mesh.geometry.dispose(); this.mesh.visible = !!m;
    if (!m) { this.hole.z = -1; return; }
    const g = this.mesh.geometry = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(m.positions, 3)); g.setAttribute("normal", new THREE.BufferAttribute(m.normals, 3)); g.setIndex(new THREE.BufferAttribute(m.indices, 1));
    this.hole.set(m.x, -m.y, m.half - 60, 0);
  }
}
