/**
 * The sky, reckoned and not painted (docs/design/the-naval-view.md): sunlight scattered by the air and the haze, and fair-weather
 * cloud as a true volume lit by the same sun. The whole of it is drawn into a panorama, a tile at a time, so that a picture that
 * would cost tens of milliseconds costs a fraction of one in each frame. From the panorama come the dome that is seen, what the
 * sea reflects, the light on every surface, and the colour of the haze in each direction.
 */
import * as THREE from "three";
import { AIR, NOISE, PANORAMA } from "./glsl.ts";
import { Pass, target } from "./pass.ts";

const W = 8192, H = 2048, COLS = 16, ROWS = 16;
/** The sun above the air, in the picture's own units: everything else is reckoned from it. */
export const SUN_E = 20;

// The air here and below is Hillaire's method (2020), and close to his own sample code (MIT): see `AIR` in glsl.ts.
const TRANSMITTANCE = /* glsl */ `
  ${AIR}
  void main() {
    float x = vUv.x * 2.0 - 1.0, mu = sign(x) * x * x, r = RG + vUv.y * vUv.y * (RT - RG);
    vec3 p = vec3(0.0, r, 0.0), d = vec3(sqrt(max(0.0, 1.0 - mu * mu)), mu, 0.0), sum = vec3(0.0), sr, ext; float sm;
    float L = toShell(p, d, RT), dt = L / 48.0;
    for (int i = 0; i < 48; i++) { airAt(max(0.0, length(p + d * (float(i) + 0.5) * dt) - RG), sr, sm, ext); sum += ext * dt; }
    out0 = vec4(exp(-sum) * (meetsEarth(p, d) ? 0.0 : 1.0), 1.0);
  }`;

/** Light scattered more than once, taken as the same from every side. */
const MULTIPLE = /* glsl */ `
  ${AIR}
  uniform sampler2D uTran;
  void main() {
    float muS = vUv.x * 2.0 - 1.0, r = RG + vUv.y * (RT - RG) + 0.01;
    vec3 p = vec3(0.0, r, 0.0), s = vec3(sqrt(max(0.0, 1.0 - muS * muS)), muS, 0.0), L2 = vec3(0.0), F = vec3(0.0);
    for (int i = 0; i < 64; i++) {
      float z = 1.0 - (float(i) + 0.5) / 32.0, a = float(i) * 2.39996, q = sqrt(1.0 - z * z);
      vec3 d = vec3(q * cos(a), z, q * sin(a));
      float g = toShell(p, d, RG), L = meetsEarth(p, d) ? g : toShell(p, d, RT), dt = L / 20.0;
      vec3 T = vec3(1.0);
      for (int k = 0; k < 20; k++) {
        vec3 x = p + d * (float(k) + 0.5) * dt, sr, ext; float sm, R = length(x);
        airAt(max(0.0, R - RG), sr, sm, ext);
        vec3 st = exp(-ext * dt), sc = sr + sm, part = (1.0 - st) / max(ext, 1e-6);
        F += T * sc * part / 64.0;
        L2 += T * sc * part * texture(uTran, tranUv(R, dot(x, s) / R)).rgb / (4.0 * PI) / 64.0;
        T *= st;
      }
      if (meetsEarth(p, d)) { vec3 x = normalize(p + d * L); L2 += T * texture(uTran, tranUv(RG, dot(x, s))).rgb * max(0.0, dot(x, s)) * 0.06 / PI / 64.0; }
    }
    out0 = vec4(L2 / (1.0 - F), 1.0);
  }`;

/** The stuff of clouds, tiling: billows in red, finer and finer cells after it. */
const CLOUD_STUFF = /* glsl */ `
  ${NOISE}
  uniform float uZ;
  float cells(vec3 p, float n) {
    p *= n; vec3 i = floor(p), f = fract(p); float m = 1.0;
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
      vec3 g = vec3(x, y, z), q = g + h33(mod(i + g, n) + n * 7.0) - f; m = min(m, dot(q, q));
    }
    return 1.0 - sqrt(m);
  }
  float grad(vec3 p, float n) {
    p *= n; vec3 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); float s = 0.0;
    for (int x = 0; x <= 1; x++) for (int y = 0; y <= 1; y++) for (int z = 0; z <= 1; z++) {
      vec3 g = vec3(x, y, z), w = mix(1.0 - u, u, g);
      s += w.x * w.y * w.z * dot(h33(mod(i + g, n) + 3.0) * 2.0 - 1.0, f - g);
    }
    return s;
  }
  void main() {
    vec3 p = vec3(vUv, uZ);
    float per = 0.5 + 0.55 * (grad(p, 4.0) + 0.5 * grad(p, 8.0) + 0.25 * grad(p, 16.0) + 0.125 * grad(p, 32.0));
    float w = cells(p, 4.0) * 0.625 + cells(p, 8.0) * 0.25 + cells(p, 16.0) * 0.125;
    out0 = vec4(clamp(mix(w - 1.0, 1.0, per) * 0.75 + 0.25, 0.0, 1.0), w, cells(p, 10.0) * 0.625 + cells(p, 20.0) * 0.25 + cells(p, 40.0) * 0.125, per);
  }`;

const PANORAMA_OF_SKY = /* glsl */ `
  ${AIR} ${PANORAMA} ${NOISE}
  uniform sampler2D uTran, uMulti; uniform sampler3D uStuff;
  uniform vec3 uSun; uniform vec2 uDrift, uWind; uniform float uCover, uE, uBase, uTop, uNight; uniform vec4 uTile;
  const vec3 EYE = vec3(0.0, RG + 0.006, 0.0);
  vec3 sunAt(vec3 p) { float R = length(p); return texture(uTran, tranUv(R, dot(p, uSun) / R)).rgb; }
  vec3 manyAt(vec3 p) { float R = length(p); return texture(uMulti, vec2(dot(p, uSun) / R * 0.5 + 0.5, (R - RG) / (RT - RG))).rgb; }
  float mie(float c, float g) { return (1.0 - g * g) / (4.0 * PI * pow(max(1e-4, 1.0 + g * g - 2.0 * g * c), 1.5)); }

  vec3 skyTo(vec3 d, float far, out vec3 T) {
    float L = min(far, toShell(EYE, d, RT)), c = dot(d, uSun), t = 0.0; vec3 sum = vec3(0.0); T = vec3(1.0);
    for (int i = 0; i < 36; i++) {
      float a = (float(i) + 1.0) / 36.0, t1 = L * a * a, dt = t1 - t; vec3 x = EYE + d * (t + 0.4 * dt), sr, ext; float sm;
      t = t1;
      airAt(max(0.0, length(x) - RG), sr, sm, ext);
      vec3 st = exp(-ext * dt), S = (sr * 0.0596831 * (1.0 + c * c) + sm * mie(c, 0.78)) * sunAt(x) + (sr + sm) * manyAt(x);
      sum += T * (S - S * st) / max(ext, 1e-6);
      T *= st;
    }
    return sum * uE;
  }

  /** How thick the cloud is at a place (km), 0 to 1. */
  float cloud(vec3 p, float up, bool fine) {
    vec2 q = p.xz + uDrift;
    // Fair-weather cloud stands in loose fields, and in streets down the wind.
    vec2 w = vec2(dot(q, uWind), dot(q, vec2(-uWind.y, uWind.x)));
    float field = 0.55 * f2s(w * vec2(0.10, 0.17) + 4.0) + 0.45 * n2(w * vec2(0.34, 0.55)) + 0.34 * (n2(w * vec2(0.031, 0.043) + 11.0) - 0.5);
    float cover = smoothstep(0.60 - 0.46 * uCover, 0.98 - 0.30 * uCover, field + 0.10);
    if (cover <= 0.0) return 0.0;
    vec3 s = vec3(q.x, up * (uTop - uBase), q.y);
    vec4 n = textureLod(uStuff, s * 0.29, 0.0);
    // Flat beneath, heaped above: the taller the more of it there is.
    float high = smoothstep(0.0, 0.06, up) * smoothstep(0.35 + 0.65 * cover, 0.15 + 0.35 * cover, up);
    float d = clamp((n.r - (1.0 - cover * high)) / max(cover * high, 0.02), 0.0, 1.0) * high;
    if (fine && d > 0.0) {
      float e = textureLod(uStuff, s * 1.35 + 0.3, 0.0).b, e2 = textureLod(uStuff, s * 4.6, 0.0).g;
      d = clamp((d - (0.38 * e + 0.17 * e2) * (1.0 - 0.6 * d)) / 0.62, 0.0, 1.0);
    }
    return d;
  }

  void main() {
    vec2 uv = (uTile.xy + vUv) * uTile.zw; vec3 d = panoDir(uv), T;
    vec3 c = skyTo(d, 1e5, T);
    // The night sky, just, when there is no sun in it.
    c += uNight * vec3(0.35, 0.5, 0.9) * (0.4 + 0.6 * d.y);
    float near = toShell(EYE, d, RG + uBase), far = toShell(EYE, d, RG + uTop);
    if (near < 90.0 && d.y > 0.0) {
      float mu = dot(d, uSun), phase = mix(mie(mu, 0.80), mie(mu, -0.18), 0.45) + 0.05, len = min(far - near, 14.0), dt = len / 84.0;
      float t = near + dt * h21(uv * vec2(8192.0, 2048.0)); vec3 L = vec3(0.0); float Tr = 1.0, first = 0.0, step_ = dt; int slow = 0; bool in_ = false;
      vec3 mid = EYE + d * (near + 0.3), sunny = sunAt(mid) * uE, sky = manyAt(mid) * uE * 2.6 + c * 0.35 + uNight * 0.3;
      for (int i = 0; i < 150 && Tr > 0.01 && t < near + len; i++) {
        vec3 p = EYE + d * t; float up = (length(p) - RG - uBase) / (uTop - uBase), k = cloud(p, up, near < 26.0);
        // Coming on a cloud between two looks, go back and come up to it slowly: its edge is then its own, and not the looks'.
        if (k > 0.004 && !in_) { in_ = true; slow = 5; t -= 0.8 * step_; step_ = dt * 0.2; t += step_; continue; }
        if (k <= 0.004 && slow <= 0) in_ = false;
        step_ = --slow > 0 ? dt * 0.2 : dt;
        if (k > 0.004) {
          float ext = 26.0 * k, shade = 0.0, st = 0.030;
          for (int j = 0; j < 6; j++) { vec3 q = p + uSun * st; float u2 = (length(q) - RG - uBase) / (uTop - uBase); shade += cloud(q, clamp(u2, 0.0, 1.0), j < 2) * step(u2, 1.0) * st; st *= 1.75; }
          shade *= 26.0;
          // Light that has been scattered often gets further in: three orders of it, each softer (after Wrenninge).
          vec3 S = sunny * (exp(-shade) * phase + 0.42 * exp(-0.36 * shade) * mix(phase, 0.0796, 0.6) + 0.20 * exp(-0.11 * shade) * 0.0796);
          S *= 1.0 - 0.55 * exp(-ext * 0.12);
          S += sky * mix(0.045, 0.105, up);
          float a = 1.0 - exp(-ext * step_);
          if (first == 0.0) first = t;
          L += Tr * a * S * 5.2; Tr *= 1.0 - a;
        }
        t += step_;
      }
      if (Tr < 0.999) {
        // The air between: a far cloud goes into the haze.
        vec3 Tc, between = skyTo(d, first, Tc);
        vec3 clouded = c * Tr + (L * Tc + between * (1.0 - Tr));
        // Seen edge on, forty miles off, the fields close to one pale bank and no longer to even stripes.
        c = mix(clouded, mix(c, clouded, 0.35), smoothstep(16.0, 48.0, first));
      }
    }
    out0 = vec4(c, 1.0);
  }`;

export interface SkyState { sun: THREE.Vector3; cover: number; haze: number; windFrom: number; t: number }

export class Sky {
  readonly dome: THREE.Mesh;
  /** The panorama now, and the one before it, and how far from the one to the other: for every shader that asks the sky anything. */
  readonly u = { uSkyA: { value: null as THREE.Texture | null }, uSkyB: { value: null as THREE.Texture | null }, uSkyMix: { value: 1 }, uSkyWas: { value: 1 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunE: { value: new THREE.Vector3() }, uSkyE: { value: new THREE.Vector3(1, 1, 1) }, uDisc: { value: 900 }, uGlassUp: { value: 0 }, uStars: { value: 0 }, uFogOver: { value: 0 }, uFogLight: { value: new THREE.Vector3() }, uShineFrom: { value: new THREE.Vector3(0, 1, 0) } };
  private readonly tran = target(256, 64, { type: THREE.FloatType });
  private readonly multi = target(32, 32, { type: THREE.FloatType });
  readonly stuff: THREE.WebGL3DRenderTarget;
  /** The panorama's size: half as wide and high for a card that can do little, or for none. */
  private readonly w: number; private readonly h: number;
  private readonly panos: THREE.WebGLRenderTarget[];
  private readonly air: Pass; private readonly many: Pass; private readonly paint: Pass;
  private drawing = 0; private tile = 0; private ready = 0; private made = ""; private lit = -1e9;
  private readonly pmrem: THREE.PMREMGenerator; private readonly lightScene = new THREE.Scene(); private envs: THREE.WebGLRenderTarget | null = null;
  /** The water beneath, for the light that comes up from it. */
  readonly below = { value: new THREE.Color(0.02, 0.045, 0.05) };

  constructor(private readonly r: THREE.WebGLRenderer, small = false) {
    this.w = small ? W / 2 : W; this.h = small ? H / 2 : H;
    this.panos = [0, 1, 2].map(() => target(this.w, this.h, { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping }));
    this.air = new Pass(TRANSMITTANCE, { uHaze: { value: 2 } });
    this.many = new Pass(MULTIPLE, { uHaze: this.air.u.uHaze!, uTran: { value: this.tran.texture } });
    this.stuff = new THREE.WebGL3DRenderTarget(128, 128, 128, { depthBuffer: false, type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: false });
    this.stuff.texture.wrapR = THREE.RepeatWrapping;
    const knead = new Pass(CLOUD_STUFF, { uZ: { value: 0 } });
    for (let z = 0; z < 128; z++) { knead.u.uZ!.value = (z + 0.5) / 128; knead.to(r, this.stuff as unknown as THREE.WebGLRenderTarget, z); }
    this.paint = new Pass(PANORAMA_OF_SKY, {
      uHaze: this.air.u.uHaze!, uTran: { value: this.tran.texture }, uMulti: { value: this.multi.texture }, uStuff: { value: this.stuff.texture },
      uSun: { value: new THREE.Vector3() }, uDrift: { value: new THREE.Vector2() }, uWind: { value: new THREE.Vector2(1, 0) }, uCover: { value: 0.4 }, uE: { value: SUN_E }, uBase: { value: 0.85 }, uTop: { value: 1.95 }, uNight: { value: 0 },
      uTile: { value: new THREE.Vector4(0, 0, 1 / COLS, 1 / ROWS) },
    });
    this.u.uSkyA.value = this.panos[0]!.texture; this.u.uSkyB.value = this.panos[1]!.texture;
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), new THREE.ShaderMaterial({
      uniforms: this.u, side: THREE.BackSide, depthWrite: false, depthTest: true,
      vertexShader: "varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }",
      fragmentShader: /* glsl */ `
        varying vec3 vD; uniform float uDisc, uStars, uFogOver, uGlassUp; uniform vec3 uFogLight, uShineFrom; ${SKY_LOOK} ${NOISE}
        // Through the glass the sky's picture is spread seven times: it is laid with a smooth curve between its points and not straight lines, and
        // the edges of the clouds given their own small ragged turns, which the picture is too coarse to hold.
        vec3 smooth_(sampler2D t, vec2 q) {
          vec2 s = vec2(${this.w}.0, ${this.h}.0), p = q * s - 0.5, f = fract(p), i = p - f, w0 = f * (-0.5 + f * (1.0 - 0.5 * f)) * 0.0 + (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = 2.0 / 3.0 - 0.5 * f * f * (2.0 - f), w2 = 2.0 / 3.0 - 0.5 * (1.0 - f) * (1.0 - f) * (1.0 + f), w3 = f * f * f / 6.0, g0 = w0 + w1, g1 = w2 + w3;
          vec2 a = (i - 0.5 + w1 / g0 + 0.0) / s, b = (i + 1.5 + w3 / g1) / s;
          return g0.y * (g0.x * textureLod(t, vec2(a.x, a.y), 0.0).rgb + g1.x * textureLod(t, vec2(b.x, a.y), 0.0).rgb) + g1.y * (g0.x * textureLod(t, vec2(a.x, b.y), 0.0).rgb + g1.x * textureLod(t, vec2(b.x, b.y), 0.0).rgb);
        }
        vec3 near_(vec3 d) {
          vec2 q = panoOf(d), at = vec2(q.x * 6.2831853, asin(clamp(d.y, 0.0, 1.0))) * vec2(1.0, 1.5), w = vec2(0.0); float a = 1.0, k = 110.0;
          for (int i = 0; i < 4; i++) { w += a * (vec2(n2(at * k + 7.0 * float(i)), n2(at * k + 31.0 + 5.0 * float(i))) - 0.5); a *= 0.55; k *= 2.15; }
          q += w * vec2(0.00052, 0.0013) * smoothstep(0.0, 0.10, q.y); q.y = max(q.y, 0.001);
          return mix(uSkyWas * smooth_(uSkyA, q), smooth_(uSkyB, q), uSkyMix);
        }
        void main() {
          vec3 d = normalize(vD), c = uGlassUp > 0.5 ? near_(vec3(d.x, max(d.y, 0.0), d.z)) : skyLook(vec3(d.x, max(d.y, 0.0), d.z), 0.0);
          // The sun's own face, a little dark at the edge, and only where cloud lets it through.
          float a = acos(clamp(dot(d, uSun), -1.0, 1.0)), r = a / 0.0047;
          if (r < 1.0 && d.y > -0.004) {
            float lit = 1.0;
            // The moon: only the part of her the sun is on, and her dark plains.
            if (uStars > 0.0) { vec3 R = normalize(cross(uSun, vec3(0, 1, 0))), U = cross(R, uSun); vec2 q = vec2(dot(d, R), dot(d, U)) / 0.0047; vec3 n = R * q.x + U * q.y - uSun * sqrt(max(0.0, 1.0 - dot(q, q))); lit = smoothstep(-0.03, 0.10, dot(n, uShineFrom)) * (0.62 + 0.5 * smoothstep(0.30, 0.62, f2s(q * 1.7 + 3.0))); }
            c += uSunE * uDisc * lit * (0.4 + 0.6 * sqrt(1.0 - r * r)) * smoothstep(1.0, 0.94, r);
          }
          if (uStars > 0.0 && d.y > 0.0) {
            // Stars, where it is sky and not cloud: the one is much bluer than the other.
            vec3 p = d * 95.0, i = floor(p), h = h33(i), s = normalize(i + h); float m = h11(dot(i, vec3(1.0, 57.0, 113.0))), a2 = length(s - d);
            c += uStars * mix(vec3(1.0, 0.86, 0.72), vec3(0.8, 0.9, 1.0), h.x) * pow(m, 14.0) * exp(-a2 * a2 / 1.0e-6) * smoothstep(1.45, 2.1, c.b / max(c.r, 1e-5)) * smoothstep(0.02, 0.25, d.y);
          }
          c = mix(c, uFogLight * (1.0 + 0.12 * d.y), uFogOver * (1.0 - 0.12 * d.y));
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    this.dome.frustumCulled = false;
    this.dome.renderOrder = -10;
    this.pmrem = new THREE.PMREMGenerator(r);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(5, 48, 24), new THREE.ShaderMaterial({
      uniforms: { ...this.u, uBelow: this.below }, side: THREE.BackSide,
      vertexShader: "varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `varying vec3 vD; uniform vec3 uBelow; ${SKY_LOOK} void main() { vec3 d = normalize(vD); vec3 c = skyLook(vec3(d.x, max(d.y, 0.0), d.z), 3.0); if (d.y < 0.0) c = mix(c * 0.8, uBelow, smoothstep(0.0, -0.35, d.y)); gl_FragColor = vec4(min(c, vec3(60.0)), 1.0); }`,
    }));
    this.lightScene.add(ball);
  }

  /** Draw the whole sky anew at the next picture, with no melting from the old. */
  afresh(): void { this.ready = 0; this.tile = 0; this.lit = -1e9; }

  /**
   * Draw the next sky whole at the next picture, by another light, and melt the old into it over the drawing of the one after. The two are in
   * different measures of light: the old is brought into the new one's by how much light each sky gives. `melted` tells how far it has gone.
   */
  melt(): void { this.ready = 1; this.tile = 0; this.lit = -1e9; this.from = lum(this.u.uSkyE.value); this.u.uSkyWas.value = 1; }
  private from = 0; private wasMelting = false;
  get melted(): number { return this.u.uSkyWas.value === 1 ? 1 : this.u.uSkyMix.value; }

  /** Bring the sky up to the moment. True when the light on things has been made afresh. */
  update(s: SkyState, now: number): boolean {
    const p = this.paint.u, key = `${s.haze.toFixed(2)}`;
    if (key !== this.made) { this.made = key; this.air.u.uHaze!.value = s.haze; this.air.to(this.r, this.tran); this.many.to(this.r, this.multi); this.ready = 0; }
    this.u.uSun.value.copy(s.sun);
    this.sunlight(s);
    // The first sky at once; after that a tile a frame, and each new one melted into the old while the next is drawn.
    do {
      if (this.tile === 0) {
        (p.uSun!.value as THREE.Vector3).copy(s.sun);
        const a = ((s.windFrom + 180) * Math.PI) / 180;
        (p.uWind!.value as THREE.Vector2).set(Math.sin(a), -Math.cos(a));
        (p.uDrift!.value as THREE.Vector2).set(-Math.sin(a), Math.cos(a)).multiplyScalar(0.011 * s.t % 400);
        p.uCover!.value = s.cover;
        p.uNight!.value = 0.012 * Math.max(0, Math.min(1, -s.sun.y * 6));
      }
      const x = this.tile % COLS, y = Math.floor(this.tile / COLS), to = this.panos[this.drawing]!;
      (p.uTile!.value as THREE.Vector4).set(x, y, 1 / COLS, 1 / ROWS);
      to.viewport.set((x * this.w) / COLS, (y * this.h) / ROWS, this.w / COLS, this.h / ROWS);
      // Its smaller copies are wanted only once the last tile is in.
      to.texture.generateMipmaps = this.tile === COLS * ROWS - 1;
      this.paint.to(this.r, to);
      this.tile = (this.tile + 1) % (COLS * ROWS);
      if (this.tile === 0) { this.u.uSkyA.value = this.panos[(this.drawing + 2) % 3]!.texture; this.u.uSkyB.value = to.texture; this.drawing = (this.drawing + 1) % 3; this.ready++; this.u.uSkyWas.value = this.from > 0 ? lum(this.u.uSkyE.value) / this.from : 1; this.from = 0; }
    } while (this.ready < 2);
    this.u.uSkyMix.value = this.tile / (COLS * ROWS);
    if (now - this.lit > (this.melted < 1 ? 0.5 : this.wasMelting ? 0 : 12)) { this.lit = now; this.wasMelting = this.melted < 1; this.relight(); return true; }
    return false;
  }

  /** The light of the sky on everything, as three.js keeps it. */
  get light(): THREE.Texture | null { return this.envs?.texture ?? null; }

  private relight(): void {
    const old = this.envs;
    this.envs = this.pmrem.fromScene(this.lightScene, 0, 0.1, 20);
    old?.dispose();
  }

  /** Sunlight on the sea's level, by the same air; and roughly what the whole sky gives. */
  private sunlight(s: SkyState): void {
    const R = 6360.006, mu = s.sun.y, haze = s.haze, ext = [0, 0, 0];
    if (mu < -0.02) { this.u.uSunE.value.set(0, 0, 0); }
    else {
      const N = 40, b = R * mu, L = -b + Math.sqrt(Math.max(0, b * b - R * R + 6460 * 6460)), dt = L / N;
      for (let i = 0; i < N; i++) {
        const t = (i + 0.5) * dt, h = Math.sqrt(R * R + t * t + 2 * R * t * mu) - 6360, r = Math.exp(-h / 8), m = Math.exp(-h / 1.2) * haze, o = Math.max(0, 1 - Math.abs(h - 25) / 15);
        ext[0]! += (5.802e-3 * r + 4.436e-3 * m + 0.65e-3 * o) * dt; ext[1]! += (13.558e-3 * r + 4.436e-3 * m + 1.881e-3 * o) * dt; ext[2]! += (33.1e-3 * r + 4.436e-3 * m + 0.085e-3 * o) * dt;
      }
      const k = SUN_E * Math.max(0, Math.min(1, (mu + 0.012) / 0.02));
      this.u.uSunE.value.set(Math.exp(-ext[0]!) * k, Math.exp(-ext[1]!) * k, Math.exp(-ext[2]!) * k);
    }
    const up = Math.max(0, mu), dusk = Math.exp(Math.min(0, mu) * 26);
    this.u.uSkyE.value.set(0.10 + 0.22 * up, 0.145 + 0.27 * up, 0.21 + 0.36 * up).multiplyScalar(SUN_E * dusk);
  }
}

const lum = (v: THREE.Vector3): number => 0.2126 * v.x + 0.7152 * v.y + 0.0722 * v.z;

/** What the sky looks like in a direction, at a chosen coarseness. */
export const SKY_LOOK = /* glsl */ `
  ${PANORAMA}
  uniform sampler2D uSkyA, uSkyB; uniform float uSkyMix, uSkyWas; uniform vec3 uSun, uSunE, uSkyE;
  vec3 skyLook(vec3 d, float lod) { vec2 q = panoOf(d); q.y = max(q.y, 0.004 * exp2(lod) / 4.0); return mix(uSkyWas * textureLod(uSkyA, q, lod).rgb, textureLod(uSkyB, q, lod).rgb, uSkyMix); }
`;
