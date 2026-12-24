/**
 * The rope that a gun's crew haul on (docs/design/the-naval-view.md, "The people"): from the inner block of a side tackle, taut to the fist nearer the gun,
 * through the other, and its end down to the deck behind the man. `fallLine` is pure (test/deck/fine-fall.test.ts); `Falls` draws one for each man at work.
 */
import * as THREE from "three";

const AHEAD = 5, BETWEEN = 3, BEHIND = 9, ROUND = 5, THICK = 0.011;
/** The rope's points, from its block to its end, in any axes whose y is up; `deck` is the height of the planks. */
export function fallLine(block: THREE.Vector3, ahead: THREE.Vector3, behind: THREE.Vector3, deck: number): THREE.Vector3[] {
  const out: THREE.Vector3[] = [], run = (a: THREE.Vector3, b: THREE.Vector3, n: number) => { for (let i = 0; i < n; i++) out.push(a.clone().lerp(b, i / n)); };
  run(block, ahead, AHEAD); run(ahead, behind, BETWEEN);
  // Out of his after hand it falls by its own weight, and lies away from the gun.
  const away = behind.clone().sub(block).setY(0).normalize(), low = deck + THICK, drop = behind.y - low;
  for (let i = 0; i <= BEHIND; i++) { const k = i / BEHIND, d = Math.min(1, k / 0.62); out.push(behind.clone().addScaledVector(away, 0.10 * Math.sin(d * Math.PI * 0.5) + 0.34 * Math.max(0, k - 0.5) / 0.5).setY(low + drop * (1 - d * d * (3 - 2 * d)))); }
  return out;
}
const POINTS = AHEAD + BETWEEN + BEHIND + 1;

/** The ropes in hand now, all in one mesh, laid anew each picture. */
export class Falls {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
  private n = 0; private room = 0;
  constructor(material: THREE.Material) { this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), material); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.visible = false; }
  begin(): void { this.n = 0; }
  private grow(): void {
    const room = Math.max(8, this.room * 2), g = new THREE.BufferGeometry(), idx: number[] = [], was = this.mesh.geometry;
    for (let r = 0; r < room; r++) for (let i = 0; i < POINTS - 1; i++) for (let k = 0; k < ROUND; k++) { const a = (r * POINTS + i) * ROUND + k, b = (r * POINTS + i) * ROUND + ((k + 1) % ROUND); idx.push(a, a + ROUND, b, b, a + ROUND, b + ROUND); }
    for (const name of ["position", "normal"]) { const x = new Float32Array(room * POINTS * ROUND * 3); if (this.room) x.set(was.getAttribute(name).array as Float32Array); g.setAttribute(name, new THREE.BufferAttribute(x, 3).setUsage(THREE.DynamicDrawUsage)); }
    g.setIndex(idx); was.dispose(); this.mesh.geometry = g; this.room = room;
  }
  add(line: readonly THREE.Vector3[]): void {
    if (this.n === this.room) this.grow();
    const at = this.mesh.geometry.getAttribute("position") as THREE.BufferAttribute, nor = this.mesh.geometry.getAttribute("normal") as THREE.BufferAttribute, d = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), o = this.n++ * POINTS * ROUND;
    line.forEach((p, i) => {
      d.copy(line[Math.min(i + 1, POINTS - 1)]!).sub(line[Math.max(i - 1, 0)]!).normalize(); a.set(d.z, 0, -d.x); if (a.lengthSq() < 1e-4) a.set(1, 0, 0); a.normalize(); b.crossVectors(d, a);
      for (let k = 0; k < ROUND; k++) { const w = (k / ROUND) * Math.PI * 2, x = Math.cos(w), y = Math.sin(w), j = o + i * ROUND + k, nx = a.x * x + b.x * y, ny = a.y * x + b.y * y, nz = a.z * x + b.z * y; nor.setXYZ(j, nx, ny, nz); at.setXYZ(j, p.x + nx * THICK, p.y + ny * THICK, p.z + nz * THICK); }
    });
  }
  end(): void {
    this.mesh.visible = this.n > 0; const g = this.mesh.geometry; g.setDrawRange(0, this.n * (POINTS - 1) * ROUND * 6);
    if (this.n) for (const name of ["position", "normal"]) (g.getAttribute(name) as THREE.BufferAttribute).needsUpdate = true;
  }
  dispose(): void { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
