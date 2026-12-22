/**
 * Spars shot away (docs/design/the-naval-view.md). The frame names the sections of our masts that are gone (`own.lost`). What was made fast
 * to them goes with them: rigging, crosstrees, the lookout's perch. And for a while the wreck of it hangs to leeward by its own rigging,
 * until her people have cut it away: the frame does not say when, so the page gives them a quarter of an hour.
 */
import * as THREE from "three";
import type { ShipShape } from "../../../../src/ship/shape.ts";
import { levelsOf, mastAt } from "../rigging.ts";

type P3 = [number, number, number];
export const CLEARED_S = 900;
const levelOf = (section: string) => (section.endsWith("-topgallant") ? 2 : section.endsWith("-top") ? 1 : 0);

/** The height (m) a mast now ends at: where its lowest lost section began; Infinity if it is whole. */
export function stumpOf(shape: ShipShape, mast: string, lost: readonly string[]): number {
  const gone = lost.filter((l) => l.startsWith(`${mast}-`)).map(levelOf), m = shape.masts.find((x) => x.id === mast);
  if (!gone.length || !m) return Infinity;
  const level = Math.min(...gone); return level === 0 ? shape.hull.deck : m.tops[level - 1]!;
}

/** Whether a place aloft still has a mast to hold it (body axes: x forward, y to starboard, z up). */
export function stands(shape: ShipShape, lost: readonly string[], p: readonly [number, number, number]): boolean {
  return !shape.masts.some((m) => p[2] > stumpOf(shape, m.id, lost) + 0.1 && Math.abs(p[0] - mastAt(shape, m, p[2])) < 2.4 && Math.abs(p[1]) < Math.max(1, levelsOf(shape, m).topHalf * 1.1));
}

/** Of lines given as pairs of ends, those with both ends still held. */
export function leftStanding(shape: ShipShape, lines: readonly P3[], lost: readonly string[]): P3[] {
  if (!lost.length) return [...lines];
  const out: P3[] = []; for (let i = 0; i + 1 < lines.length; i += 2) if (stands(shape, lost, lines[i]!) && stands(shape, lost, lines[i + 1]!)) out.push(lines[i]!, lines[i + 1]!);
  return out;
}

/** The wreck: the spars head downward over the side, their yards across them, a sail in its folds, and the ropes that hold them. Its origin is the stump's head. */
export function hangingSpars(shape: ShipShape, mast: string, lost: readonly string[], side: 1 | -1): THREE.Group {
  const m = shape.masts.find((x) => x.id === mast)!, L = levelsOf(shape, m), z0 = Math.min(stumpOf(shape, mast, lost), m.tops.at(-1)!), low = Math.min(z0, L.top ?? z0), g = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: 0x86653f, fog: false }), dark = new THREE.MeshLambertMaterial({ color: 0x2e2419, fog: false }), cloth = new THREE.MeshLambertMaterial({ color: 0xe2dac6, side: THREE.DoubleSide, fog: false });
  g.position.set(mastAt(shape, m, z0), z0, 0);
  // It lies head down and outward, its broken heel caught by the top's rim.
  const whole = m.tops.at(-1)! - low, room = z0 - 0.4, down = new THREE.Vector3(-0.10, -1, side * 0.34).normalize(), long = Math.min(whole, room / -down.y), heel = new THREE.Vector3(0.3, 0.2, side * (L.topHalf + 0.35));
  const spar = (from: THREE.Vector3, to: THREE.Vector3, r0: number, r1: number, mat: THREE.Material) => { const d = to.clone().sub(from), x = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, d.length(), 12), mat); x.position.copy(from).addScaledVector(d, 0.5); x.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); x.castShadow = x.receiveShadow = true; g.add(x); };
  const on = (k: number) => heel.clone().addScaledVector(down, long * k), r = m.radius * 0.7;
  spar(on(0), on(0.62), r, r * 0.75, wood);
  // The topgallant mast has broken from it and lies across.
  spar(on(0.52), on(0.52).add(new THREE.Vector3(long * 0.20, -long * 0.34, side * long * 0.03)), r * 0.7, r * 0.4, wood);
  const ropes: number[] = [], rope = (a: THREE.Vector3, b: THREE.Vector3, slack: number) => { let was = a; for (let i = 1; i <= 8; i++) { const k = i / 8, p = a.clone().lerp(b, k); p.y -= slack * 4 * k * (1 - k); ropes.push(was.x, was.y, was.z, p.x, p.y, p.z); was = p; } };
  for (const s of shape.sails.filter((x) => x.mast === mast && x.yard && x.yard.z > z0).slice(0, 2)) {
    const k = s.id.includes("gallant") ? 0.60 : 0.30, half = s.yard!.length / 2, way = new THREE.Vector3(0.86, s.id.includes("gallant") ? 0.36 : -0.50, side * 0.12).normalize(), c = on(k).add(new THREE.Vector3(0, 0, side * 0.35)), a = c.clone().addScaledVector(way, -half), b = c.clone().addScaledVector(way, half);
    spar(c, a, 0.11, 0.06, dark); spar(c, b, 0.11, 0.06, dark); rope(a, new THREE.Vector3(-0.4, 0, side * L.topHalf), 1.2); rope(b, new THREE.Vector3(0.5, 0, side * L.topHalf), 0.6);
    if (s.id.includes("gallant")) continue;
    // Its sail hangs from it in folds, gathered at the lower end and torn.
    const COLS = 26, ROWS = 9, pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= COLS; i++) for (let j = 0; j <= ROWS; j++) { const u = i / COLS, v = j / ROWS, at = a.clone().lerp(b, 0.06 + 0.88 * u), drop = Math.min(at.y + z0 - 0.6, 3.4 + 1.5 * Math.sin(u * 9) + 1.2 * Math.sin(u * 23)); at.y -= v * Math.max(0.3, drop); at.z += side * (0.12 + 0.34 * Math.sin(u * 31 + v * 2) * Math.sqrt(v)); at.x += 0.5 * Math.sin(u * 14 + v * 3) * v; pos.push(at.x, at.y, at.z); if (i < COLS && j < ROWS) { const q = i * (ROWS + 1) + j; idx.push(q, q + 1, q + ROWS + 1, q + 1, q + ROWS + 2, q + ROWS + 1); } }
    const c_ = new THREE.BufferGeometry(); c_.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); c_.setIndex(idx); c_.computeVertexNormals(); const mesh = new THREE.Mesh(c_, cloth); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh);
  }
  for (let i = 0; i < 5; i++) rope(on(0.04 + 0.13 * i), new THREE.Vector3(0.5 - 0.3 * i, -0.1, side * L.topHalf * 0.95), 0.4 + 0.5 * i);
  const line = new THREE.BufferGeometry(); line.setAttribute("position", new THREE.Float32BufferAttribute(ropes, 3)); const l = new THREE.LineSegments(line, new THREE.LineBasicMaterial({ color: 0x1a140f, fog: false })); l.frustumCulled = false; const held = new THREE.Group(); held.add(l); g.add(held);
  return g;
}

/** The wreck about our own ship: hung when a section is seen to go, swinging to her roll, and cleared away in its time. */
export class Wreck {
  private lost: Set<string> | null = null; private readonly hung = new Map<string, { g: THREE.Group; t: number; side: number }>();
  constructor(private readonly root: THREE.Object3D, private readonly shape: ShipShape) {}

  /** `lee`: +1 if the wind blows to starboard, -1 to larboard. `roll` in degrees, starboard down. */
  show(lost: readonly string[], t: number, time: number, roll: number, lee: 1 | -1): void {
    if (this.lost) for (const m of this.shape.masts) {
      const fresh = lost.filter((l) => l.startsWith(`${m.id}-`) && !this.lost!.has(l)); if (!fresh.length) continue;
      const old = this.hung.get(m.id); if (old) this.root.remove(old.g);
      const g = hangingSpars(this.shape, m.id, lost, lee); this.root.add(g); this.hung.set(m.id, { g, t, side: lee });
    }
    this.lost = new Set(lost);
    for (const [id, w] of this.hung) {
      if (t < w.t || t - w.t > CLEARED_S) { this.root.remove(w.g); this.hung.delete(id); continue; }
      // It hangs plumb while she rolls under it, as far as its ropes let it.
      w.g.rotation.x = 0.35 * roll * (Math.PI / 180) + 0.02 * Math.sin(time * 1.3); w.g.rotation.z = 0.025 * Math.sin(time * 0.9 + 1);
    }
  }
}
