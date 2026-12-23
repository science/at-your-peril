/** The finishing of the inn's harbour (T208): the light's true range brought down to a screen's, as tools/deck/src/fine/finish.ts does it, but into a texture, still linear, and with an opening of the eye reckoned from the hour and not from the picture. */
import * as THREE from "three";
import { Pass, target } from "../../../deck/src/fine/pass.ts";

const DOWN = /* glsl */ `uniform sampler2D uIn; uniform vec2 uE; uniform float uFirst; void main() { vec3 s = vec3(0.0); for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1) * 2.0 - 1.0; vec3 c = min(texture(uIn, vUv + o * uE).rgb, vec3(400.0)); s += uFirst > 0.0 ? c / (1.0 + uFirst * max(c.r, max(c.g, c.b))) : c; } out0 = vec4(s * 0.25, 1.0); }`;
const UP = /* glsl */ `uniform sampler2D uIn, uOver; uniform vec2 uE; void main() { vec3 s = 0.25 * texture(uIn, vUv).rgb; for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1) * 2.0 - 1.0; s += 0.1875 * texture(uIn, vUv + o * uE).rgb; } out0 = vec4(mix(texture(uOver, vUv).rgb, s, 0.60), 1.0); }`;
const SHOW = /* glsl */ `
  uniform sampler2D uIn, uGlare; uniform float uShown, uGrey, uGlareK; uniform vec3 uBalance;
  #define saturate(a) clamp(a, 0.0, 1.0)
  ${THREE.ShaderChunk.tonemapping_pars_fragment}
  void main() {
    vec3 c = mix(texture(uIn, vUv).rgb, texture(uGlare, vUv).rgb, uGlareK) * uShown * uBalance;
    c = mix(c, dot(c, vec3(0.15, 0.55, 0.30)) * vec3(0.70, 0.90, 1.30), uGrey * (1.0 - smoothstep(0.003, 0.05, c.r - c.b)));
    c = AgXToneMapping(max(c, 0.0));
    vec3 v = pow(max(c, 0.0), vec3(1.22 / 2.2)); float l = dot(v, vec3(0.2126, 0.7152, 0.0722)); c = pow(clamp(l + 1.28 * (v - l), 0.0, 1.0), vec3(2.2));
    out0 = vec4(c, 1.0);
  }`;

export interface Part { x: number; y: number; w: number; h: number }
export class Look {
  scene!: THREE.WebGLRenderTarget; out!: THREE.WebGLRenderTarget; private downs: THREE.WebGLRenderTarget[] = []; private ups: THREE.WebGLRenderTarget[] = [];
  private readonly down = new Pass(DOWN, { uIn: { value: null }, uE: { value: new THREE.Vector2() }, uFirst: { value: 0 } }); private readonly up = new Pass(UP, { uIn: { value: null }, uOver: { value: null }, uE: { value: new THREE.Vector2() } }); private readonly show: Pass;
  constructor(shown: { value: unknown }) { this.show = new Pass(SHOW, { uIn: { value: null }, uGlare: { value: null }, uShown: shown, uGrey: { value: 0 }, uGlareK: { value: 0.07 }, uBalance: { value: new THREE.Vector3(1, 1, 1) } }); }
  /** How large the scene itself is drawn, of the picture's own size: on a tall picture somewhat less, and brought up in the finishing. */
  scale = 1; private asked = "";
  size(W: number, H: number): void {
    const key = `${W} ${H}`; if (key === this.asked) return; this.dispose(); this.asked = key; this.scale = H > 1200 ? 0.8 : 1; const w = Math.round(W * this.scale), h = Math.round(H * this.scale);
    this.scene = target(w, h, { samples: 4, depthBuffer: true }); this.out = target(W, H); this.downs = []; this.ups = [];
    for (let i = 1, x = w >> 1, y = h >> 1; i <= 6 && Math.min(x, y) > 6; i++, x >>= 1, y >>= 1) { this.downs.push(target(x, y)); this.ups.push(target(x, y)); }
  }
  /** `sun` is the colour of the sun's light, `k` how far the eye takes it for white; `grey` how much of its colour the eye has lost. */
  set(sun: THREE.Vector3, k: number, grey: number): void { const l = 0.2126 * sun.x + 0.7152 * sun.y + 0.0722 * sun.z, f = (v: number) => (l > 0 && v > 0 ? Math.min(2.4, (l / v) ** k) : 1), r = f(sun.x), g = f(sun.y), b = f(sun.z), n = 0.2126 * r + 0.7152 * g + 0.0722 * b; (this.show.u.uBalance!.value as THREE.Vector3).set(r / n, g / n, b / n); this.show.u.uGrey!.value = grey; }
  finish(r: THREE.WebGLRenderer, part: Part): THREE.Texture {
    const cut = (t: THREE.WebGLRenderTarget) => { const k = t.width / this.scene.width, m = 3; t.scissorTest = true; t.scissor.set(Math.max(0, Math.floor(part.x * k) - m), Math.max(0, Math.floor(part.y * k) - m), Math.ceil(part.w * k) + 2 * m, Math.ceil(part.h * k) + 2 * m); return t; };
    let from: THREE.WebGLRenderTarget = this.scene; const d = this.down.u;
    this.downs.forEach((g, i) => { d.uIn!.value = from.texture; (d.uE!.value as THREE.Vector2).set(1 / from.width, 1 / from.height); d.uFirst!.value = i ? 0 : 0.06 * (this.show.u.uShown!.value as number); this.down.to(r, cut(g)); from = g; });
    let over = this.downs.at(-1)!; for (let i = this.downs.length - 2; i >= 0; i--) { const u = this.up.u, g = this.ups[i]!; u.uIn!.value = over.texture; u.uOver!.value = this.downs[i]!.texture; (u.uE!.value as THREE.Vector2).set(1 / over.width, 1 / over.height); this.up.to(r, cut(g)); over = g; }
    this.show.u.uIn!.value = this.scene.texture; this.show.u.uGlare!.value = over.texture; this.show.to(r, cut(this.out)); return this.out.texture;
  }
  dispose(): void { this.asked = ""; for (const t of [this.scene, this.out, ...this.downs, ...this.ups]) t?.dispose(); }
}
