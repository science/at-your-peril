/**
 * Powder smoke, the flash of a gun, and the water thrown up by shot (docs/design/the-naval-view.md). Each gun throws out a jet of smoke
 * along its barrel, which stops, swells, thins and goes off down the wind; each fall of shot a plume that rises and drops. It is
 * decoration only: where a ship in sight lies behind it, it is thinned until she shows, since by the game's rule smoke hides nothing.
 * The light a broadside throws on the ship is given at most twice in a second.
 */
import * as THREE from "three";
import { DAYLIGHT, type Light } from "./light.ts";

const MOST = 1100, SMOKE_LIFE = 26, SPRAY_LIFE = 2.6;
export interface Bit { kind: 0 | 1 | 1.2 | 2; x: number; y: number; z: number; dx: number; dy: number; dz: number; reach: number; size: number; born: number; seed: number; k: number; /** Spray torn off by the wind: how far it is drawn out along its way (its length to its breadth), and it is gone sooner. */ streak?: number }

/** Where a bit of smoke or spray is at an age (s): its place from where it began, its half-breadth (m) and how thick it is. Pure. */
export function bitAt(b: Bit, age: number, wind: { x: number; z: number }): { x: number; y: number; z: number; r: number; a: number } | null {
  if (age < 0) return null;
  const s = (i: number) => { const v = Math.sin(b.seed * 127.1 + i * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
  if (b.kind === 0) {
    if (age > SMOKE_LIFE) return null;
    // The jet spends itself in a third of a second; then the air has it.
    const out = b.reach * (1 - Math.exp(-age / 0.16)), gone = 0.8 * (age - 0.9 * (1 - Math.exp(-age / 0.9))), stir = 0.6 * age ** 0.75, drift = 0.82 + 0.3 * s(4) * Math.min(1, age / 3);
    const r = b.size * (0.35 + 0.65 * (1 - Math.exp(-age / 0.22))) + 0.85 * Math.sqrt(age) + 0.17 * age;
    return { x: b.x + b.dx * out + wind.x * gone * drift + s(1) * stir, y: b.y + b.dy * out + 0.16 * age + s(2) * stir * 0.45, z: b.z + b.dz * out + wind.z * gone * drift + s(3) * stir, r, a: (0.86 + 0.14 * s(5)) * Math.min(1, age / 0.05) * Math.exp(-age / (6.5 + 2.5 * s(6))) * (1 - age / SMOKE_LIFE) };
  }
  if (b.kind === 1.2) {
    if (age > 1.1) return null;
    return { x: b.x + b.dx * age, y: b.y + b.dy * age - 4.9 * age * age, z: b.z + b.dz * age, r: b.size * (0.55 + 0.9 * age), a: 0.75 * Math.min(1, age / 0.10) * (1 - age / 1.1) };
  }
  if (b.kind === 1) {
    const life = b.streak ? SPRAY_LIFE * 0.66 : SPRAY_LIFE; if (age > life) return null;
    const y = b.y + b.dy * age - 4.9 * age * age;
    if (y < -1.5) return null;
    return { x: b.x + b.dx * age + wind.x * 0.25 * age * age, y, z: b.z + b.dz * age + wind.z * 0.25 * age * age, r: b.size * (0.5 + 1.1 * Math.min(1, age)), a: 0.85 * Math.min(1, age / 0.08) * (1 - age / life) ** 0.8 };
  }
  // The tongue of flame.
  return age > 0.11 ? null : { x: b.x + b.dx * b.reach, y: b.y + b.dy * b.reach, z: b.z + b.dz * b.reach, r: b.size, a: 1 - age / 0.11 };
}

const VERTEX = /* glsl */ `
  #include <common>
  attribute vec4 aAt, aHow, aGo; varying float vStreak; varying vec2 vUv2; varying vec3 vAt; varying vec4 vHow; varying float vR;
  void main() {
    vec3 c = aAt.xyz, r = vec3(viewMatrix[0].x, viewMatrix[1].x, viewMatrix[2].x), u = vec3(viewMatrix[0].y, viewMatrix[1].y, viewMatrix[2].y);
    float t = aHow.y * 6.28; vec2 q = mat2(cos(t), sin(t), -sin(t), cos(t)) * position.xy;
    vUv2 = position.xy; vHow = aHow; vR = aAt.w; vStreak = aGo.w; q = position.xy;
    // Torn spray lies along the way it goes.
    if (aGo.w > 0.0) { vec2 d = vec2(dot(aGo.xyz, r), dot(aGo.xyz, u)); float l = length(d); d = l > 0.3 ? d / l : vec2(1.0, 0.0); q = d * position.x * mix(1.0, aGo.w, min(1.0, l / 6.0)) + vec2(-d.y, d.x) * position.y * 0.62; }
    vAt = c + (r * q.x + u * q.y) * aAt.w;
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
  }`;
const FRAGMENT = /* glsl */ `
  #include <common>
  #define NO_SHADE
  ${DAYLIGHT}
  uniform highp sampler3D uStuff; uniform sampler2D uAO; uniform mat4 uAOWas; uniform float uAOOn; uniform vec4 uKeep[4]; uniform int uKeeps; uniform vec4 uFlash; uniform float uGlow;
  varying float vStreak; varying vec2 vUv2; varying vec3 vAt; varying vec4 vHow; varying float vR;
  void main() {
    float r = length(vUv2); if (r > 1.0) discard;
    vec3 V = normalize(cameraPosition - vAt); float kind = vHow.w, age = vHow.z;
    if (kind > 1.5) { gl_FragColor = vec4(vec3(1.0, 0.55, 0.20) * 60.0 * uGlow * vHow.x, 0.0) * pow(1.0 - r, 2.0); return; }
    vec3 rt = vec3(viewMatrix[0].x, viewMatrix[1].x, viewMatrix[2].x), up = vec3(viewMatrix[0].y, viewMatrix[1].y, viewMatrix[2].y);
    vec3 n = normalize(rt * vUv2.x + up * vUv2.y + V * sqrt(max(0.0, 1.0 - r * r)));
    vec3 p = vHow.y * vec3(7.1, 3.7, 5.3) + (kind < 0.5 ? n * vR * 0.075 / (1.0 + 0.08 * age) + vec3(0.0, -0.012 * age, 0.0) : n * 0.42 + vec3(0.0, -0.25 * age, 0.0));
    vec4 s = texture(uStuff, p), s2 = texture(uStuff, p * 2.6 + 0.3), s3 = texture(uStuff, p * 7.0 + 0.7); float d = s.r * 0.50 + s2.g * 0.34 + s3.g * 0.20, ds = texture(uStuff, p + uSun * 0.035).r * 0.55 + texture(uStuff, (p + uSun * 0.02) * 2.6 + 0.3).g * 0.45;
    float a;
    if (kind < 0.5) a = clamp((d - mix(0.10, 0.84, pow(r, 1.5))) * (5.6 - 3.8 * smoothstep(0.0, 9.0, age)), 0.0, 1.0);
    else a = clamp((s.b * 0.9 + 0.2 - mix(0.25, 1.05, r)) * 3.0, 0.0, 1.0);
    // Drops and threads of water, running along its way.
    if (vStreak > 0.0) { vec3 at_ = vec3(vUv2.x * 0.10 - age * 0.10, vUv2.y * 0.42, vHow.y * 0.37); float f_ = texture(uStuff, at_).g * 0.40 + texture(uStuff, at_ * vec3(3.4, 3.1, 1.0) + 0.21).g * 0.38 + texture(uStuff, at_ * vec3(9.0, 8.0, 1.0) + 0.57).g * 0.32; a = clamp((f_ - mix(0.44, 1.02, r * r)) * 3.4, 0.0, 1.0) * 0.8; }
    a *= vHow.x;
    // It does not end in a line where it meets the deck or the side.
    if (uAOOn > 0.5 && (kind < 1.1 || kind > 1.5)) { vec4 q = uAOWas * vec4(vAt, 1.0); vec2 t = q.xy / q.w * 0.5 + 0.5; if (t.x > 0.0 && t.x < 1.0 && t.y > 0.0 && t.y < 1.0) a *= smoothstep(0.0, 0.7 * vR, texture2D(uAO, t).g - q.w); }
    // Nothing in sight is hidden by it. But a ship's own fire is a thing in sight: for a moment her smoke stands before her, and is then thin.
    for (int i = 0; i < 4; i++) { if (i >= uKeeps) break; vec3 k = uKeep[i].xyz - cameraPosition; float l = length(k); if (dot(vAt - cameraPosition, k / l) > l + uKeep[i].w) continue; float off = length(cross(-V, k)) ; if (kind > 1.1 && kind < 1.5) break; float hers = 1.0 - smoothstep(1.2, 2.4, distance(vAt, uKeep[i].xyz) / uKeep[i].w); a *= mix(0.012 + (kind < 0.5 ? 0.26 * exp(-age / 0.22) + mix(0.16 * exp(-age / 4.0) * smoothstep(0.46, 0.72, s2.g), (0.62 * exp(-age / 0.9) + 0.30 * exp(-age / 5.0)) * smoothstep(0.30, 0.66, d), hers) * (1.0 - r * r) : 0.0), 1.0, smoothstep(uKeep[i].w * 0.75, uKeep[i].w * 1.5 + 2.0, off)); }
    a *= smoothstep(0.6, 3.0, length(cameraPosition - vAt));
    float wrap = 0.5 + 0.5 * dot(n, uSun), self = exp(-5.5 * max(0.0, ds - 0.40)), under = smoothstep(-0.75, 0.65, n.y + 0.5 * (d - 0.45)), deep = smoothstep(0.24, 0.60, d), back = pow(max(dot(-V, uSun), 0.0), 4.0) * (1.0 - a);
    vec3 alb = kind < 0.5 ? mix(vec3(0.66, 0.62, 0.55), vec3(0.80, 0.80, 0.79), smoothstep(0.0, 3.0, age)) : vec3(0.88);
    // White where the sun strikes it, and dirty beneath and in its folds, where neither sun nor sky comes.
    float dirt = kind < 0.5 ? mix(0.30, 1.0, under) * mix(0.62, 1.0, deep) : 1.0;
    vec3 c = alb * (skyIrr(normalize(n + vec3(0.0, 0.35, 0.0))) * (kind < 0.5 ? 0.92 : 0.72 + 0.28 * n.y) * dirt + uSunE * ((kind < 0.5 ? 0.05 : 0.12) + 0.88 * wrap * wrap * self * mix(0.45, 1.0, under) + 0.9 * back)) / PI;
    vec3 f = uFlash.xyz - vAt; c += vec3(1.0, 0.62, 0.30) * uFlash.w * (kind < 0.5 ? 1.4 : 0.0) / (dot(f, f) + 3.0);
    // Lit from within by the charge still burning, through the thin places first.
    if (kind < 0.5) c += vec3(1.0, 0.42, 0.12) * uGlow * (26.0 * exp(-age / 0.045) + 5.0 * exp(-age / 0.13) * (1.3 - d) * (1.0 - r * r));
    gl_FragColor = vec4(airBetween(c, vAt) * a, a);
  }`;

export class Smoke {
  readonly mesh: THREE.Mesh;
  private bits: Bit[] = []; private readonly at = new Float32Array(MOST * 4); private readonly how = new Float32Array(MOST * 4); private readonly go = new Float32Array(MOST * 4);
  private readonly falls: { x: number; z: number; born: number }[] = []; private lit: { x: number; y: number; z: number; t: number } | null = null;
  /** Falls of shot whose foam is still to be laid on the water (water coordinates). */
  /** How much brighter a flash is to an eye in the dark. */
  glow = 1;
  private owed = 0; private told = 0;
  readonly churned: { x: number; z: number }[] = [];
  private readonly g: THREE.InstancedBufferGeometry; private readonly u;
  constructor(private readonly light: Light, stuff: THREE.Data3DTexture | THREE.Texture) {
    const g = this.g = new THREE.InstancedBufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute("aAt", new THREE.InstancedBufferAttribute(this.at, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute("aHow", new THREE.InstancedBufferAttribute(this.how, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute("aGo", new THREE.InstancedBufferAttribute(this.go, 4).setUsage(THREE.DynamicDrawUsage));
    g.instanceCount = 0;
    this.u = { ...light.u, uStuff: { value: stuff }, uKeep: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uKeeps: { value: 0 }, uGlow: { value: 1 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }

  /** A gun fired: its muzzle (water coordinates, m), the way it points (a unit vector) and its bore (m). */
  gun(p: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }, bore: number, t: number): void {
    const big = Math.max(0.6, Math.min(1.5, bore / 0.12)), seed = (p.x * 13.7 + p.z * 7.3 + t) % 97, late = 0.22 * Math.abs(Math.sin(seed * 5.1));
    for (let i = 0; i < 11; i++) {
      const k = (i + 0.4) / 11, w = 0.10 * k, a = Math.sin(seed + i * 2.4) * w, b = Math.cos(seed * 1.7 + i * 3.9) * w * 0.6;
      this.bits.push({ kind: 0, ...p, dx: d.x - d.z * a, dy: d.y + b + 0.02, dz: d.z + d.x * a, reach: big * (1.2 + 9.5 * k ** 1.25), size: big * (0.55 + 1.25 * k), born: t + late, seed: seed + i * 1.37, k });
    }
    for (let i = 0; i < 3; i++) this.bits.push({ kind: 2, ...p, dx: d.x, dy: d.y, dz: d.z, reach: big * (0.4 + 0.8 * i), size: big * (0.75 - 0.13 * i), born: t + late, seed: seed + i, k: i });
    if (!this.lit || t - this.lit.t > 0.5) this.lit = { x: p.x + d.x * 1.5, y: p.y, z: p.z + d.z * 1.5, t: t + late };
  }

  /** The water a hull throws off as she goes: at her bow, and less of it down her side. Water coordinates; `f` the way she heads. */
  wash(p: { x: number; z: number }, f: { x: number; z: number }, length: number, beam: number, speed: number, height: (x: number, z: number) => number, shift: { x: number; z: number }, t: number, dt: number): void {
    if (dt <= 0) return;
    // The sea slaps along her even when she lies still.
    this.owed += Math.min(0.2, dt) * Math.min(100, 12 + 18 * speed);
    for (; this.owed >= 1; this.owed--) {
      const r = (i: number) => { const v = Math.sin((this.told = (this.told + 1) % 1e5) * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
      const bow = r(1) < 0.5, s = r(2) < 0.5 ? 1 : -1, a = bow ? length * (0.485 - 0.10 * r(3) ** 1.6) : length * (0.38 - 0.86 * r(4)), y = s * 0.5 * beam * (1 - (Math.abs(2 * a) / length) ** (a > 0 ? 2.6 : 5)) ** 0.62, x = p.x + f.x * a - f.z * y, z = p.z + f.z * a + f.x * y, up = bow ? 0.9 + (0.45 + 0.75 * r(5)) * speed : 1.1 + 1.0 * r(5) + 0.15 * speed, out = s * (bow ? 0.45 + 0.4 * r(6) : 0.25) * speed * 0.6;
      this.bits.push({ kind: 1.2, x, y: height(x + shift.x, z + shift.z) - 0.1, z, dx: f.x * speed * 0.55 - f.z * out, dy: up, dz: f.z * speed * 0.55 + f.x * out, reach: 0, size: (bow ? 0.26 + 0.30 * r(7) : 0.26 + 0.26 * r(7)) * Math.min(1.3, 0.55 + speed / 6), born: t - r(8) * dt, seed: r(9) * 90, k: 1 });
    }
  }

  /** Shot falling (water coordinates), `age` s ago; the same fall is told in many frames and thrown up once. */
  fall(x: number, z: number, height: () => number, age: number, t: number, kind: string): boolean {
    const born = t - age;
    if (this.falls.some((f) => Math.abs(f.born - born) < 0.8 && Math.hypot(f.x - x, f.z - z) < 7)) return false;
    this.falls.push({ x, z, born }); if (this.falls.length > 200) this.falls.shift();
    if (age > 1.5) return false;
    const y = height(), seed = (x * 3.1 + z * 5.7) % 89, high = kind === "splash" ? 11.5 : kind === "graze" ? 8 : 0;
    if (kind === "strike" || kind === "earth") { for (let i = 0; i < 4; i++) this.bits.push({ kind: 0, x, y, z, dx: Math.sin(seed + i * 2), dy: 0.2, dz: Math.cos(seed + i * 2), reach: 0.7, size: 0.35, born: born + 0.2, seed: seed + i, k: 1 }); return true; }
    this.churned.push({ x, z });
    for (let i = 0; i < 10; i++) { const k = i / 9, a = seed + i * 2.4; this.bits.push({ kind: 1, x, y: y - 0.3, z, dx: Math.sin(a) * (1.7 - 1.3 * k), dy: high * (0.35 + 0.65 * k), dz: Math.cos(a) * (1.7 - 1.3 * k), reach: 0, size: 0.75 - 0.4 * k, born, seed: seed + i, k }); }
    return true;
  }

  /**
   * A fresh gale's spray: a sea meets her weather bow every few seconds and goes up in a sheet that the wind carries over her, and the tops of
   * the steeper seas are blown off in spindrift. None below force 6. Thin enough at her deck to see through.
   */
  weather(t: number, own: { x: number; z: number; heading: number; length: number; beam: number; speed: number }, shift: { x: number; z: number }, wind: { x: number; z: number }, force: number, eye: { x: number; z: number }, height: (x: number, z: number) => number): void {
    if (force < 5.6) return;
    const hard = Math.min(1, (force - 5) / 3), r = (i: number) => { const v = Math.sin((this.told = (this.told + 1) % 1e5) * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
    const w = Math.hypot(wind.x, wind.z) || 1, a = (own.heading * Math.PI) / 180, f = { x: Math.sin(a), z: -Math.cos(a) }, out = { x: -f.z, z: f.x }, s = wind.x * out.x + wind.z * out.z > 0 ? -1 : 1;
    if (t > this.nextSea || t < this.nextSea - 20) {
      this.nextSea = t + 3 + 5 * r(1);
      const at = own.length * (0.34 + 0.12 * r(2)), big = hard * (0.55 + 0.45 * r(3)) * Math.min(1, 0.45 + own.speed / 5), n = Math.round(130 * big);
      for (let i = 0; i < n; i++) {
        const along = at + (r(4) - 0.5) * 5, y = s * own.beam * (0.30 + 0.12 * r(5)), x = own.x + f.x * along + out.x * y, z = own.z + f.z * along + out.z * y;
        this.bits.push({ kind: 1, x: x - shift.x, y: 0.2, z: z - shift.z, dx: s * out.x * 2.2 * r(6) + f.x * own.speed + (wind.x / w) * 2, dy: (5 + 9 * r(7) ** 1.4) * (0.55 + 0.45 * big), dz: s * out.z * 2.2 * r(6) + f.z * own.speed + (wind.z / w) * 2, reach: 0, size: 0.35 + 0.8 * r(8), born: t + 0.45 * r(9), seed: r(10) * 90, k: 1, streak: 1.7 + 1.2 * r(18) });
      }
    }
    for (this.drift += (t - this.driftAt > 0 && t - this.driftAt < 1 ? t - this.driftAt : 0) * 26 * Math.max(0, hard - 0.3); this.drift >= 1; this.drift--) {
      const b = r(11) * 2 * Math.PI, d = 14 + 90 * r(12) ** 0.7, x = eye.x + Math.cos(b) * d, z = eye.z + Math.sin(b) * d, up = height(x, z); if (up < 0.35) continue;
      for (let i = 0; i < 3; i++) this.bits.push({ kind: 1, x: x - shift.x + (r(13) - 0.5) * 3, y: up, z: z - shift.z + (r(14) - 0.5) * 3, dx: wind.x * 0.55, dy: 1.2 + 1.4 * r(15), dz: wind.z * 0.55, reach: 0, size: 0.4 + 0.6 * r(16), born: t + 0.1 * i, seed: r(17) * 90, k: 1, streak: 2.4 + 1.4 * r(18) });
    }
    this.driftAt = t;
  }
  private nextSea = 0; private drift = 0; private driftAt = 0;

  clear(): void { this.bits = []; this.falls.length = 0; this.churned.length = 0; this.lit = null; }

  /** Bring it on: `shift` the scene's place of the water's origin, the wind (m/s), the eye, and what is in sight and must not be hidden. */
  update(t: number, shift: { x: number; z: number }, wind: { x: number; z: number }, eye: THREE.Vector3, keep: readonly { x: number; y: number; z: number; r: number }[]): void {
    const live: { x: number; y: number; z: number; r: number; a: number; b: Bit; d: number; age: number }[] = [];
    this.bits = this.bits.filter((b) => {
      const age = t - b.born;
      if (age < 0) return age > -90; // the picture runs behind the newest frame, by some seconds after a jump
      const p = bitAt(b, age, wind);
      if (!p) return false;
      const x = p.x + shift.x, z = p.z + shift.z; live.push({ ...p, x, z, b, age, d: (x - eye.x) ** 2 + (p.y - eye.y) ** 2 + (z - eye.z) ** 2 });
      return true;
    });
    live.sort((a, b) => b.d - a.d);
    const n = Math.min(MOST, live.length);
    live.slice(live.length - n).forEach((p, i) => { this.at.set([p.x, p.y, p.z, p.r], i * 4); this.how.set([p.a, p.b.seed % 10, p.age, p.b.kind], i * 4); this.go.set(p.b.streak ? [p.b.dx + wind.x * 0.5 * p.age, p.b.dy - 9.8 * p.age, p.b.dz + wind.z * 0.5 * p.age, p.b.streak] : [0, 0, 0, 0], i * 4); });
    this.g.instanceCount = n; this.mesh.visible = n > 0;
    (this.g.getAttribute("aAt") as THREE.BufferAttribute).needsUpdate = true; (this.g.getAttribute("aHow") as THREE.BufferAttribute).needsUpdate = true; (this.g.getAttribute("aGo") as THREE.BufferAttribute).needsUpdate = true;
    this.u.uGlow!.value = this.glow;
    this.u.uKeeps!.value = Math.min(4, keep.length); keep.slice(0, 4).forEach((k, i) => (this.u.uKeep!.value as THREE.Vector4[])[i]!.set(k.x, k.y, k.z, k.r));
    const f = this.light.u.uFlash!.value as THREE.Vector4, age = this.lit ? t - this.lit.t : 9;
    if (this.lit && age >= 0 && age < 0.5) f.set(this.lit.x + shift.x, this.lit.y, this.lit.z + shift.z, 420 * this.glow * Math.exp(-age / 0.075)); else f.w = 0;
  }
}
