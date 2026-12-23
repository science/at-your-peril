/** The Cornish shore over the water (T208): the true ground from open height data (tools/scene/harbour/land.mts), its fields and hedges in winter, and its trees. */
import * as THREE from "three";
import type { Light } from "../../../deck/src/fine/light.ts";
import { chances, made, swap, type Shared } from "./dress.ts";
import { COLS, FAN, reach, ROWS } from "./fan.ts";
import { placed } from "./place.ts";

/** The hills are drawn higher than they are by so much, as every painter of the place has made them: as they are, they stand a degree over the water. */
export const TALLER = 1.75;

/** The ground over the water, metres above it, by the angle right of the window's line (deg) and the distance (m). */
export function groundAt(h: Int16Array, angle: number, d: number): number {
  const c = Math.max(0, Math.min(COLS - 1.001, ((angle + FAN / 2) / FAN) * (COLS - 1))), r = Math.max(0, Math.min(ROWS - 1.001, (Math.log(d / reach(0)) / Math.log(reach(ROWS - 1) / reach(0))) * (ROWS - 1))), i = Math.floor(c), j = Math.floor(r), x = c - i, y = r - j, at = (a: number, b: number) => h[b * COLS + a]! / 20;
  const v = at(i, j) * (1 - x) * (1 - y) + at(i + 1, j) * x * (1 - y) + at(i, j + 1) * (1 - x) * y + at(i + 1, j + 1) * x * y;
  return v > 0 ? v * TALLER : v;
}
const RAD = Math.PI / 180;
export function on(angle: number, d: number, up = 0) { return placed(Math.sin(angle * RAD) * d, Math.cos(angle * RAD) * d, up); }

/** Fields, crooked, each with its own crop, a bank and a hedge about it: February grass, plough and stubble, bare hedges, woods without leaves. */
const FIELDS = /* glsl */ `
  vec2 q = vOwn.xz; float a_ = f2s(q * 0.0031), b_ = f2s(q * 0.017 + 9.0), far_ = smoothstep(1500.0, 6000.0, length(q));
  vec2 w_ = q + 60.0 * vec2(n2s(q / 170.0), n2s(q / 170.0 + 40.0)), g_ = w_ / vec2(150.0, 105.0); g_.x += 0.5 * floor(g_.y) + 0.37 * h11(floor(g_.y)); vec2 i_ = floor(g_), e_ = min(fract(g_), 1.0 - fract(g_)) * vec2(150.0, 105.0);
  float crop = h11(i_.x * 7.3 + i_.y * 31.7), px = length(fwidth(q)), hedge = 1.0 - smoothstep(4.0, 7.0 + 0.5 * min(px, 24.0), min(e_.x, e_.y));
  vec3 c = crop < 0.50 ? vec3(0.066, 0.086, 0.030) : crop < 0.70 ? vec3(0.098, 0.064, 0.042) : crop < 0.86 ? vec3(0.120, 0.106, 0.056) : vec3(0.052, 0.070, 0.026); c *= 0.80 + 0.40 * b_;
  float wood = smoothstep(0.585, 0.615, f2s(q * 0.0026 + 17.0)); c = mix(c, vec3(0.034, 0.030, 0.022) * (0.7 + 0.8 * b_), max(0.85 * hedge, wood));
  // Low banks, weed and shingle at the water's edge, and a dark line where the tide has been.
  float up = vAt.y; c = mix(vec3(0.088, 0.075, 0.055) * (0.7 + 0.6 * n2(q * 0.05)), c, smoothstep(1.6, 4.0, up + 2.0 * (b_ - 0.5))); c = mix(vec3(0.018, 0.018, 0.014), c, smoothstep(0.35, 0.9, up));
  diffuseColor.rgb = c; fineR = 0.96; fineF = 0.012;`;

export interface Shore { root: THREE.Group; heights: Int16Array }
export function buildLand(light: Light, shared: Shared, heights: Int16Array): Shore {
  const root = new THREE.Group(), pos = new Float32Array(COLS * ROWS * 3), idx: number[] = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const h = heights[r * COLS + c]! / 20, d = reach(r), p = on(-FAN / 2 + (FAN * c) / (COLS - 1), d, (h > 0 ? h * TALLER : h) - (d * d) / 1.49e7);
    pos.set([p.x, p.y, p.z], (r * COLS + c) * 3);
    if (r && c) { const b = r * COLS + c; if (Math.max(heights[b]!, heights[b - 1]!, heights[b - COLS]!, heights[b - COLS - 1]!) > 0) idx.push(b - COLS - 1, b - 1, b, b - COLS - 1, b, b - COLS); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(COLS * ROWS * 2), 2)); g.setIndex(idx); g.computeVertexNormals();
  const up = g.getAttribute("normal"); if (up.getY(Math.floor(up.count / 2)) < 0) { const i = g.index!; for (let k = 0; k < i.count; k += 3) { const a = i.getX(k); i.setX(k, i.getX(k + 1)); i.setX(k + 1, a); } g.computeVertexNormals(); }
  root.add(new THREE.Mesh(g, made(light, "fields", shared, FIELDS)));
  root.add(trees(light, shared, heights));
  return { root, heights };
}

/** Trees of the hedges and the hilltops, without leaves: each an upright patch turned to the inn, its twigs drawn by the card. */
function trees(light: Light, shared: Shared, h: Int16Array): THREE.Mesh {
  const r = chances(1797), at: number[] = [], how: number[] = [];
  const put = (a: number, d: number, tall: number, wide: number) => { const g = groundAt(h, a, d); if (g < 4) return; const p = on(a, d, g - (d * d) / 1.49e7 - 0.6); at.push(p.x, p.y, p.z, tall); how.push(r() * 97, wide / tall); };
  // Rows along hedges, more of them on the brows, where they stand against the sky.
  for (let i = 0; i < 1300; i++) {
    const a = -46 + 92 * r(), d = 1450 * (6300 / 1450) ** r(); if (groundAt(h, a, d) < 5) continue;
    const brow = Math.atan2(groundAt(h, a, d), d) > Math.atan2(groundAt(h, a, d * 1.12), d * 1.12); if (!brow && r() < 0.62) continue;
    const n = 1 + Math.floor(r() ** 2 * 13), way = r() < 0.6 ? 1 : 0.25, gap = (9 + 9 * r()) / (d * RAD);
    for (let k = 0; k < n; k++) put(a + (k - n / 2) * gap * way * (0.8 + 0.5 * r()), d * (1 + (k - n / 2) * 0.004 * (1 - way)), (7 + 8 * r()) * (d > 4000 ? 1.25 : 1), 7 + 9 * r());
  }
  // Woods in the folds, down to the water in places.
  for (let i = 0; i < 46; i++) { const a = -46 + 92 * r(), d = 1500 * 3.4 ** r(), n = 20 + Math.floor(60 * r()), w = 1.0 + 2.6 * r(); if (groundAt(h, a, d) < 4) continue; for (let k = 0; k < n; k++) { const q = r() + r() - 1; put(a + q * w, d * (1 + 0.05 * (r() - 0.5)), 8 + 6 * r(), 9 + 8 * r()); } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0.5, 0.86, 0, 0.5, 0.86, 0, 0.5, 0.86, 0, 0.5, 0.86], 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute("aAt", new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute("aHow", new THREE.InstancedBufferAttribute(new Float32Array(how), 2)); g.instanceCount = at.length / 4;
  const m = made(light, "trees", shared, /* glsl */ `
    vec2 p = vM * 2.0 - 1.0; p.y = vM.y; float s = vTree;
    // A round head on a short bole, open at its edge and thin enough in places to see through.
    float edge = f2s(vec2(atan(p.x, p.y - 0.55) * 2.2 + s, s)) * 0.42 + f2s(p * 5.0 + s) * 0.35, head = length(vec2(p.x * 0.96, (p.y - 0.58) * 2.35)) + edge - 0.36, bole = step(abs(p.x), 0.035) * step(p.y, 0.5);
    float twig = n2(p * vec2(26.0, 22.0) + s) * 0.6 + n2(p * 60.0 + s) * 0.4, px = length(fwidth(p)), full = 1.0 - smoothstep(0.52, 0.98, head), solid = full * mix(smoothstep(0.30, 0.55, twig + 0.35 * full), 0.72, smoothstep(0.02, 0.10, px));
    diffuseColor.a = max(solid, bole); diffuseColor.rgb = vec3(0.044, 0.036, 0.027) * (0.75 + 0.6 * f2s(p * 4.0 + s)); fineR = 0.98; fineF = 0.0; fineN = normalize(vec3(cameraPosition.x - vAt.x, 0.0, cameraPosition.z - vAt.z) / 900.0 + vec3(0.0, 0.55 + 0.5 * p.y, 0.0));`,
    { more: "varying float vTree;", parameters: { transparent: true, side: THREE.DoubleSide, depthWrite: false } });
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (sh, x) => {
    before.call(m, sh, x);
    sh.vertexShader = swap(swap(sh.vertexShader, "varying vec3 vAt;", "attribute vec4 aAt; attribute vec2 aHow; varying float vTree; varying vec3 vAt;"), "#include <begin_vertex>", "vec3 transformed; { vec3 b = aAt.xyz, w = normalize(cross(vec3(0.0, 1.0, 0.0), cameraPosition - b)); transformed = b + w * position.x * aAt.w * aHow.y + vec3(0.0, position.y * aAt.w, 0.0); vTree = aHow.x; }");
  };
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 1; return mesh;
}
