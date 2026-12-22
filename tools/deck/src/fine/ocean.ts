/**
 * The sea of the new view (docs/design/the-naval-view.md): some 200,000 waves of the size, length and direction the game gives, summed on
 * the graphics card for each picture (Tessendorf's method), in four patches of different widths so that no repeat shows. Where the
 * crests are pressed together the water breaks; the white of it is kept in two maps laid on the water itself, so that foam is left
 * behind by the crest that made it, thins into lace and goes. The same maps hold the wakes. It stands behind the same `Sea` interface
 * as the sea the game has now.
 */
import * as THREE from "three";
import { curvatureDrop, HORIZON_K } from "../../../../src/core/horizon.ts";
import { DRY_MAX, DRY_SAMPLES, type DryPlace, type Sea } from "../sea.ts";
import { DAYLIGHT, type Light } from "./light.ts";
import { NOISE } from "./glsl.ts";
import { Pass, target, type Uniforms } from "./pass.ts";
import type { Sky } from "./sky.ts";
import { biggest, N, patches, ROUND, scatter, slopes, strength, surface, type BigWave, type SeaState } from "./spectrum.ts";

const ATLAS = N * 2, TAU = Math.PI * 2, FOAM = 1024;
/** How wide the two maps of the foam are (m). */
const FOAM_WIDE = [230, 1500] as const;
/** The hulls that leave a wake: our own first. */
export const HULLS = 4;
export interface HullIn { x: number; z: number; heading: number; length: number; beam: number; speed: number; /** Her rail and her sails above the water (m), for her reflection and her shadow. */ rail?: number; tall?: number }

const START = /* glsl */ `
  uniform sampler2D uNoise; uniform vec4 uPatch[4]; uniform float uA, uWp, uRun;
  float amp(vec2 k, vec4 p) {
    float q = length(k); if (q < p.y || q >= p.z) return 0.0;
    float w = sqrt(9.81 * q), s = w <= uWp ? 0.07 : 0.09, r = exp(-pow(w - uWp, 2.0) / (2.0 * s * s * uWp * uWp));
    float S = uA / (1.0 + q / 30.0) * 96.2361 / pow(w, 5.0) * exp(-1.25 * pow(uWp / w, 4.0)) * pow(3.3, r);
    float n = max(1.0, w < uWp ? 9.0 * pow(w / uWp, 5.0) : 9.0 * pow(w / uWp, -1.6)), a = atan(k.x, -k.y) - uRun;
    float D = pow(abs(cos(a * 0.5)), 2.0 * n) * sqrt(n + 0.26) / 3.5449;
    return 0.5 * sqrt(S * D * 0.5 * sqrt(9.81 / q) / q) * p.w;
  }
  void main() {
    ivec2 x = ivec2(gl_FragCoord.xy), t = x / ${N}, m = x - t * ${N}, i = m - ${N} * ivec2(greaterThanEqual(m, ivec2(${N / 2}))), o = (${N} - m) % ${N};
    vec4 p = uPatch[t.x + 2 * t.y];
    vec2 k = vec2(i) * p.w;
    if (m.x == ${N / 2} || m.y == ${N / 2}) { out0 = vec4(0.0); return; }
    vec2 a = texelFetch(uNoise, x, 0).xy * amp(k, p), b = texelFetch(uNoise, t * ${N} + o, 0).xy * amp(-k, p);
    out0 = vec4(a, b.x, -b.y);
  }`;

const EVOLVE = /* glsl */ `
  uniform sampler2D uStart; uniform vec4 uPatch[4]; uniform float uT;
  vec2 mul(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
  void main() {
    ivec2 x = ivec2(gl_FragCoord.xy), t = x / ${N}, m = x - t * ${N}, i = m - ${N} * ivec2(greaterThanEqual(m, ivec2(${N / 2})));
    vec2 k = vec2(i) * uPatch[t.x + 2 * t.y].w; float q = max(length(k), 1e-6);
    float w = max(1.0, round(sqrt(9.81 * q) * ${(ROUND / TAU).toFixed(6)})) * ${(TAU / ROUND).toFixed(10)}, a = mod(w * uT, 6.2831853);
    vec4 h = texelFetch(uStart, x, 0);
    vec2 e = vec2(cos(a), -sin(a)), H = mul(h.xy, e) + mul(h.zw, vec2(e.x, -e.y));
    // Each pair of real fields in one complex one: height and drift east; drift south and slope east; slope south and its stretch; the rest.
    out0 = vec4(H * (1.0 - k.x / q), mul(H, vec2(-k.x, k.y / q)));
    out1 = vec4(mul(H, vec2(0.0, k.y - k.x * k.x / q)), mul(H, vec2(-k.y * k.y / q, -k.x * k.y / q)));
  }`;

const SUM = /* glsl */ `
  uniform sampler2D uIn0, uIn1; uniform int uNs; uniform bool uDown;
  vec4 turn(vec4 v, float a) { float c = cos(a), s = sin(a); return vec4(v.x * c - v.y * s, v.x * s + v.y * c, v.z * c - v.w * s, v.z * s + v.w * c); }
  void main() {
    ivec2 x = ivec2(gl_FragCoord.xy), t = (x / ${N}) * ${N}, m = x - t; int o = uDown ? m.y : m.x;
    int j = (o / (uNs * 4)) * uNs + (o % uNs); float a = 6.2831853 * float(o % (uNs * 4)) / float(uNs * 4);
    out0 = vec4(0.0); out1 = vec4(0.0);
    for (int s = 0; s < 4; s++) {
      ivec2 f = t + (uDown ? ivec2(m.x, j + s * ${N / 4}) : ivec2(j + s * ${N / 4}, m.y));
      out0 += turn(texelFetch(uIn0, f, 0), a * float(s)); out1 += turn(texelFetch(uIn1, f, 0), a * float(s));
    }
  }`;

const LAY = /* glsl */ `
  uniform sampler2D uIn0, uIn1; uniform ivec2 uTile; uniform float uChop;
  void main() {
    ivec2 x = uTile * ${N} + ivec2(gl_FragCoord.xy);
    vec4 a = texelFetch(uIn0, x, 0), b = texelFetch(uIn1, x, 0); // h Dx Dz Sx | Sz Dxx Dzz Dxz
    vec2 s = vec2(a.w, b.x) / max(vec2(0.35), 1.0 + uChop * b.yz);
    out0 = vec4(a.y * uChop, a.x, a.z * uChop, 1.0);
    out1 = vec4(s, dot(s, s), 1.0);
    out2 = vec4(b.yzw * uChop, 1.0);
  }`;

/** The foam's own stuff: a lace of bubbles, tiling. */
const LACE = /* glsl */ `
  ${NOISE}
  vec2 cell(vec2 p, float n, float s) { p *= n; vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0;
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { vec2 g = vec2(x, y), o = h22(mod(i + g, n) + s); float d = length(g + o - f); if (d < a) { b = a; a = d; } else b = min(b, d); }
    return vec2(a, b); }
  float tn(vec2 p, float n) { p *= n; vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(mod(i, n)), h21(mod(i + vec2(1, 0), n)), f.x), mix(h21(mod(i + vec2(0, 1), n)), h21(mod(i + 1.0, n)), f.x), f.y); }
  void main() {
    vec2 w = vUv + 0.035 * (vec2(tn(vUv, 6.0), tn(vUv + 0.5, 6.0)) - 0.5) + 0.012 * (vec2(tn(vUv, 24.0), tn(vUv + 0.5, 24.0)) - 0.5);
    vec2 a = cell(w, 9.0, 1.0), b = cell(w, 22.0, 5.0), c = cell(vUv, 60.0, 9.0);
    float web = max(1.0 - smoothstep(0.0, 0.34, a.y - a.x), 0.8 * (1.0 - smoothstep(0.0, 0.42, b.y - b.x)));
    float patchy = 0.5 * tn(vUv, 5.0) + 0.3 * tn(vUv, 11.0) + 0.2 * tn(vUv, 31.0);
    float froth = 0.55 * patchy + 0.45 * (1.0 - c.x);
    out0 = vec4(clamp(0.62 * web + 0.5 * (patchy - 0.25), 0.0, 1.0), froth, 1.0 - c.x, 1.0);
  }`;

const HULL_SHAPE = /* glsl */ `
  float breadthAt(float a, float L, float B) { float u = clamp(abs(a) / (0.5 * L), 0.0, 1.0); return 0.5 * B * pow(1.0 - pow(u, a > 0.0 ? 2.6 : 5.0), 0.62); }
`;

/** Foam: red the water breaking now, green what is left of it, blue water churned smooth, alpha air beneath. */
const FROTH = /* glsl */ `
  ${NOISE} ${HULL_SHAPE}
  uniform sampler2D uWas, uJ0, uJ1, uJ2, uLace; uniform vec4 uInv; uniform vec2 uOff[4]; uniform vec2 uMapOff, uCam, uCamWas, uDrift; uniform float uWide, uDt, uBreak, uSoft, uT, uFresh;
  uniform vec4 uHullA[${HULLS}], uHullB[${HULLS}]; uniform int uHulls, uFalls; uniform vec4 uFall[6];
  void main() {
    vec2 p = vUv * uWide - uMapOff; p -= uWide * round((p - uCam) / uWide);
    float lod = max(0.0, log2(uWide / ${FOAM}.0 * uInv.x * ${N}.0));
    vec3 j = textureLod(uJ0, (p + uOff[0]) * uInv.x, lod).xyz + textureLod(uJ1, (p + uOff[1]) * uInv.y, max(0.0, log2(uWide / ${FOAM}.0 * uInv.y * ${N}.0))).xyz + 0.6 * textureLod(uJ2, (p + uOff[2]) * uInv.z, max(0.0, log2(uWide / ${FOAM}.0 * uInv.z * ${N}.0))).xyz;
    float J = (1.0 + j.x) * (1.0 + j.y) - j.z * j.z;
    // Crests break in groups, not everywhere alike.
    float group = f2s(p / 47.0 + uDrift + uMapOff / 47.0 * 0.0) - 0.5;
    float now = smoothstep(uBreak + uSoft * group, uBreak - uSoft * 0.8 + uSoft * group, J);
    vec2 e = vec2(1.0 / ${FOAM}.0, 0.0);
    vec4 was = texture(uWas, vUv), near = 0.25 * (texture(uWas, vUv + e.xy) + texture(uWas, vUv - e.xy) + texture(uWas, vUv + e.yx) + texture(uWas, vUv - e.yx));
    was = mix(was, near, min(0.5, uDt * (uWide < 400.0 ? 1.6 : 0.10)));
    vec2 old = abs(p - uCamWas);
    if (uFresh > 0.5 || max(old.x, old.y) > uWide * 0.5) was = vec4(now, 0.55 * now, 0.0, 0.0);
    float fresh = max(was.r * exp(-uDt / 0.9), now), left = max(was.g * exp(-uDt / 8.0), 0.82 * fresh), slick = was.b * exp(-uDt / 45.0), air = max(was.a * exp(-uDt / 9.0), fresh);
    for (int i = 0; i < ${HULLS}; i++) {
      if (i >= uHulls) break;
      vec4 h = uHullA[i], g = uHullB[i]; vec2 d = p - h.xy; float a = dot(d, h.zw), c = dot(d, vec2(-h.w, h.z)), L = g.x, B = g.y, v = g.z;
      if (abs(a) > 0.75 * L || abs(c) > 0.5 * B + 4.0) continue;
      float out_ = abs(c) - breadthAt(a, L, B), quick = smoothstep(0.4, 3.4, v), n = n2(p * 2.3 + uT * vec2(1.7, 1.1)) , n1 = n2(p * 0.9 - uT * 1.3);
      // The bow throws it off, the side drags it, and it closes boiling under the counter.
      float bow = smoothstep(0.30 * L, 0.46 * L, a) * smoothstep(0.54 * L, 0.50 * L, a) * smoothstep(1.0 * quick + 0.25, 0.1, abs(out_ - 0.25)) * smoothstep(0.25, 0.65, n + 0.35 * quick);
      float side = step(abs(a), 0.5 * L) * smoothstep(0.75, 0.0, out_ - 0.15) * smoothstep(0.55, 0.95, 0.5 * n + 0.5 * n1 + 0.22 * quick) * 0.75;
      float stern = smoothstep(-0.40 * L, -0.47 * L, a) * smoothstep(-0.60 * L, -0.52 * L, a) * smoothstep(0.42 * B, 0.20 * B, abs(c)) * smoothstep(0.30, 0.70, 0.6 * n1 + 0.4 * n + 0.18);
      float s = quick * max(bow, max(side, 0.85 * stern));
      fresh = max(fresh, s); left = max(left, 0.92 * s); air = max(air, s);
      slick = max(slick, quick * smoothstep(-0.40 * L, -0.48 * L, a) * smoothstep(0.58 * B, 0.35 * B, abs(c)));
    }
    for (int i = 0; i < 6; i++) { if (i >= uFalls) break; float q = smoothstep(uFall[i].z + uWide / 1000.0, 0.4, length(p - uFall[i].xy) + 0.8 * n2(p * 3.0)); fresh = max(fresh, q); left = max(left, q); air = max(air, q); }
    out0 = vec4(fresh, left, slick, air);
  }`;

const SURFACE = /* glsl */ `
  uniform vec2 uOff[4]; uniform vec4 uInv; uniform vec4 uHullA[${HULLS}], uHullB[${HULLS}]; uniform int uHulls;
  ${HULL_SHAPE}
  /** The waves a hull makes herself: a crest thrown up at the bow, a hollow amidships, another crest under the quarter, spreading aft. */
  float hullWave(vec2 p) {
    float y = 0.0;
    for (int i = 0; i < ${HULLS}; i++) {
      if (i >= uHulls) break;
      vec4 h = uHullA[i], g = uHullB[i]; vec2 d = p - h.xy; float L = g.x, a = dot(d, h.zw), c = abs(dot(d, vec2(-h.w, h.z)));
      if (abs(a) > 1.8 * L || c > 1.4 * L || g.z < 0.4) continue;
      float s = 0.49 * L - a, o = c - breadthAt(a, L, g.y), lam = 0.64 * g.z * g.z, H = min(0.055 * g.z * g.z, 0.030 * L);
      float k = 6.2831853 / max(lam, 3.0), front = o - 0.36 * max(s, 0.0);
      float train = cos(k * (s * 0.94 - 0.55 * max(o, 0.0)) - 0.35) * exp(-max(s, 0.0) / (0.9 * L)) * smoothstep(-1.6, 0.4, s);
      y += H * train * exp(-pow(max(front, 0.0) / 1.1, 2.0)) * exp(-max(o, 0.0) / (0.35 * L)) * smoothstep(-2.5, 0.0, o) * smoothstep(1.8 * L, 1.0 * L, abs(a));
    }
    return y;
  }`;

const SEA_VERTEX = /* glsl */ `
  #include <common>
  #include <shadowmap_pars_vertex>
  #include <logdepthbuf_pars_vertex>
  uniform sampler2D uD0, uD1, uD2; uniform vec2 uCentre; uniform vec3 uNet; uniform float uCell, uSize[4];
  attribute float level;
  varying vec3 vWorld; varying vec2 vRest; varying float vHigh;
  ${SURFACE}
  void main() {
    float c = uCell * exp2(level), half_ = ${"HALF"}.0 * c;
    // Each square of the net moves by whole meshes over the water, and melts into the next coarser one at its edge.
    vec2 at = floor((uNet.xz + uCentre) / (2.0 * c)) * 2.0 * c - uCentre, p = at + position.xz * c, w = p + uCentre;
    vec2 e = abs(p - uNet.xz) / half_; float m = smoothstep(0.72, 0.92, max(e.x, e.y));
    p -= fract(w / (2.0 * c) + 0.0001) * 2.0 * c * m;
    float mesh = c * (1.0 + m); vec3 d = vec3(0.0);
    d += textureLod(uD0, (p + uOff[0]) * uInv.x, max(0.0, log2(mesh * uInv.x * ${N}.0))).xyz;
    d += textureLod(uD1, (p + uOff[1]) * uInv.y, max(0.0, log2(mesh * uInv.y * ${N}.0))).xyz;
    if (mesh < 2.0) d += textureLod(uD2, (p + uOff[2]) * uInv.z, max(0.0, log2(mesh * uInv.z * ${N}.0))).xyz;
    vRest = p; vHigh = d.y;
    d.y += hullWave(p);
    vec3 q = vec3(p.x, 0.0, p.y) + d;
    q.y -= dot(p, p) * ${(1 / (HORIZON_K * HORIZON_K)).toExponential(8)};
    vec4 worldPosition = vec4(q, 1.0), mvPosition = viewMatrix * worldPosition;
    vWorld = q;
    gl_Position = projectionMatrix * mvPosition;
    vec3 transformedNormal = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
    #define HAS_NORMAL
    #include <shadowmap_vertex>
    #include <logdepthbuf_vertex>
  }`;

const SEA_FRAGMENT = /* glsl */ `
  #include <common>
  #include <packing>
  #include <lights_pars_begin>
  #include <shadowmap_pars_fragment>
  #include <logdepthbuf_pars_fragment>
  ${DAYLIGHT}
  uniform sampler2D uS0, uS1, uS2, uS3, uFoamNear, uFoamFar, uLace;
  uniform vec2 uMapOff[2]; uniform vec3 uEye, uBody; uniform float uRough, uHigh, uWhite, uStreak; uniform vec2 uRunning; uniform vec4 uVar;
  uniform int uDryCount; uniform vec4 uDryAt[${DRY_MAX}]; uniform vec2 uDryS[${DRY_MAX}], uDryEnds[${DRY_MAX}]; uniform float uDryHalf[${DRY_MAX * DRY_SAMPLES}];
  varying vec3 vWorld; varying vec2 vRest; varying float vHigh;
  ${SURFACE}
  float lace(vec2 p, float cover, out float froth) {
    // Drawn out a little down the wind.
    vec2 q = vec2(dot(p, uRunning), dot(p, vec2(-uRunning.y, uRunning.x))) * vec2(0.62, 1.0);
    vec4 a = texture(uLace, q / 5.3), b = texture(uLace, (q.yx + 1.7) / 1.63), w = texture(uLace, q / 23.0);
    froth = mix(a.g, b.g, 0.5);
    float s = 0.42 * a.r + 0.24 * b.r + 0.18 * w.g + 0.16 * a.g, t = 0.92 - 0.88 * cover;
    // Thick where it is new, thin and see-through where it is going.
    return smoothstep(t - 0.10, t + 0.26, s) * smoothstep(0.02, 0.16, cover);
  }
  uniform vec2 uHullC[${HULLS}];
  /** What a ray from the water meets of a hull: her side, and her sails. Taken as an upright board along her middle and her near side. */
  vec2 meets(int i, vec3 p, vec3 dir, float spread) {
    vec4 h = uHullA[i], g = uHullB[i]; vec2 d = p.xz - h.xy; float L = g.x, a = dot(d, h.zw), c = dot(d, vec2(-h.w, h.z)), ra = dot(dir.xz, h.zw), rc = dot(dir.xz, vec2(-h.w, h.z)), s = sign(c), rail = uHullC[i].x, tall = uHullC[i].y;
    if (abs(c) > 9.0 * tall || abs(a) > L * 0.5 + 9.0 * tall || rc * s > -1e-4) return vec2(0.0);
    float t = max(0.0, (abs(c) - 0.42 * g.y) / -(rc * s)), y = p.y + dir.y * t, x = a + ra * t, w = 0.15 + spread * t, hull = (1.0 - smoothstep(rail - w, rail + w, y)) * (1.0 - smoothstep(0.5 * L - 0.3 - w, 0.5 * L - 0.3 + w, abs(x)));
    float t2 = abs(c) / -(rc * s), y2 = p.y + dir.y * t2, x2 = a + ra * t2, up = clamp((y2 - rail) / (tall - rail), 0.0, 1.0), w2 = 0.5 + spread * t2;
    return vec2(hull, (1.0 - smoothstep(tall - 2.0 * w2, tall + w2, y2)) * smoothstep(rail - w2, rail + 1.5 + w2, y2) * (1.0 - smoothstep(0.42 * L * (1.0 - 0.45 * up) - w2, 0.42 * L * (1.0 - 0.45 * up) + w2, abs(x2))));
  }
  void main() {
    for (int i = 0; i < ${DRY_MAX}; i++) {
      if (i >= uDryCount) break;
      vec2 d = vWorld.xz - uDryAt[i].xy; float along = dot(d, uDryAt[i].zw), across = dot(d, uDryS[i]); vec2 e = uDryEnds[i];
      if (along <= e.x || along >= e.y) continue;
      float u = (along - e.x) / (e.y - e.x) * ${(DRY_SAMPLES - 1).toFixed(1)}; int k = int(floor(u)), base = i * ${DRY_SAMPLES};
      // Heeled, her side at the deck's height stands out beyond her waterline: a sea risen that high must not show inboard of it.
      if (abs(across) < mix(uDryHalf[base + k], uDryHalf[base + min(k + 1, ${DRY_SAMPLES - 1})], u - float(k)) + 0.30 * smoothstep(0.3, 1.3, vWorld.y)) discard;
    }
    #include <logdepthbuf_fragment>
    vec3 V = cameraPosition - vWorld; float dist = length(V); V /= dist;
    // White water, from the map on the water: the fine one near, the wide one beyond it.
    vec2 fromEye = abs(vRest - uEye.xz); float edge = max(fromEye.x, fromEye.y);
    float nearK = smoothstep(${(FOAM_WIDE[0] * 0.47).toFixed(1)}, ${(FOAM_WIDE[0] * 0.38).toFixed(1)}, edge), farK = smoothstep(${(FOAM_WIDE[1] * 0.48).toFixed(1)}, ${(FOAM_WIDE[1] * 0.36).toFixed(1)}, edge);
    vec4 foam = mix(texture(uFoamFar, (vRest + uMapOff[1]) / ${FOAM_WIDE[1].toFixed(1)}) * farK, texture(uFoamNear, (vRest + uMapOff[0]) / ${FOAM_WIDE[0].toFixed(1)}), nearK);
    vec4 s0 = texture(uS0, (vRest + uOff[0]) * uInv.x), s1 = texture(uS1, (vRest + uOff[1]) * uInv.y), s2 = texture(uS2, (vRest + uOff[2]) * uInv.z), s3 = texture(uS3, (vRest + uOff[3]) * uInv.w);
    float calm = 1.0 - 0.62 * foam.b, oily = 1.0 - 0.45 * clamp(foam.g, 0.0, 1.0);
    // Gusts darken it here and there.
    float puff = 0.75 + 0.5 * n2s((vRest + uMapOff[1]) / 41.0);
    // The small waves come in groups; so no eye finds where their patch begins again.
    vec2 at_ = vRest + uMapOff[1]; float g2 = 0.55 + 0.9 * f2s(at_ / 63.0 + 3.0), g3 = 0.55 + 0.9 * f2s(at_ / 13.0 + 9.0);
    s2.xy *= g2; s2.z *= g2 * g2; s3.xy *= g3; s3.z *= g3 * g3;
    vec2 slope = s0.xy + s1.xy * mix(1.0, calm, 0.6) + (s2.xy * calm + s3.xy * calm * oily) * puff;
    // What is too fine to be seen as waves is roughness: the mean of the squares, less the square of the mean.
    float lost = (s0.z - dot(s0.xy, s0.xy)) + (s1.z - dot(s1.xy, s1.xy)) + ((s2.z - dot(s2.xy, s2.xy)) + (s3.z - dot(s3.xy, s3.xy)) * oily * oily) * calm * calm * puff * puff;
    float rough = max(0.0, lost) + uRough * calm * puff;
    if ((edge < 90.0 || uGlass > 0.5) && uHulls > 0) { float h0 = hullWave(vRest); if (abs(h0) > 1e-4) slope += vec2(hullWave(vRest + vec2(0.12, 0.0)) - h0, hullWave(vRest + vec2(0.0, 0.12)) - h0) / 0.12; }
    // Even the smoothest-looking face has ripples on it finer than the net and the eye.
    float sig = sqrt(0.5 * rough + 0.0045 * calm);
    // Of a rough sea seen low, one sees the faces turned toward one, and the backs of the ripples not at all: what is turned
    // away is eased round to what stands before it.
    vec2 toward = normalize(V.xz + 1e-6); float up = V.y / max(length(V.xz), 1e-4), st = dot(slope, toward), ease_ = max(sig * 1.1, 0.42 * min(up, 1.2));
    slope += toward * (up - ease_ * log(1.0 + exp(min((up - st) / ease_, 40.0))) - st);
    vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
    float nv = max(dot(n, V), 0.03);
    float F = 0.02 + 0.98 * pow(1.0 - nv, 5.0 * exp(-2.69 * sig)) / (1.0 + 22.7 * pow(sig, 1.5));
    vec3 R = reflect(-V, n); R.y = abs(R.y) + 0.015; R = normalize(R);
    // Ripples too fine to be drawn blur what is mirrored: no cloud's edge is ever sharp in the sea.
    vec3 mirror = skySeen(R, clamp(log2(2600.0 * sqrt(0.5 * rough + 0.0040)), 5.0, 8.5));
    float sun = shadeOf(), inside_ = 0.0;
    // What of a ship the water shows: her side dark, her sails pale, broken by every wave; and her shadow on it.
    for (int i = 0; i < ${HULLS}; i++) {
      if (i >= uHulls) break;
      vec2 r = meets(i, vWorld, R, 0.45 * sig + 0.02); vec3 lit_ = skyIrr(vec3(-R.x, 0.0, -R.z)) / PI, sails_ = 0.42 * lit_ + 0.30 * uSunE * max(0.0, dot(uSun, normalize(vec3(-R.x, 0.15, -R.z)))) / PI;
      if (i > 0) mirror = mix(mirror, sails_, 0.62 * r.y);
      mirror = mix(mirror, vec3(0.055, 0.045, 0.030) * lit_, 0.94 * r.x);
      if (i > 0) { vec2 s = meets(i, vWorld, uSun, 0.03); sun *= 1.0 - max(s.x, 0.75 * s.y); inside_ = max(inside_, r.x); }
    }
    // The sun's glitter: how many of the small faces are turned just so.
    vec3 H = normalize(V + uSun); vec2 want = -H.xz / max(H.y, 1e-3) - slope; float v2 = 0.5 * rough + 0.00035;
    float lit = exp(-0.5 * dot(want, want) / v2) / (6.2831853 * v2) / (4.0 * pow(max(H.y, 0.1), 4.0) * max(nv, 0.06));
    float FH = 0.02 + 0.98 * pow(1.0 - max(dot(V, H), 0.0), 5.0);
    vec3 glint = uSunE * min(FH * lit, 60.0) * sun * smoothstep(-0.01, 0.02, uSun.y);
    // The body of the water: what light goes in, scattered back green-grey; more of it through a thin crest with the sun behind.
    vec3 skyE = skyIrr(vec3(0.0, 1.0, 0.0)); float goesIn = 1.0 - pow(1.0 - clamp(uSun.y, 0.0, 1.0), 5.0); // a low sun glances off
    vec3 sunIn = uSunE * max(uSun.y, 0.0) * goesIn;
    vec3 body = uBody * (skyE * (1.0 - 0.45 * inside_) + sunIn * (0.5 + 0.5 * sun)) / PI;
    float crest = clamp(vHigh / uHigh, 0.0, 1.6), through = pow(max(dot(-V, normalize(vec3(uSun.x, 0.05, uSun.z))), 0.0), 3.0);
    vec3 thin = vec3(0.040, 0.092, 0.068);
    // The water takes the red of a low sun first: what comes through a crest is green at any hour.
    body += thin * mix(vec3(dot(uSunE, vec3(0.1, 0.6, 0.3))), uSunE, smoothstep(0.05, 0.35, uSun.y)) * goesIn * crest * crest * (0.05 + 0.30 * through) * max(0.0, dot(vec2(-n.x, -n.z), toward) * -0.7 + 0.45) * (0.4 + 0.6 * sun) * smoothstep(-0.02, 0.15, uSun.y) * 0.5;
    body += thin * skyE * crest * 0.10;
    // Air beaten into it shows pale green.
    body = mix(body, vec3(0.105, 0.20, 0.185) * (skyE + sunIn * sun) / PI, 0.55 * foam.a * foam.a);
    vec3 c = mix(body, mirror, F) + glint * (1.0 - clamp(foam.r, 0.0, 1.0) * 0.8);
    float froth, cover = clamp(max(foam.r * 1.05, foam.g * 0.92), 0.0, 1.0);
    // In a gale the wind draws what foam is left into long streaks down it.
    if (uStreak > 0.0) { vec2 w_ = vRest + uMapOff[1], q = vec2(dot(w_, uRunning) / 34.0, dot(w_, vec2(-uRunning.y, uRunning.x)) / 1.7); q.y += 0.9 * n2(w_ / 13.0); float k = 0.62 * n2(q) + 0.38 * n2(q * vec2(2.3, 2.9) + 7.0), old_ = clamp(foam.g * 0.92 * mix(1.0, 1.25 * smoothstep(0.44, 0.74, k), uStreak), 0.0, 1.0); cover = max(clamp(foam.r * 1.05, 0.0, 1.0), max(old_, 0.34 * uStreak * smoothstep(0.62, 0.82, k))); }
    float white = lace(vRest + uMapOff[1], cover, froth);
    // The white along a hull's own side, at any distance.
    for (int i = 0; i < ${HULLS}; i++) {
      if (i >= uHulls) break;
      vec4 h = uHullA[i], g = uHullB[i]; vec2 d = vWorld.xz - h.xy; float al = dot(d, h.zw), ac = abs(dot(d, vec2(-h.w, h.z)));
      if (abs(al) > 0.6 * g.x || ac > g.y + 2.0) continue;
      float o = ac - breadthAt(al, g.x, g.y), n = n2(vRest * 1.9 + uMapOff[1] * 1.9) , q = smoothstep(0.4, 3.2, g.z), fore = smoothstep(-0.1 * g.x, 0.45 * g.x, al), out_ = smoothstep(0.02 * g.x, 0.44 * g.x, al) * smoothstep(0.53 * g.x, 0.46 * g.x, al);
      float s = q * smoothstep(0.40 + 1.9 * fore * n + 0.6 * n + 0.30 * g.z * out_, 0.0, o) * (0.55 + 0.45 * fore) * smoothstep(0.58 * g.x, 0.5 * g.x, abs(al));
      white = max(white, s * smoothstep(0.12, 0.5, n + 0.55 * fore)); cover = max(cover, s);
    }
    // Too far for its lace to be seen, it is a greyness.
    float px = fwidth(vRest.x) + fwidth(vRest.y); white = mix(white, cover * cover * 0.85, smoothstep(0.25, 1.4, px));
    vec3 fn = normalize(vec3(-slope.x * 0.8, 1.0, -slope.y * 0.8));
    vec3 foamC = vec3(0.70, 0.73, 0.73) * (0.62 + 0.5 * froth) * (skyIrr(fn) + uSunE * max(dot(fn, uSun) * 0.75 + 0.15, 0.0) * sun) / PI;
    c = mix(c, foamC, white * mix(0.96, 0.72, smoothstep(0.3, 0.9, foam.g - foam.r)));
    // Beyond the map, so much of the sea is white as such a wind makes.
    c = mix(c, foamC, (1.0 - max(farK, nearK)) * uWhite);
    gl_FragColor = vec4(airBetween(c, vWorld), 1.0);
  }`;

function net(half: number, levels: number): THREE.BufferGeometry {
  const pos: number[] = [], lev: number[] = [], idx: number[] = [], w = half * 2 + 1;
  for (let l = 0; l < levels; l++) {
    const base = pos.length / 3, hole = l === 0 ? 0 : half / 2 - 2;
    for (let z = -half; z <= half; z++) for (let x = -half; x <= half; x++) { pos.push(x, 0, z); lev.push(l); }
    for (let z = -half; z < half; z++) for (let x = -half; x < half; x++) {
      if (hole && x >= -hole && x < hole && z >= -hole && z < hole) continue;
      const a = base + (z + half) * w + x + half, b = a + 1, c = a + w, d = c + 1;
      // The diagonals all one way about each second point, so that the melting is exact.
      if ((x + z) & 1) idx.push(a, c, b, b, c, d); else idx.push(a, c, d, a, d, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("level", new THREE.Float32BufferAttribute(lev, 1));
  g.setIndex(idx);
  return g;
}

/** The bell curve's measure beyond which so small a part lies. */
function beyond(p: number): number {
  const t = Math.sqrt(-2 * Math.log(Math.max(1e-6, Math.min(0.4, p))));
  return t - (2.515517 + 0.802853 * t + 0.010328 * t * t) / (1 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t ** 3);
}

/** How far each patch's water is drawn toward its crests: the small waves less, or they fold into threads. */
const CHOP = [1.2, 1.15, 0.8, 0.45] as const;
const HALF = 72, LEVELS = 13, CELL = 0.13;

export class Ocean implements Sea {
  readonly mesh: THREE.Mesh;
  readonly sky: THREE.Mesh;
  private readonly start = target(ATLAS, ATLAS, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  private readonly work = [0, 1].map(() => target(ATLAS, ATLAS, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, count: 2 }));
  private readonly laid = [0, 1, 2, 3].map(() => target(N, N, { count: 3, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 }));
  private readonly foam = FOAM_WIDE.map(() => [0, 1].map(() => target(FOAM, FOAM, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 })));
  private readonly laceMap = target(1024, 1024, { type: THREE.UnsignedByteType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 });
  private readonly begin: Pass; private readonly evolve: Pass; private readonly sum: Pass; private readonly lay: Pass; private readonly froth: Pass;
  private readonly noise = scatter(1805, ATLAS * ATLAS * 2);
  private readonly first: Float32Array;
  readonly u: Uniforms;
  private key = ""; private state: SeaState = { height: 0, period: 6, from: 0 }; private waves: BigWave[] = []; private sizes = [1, 1, 1, 1];
  private run = { x: 0, z: 0, t: -1 }; private camWas = { x: 0, z: 0, runX: 0, runZ: 0 }; private flip = 0; private fresh = true; private dt = 0;
  private readonly chop = CHOP[0];

  constructor(private readonly r: THREE.WebGLRenderer, sky: Sky, light: Light) {
    this.sky = sky.dome;
    const noise = new THREE.DataTexture(this.noise, ATLAS, ATLAS, THREE.RGFormat, THREE.FloatType);
    noise.needsUpdate = true;
    // The first patch's share of the scatter, for what floats.
    this.first = new Float32Array(N * N * 2);
    for (let z = 0; z < N; z++) this.first.set(this.noise.subarray(z * ATLAS * 2, z * ATLAS * 2 + N * 2), z * N * 2);
    const patch = { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) };
    this.begin = new Pass(START, { uNoise: { value: noise }, uPatch: patch, uA: { value: 0 }, uWp: { value: 1 }, uRun: { value: 0 } });
    this.evolve = new Pass(EVOLVE, { uStart: { value: this.start.texture }, uPatch: patch, uT: { value: 0 } }, { outs: 2 });
    this.sum = new Pass(SUM, { uIn0: { value: null }, uIn1: { value: null }, uNs: { value: 1 }, uDown: { value: false } }, { outs: 2 });
    this.lay = new Pass(LAY, { uIn0: { value: null }, uIn1: { value: null }, uTile: { value: new THREE.Vector2() }, uChop: { value: this.chop } }, { outs: 3 });
    const lace = new Pass(LACE, {});
    lace.to(r, this.laceMap);
    const off = { value: [0, 1, 2, 3].map(() => new THREE.Vector2()) }, inv = { value: new THREE.Vector4() }, hullA = { value: Array.from({ length: HULLS }, () => new THREE.Vector4()) }, hullB = { value: Array.from({ length: HULLS }, () => new THREE.Vector4()) }, hulls = { value: 0 };
    this.froth = new Pass(FROTH, {
      uWas: { value: null }, uJ0: { value: this.laid[0]!.textures[2] }, uJ1: { value: this.laid[1]!.textures[2] }, uJ2: { value: this.laid[2]!.textures[2] }, uLace: { value: this.laceMap.texture },
      uInv: inv, uOff: off, uMapOff: { value: new THREE.Vector2() }, uCam: { value: new THREE.Vector2() }, uCamWas: { value: new THREE.Vector2() }, uDrift: { value: new THREE.Vector2() }, uWide: { value: 1 }, uDt: { value: 0 }, uBreak: { value: 0 }, uSoft: { value: 0.2 }, uT: { value: 0 }, uFresh: { value: 1 },
      uHullA: hullA, uHullB: hullB, uHulls: hulls, uFall: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uFalls: { value: 0 },
    });
    this.u = {
      ...THREE.UniformsUtils.merge([THREE.UniformsLib.lights]) as Uniforms, ...light.u,
      uOff: off, uInv: inv, uHullA: hullA, uHullB: hullB, uHulls: hulls, uHullC: { value: Array.from({ length: HULLS }, () => new THREE.Vector2(3, 20)) }, uNet: { value: new THREE.Vector3() },
      ...Object.fromEntries([0, 1, 2].map((i) => [`uD${i}`, { value: this.laid[i]!.textures[0] }])), ...Object.fromEntries([0, 1, 2, 3].map((i) => [`uS${i}`, { value: this.laid[i]!.textures[1] }])),
      uCentre: { value: new THREE.Vector2() }, uEye: { value: new THREE.Vector3() }, uCell: { value: CELL },
      uFoamNear: { value: null }, uFoamFar: { value: null }, uLace: { value: this.laceMap.texture }, uMapOff: { value: [new THREE.Vector2(), new THREE.Vector2()] },
      uBody: { value: new THREE.Vector3(0.0135, 0.0265, 0.0245) }, uRough: { value: 0.01 }, uHigh: { value: 1 }, uWhite: { value: 0 }, uStreak: { value: 0 }, uRunning: { value: new THREE.Vector2(1, 0) }, uVar: { value: new THREE.Vector4() },
      uDryCount: { value: 0 }, uDryAt: { value: Array.from({ length: DRY_MAX }, () => new THREE.Vector4()) }, uDryS: { value: Array.from({ length: DRY_MAX }, () => new THREE.Vector2()) }, uDryEnds: { value: Array.from({ length: DRY_MAX }, () => new THREE.Vector2()) }, uDryHalf: { value: new Array<number>(DRY_MAX * DRY_SAMPLES).fill(0) },
    };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, lights: true, side: THREE.DoubleSide, vertexShader: SEA_VERTEX.replace("HALF", String(HALF)), fragmentShader: SEA_FRAGMENT });
    this.mesh = new THREE.Mesh(net(HALF, LEVELS), m);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
  }

  update(t: number, height: number, period: number, from: number, east: number, north: number, force = 4): void {
    const s = { height, period, from }, key = `${height.toFixed(2)}:${period.toFixed(2)}:${from.toFixed(0)}`, u = this.u, f = this.froth.u;
    const ps = patches(s);
    if (key !== this.key) {
      this.key = key; this.state = s;
      this.waves = biggest(s, this.first);
      this.sizes = ps.map((p) => p.size);
      ps.forEach((p, i) => (this.begin.u.uPatch!.value as THREE.Vector4[])[i]!.set(p.size, p.from, p.to, TAU / p.size));
      this.begin.u.uA!.value = strength(s); this.begin.u.uWp!.value = TAU / Math.max(1.5, period); this.begin.u.uRun!.value = ((from + 180) * Math.PI) / 180;
      this.begin.to(this.r, this.start);
      (u.uInv!.value as THREE.Vector4).set(1 / this.sizes[0]!, 1 / this.sizes[1]!, 1 / this.sizes[2]!, 1 / this.sizes[3]!);
      u.uHigh!.value = Math.max(0.15, height * 0.5);
      const a = ((from + 180) * Math.PI) / 180;
      (u.uRunning!.value as THREE.Vector2).set(Math.sin(a), -Math.cos(a));
    }
    // How rough such a wind makes it in all (Cox and Munk), less what the patches have; and how much of it breaks (Monahan).
    const wind = Math.max(0.5, 0.836 * Math.max(0.3, force) ** 1.5), have = slopes(this.state, ps[0]!.from, ps[3]!.to);
    u.uRough!.value = Math.max(0.002, 0.003 + 0.00512 * wind - have) ;
    const white = Math.min(0.2, 3.84e-6 * wind ** 3.41), sq = Math.sqrt(slopes(this.state, ps[0]!.from, ps[1]!.to) * CHOP[1] ** 2 + 0.36 * CHOP[2] ** 2 * slopes(this.state, ps[2]!.from, ps[2]!.to));
    // What breaks is left white some seconds, and in a gale each patch of it is come to again before it has gone: so less of it breaks at once.
    f.uBreak!.value = 1 - beyond((white * 5.2) / (1 + 80 * white)) * sq; u.uStreak!.value = Math.min(1, Math.max(0, (force - 5.6) / 2.2)); f.uSoft!.value = Math.max(0.04, 0.55 * sq); u.uWhite!.value = white * 1.2;
    this.dt = this.run.t < 0 ? 0 : Math.max(0, Math.min(0.5, t - this.run.t));
    this.run = { x: east, z: -north, t };
    [0, 1, 2, 3].forEach((i) => (u.uOff!.value as THREE.Vector2[])[i]!.set(wrap(this.run.x, this.sizes[i]!) + (0.5 * this.sizes[i]!) / N, wrap(this.run.z, this.sizes[i]!) + (0.5 * this.sizes[i]!) / N)); // each number stands at the middle of its square of the picture
    FOAM_WIDE.forEach((w, i) => (u.uMapOff!.value as THREE.Vector2[])[i]!.set(wrap(this.run.x, w), wrap(this.run.z, w)));
    // The net's meshes are laid on the water, from a place near enough for the card's numbers.
    const c = CELL * 2 ** LEVELS;
    (u.uCentre!.value as THREE.Vector2).set(wrap(this.run.x, c), wrap(this.run.z, c));
    this.evolve.u.uT!.value = ((t % ROUND) + ROUND) % ROUND;
    f.uT!.value = t % 1000;
    let to = 0;
    this.evolve.to(this.r, this.work[0]!);
    for (const down of [false, true]) for (let ns = 1; ns < N; ns *= 4) {
      const w = this.work[to]!;
      this.sum.u.uIn0!.value = w.textures[0]; this.sum.u.uIn1!.value = w.textures[1]; this.sum.u.uNs!.value = ns; this.sum.u.uDown!.value = down;
      to = 1 - to;
      this.sum.to(this.r, this.work[to]!);
    }
    this.lay.u.uIn0!.value = this.work[to]!.textures[0]; this.lay.u.uIn1!.value = this.work[to]!.textures[1];
    this.laid.forEach((l, i) => { (this.lay.u.uTile!.value as THREE.Vector2).set(i % 2, i >> 1); this.lay.u.uChop!.value = CHOP[i]!; this.lay.to(this.r, l); });
  }

  /** Once the eye and the hulls are placed: the foam brought on, and the net put round the eye. */
  settle(eye: THREE.Vector3, hulls: readonly HullIn[], churned: { x: number; z: number }[] = [], glass: { x: number; z: number } | null = null): void {
    const u = this.u, f = this.froth.u, n = Math.min(HULLS, hulls.length);
    (u.uEye!.value as THREE.Vector3).copy(eye);
    // The net is finest round the eye; or, with the glass up, round what it looks at.
    (u.uNet!.value as THREE.Vector3).set(glass?.x ?? eye.x, 0, glass?.z ?? eye.z);
    u.uHulls!.value = n;
    hulls.slice(0, n).forEach((h, i) => {
      const a = (h.heading * Math.PI) / 180;
      (u.uHullA!.value as THREE.Vector4[])[i]!.set(h.x, h.z, Math.sin(a), -Math.cos(a));
      (u.uHullB!.value as THREE.Vector4[])[i]!.set(h.length, h.beam, h.speed, 0);
      (u.uHullC!.value as THREE.Vector2[])[i]!.set(h.rail ?? 3, h.tall ?? 20);
    });
    if (this.dt > 0 || this.fresh) {
      const falls = churned.splice(0, 6);
      f.uFalls!.value = falls.length; falls.forEach((c, i) => (f.uFall!.value as THREE.Vector4[])[i]!.set(c.x - this.run.x, c.z - this.run.z, 1.7, 0));
      const was = { x: this.camWas.x + this.camWas.runX - this.run.x, z: this.camWas.z + this.camWas.runZ - this.run.z };
      if (Math.hypot(was.x - eye.x, was.z - eye.z) > 400) this.fresh = true;
      this.foam.forEach((pair, i) => {
        // The first time, the sea is run on a while, so that it opens with its foam already on it.
        f.uWas!.value = pair[this.flip]!.texture; f.uWide!.value = FOAM_WIDE[i]; f.uDt!.value = this.dt; f.uFresh!.value = this.fresh ? 1 : 0;
        (f.uMapOff!.value as THREE.Vector2).copy((u.uMapOff!.value as THREE.Vector2[])[i]!);
        (f.uCam!.value as THREE.Vector2).set(eye.x, eye.z); (f.uCamWas!.value as THREE.Vector2).set(was.x, was.z);
        this.froth.to(this.r, pair[1 - this.flip]!);
      });
      this.flip = 1 - this.flip; this.fresh = false;
      this.camWas = { x: eye.x, z: eye.z, runX: this.run.x, runZ: this.run.z };
    }
    u.uFoamNear!.value = this.foam[0]![this.flip]!.texture; u.uFoamFar!.value = this.foam[1]![this.flip]!.texture;
  }

  colour(): void {}
  fog(): void {}
  sun(): void {}
  moon(): void {}

  heightAt(x: number, z: number): number {
    const t = ((this.run.t % ROUND) + ROUND) % ROUND, at = { x: x + this.run.x, z: z + this.run.z };
    let q = { x: at.x, z: at.z };
    // Where the water now here was at rest.
    for (let i = 0; i < 2; i++) { const s = surface(this.waves, q.x, q.z, t, this.chop); q = { x: q.x - (s.x - at.x), z: q.z - (s.z - at.z) }; }
    return surface(this.waves, q.x, q.z, t, this.chop).y - curvatureDrop(Math.hypot(x, z));
  }

  /** The widest patch as the card has it and as `heightAt` reckons it, at some places (m): for the tests. */
  compare(): { card: number; here: number }[] {
    const b = new Uint16Array(N * N * 4), t = ((this.run.t % ROUND) + ROUND) % ROUND, L = this.sizes[0]!;
    this.r.readRenderTargetPixels(this.laid[0]!, 0, 0, N, N, b, undefined, 0);
    return Array.from({ length: 24 }, (_, k) => { const i = (k * 37) % N, j = (k * 91) % N, p = surface(this.waves, (i / N) * L, (j / N) * L, t, this.chop); return { card: THREE.DataUtils.fromHalfFloat(b[(j * N + i) * 4 + 1]!), here: p.y }; });
  }

  /** How steep each patch's water is (mean square slope) as the card has it, and as the spectrum says: for the tests. */
  steepness(): { card: number; law: number; high: number }[] {
    const ps = patches(this.state), b = new Uint16Array(N * N * 4), h = (i: number) => THREE.DataUtils.fromHalfFloat(b[i]!);
    return this.laid.map((l, k) => {
      this.r.readRenderTargetPixels(l, 0, 0, N, N, b, undefined, 1);
      let s = 0; for (let i = 0; i < N * N; i++) s += h(i * 4) ** 2 + h(i * 4 + 1) ** 2;
      this.r.readRenderTargetPixels(l, 0, 0, N, N, b, undefined, 0);
      let y = 0; for (let i = 0; i < N * N; i++) y += h(i * 4 + 1) ** 2;
      return { card: s / N / N, law: slopes(this.state, ps[k]!.from, ps[k]!.to), high: 4 * Math.sqrt(y / N / N) };
    });
  }

  dry(all: readonly DryPlace[]): void {
    // Only where one could look down into her: further off, the cut would show beneath a hull that heels away.
    const places = all.filter((p) => Math.hypot(p.x, p.z) < 70);
    const u = this.u, n = Math.min(DRY_MAX, places.length), half = u.uDryHalf!.value as number[];
    u.uDryCount!.value = n;
    for (let i = 0; i < n; i++) {
      const p = places[i]!;
      (u.uDryAt!.value as THREE.Vector4[])[i]!.set(p.x, p.z, p.fx, p.fz);
      (u.uDryS!.value as THREE.Vector2[])[i]!.set(p.sx, p.sz);
      (u.uDryEnds!.value as THREE.Vector2[])[i]!.set(p.hull.aft, p.hull.fore);
      for (let k = 0; k < DRY_SAMPLES; k++) half[i * DRY_SAMPLES + k] = p.hull.half[k]!;
    }
  }
}

function wrap(v: number, m: number): number { return ((v % m) + m) % m; }
