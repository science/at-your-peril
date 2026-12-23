/**
 * The near roofs as a finished picture (T208, not with `?look=plain`): what stands within `OFF` metres of the inn, painted over my own drawing of it
 * (tools/scene/harbour/bench.ts makes that, tools/scene/blender/card.py keys the finished one) and stood up on a card where those houses are. Its
 * colours are taken for what the slates and walls are made of, and the harbour's light of the hour falls on them as on the rest of the town. The lamps in
 * its windows are a second picture: in its red how far on the dusk is as each is lit, in its green the lamplight itself.
 */
import * as THREE from "three";
import type { Light } from "../../../deck/src/fine/light.ts";
import { made, type Shared } from "./dress.ts";
import { fromRoom, placed } from "./place.ts";

/** The eye the picture was drawn from (room metres), how far it reaches to either side and up from the level (tangents), how far out it takes in, and how far out it is stood: at the front ridges, so that the smoke from behind them goes behind (m). */
export const CARD = { eye: [-0.1, 1.05, 1.55], across: 0.854, top: 0.155, off: 62, stands: 37, shape: 16 / 9 } as const;

/** The town's faces parted into those within `off` metres and the rest, so that the near ones can be left out where the picture stands for them. */
export function parted(mesh: THREE.Mesh, off: number = CARD.off): THREE.Mesh {
  const g = mesh.geometry, all = g.index!, P = g.getAttribute("position"), out = placed(0, 1), near: number[] = [], far: number[] = [];
  const within = (i: number): boolean => P.getX(i) * out.x + P.getZ(i) * out.z < off;
  for (let i = 0; i < all.count; i += 3) { const a = all.getX(i), b = all.getX(i + 1), c = all.getX(i + 2); (within(a) && within(b) && within(c) ? near : far).push(a, b, c); }
  const n = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) n.setAttribute(k, g.getAttribute(k));
  n.setIndex(near); g.setIndex(far);
  const m = new THREE.Mesh(n, mesh.material); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.renderOrder = mesh.renderOrder; return m;
}

const SHOWN = /* glsl */ `
  vec4 t_ = texture2D(uRoofs, vM); if (t_.a < 0.04) discard; vec3 o_ = vec3(OUTX, 0.0, OUTZ);
  diffuseColor = vec4(pow(t_.rgb, vec3(2.2)) * vec3(1.55, 1.44, 1.28), t_.a); fineN = normalize(vec3(0.0, 0.80, 0.0) - 0.60 * o_); fineR = 0.93; fineF = 0.012; fineHid = uFill * (1.0 + 2.6 * uDark) * mix(0.62, 1.0, smoothstep(0.10, 0.62, vM.y));
  { vec2 l_ = texture2D(uLamps, vM).rg; fineGlow += vec3(1.0, 0.42, 0.10) * l_.g * smoothstep(l_.r - 0.05, l_.r + 0.05, uLit) * (0.10 + 0.13 * fract(l_.r * 7.31)) / uShown; }`;

export function card(light: Light, shared: Shared, roofs: THREE.Texture, lamps: THREE.Texture): THREE.Mesh {
  const D = CARD.stands, wide = 2 * CARD.across * D, tall = wide / CARD.shape, [x, y, z] = CARD.eye, at = (u: number, v: number) => { const p = fromRoom(x + u, y + D, z + v); return [p.x, p.y, p.z]; };
  const g = new THREE.BufferGeometry(), l = -wide / 2, t = CARD.top * D; g.setAttribute("position", new THREE.Float32BufferAttribute([at(l, t - tall), at(-l, t - tall), at(-l, t), at(l, t)].flat(), 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals();
  for (const q of [roofs, lamps]) { q.colorSpace = THREE.NoColorSpace; q.minFilter = THREE.LinearMipmapLinearFilter; q.anisotropy = 4; }
  const o = placed(0, 1), m = made(light, "near-roofs", { ...shared, uRoofs: { value: roofs }, uLamps: { value: lamps } }, SHOWN.replace("OUTX", o.x.toFixed(5)).replace("OUTZ", o.z.toFixed(5)), { more: "uniform float uFill, uDark; uniform sampler2D uRoofs, uLamps;", parameters: { transparent: true, depthFunc: THREE.AlwaysDepth, side: THREE.DoubleSide } });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = -1; return mesh; // over whatever stands behind it, some of it a little nearer than the card; among the clear things, so after sea and sky, and before the smoke
}
