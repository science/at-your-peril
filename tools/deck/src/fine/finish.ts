/**
 * The finishing of the picture (docs/design/the-naval-view.md): the scene drawn in the light's true range, the corners darkened where
 * the sky cannot reach, the glare round what is very bright, an exposure that follows the eye, and the whole brought down to what a
 * screen can show.
 */
import * as THREE from "three";
import { NOISE } from "./glsl.ts";
import { Pass, target } from "./pass.ts";
import type { Light } from "./light.ts";

const CORNERS = /* glsl */ `
  uniform highp sampler2D uDepth; uniform mat4 uBack; uniform vec2 uSize; uniform float uReach, uFocal; uniform bool uReversed; ${NOISE}
  vec3 at(vec2 uv) { float d = textureLod(uDepth, uv, 0.0).r; vec4 p = uBack * vec4(uv * 2.0 - 1.0, uReversed ? d : d * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
  void main() {
    vec3 p = at(vUv); float z = -p.z;
    if (!(z > 0.0 && z < 60000.0)) z = 60000.0; // the sky: as far as the picture can say
    if (z > 90.0) { out0 = vec4(1.0, z, 0.0, 1.0); return; }
    vec2 e = 1.0 / uSize; vec3 r = at(vUv + vec2(e.x, 0)) - p, l = p - at(vUv - vec2(e.x, 0)), u = at(vUv + vec2(0, e.y)) - p, d = p - at(vUv - vec2(0, e.y));
    vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
    float turn = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), jump = fract(52.98 * fract(dot(gl_FragCoord.yx, vec2(0.0711056, 0.00983715)))), far = min(uReach * uFocal / z, 0.22), hid = 0.0;
    p += n * 0.004 * z * 0.5;
    for (int i = 0; i < 14; i++) {
      float a = turn + float(i) * 2.3999632, q = (float(i) + 0.3 + jump * 0.7) / 14.0; vec2 s = vUv + vec2(cos(a), sin(a) * uSize.x / uSize.y) * q * q * far;
      vec3 v = at(s) - p; float dd = dot(v, v), nn = dot(v, n) / sqrt(dd + 1e-6);
      hid += max(0.0, nn - 0.10) * smoothstep(uReach * uReach * 1.6, 0.0, dd);
    }
    out0 = vec4(clamp(1.0 - 2.1 * hid / 14.0, 0.0, 1.0), z, 0.0, 1.0);
  }`;
const SMOOTH = /* glsl */ `
  uniform sampler2D uIn; uniform vec2 uStep;
  void main() { vec4 c = texture(uIn, vUv); float s = c.r, w = 1.0; for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 q = texture(uIn, vUv + uStep * float(i)).rg; float k = exp(-abs(q.g - c.g) / (0.02 * c.g + 0.01)) * exp(-float(i * i) / 7.0); s += q.r * k; w += k; } out0 = vec4(s / w, c.g, 0.0, 1.0); }`;
const DOWN = /* glsl */ `
  uniform sampler2D uIn; uniform vec2 uE; uniform bool uFirst;
  vec3 g(vec2 o) { vec3 c = min(texture(uIn, vUv + o * uE).rgb, vec3(400.0)); return uFirst ? c / (1.0 + 0.06 * max(c.r, max(c.g, c.b))) : c; }
  void main() { out0 = vec4(0.25 * g(vec2(0)) * 0.5 + 0.125 * (g(vec2(-1, -1)) + g(vec2(1, -1)) + g(vec2(-1, 1)) + g(vec2(1, 1))) + 0.0625 * (g(vec2(-2, 0)) + g(vec2(2, 0)) + g(vec2(0, -2)) + g(vec2(0, 2))) + 0.03125 * (g(vec2(-2, -2)) + g(vec2(2, -2)) + g(vec2(-2, 2)) + g(vec2(2, 2))), 1.0); }`;
const UP = /* glsl */ `
  uniform sampler2D uIn, uOver; uniform vec2 uE;
  void main() { vec3 s = vec3(0.0); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) s += texture(uIn, vUv + vec2(x, y) * uE).rgb * float((2 - abs(x)) * (2 - abs(y))) / 16.0; out0 = vec4(mix(texture(uOver, vUv).rgb, s, 0.62), 1.0); }`;
const EYE = /* glsl */ `
  uniform sampler2D uIn, uWas; uniform float uK; uniform vec2 uLimits; uniform float uDim, uHold, uMelt; uniform sampler2D uHeld;
  void main() {
    float s = 0.0, w = 0.0;
    for (int y = 0; y < 16; y++) for (int x = 0; x < 24; x++) { vec2 q = (vec2(x, y) + 0.5) / vec2(24.0, 16.0); float l = dot(textureLod(uIn, q, 0.0).rgb, vec3(0.2126, 0.7152, 0.0722)), k = 1.0 - 0.6 * length(q - 0.5); s += log2(max(l, 1e-5)) * k; w += k; }
    // The eye makes up most of a difference in light and not all: a grey day stays grey, and dusk dusk.
    float l = exp2(s / w), want = clamp(0.36 / pow(l, 0.86), uLimits.x, uLimits.y) * uDim, was = texelFetch(uWas, ivec2(0), 0).r;
    // One sky melting into another in a different measure of light: from the opening it had, in that measure, to the opening it wants.
    if (uMelt < 1.0) { out0 = vec4(exp2(mix(log2(max(1e-6, uHold * texelFetch(uHeld, ivec2(0), 0).r)), log2(want), uMelt)), 0.0, 0.0, 1.0); return; }
    out0 = vec4(was > 0.0 ? mix(was, want, uK) : want, 0.0, 0.0, 1.0);
  }`;
const SHOW = /* glsl */ `
  uniform sampler2D uIn, uGlare, uEye; uniform vec2 uPx; uniform float uGlareK, uT, uGrey; uniform vec3 uBalance; ${NOISE}
  // The curve that brings the light's range into the screen's is three.js's own AgX, taken from its shader library as it stands
  // (MIT, copyright three.js authors): bright colours pale as they do in the eye and on film, and do not burn.
  #define saturate(a) clamp(a, 0.0, 1.0)
  ${THREE.ShaderChunk.tonemapping_pars_fragment}
  void main() {
    vec3 c = texture(uIn, vUv).rgb;
    c = mix(c, texture(uGlare, vUv).rgb, uGlareK) * texelFetch(uEye, ivec2(0), 0).r;
    c *= uBalance;
    // By night the eye sees little colour, and what there is is blue.
    c = mix(c, dot(c, vec3(0.15, 0.55, 0.30)) * vec3(0.70, 0.90, 1.30), uGrey * (1.0 - smoothstep(0.02, 0.30, c.r - c.b))); // lamplight is bright enough for the eye to see its colour
    vec2 q = vUv - 0.5; c *= 1.0 - 0.32 * dot(q, q);
    c = AgXToneMapping(c);
    // A little more depth and colour than the plain curve.
    vec3 v = pow(max(c, 0.0), vec3(1.22 / 2.2)); float l = dot(v, vec3(0.2126, 0.7152, 0.0722)); c = pow(clamp(l + 1.28 * (v - l), 0.0, 1.0), vec3(2.2));
    c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
    out0 = vec4(c + (h21(gl_FragCoord.xy + fract(uT) * 91.0) - 0.5) / 255.0, 1.0);
  }`;

export class Finish {
  private scene!: THREE.WebGLRenderTarget; private glare: THREE.WebGLRenderTarget[] = []; private ups: THREE.WebGLRenderTarget[] = []; private ao: THREE.WebGLRenderTarget[] = [];
  private readonly eyes = [0, 1].map(() => target(1, 1, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }));
  private readonly corners: Pass; private readonly smooth: Pass; private readonly down: Pass; private readonly up: Pass; private readonly eye: Pass; private readonly show: Pass;
  private flip = 0; private w = 0; private h = 0; private begun = false; private had = 0;
  /** How fine a picture: 1 all, 0.75 or less for a slower card. */
  scale = 1; samples = 4; aoOn = true;

  constructor(private readonly r: THREE.WebGLRenderer, private readonly light: Light) {
    this.corners = new Pass(CORNERS, { uDepth: { value: null }, uBack: { value: new THREE.Matrix4() }, uSize: { value: new THREE.Vector2() }, uReach: { value: 1.3 }, uFocal: { value: 1 }, uReversed: { value: r.capabilities.reversedDepthBuffer } });
    this.smooth = new Pass(SMOOTH, { uIn: { value: null }, uStep: { value: new THREE.Vector2() } });
    this.down = new Pass(DOWN, { uIn: { value: null }, uE: { value: new THREE.Vector2() }, uFirst: { value: false } });
    this.up = new Pass(UP, { uIn: { value: null }, uOver: { value: null }, uE: { value: new THREE.Vector2() } });
    this.eye = new Pass(EYE, { uIn: { value: null }, uWas: { value: null }, uK: { value: 1 }, uLimits: { value: new THREE.Vector2(0.02, 60) }, uDim: { value: 1 }, uHold: { value: 1 }, uMelt: { value: 1 }, uHeld: { value: null } });
    this.show = new Pass(SHOW, { uIn: { value: null }, uGlare: { value: null }, uEye: { value: null }, uPx: { value: new THREE.Vector2() }, uGlareK: { value: 0.04 }, uT: { value: 0 }, uGrey: { value: 0 }, uBalance: { value: new THREE.Vector3(1, 1, 1) } });
  }

  /** How dark the eye is left in the dark (1 by day), and how much of its colour it loses. */
  dark(dim: number, grey: number): void { this.eye.u.uDim!.value = dim; this.show.u.uGrey!.value = grey; }
  /** The eye takes a part of a red light for white, so that at sundown what the sky lights looks blue. */
  balance(sun: THREE.Vector3, k: number): void { const l = 0.2126 * sun.x + 0.7152 * sun.y + 0.0722 * sun.z, f = (v: number) => (l > 0 && v > 0 ? Math.min(3, (l / v) ** k) : 1), r = f(sun.x), g = f(sun.y), b = f(sun.z), n = 0.2126 * r + 0.7152 * g + 0.0722 * b; (this.show.u.uBalance!.value as THREE.Vector3).set(r / n, g / n, b / n); }
  /** Let the eye open afresh at the next picture, and not come to it slowly: for a new sky whose light is in another measure. */
  begin(): void { this.begun = false; }
  /** Keep the eye as it is now, to go from there when the sky melts into one in another measure of light. */
  hold(): void { const e = this.eye.u; this.held ??= target(1, 1, { type: THREE.FloatType }); e.uWas!.value = this.eyes[this.flip]!.texture; e.uK!.value = 0; e.uMelt!.value = 1; this.eye.to(this.r, this.held); e.uHeld!.value = this.held.texture; }
  private held: THREE.WebGLRenderTarget | null = null;
  /** How far that melting has gone (1 = done), and how many times stronger the old sky had to be made. */
  melting(t: number, k: number): void { this.eye.u.uMelt!.value = t; this.eye.u.uHold!.value = 1 / k; }
  /** The exposure as last found: one pixel. */
  get eyeNow(): THREE.Texture { return this.eyes[this.flip]!.texture; }

  private size(): void {
    const s = this.r.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(2, Math.round(s.x * this.scale)), h = Math.max(2, Math.round(s.y * this.scale));
    if (w === this.w && h === this.h && this.samples === this.had) return;
    this.w = w; this.h = h; this.had = this.samples;
    for (const t of [this.scene, ...this.glare, ...this.ups, ...this.ao]) t?.dispose();
    this.scene = target(w, h, { samples: this.samples, depthBuffer: true, depthTexture: new THREE.DepthTexture(w, h, THREE.FloatType) });
    this.ao = [0, 1].map(() => target(w >> 1, h >> 1));
    this.glare = []; this.ups = [];
    for (let i = 1, x = w >> 1, y = h >> 1; i <= 7 && Math.min(x, y) > 4; i++, x >>= 1, y >>= 1) { this.glare.push(target(x, y, { format: THREE.RGBAFormat })); this.ups.push(target(x, y)); }
  }

  draw(scene: THREE.Scene, camera: THREE.PerspectiveCamera, dt: number, t: number, mark: (name: string) => void): void {
    this.size();
    const r = this.r, tone = r.toneMapping;
    r.toneMapping = THREE.NoToneMapping;
    r.setRenderTarget(this.scene);
    r.clear();
    mark("scene");
    r.render(scene, camera);
    this.light.u.uAOOn!.value = this.aoOn ? 1 : 0;
    if (this.aoOn) {
      mark("corners");
      const c = this.corners.u, [a, b] = this.ao as [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
      c.uDepth!.value = this.scene.depthTexture; (c.uBack!.value as THREE.Matrix4).copy(camera.projectionMatrixInverse); (c.uSize!.value as THREE.Vector2).set(a.width, a.height); c.uFocal!.value = camera.projectionMatrix.elements[0]! * 0.5;
      this.corners.to(r, a);
      this.smooth.u.uIn!.value = a.texture; (this.smooth.u.uStep!.value as THREE.Vector2).set(1 / a.width, 0); this.smooth.to(r, b);
      this.smooth.u.uIn!.value = b.texture; (this.smooth.u.uStep!.value as THREE.Vector2).set(0, 1 / a.height); this.smooth.to(r, a);
      this.light.u.uAO!.value = a.texture;
      (this.light.u.uAOWas!.value as THREE.Matrix4).multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    }
    mark("finish");
    let from = this.scene.texture, fw = this.w, fh = this.h;
    this.glare.forEach((g, i) => { const d = this.down.u; d.uIn!.value = from; (d.uE!.value as THREE.Vector2).set(1 / fw, 1 / fh); d.uFirst!.value = i === 0; this.down.to(r, g); from = g.texture; fw = g.width; fh = g.height; });
    const e = this.eye.u, mid = this.glare[Math.min(4, this.glare.length - 1)]!;
    e.uIn!.value = mid.texture; e.uWas!.value = this.eyes[this.flip]!.texture; e.uK!.value = this.begun ? 1 - Math.exp(-dt / 0.7) : 1; this.begun = true;
    this.eye.to(r, this.eyes[1 - this.flip]!); this.flip = 1 - this.flip;
    let over = this.glare.at(-1)!;
    for (let i = this.glare.length - 2; i >= 0; i--) { const u = this.up.u, g = this.ups[i]!; u.uIn!.value = over.texture; u.uOver!.value = this.glare[i]!.texture; (u.uE!.value as THREE.Vector2).set(1 / over.width, 1 / over.height); this.up.to(r, g); over = g; }
    const s = this.show.u; s.uIn!.value = this.scene.texture; s.uGlare!.value = over.texture; s.uEye!.value = this.eyes[this.flip]!.texture; s.uT!.value = t % 100;
    this.show.to(r, null);
    mark("");
    r.toneMapping = tone;
  }

  /** How bright the picture is being taken to be; read back from the card, so for tests and measures only. */
  exposure(): number { const b = new Float32Array(4); this.r.readRenderTargetPixels(this.eyes[this.flip]!, 0, 0, 1, 1, b); return b[0]!; }
}
