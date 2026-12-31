/**
 * The ropes between two ships drawn (docs/design/boarding-while-fighting.md, B9): each strand that tackle.ts gives is a row of short round pieces, one instanced mesh for all
 * of them, so that every rope of a fight is one draw call. For both views. Its root goes in our own ship's.
 */
import * as THREE from "three";
import type { Strand } from "./tackle.ts";

const ROOM = 1600, HEMP = 0xb99a66, IRON = 0x2b2c30;

export class TackleMesh {
  readonly root: THREE.InstancedMesh<THREE.CylinderGeometry, THREE.MeshLambertMaterial>;
  private readonly c = new THREE.Color(); private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly at = new THREE.Vector3(); private readonly way = new THREE.Vector3(); private readonly size = new THREE.Vector3();
  constructor() {
    this.root = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6), new THREE.MeshLambertMaterial({ color: 0xffffff, fog: false }), ROOM);
    this.root.count = 0; this.root.frustumCulled = false; this.root.castShadow = true; this.root.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }
  /** How many pieces are drawn: for the page's handle. */
  get drawn(): number { return this.root.count; }

  draw(strands: readonly Strand[]): void {
    let n = 0; const up = new THREE.Vector3(0, 1, 0);
    for (const s of strands) for (let i = 1; i < s.points.length && n < ROOM; i++) {
      const [ax, ay, az] = s.points[i - 1]!, [bx, by, bz] = s.points[i]!, long = Math.hypot(bx - ax, by - ay, bz - az); if (long < 1e-4) continue;
      // The ship's axes are x forward, y to starboard, z up; three's are x, z up as y, and y as z.
      this.way.set((bx - ax) / long, (bz - az) / long, (by - ay) / long); this.at.set((ax + bx) / 2, (az + bz) / 2, (ay + by) / 2);
      this.root.setMatrixAt(n, this.m.compose(this.at, this.q.setFromUnitVectors(up, this.way), this.size.set(s.r, long + s.r, s.r))); this.root.setColorAt(n, this.c.setHex(s.iron ? IRON : HEMP)); n++;
    }
    this.root.count = n; this.root.visible = n > 0; this.root.instanceMatrix.needsUpdate = true; if (this.root.instanceColor) this.root.instanceColor.needsUpdate = true;
  }
  dispose(): void { this.root.removeFromParent(); this.root.geometry.dispose(); this.root.material.dispose(); this.root.dispose(); }
}
