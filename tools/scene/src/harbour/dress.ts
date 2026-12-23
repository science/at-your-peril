/**
 * Things of the harbour's own (T208), lit by the naval view's light (tools/deck/src/fine/light.ts): a plain material of the ship builder's, to which
 * a few lines are added that say what each point is made of. In them `vOwn` is the point in its own metres, `vAt` in the harbour's, `fineN` its
 * face, `fineR` how rough it is, `fineF` how it shines, `fineGlow` light of its own (in the light's measure: divide by `uShown` for a brightness
 * on the screen), `fineHid` how much of the sky it sees, and `diffuseColor.rgb` its colour. A number
 * carried by the corners is read by its own name, and is the same over the whole of a face.
 */
import * as THREE from "three";
import type { Light } from "../../../deck/src/fine/light.ts";

export interface Shared { [name: string]: { value: unknown } }
/** Swap a piece of a shader for another; a piece that is not there means the naval view has changed, and says so. */
export function swap(text: string, from: string, to: string): string {
  if (!text.includes(from)) throw new Error(`the harbour: this is no longer in the naval view's shader: ${from.slice(0, 90)}`);
  return text.replaceAll(from, to);
}

export function made(light: Light, name: string, shared: Shared, glsl: string, o: { more?: string; attributes?: string[]; vertex?: string; parameters?: THREE.MeshLambertMaterialParameters } = {}): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, fog: false, ...o.parameters });
  light.fit(m, "plain");
  const before = m.onBeforeCompile, key = m.customProgramCacheKey(), at = o.attributes ?? [];
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    Object.assign(sh.uniforms, shared);
    const vary = at.map((a) => `varying float v_${a};`).join(" ");
    sh.vertexShader = swap(swap(sh.vertexShader, "varying vec3 vAt;", `${at.map((a) => `attribute float ${a};`).join(" ")} ${vary} varying vec2 vM; varying vec3 vAt;`), "vOwn = fineAt.xyz;", `vOwn = fineAt.xyz; vM = uv; ${at.map((a) => `v_${a} = ${a};`).join(" ")}`);
    if (o.vertex) sh.vertexShader = swap(sh.vertexShader, "#include <begin_vertex>", `#include <begin_vertex>\n${o.vertex}`);
    sh.fragmentShader = swap(swap(sh.fragmentShader, "float fineAO = 1.0;", "float fineAO = fineHid;"), "vec3 fineGlow = vec3(0.0);", "vec3 fineGlow = vec3(0.0); float fineHid = 1.0;");
    sh.fragmentShader = swap(sh.fragmentShader, "env * Fe * fineAO * fineAO", "env * Fe * min(fineAO, 1.0) * min(fineAO, 1.0)");
    sh.fragmentShader = swap(swap(sh.fragmentShader, "varying vec3 vOwn;", `varying vec3 vOwn; varying vec2 vM; ${vary} uniform float uShown, uLit; ${o.more ?? ""}`), "fineF = 0.040;", `fineF = 0.040;\n { ${at.map((a) => `float ${a} = floor(v_${a} * 16.0 + 0.5) / 16.0;`).join(" ")} ${glsl} }\n`);
  };
  m.customProgramCacheKey = () => `${key}|${name}`;
  return m;
}

/** Faces gathered one by one into a single mesh: each with its own corners, its normal, its place on the stuff (m), what it is made of and a number of its own. */
export class Faces {
  private readonly pos: number[] = []; private readonly nor: number[] = []; private readonly uv: number[] = []; private readonly what: number[] = []; private readonly seed: number[] = []; private readonly tops: number[] = [];
  /** How high the wall goes that is being made: its windows keep below it. */
  top = 99; private readonly idx: number[] = [];
  /** A flat face by its corners, in order round it seen from outside. */
  face(ps: readonly (readonly [number, number, number])[], uvs: readonly (readonly [number, number])[], what: number, seed: number): void {
    const [a, b, c] = [ps[0]!, ps[1]!, ps[2]!], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!]; const l = Math.hypot(n[0]!, n[1]!, n[2]!) || 1; n = n.map((x) => x / l);
    const o = this.pos.length / 3;
    ps.forEach((p, i) => { this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0]!, n[1]!, n[2]!); this.uv.push(uvs[i]![0], uvs[i]![1]); this.what.push(what); this.seed.push(Math.round(seed * 16) / 16); this.tops.push(Math.round(this.top * 16) / 16); });
    for (let i = 1; i + 1 < ps.length; i++) this.idx.push(o, o + i, o + i + 1);
  }
  /** Any geometry, moved into place. */
  add(g: THREE.BufferGeometry, what: number, seed: number, at?: THREE.Matrix4): void {
    if (at) g.applyMatrix4(at);
    const p = g.getAttribute("position"), n = g.getAttribute("normal"), t = g.getAttribute("uv"), o = this.pos.length / 3, i = g.index;
    for (let k = 0; k < p.count; k++) { this.pos.push(p.getX(k), p.getY(k), p.getZ(k)); this.nor.push(n.getX(k), n.getY(k), n.getZ(k)); this.uv.push(t ? t.getX(k) : 0, t ? t.getY(k) : 0); this.what.push(what); this.seed.push(Math.round(seed * 16) / 16); this.tops.push(this.top); }
    if (i) for (let k = 0; k < i.count; k++) this.idx.push(o + i.getX(k)); else for (let k = 0; k < p.count; k++) this.idx.push(o + k);
  }
  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("aWhat", new THREE.Float32BufferAttribute(this.what, 1)); g.setAttribute("aSeed", new THREE.Float32BufferAttribute(this.seed, 1)); g.setAttribute("aTop", new THREE.Float32BufferAttribute(this.tops, 1)); g.setIndex(this.idx);
    return g;
  }
}
/** Chances from a seed: the same town every time. mulberry32, by Tommy Ettinger, given to the public domain (CC0). */
export function chances(seed: number): () => number { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
