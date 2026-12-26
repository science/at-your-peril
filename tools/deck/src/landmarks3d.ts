/**
 * The pilot's marks on the land (docs/design/the-pilots-channel.md, PC5) in plain shapes, each to be told from the others through
 * the glass at two miles: a ruined spire, a lone tree bent by the wind, a white rock, a windmill. Stood on the land by their feet
 * and as high as the game gives them.
 */
import * as THREE from "three";
import type { LandmarkSeen } from "../../../src/present/landmarks.ts";
import { offsetToScene } from "./geometry.ts";

export interface LandmarkModel { root: THREE.Group; height: number; fade(air: number, toward: THREE.Color): void; dispose(): void }

const lambert = (color: number) => new THREE.MeshLambertMaterial({ color, fog: false });

/** A mark by its kind, `h` metres from its foot to its top. */
export function buildLandmark(kind: LandmarkSeen["kind"], h: number): LandmarkModel {
  const root = new THREE.Group(), mats: { m: THREE.MeshLambertMaterial; base: THREE.Color }[] = [];
  const mesh = (g: THREE.BufferGeometry, m: THREE.MeshLambertMaterial, x = 0, y = 0, z = 0) => {
    if (!mats.some((e) => e.m === m)) mats.push({ m, base: m.color.clone() });
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    root.add(o);
    return o;
  };
  switch (kind) {
    case "spire": {
      // The tower stands with its spire; of the nave there are two broken walls.
      const stone = lambert(0x5d5852), w = h * 0.16;
      mesh(new THREE.BoxGeometry(w, h * 0.55, w), stone, 0, h * 0.275);
      mesh(new THREE.ConeGeometry(w * 0.62, h * 0.45, 4).rotateY(Math.PI / 4), stone, 0, h * 0.775);
      mesh(new THREE.BoxGeometry(w * 2.4, h * 0.22, w * 0.2), stone, w * 1.6, h * 0.11, w * 0.4);
      mesh(new THREE.BoxGeometry(w * 1.1, h * 0.3, w * 0.2), stone, w * 2.4, h * 0.15, -w * 0.4);
      break;
    }
    case "tree": {
      // Bent to the eastward by the wind that blows there.
      const bark = lambert(0x2e261d), leaf = lambert(0x28311f);
      mesh(new THREE.CylinderGeometry(h * 0.025, h * 0.045, h * 0.6, 7), bark, 0, h * 0.3);
      mesh(new THREE.SphereGeometry(h * 0.25, 10, 8).scale(1.5, 1, 1.2), leaf, h * 0.12, h * 0.75);
      mesh(new THREE.SphereGeometry(h * 0.17, 9, 7).scale(1.5, 0.8, 1), leaf, h * 0.36, h * 0.6);
      break;
    }
    case "rock": {
      // Whitened by the birds.
      const white = new THREE.MeshLambertMaterial({ color: 0xf4f1e6, emissive: 0x6a6860, fog: false }), g = new THREE.DodecahedronGeometry(1, 0);
      g.computeBoundingBox();
      const b = g.boundingBox!;
      g.translate(0, -b.min.y, 0).scale(h * 0.8, h / (b.max.y - b.min.y), h * 0.6);
      mesh(g, white);
      break;
    }
    case "mill": {
      const wall = lambert(0x6e675c), cap = lambert(0x2f2a24), sail = lambert(0x3a332a), tower = h * 0.62, arm = h * 0.4;
      mesh(new THREE.CylinderGeometry(h * 0.13, h * 0.17, tower, 12), wall, 0, tower / 2);
      mesh(new THREE.ConeGeometry(h * 0.15, h * 0.13, 12), cap, 0, tower + h * 0.065);
      // Four arms, stopped on the cross with the mill not working, and their faces to the sea.
      for (let i = 0; i < 4; i++) {
        const g = new THREE.BoxGeometry(h * 0.055, arm, h * 0.012).translate(0, arm / 2, 0).rotateZ((i * Math.PI) / 2);
        mesh(g, sail, 0, h - arm, -h * 0.18);
      }
    }
  }
  return {
    root, height: h,
    fade(air, toward) { for (const { m, base } of mats) m.color.copy(base).lerp(toward, 1 - Math.max(0, Math.min(1, air))); },
    dispose() { root.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); for (const { m } of mats) m.dispose(); },
  };
}

/** Points up a mark, from its foot to its top, for the glass to find: offsets from her and heights above the water (m). */
export const landmarkGrid = (m: Pick<LandmarkSeen, "dx" | "dy" | "foot" | "top">): { dx: number; dy: number; up: number }[] =>
  [0, 0.25, 0.5, 0.75, 1].map((k) => ({ dx: m.dx, dy: m.dy, up: m.foot + k * (m.top - m.foot) }));

/** The marks in the scene, one model each, built when first seen. */
export class LandmarksView {
  private models = new Map<string, LandmarkModel>();
  private readonly scene: THREE.Scene;
  constructor(scene: THREE.Scene) { this.scene = scene; }

  /** Each stood where this frame says, faded by the air; those not seen now taken away. */
  place(list: readonly LandmarkSeen[] | undefined, toward: THREE.Color): void {
    const seen = new Set<string>();
    for (const m of list ?? []) {
      seen.add(m.id);
      const h = m.top - m.foot;
      let v = this.models.get(m.id);
      if (!v || Math.abs(v.height - h) > 1) {
        if (v) { this.scene.remove(v.root); v.dispose(); }
        this.models.set(m.id, v = buildLandmark(m.kind, h));
        this.scene.add(v.root);
      }
      const [x, y, z] = offsetToScene(m.dx, m.dy);
      v.root.position.set(x, y + m.foot, z);
      v.fade(Math.sqrt(m.air), toward);
    }
    for (const [id, v] of this.models) if (!seen.has(id)) { this.scene.remove(v.root); v.dispose(); this.models.delete(id); }
  }

  get roots(): [string, THREE.Group][] { return [...this.models].map(([id, v]) => [id, v.root]); }
}
