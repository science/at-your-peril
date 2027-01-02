/** Smoke of the town's chimneys (T208), drifting down the wind: soft patches whose places are reckoned by the card from the time alone, so they may be taken up at any moment. And lamps: points of light that a dark night shows. */
import * as THREE from "three";
import { DAYLIGHT, type Light } from "../../../deck/src/fine/light.ts";
import type { Shared } from "./dress.ts";
import { WIND } from "./timetable.ts";
import type { Chimney } from "./town.ts";
import { CHANCE } from "../../../deck/src/chance.ts";

const PUFFS = 44, LIFE = 26;
export function chimneySmoke(light: Light, shared: Shared, all: readonly Chimney[], stuff: THREE.Texture): THREE.Mesh {
  const g = new THREE.InstancedBufferGeometry(), at: number[] = [], how: number[] = [];
  for (const c of all) for (let i = 0; i < PUFFS; i++) { at.push(c.x, c.y, c.z, c.seed); how.push(i / PUFFS, (c.seed * 91.7 + i * 0.618) % 1); }
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute("aAt", new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute("aHow", new THREE.InstancedBufferAttribute(new Float32Array(how), 2)); g.instanceCount = at.length / 4;
  const a = ((WIND.from + 180) * Math.PI) / 180, m = new THREE.ShaderMaterial({
    uniforms: { ...light.u, ...shared, uStuff: { value: stuff }, uBlow: { value: new THREE.Vector2(Math.sin(a), -Math.cos(a)) } }, defines: { NO_SHADE: 1 }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */ `
      attribute vec4 aAt; attribute vec2 aHow; uniform float uT; uniform vec2 uBlow; varying vec3 vAt, vP; varying float vK, vSeed, vLong; varying vec2 vOn;
      /** Where a puff is after so long: it goes up warm and bends over as the wind has it; the wind among the roofs is less than on the water. */
      vec3 where(float t) {
        float s = aAt.w * 40.0, gust = 0.75 + 0.35 * sin(uT * 0.11 + s) + 0.12 * sin(uT * 0.37 + 2.0 * s), out_ = 2.1 * gust * t * smoothstep(0.0, 3.5, t) + 0.25 * t, up = 5.2 * (1.0 - exp(-t / 4.2)) * (1.25 - 0.35 * gust) + 0.09 * t;
        return aAt.xyz + vec3(uBlow.x, 0.0, uBlow.y) * out_ + vec3(0.0, up, 0.0) + vec3(sin(s + t * 0.31 + uT * 0.05), 0.35 * sin(s * 2.0 + t * 0.5), cos(s * 1.3 + t * 0.27)) * 0.055 * t;
      }
      void main() {
        float k = fract(uT / ${LIFE}.0 * (0.9 + 0.2 * aAt.w) + aHow.x), t = k * ${LIFE}.0; vec3 c = where(t), e = where(t + ${(1.15 * 26 / 44).toFixed(3)}), way = e - c; c = 0.5 * (c + e);
        float r = 0.20 + 0.20 * t * (0.8 + 0.4 * aHow.y); vec3 V = normalize(cameraPosition - c), U = normalize(way - V * dot(way, V) + vec3(0.0, 1e-4, 0.0)), R = cross(U, V); vLong = 0.5 * length(way - V * dot(way, V)) / r;
        vOn = vec2(position.x, position.y * (1.0 + vLong)); vP = R * vOn.x + U * vOn.y; vAt = c + vP * r; vK = k; vSeed = aHow.y * 7.0 + aAt.w * 40.0; gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      #include <common>
      precision highp sampler3D; ${DAYLIGHT} uniform sampler3D uStuff; varying vec3 vAt, vP; varying float vK, vSeed, vLong; varying vec2 vOn;
      void main() {
        vec2 o_ = vec2(vOn.x, max(0.0, abs(vOn.y) - vLong)); float r2 = dot(o_, o_); if (r2 > 1.0) discard; vec3 V = normalize(cameraPosition - vAt), n = normalize(vP * vec3(0.6) + V * sqrt(1.0 - r2));
        vec4 s = textureLod(uStuff, (vP * 0.42 + vec3(vSeed, vSeed * 0.37, vK * 0.8)) * 0.33, 0.0), s2 = textureLod(uStuff, (vP + vSeed) * 0.45, 0.0); float d = (1.0 - r2) * (0.35 + 1.0 * s.r + 0.35 * (s2.g - 0.5));
        float a = smoothstep(0.16, 0.95, d) * 0.20 * exp(-vK * 5.0) * smoothstep(1.0, 0.75, vK) * smoothstep(0.0, 0.015, vK); if (a < 0.002) discard;
        // Coal smoke, brown-grey; blue against what is dark behind, and gilt where the sun comes through it.
        float ahead = max(dot(-V, uSun), 0.0); vec3 l = vec3(0.40, 0.39, 0.385) * (skyIrr(vec3(n.x * 0.5, 0.75, n.z * 0.5)) + uSunE * (0.25 + 0.75 * max(dot(n, uSun), 0.0))) / PI + uSunE * (0.05 * pow(ahead, 5.0) + 0.22 * pow(ahead, 40.0));
        a *= 0.68; gl_FragColor = vec4(airBetween(l, vAt) * a, a);
      }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; return mesh;
}

/** A few gulls over the landing and the water, a good way off: two wings each, that beat and then glide as they wheel. */
export function gulls(light: Light, shared: Shared, places: readonly (readonly [number, number, number, number])[]): THREE.Mesh {
  const g = new THREE.InstancedBufferGeometry(), w: number[] = [], n = 5; // each wing in two lengths, with a body between
  for (const s of [-1, 1]) for (const [a, b, ca, cb] of [[0.05, 0.32, 0.12, 0.13], [0.32, 0.66, 0.13, 0.02]] as const) w.push(s * a, 0, -ca, s * b, 0, -cb, s * b, 0, cb * 0.7, s * a, 0, -ca, s * b, 0, cb * 0.7, s * a, 0, ca * 0.8);
  w.push(-0.06, 0, -0.26, 0.06, 0, -0.26, 0, 0, 0.30, 0, 0.05, -0.26, 0, -0.06, -0.26, 0, 0, 0.30); void n;
  g.setAttribute("position", new THREE.Float32BufferAttribute(w, 3)); g.setAttribute("aAt", new THREE.InstancedBufferAttribute(new Float32Array(places.flat()), 4)); g.instanceCount = places.length;
  const m = new THREE.ShaderMaterial({ uniforms: { ...light.u, ...shared }, side: THREE.DoubleSide, defines: { NO_SHADE: 1 },
    vertexShader: /* glsl */ `attribute vec4 aAt; uniform float uT, uLit; varying vec3 vAt, vN; varying float vTip;
      void main() { float s = aAt.w, R = 9.0 + 26.0 * fract(s * 7.3), sp = 7.5 / R, a = uT * sp * (fract(s * 3.1) > 0.5 ? 1.0 : -1.0) + s * 40.0, way = fract(s * 3.1) > 0.5 ? 1.0 : -1.0;
        vec3 c = aAt.xyz + vec3(cos(a) * R + 14.0 * sin(uT * 0.05 + s * 9.0), 3.5 * sin(uT * 0.13 + s * 20.0), sin(a) * R * 0.7 + 10.0 * cos(uT * 0.041 + s * 5.0)), f = normalize(vec3(-sin(a) * way, 0.05 * cos(uT * 0.4 + s), cos(a) * 0.7 * way)), r = normalize(cross(f, vec3(0.0, 1.0, 0.0))), u = cross(r, f);
        float bank = 0.45 * way; vec3 r2 = r * cos(bank) + u * sin(bank), u2 = u * cos(bank) - r * sin(bank); float beats = smoothstep(-0.1, 0.5, sin(uT * 0.7 + s * 30.0)), q = 0.10 + 0.50 * beats * sin(uT * 17.0 + s * 50.0), x = abs(position.x);
        vec3 p = c + r2 * position.x * (1.0 - 0.15 * abs(q)) + u2 * (position.y + x * q - 0.35 * max(0.0, x - 0.32) * q) + f * (position.z - 0.35 * max(0.0, x - 0.30)); vAt = p; vN = u2; vTip = x; gl_Position = uLit > 0.4 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: /* glsl */ `#include <common>
      precision highp sampler3D; ${DAYLIGHT} varying vec3 vAt, vN; varying float vTip;
      void main() { vec3 V = normalize(cameraPosition - vAt), n = vN * sign(dot(vN, V)); vec3 c = mix(vec3(0.62), vec3(0.30, 0.32, 0.35), step(0.0, dot(vN, V))); c = mix(c, vec3(0.03), smoothstep(0.54, 0.58, vTip)); gl_FragColor = vec4(airBetween(c * (skyIrr(n) + uSunE * (max(dot(n, uSun), 0.0) + 0.35 * max(-dot(n, uSun), 0.0))) / PI, vAt), 1.0); }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; return mesh;
}

/** Lamps by night: `set` gives their places; each a small bright round, never less than a point of the picture; and its light on the water, drawn out toward the eye and broken by the ripples. */
export class Lamps {
  readonly mesh = new THREE.Group(); private readonly at: THREE.InstancedBufferAttribute; private readonly gs: THREE.InstancedBufferGeometry[] = []; private readonly ms: THREE.ShaderMaterial[] = [];
  constructor(shared: Shared, private readonly most = 64) {
    this.at = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage);
    const add = (vertexShader: string, fragmentShader: string) => {
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute("aAt", this.at); g.instanceCount = 0;
      const m = new THREE.ShaderMaterial({ uniforms: { ...shared, uPixel: { value: 0.001 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader, fragmentShader }), mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6; this.mesh.add(mesh); this.gs.push(g); this.ms.push(m);
    };
    add("attribute vec4 aAt; uniform float uPixel; varying vec2 vOn; varying float vK; void main() { vec3 V = cameraPosition - aAt.xyz; float d = length(V); V /= d; vec3 R = normalize(cross(vec3(0.0, 1.0, 0.0), V)), U = cross(V, R); float r = max(0.16, 1.5 * uPixel * d); vK = aAt.w * 0.0256 / (r * r) ; vOn = position.xy * 3.0; gl_Position = projectionMatrix * viewMatrix * vec4(aAt.xyz + V * 1.2 + (R * position.x + U * position.y) * r * 3.0, 1.0); }",
      "uniform float uShown, uLit; varying vec2 vOn; varying float vK; void main() { float r = length(vOn); float a = exp(-r * r * 1.2) + 0.05 * exp(-r * 1.1) * smoothstep(3.0, 1.5, r); gl_FragColor = vec4(vec3(1.0, 0.56, 0.20) * a * vK * uLit * 9.0 / uShown, 1.0); }");
    add(`attribute vec4 aAt; uniform float uPixel; varying vec2 vOn; varying float vK, vSeed; varying vec3 vP;
      void main() { vec2 e = cameraPosition.xz - aAt.xz; float D = length(e), hl = max(0.5, aAt.y), he = cameraPosition.y; vec2 w = e / D, r = vec2(-w.y, w.x); float back = D * hl / (he + hl), half_ = 0.075 * D * D / (he + hl) * 0.55, wide = max(0.22 + 0.05 * hl, 1.3 * uPixel * D);
        vec2 p = aAt.xz + w * (back + position.y * half_ + 0.25 * half_) + r * position.x * wide * (1.0 + 0.5 * position.y); vOn = position.xy; vSeed = aAt.x * 0.37 + aAt.z; vK = aAt.w * 0.09 / wide; vP = vec3(p.x, 0.22, p.y); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
      `uniform float uShown, uLit, uT; varying vec2 vOn; varying float vK, vSeed; varying vec3 vP;
      ${CHANCE} float h_(float x) { return chance_(vec2(x, 0.0)); } float n_(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h_(i), h_(i + 1.0), f); }
      void main() { float y = vOn.y, k = vSeed + y * 11.0, t = uT * 0.9, b = n_(k + t) * 0.6 + n_(k * 2.7 - t * 1.7 + 5.0) * 0.4, x = vOn.x - 0.5 * (n_(k * 1.3 + t * 1.2 + 9.0) - 0.5); float a = exp(-x * x * 5.0) * smoothstep(0.34, 0.68, b + 0.25 * exp(-y * y * 6.0)) * exp(-y * y * 2.6) * smoothstep(1.0, 0.8, abs(y)); gl_FragColor = vec4(vec3(1.0, 0.50, 0.16) * a * vK * uLit * 1.5 / uShown, 1.0); }`);
  }
  set(all: readonly (readonly [number, number, number, number])[], pixel: number): void { const n = Math.min(this.most, all.length); for (let i = 0; i < n; i++) this.at.setXYZW(i, ...all[i]!); this.at.needsUpdate = true; for (const g of this.gs) g.instanceCount = n; for (const m of this.ms) m.uniforms.uPixel!.value = pixel; }
}
