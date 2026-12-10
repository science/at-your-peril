/**
 * The sea and the sky round the captain's ship. The sea is a disc centred on her, its surface
 * lowered by the curve of the earth (`curvatureDrop`, the rule of sight's own function), so the
 * horizon falls where the lookout's sums put it and a far ship's hull goes under it. Near her the
 * sea runs in waves, from the frame's height, period and direction.
 */
import * as THREE from "three";
import { curvatureDrop } from "../../../src/core/horizon.ts";

/** Out to here (m): past where the tallest truck shows over the horizon from the masthead. */
export const SEA_RADIUS = 60_000;
const RINGS = 90, SEGMENTS = 160, FIRST = 4;
/** Waves are drawn inside this (m), fading out toward it. */
const WAVES_OUT_TO = 1500;
const G = 9.81;

export interface Sea {
  mesh: THREE.Mesh;
  sky: THREE.Mesh;
  /** Move the waves on: `t` game seconds, the sea's height (m), period (s) and the way it runs from (deg true), and how far the ship has run east and north through it (m). */
  update(t: number, height: number, period: number, from: number, east: number, north: number): void;
  /** The colours of the air: the horizon, the zenith. */
  colour(horizon: THREE.Color, zenith: THREE.Color, water: THREE.Color): void;
  /** The sea's height (m, from her waterline's level) at a place in the scene, for things floating on it. */
  heightAt(x: number, z: number): number;
}

export function buildSea(): Sea {
  // Rings spaced wider as they go out: fine near the ship, coarse at the horizon.
  const radii: number[] = [0];
  for (let i = 0; i < RINGS; i++) radii.push(FIRST * Math.pow(SEA_RADIUS / FIRST, i / (RINGS - 1)));
  const pos: number[] = [], idx: number[] = [];
  const base: { x: number; z: number; drop: number; r: number }[] = [];
  pos.push(0, 0, 0); base.push({ x: 0, z: 0, drop: 0, r: 0 });
  for (let i = 1; i < radii.length; i++) {
    for (let j = 0; j < SEGMENTS; j++) {
      const a = (j / SEGMENTS) * Math.PI * 2, r = radii[i]!;
      const x = Math.cos(a) * r, z = Math.sin(a) * r, drop = curvatureDrop(r);
      pos.push(x, -drop, z);
      base.push({ x, z, drop, r });
    }
  }
  const at = (ring: number, seg: number) => (ring === 0 ? 0 : 1 + (ring - 1) * SEGMENTS + (seg % SEGMENTS));
  for (let j = 0; j < SEGMENTS; j++) idx.push(at(0, 0), at(1, j + 1), at(1, j));
  for (let i = 1; i < radii.length - 1; i++) for (let j = 0; j < SEGMENTS; j++) {
    const a = at(i, j), b = at(i, j + 1), c = at(i + 1, j), d = at(i + 1, j + 1);
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const water = new THREE.MeshPhongMaterial({ color: 0x1d3b4f, shininess: 40, specular: 0x334455 });
  const mesh = new THREE.Mesh(g, water);
  const near = base.map((b, i) => ({ ...b, i })).filter((b) => b.r < WAVES_OUT_TO);

  // The sky: a dome, the horizon's colour at its foot and the zenith's above.
  const skyGeo = new THREE.SphereGeometry(SEA_RADIUS * 1.2, 32, 16);
  const skyCol = new Float32Array(skyGeo.getAttribute("position").count * 3);
  skyGeo.setAttribute("color", new THREE.BufferAttribute(skyCol, 3));
  const skyMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.renderOrder = -1;

  let waves: { k: number; w: number; ax: number; az: number; amp: number; phase: number }[] = [];
  let shift = { x: 0, z: 0 }, time = 0;
  const waveAt = (x: number, z: number) => {
    let y = 0;
    for (const v of waves) y += v.amp * Math.sin(v.k * ((x + shift.x) * v.ax + (z + shift.z) * v.az) - v.w * time + v.phase);
    return y;
  };
  return {
    mesh, sky,
    update(t, height, period, from, east, north) {
      time = t;
      shift = { x: east, z: -north };
      const w = (2 * Math.PI) / Math.max(2, period), k = (w * w) / G;
      const run = ((from + 180) * Math.PI) / 180; // the way the waves travel
      waves = [
        { k, w, ax: Math.sin(run), az: -Math.cos(run), amp: 0.32 * height, phase: 0 },
        { k: k * 1.6, w: w * Math.sqrt(1.6), ax: Math.sin(run + 0.4), az: -Math.cos(run + 0.4), amp: 0.14 * height, phase: 1.3 },
        { k: k * 2.3, w: w * Math.sqrt(2.3), ax: Math.sin(run - 0.5), az: -Math.cos(run - 0.5), amp: 0.08 * height, phase: 2.1 },
      ];
      const p = g.getAttribute("position") as THREE.BufferAttribute;
      for (const b of near) {
        const fadeOut = 1 - b.r / WAVES_OUT_TO;
        p.setY(b.i, -b.drop + waveAt(b.x, b.z) * fadeOut);
      }
      p.needsUpdate = true;
      g.computeVertexNormals();
    },
    colour(horizon, zenith, sea) {
      water.color.copy(sea);
      const p = skyGeo.getAttribute("position") as THREE.BufferAttribute, c = new THREE.Color();
      for (let i = 0; i < p.count; i++) {
        const up = Math.max(0, p.getY(i) / (SEA_RADIUS * 1.2));
        c.copy(horizon).lerp(zenith, Math.min(1, Math.pow(up, 0.5) * 1.2));
        skyCol[i * 3] = c.r; skyCol[i * 3 + 1] = c.g; skyCol[i * 3 + 2] = c.b;
      }
      skyGeo.getAttribute("color").needsUpdate = true;
    },
    heightAt(x, z) {
      const r = Math.hypot(x, z);
      return -curvatureDrop(r) + (r < WAVES_OUT_TO ? waveAt(x, z) * (1 - r / WAVES_OUT_TO) : 0);
    },
  };
}
