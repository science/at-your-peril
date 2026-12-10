/**
 * Fog seen from outside it: a wall of grey where the frame says sight ends (`seeTo`, how far one
 * can see on 16 bearings). Where that is the day's clear distance there is no wall, only the haze
 * of the scene's own fog. Three layers, each paler, give the bank some depth.
 */
import * as THREE from "three";
import { wallRadius } from "./geometry.ts";

/** The wall stands at least HEIGHT m, and rises RISE of its distance (about 3½°), so a far bank is not a thin line. */
const SEGMENTS = 96, HEIGHT = 90, RISE = 0.06, LAYERS = [1, 1.12, 1.3];

export interface FogWall {
  root: THREE.Group;
  /** Lay the wall where sight ends on each of the frame's bearings; none where it reaches `clear`. */
  update(seeTo: readonly number[], clear: number, colour: THREE.Color): void;
}

export function buildFogWall(): FogWall {
  const root = new THREE.Group();
  const layers = LAYERS.map((k, i) => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array((SEGMENTS + 1) * 2 * 3), alpha = new Float32Array((SEGMENTS + 1) * 2 * 4);
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(alpha, 4));
    const idx: number[] = [];
    for (let j = 0; j < SEGMENTS; j++) { const a = j * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, c, b, b, c, d); }
    g.setIndex(idx);
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false });
    const mesh = new THREE.Mesh(g, m);
    mesh.renderOrder = 2 + i;
    mesh.frustumCulled = false;
    root.add(mesh);
    return { mesh, pos, alpha, k, strength: 0.85 / (i + 1) };
  });
  return {
    root,
    update(seeTo, clear, colour) {
      for (const L of layers) {
        for (let j = 0; j <= SEGMENTS; j++) {
          const bearing = (j / SEGMENTS) * 360;
          const r = wallRadius(seeTo, bearing);
          // No wall where sight reaches the clear distance; full where it is short of it.
          const present = Math.max(0, Math.min(1, (0.97 * clear - r) / (0.25 * clear)));
          const x = Math.sin((bearing * Math.PI) / 180) * r * L.k, z = -Math.cos((bearing * Math.PI) / 180) * r * L.k;
          L.pos.set([x, -20, z, x, Math.max(HEIGHT, RISE * r * L.k), z], j * 6);
          const a = present * L.strength;
          L.alpha.set([colour.r, colour.g, colour.b, a, colour.r, colour.g, colour.b, a * 0.55], j * 8);
        }
        L.mesh.geometry.getAttribute("position").needsUpdate = true;
        L.mesh.geometry.getAttribute("color").needsUpdate = true;
      }
    },
  };
}
