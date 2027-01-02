/**
 * The light on things in the new view (docs/design/the-naval-view.md): the sun through the air, the sky's light from every side as the
 * sky really is, and the haze between. The ship builder's materials are kept, and dressed: their colours, sails and shadows are its
 * own, and only how light falls on them is changed.
 */
import * as THREE from "three";
import { NOISE } from "./glsl.ts";
import { Pass, target, type Uniforms } from "./pass.ts";
import { SKY_LOOK, type Sky } from "./sky.ts";

/** What light comes to a face turned any way, from the whole sky and the sea beneath it. */
const GATHER = /* glsl */ `
  ${SKY_LOOK}
  uniform vec3 uBelow;
  void main() {
    float a = (vUv.x - 0.5) * 6.2831853, e = (vUv.y - 0.5) * 3.14159265; vec3 n = vec3(sin(a) * cos(e), sin(e), -cos(a) * cos(e)), s = vec3(0.0);
    vec3 t = normalize(abs(n.y) < 0.9 ? cross(n, vec3(0, 1, 0)) : cross(n, vec3(1, 0, 0))), b = cross(n, t);
    // What comes up out of the water went down into it: by day it is as given, and in the twilight it fails with the sky.
    vec3 over = 0.5 * (skyLook(vec3(0.5, 0.7, 0.5), 8.0) + skyLook(vec3(-0.5, 0.7, -0.5), 8.0)), up = uBelow * min(1.0, dot(over, vec3(0.3, 0.6, 0.1)) / 0.5);
    for (int i = 0; i < 160; i++) {
      float u = (float(i) + 0.5) / 160.0, p = float(i) * 2.3999632, r = sqrt(u); vec3 d = t * r * cos(p) + b * r * sin(p) + n * sqrt(1.0 - u);
      s += d.y > 0.0 ? min(skyLook(d, 5.5), vec3(30.0)) : up + 0.35 * skyLook(vec3(d.x, 0.12, d.z), 7.0) * smoothstep(-0.7, 0.0, d.y);
    }
    out0 = vec4(s * 3.14159265 / 160.0, 1.0);
  }`;

/** For any shader that lights something: needs three's shadow chunks before it when `USE_SHADOWMAP` is on. */
export const DAYLIGHT = /* glsl */ `
  ${SKY_LOOK} ${NOISE}
  uniform sampler2D uIrr; uniform float uHazeK, uFoggy, uAirOf, uUnder, uGlass; uniform vec3 uFogLight;
  float n2s(vec2 p) { return n2(p) * 0.65 + n2(p * 2.7 + 5.0) * 0.35; }
  vec3 skyIrr(vec3 n) { vec3 i = texture2D(uIrr, vec2(atan(n.x, -n.z) * 0.15915494 + 0.5, asin(clamp(n.y, -1.0, 1.0)) * 0.31830989 + 0.5)).rgb; return mix(i, uFogLight * PI * (0.68 + 0.32 * n.y), uFoggy); }
  vec3 skySeen(vec3 d, float lod) { return mix(skyLook(d, lod), uFogLight, uFoggy); }
  vec3 airBetween(vec3 c, vec3 at) {
    vec3 d = at - cameraPosition; float r = length(d), T = uAirOf >= 0.0 ? uAirOf : exp(-pow(r * uHazeK, 2.0)); // a ship as clear as the game says she is
    vec3 h = normalize(vec3(d.x, 0.02 * r, d.z));
    if (uAirOf >= 0.0) { c *= mix(mix(0.15, 1.0, smoothstep(0.70, 0.90, T)), 0.35, uUnder); T = mix(T, 1.0, 0.7 * uUnder); } // far off, she is a dark shape before the sky, and her sails with her; before the land, with less of the air (clear.ts, beforeLand)
    return mix(skySeen(h, 6.0), c, T);
  }
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0 && ! defined( NO_SHADE )
    // Twelve looks at the map, turned by the pixel, each of four: soft at the edge and without grain.
    float shadeOf() {
      if (!receiveShadow) return 1.0;
      DirectionalLightShadow s = directionalLightShadows[0]; vec3 q = vDirectionalShadowCoord[0].xyz / vDirectionalShadowCoord[0].w;
      if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) return 1.0;
      #ifdef USE_REVERSED_DEPTH_BUFFER
        q.z -= s.shadowBias;
      #else
        q.z += s.shadowBias;
      #endif
      float f = interleavedGradientNoise(gl_FragCoord.xy) * 6.2831853, l = 0.0;
      for (int i = 0; i < 12; i++) l += texture(directionalShadowMap[0], vec3(q.xy + vogelDiskSample(i, 12, f) * s.shadowRadius / s.shadowMapSize, q.z));
      return l / 12.0;
    }
  #else
    float shadeOf() { return 1.0; }
  #endif
`;

/** How plain the game says a ship or a mark is (`value`), and for a boat or a mark by night (night.ts, `smallAtNight`) her lift and how much of her is drawn. */
export interface Air { value: number; star: { value: THREE.Vector2 }; under: { value: number } }
export type Stuff = "wood" | "paint" | "deck" | "iron" | "brass" | "sail" | "cloth" | "people" | "tar" | "plain" | "side" | "bulwark" | "hammock" | "red" | "land" | "ground" | "folk" | "pane" | "lamp" | "leaf";
/** Roughness, how much it shines (reflectance head on), metal or not, and how much light goes through it. */
export const HOW: Record<Stuff, [number, number, number, number]> = {
  wood: [0.55, 0.04, 0, 0], paint: [0.42, 0.045, 0, 0], deck: [0.62, 0.035, 0, 0], iron: [0.9, 0.025, 0, 0], brass: [0.42, 0.55, 1, 0],
  land: [0.95, 0.03, 0, 0], ground: [0.95, 0.03, 0, 0], leaf: [0.95, 0.02, 0, 0.10], red: [0.45, 0.045, 0, 0], side: [0.46, 0.045, 0, 0], bulwark: [0.45, 0.045, 0, 0], hammock: [0.93, 0.012, 0, 0], pane: [0.12, 0.05, 0, 0], lamp: [0.7, 0.03, 0, 0],
  sail: [0.9, 0.02, 0, 0.42], cloth: [0.9, 0.02, 0, 0.35], people: [0.85, 0.03, 0, 0], folk: [0.88, 0.03, 0, 0], tar: [0.5, 0.04, 0, 0], plain: [0.7, 0.04, 0, 0],
};

export class Light {
  private readonly irr = target(64, 32, { wrapS: THREE.RepeatWrapping });
  private readonly gather: Pass;
  readonly u: Uniforms;
  private readonly seen = new WeakSet<THREE.Material>();
  constructor(private readonly r: THREE.WebGLRenderer, sky: Sky) {
    this.gather = new Pass(GATHER, { ...sky.u, uBelow: sky.below });
    this.u = { ...sky.u, uIrr: { value: this.irr.texture }, uHazeK: { value: 0 }, uFoggy: { value: 0 }, uAirOf: { value: -1 }, uUnder: { value: 0 }, uStar: { value: new THREE.Vector2(0, 1) }, uWild: { value: 0 }, uFogLight: { value: new THREE.Vector3(1, 1, 1) }, uAO: { value: null }, uAOWas: { value: new THREE.Matrix4() }, uAOOn: { value: 0 }, uWetness: { value: 0.25 }, uLamp: { value: 0 }, uLampAt: { value: new THREE.Vector4() }, uEyeNow: { value: null }, uLampWay: { value: new THREE.Vector3(1, 0, 0) }, uGlass: { value: 0 }, uFlash: { value: new THREE.Vector4() }, uRoom: { value: new THREE.Vector4(0, 0, -1, 0) } };
  }
  refresh(): void { this.gather.to(this.r, this.irr); }

  /** Dress every plain material under a root. `stuffOf` says what a material is made of. */
  dress(root: THREE.Object3D, stuffOf: (m: THREE.MeshLambertMaterial, mesh: THREE.Mesh) => Stuff, air?: Air): void {
    root.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      if (!m) return;
      for (const x of Array.isArray(m) ? m : [m]) {
        if (this.seen.has(x)) continue;
        this.seen.add(x);
        if (x instanceof THREE.MeshLambertMaterial) this.fit(x, stuffOf(x, o as THREE.Mesh), air);
      }
    });
  }

  /** The table of shot holes of a ship with none. */
  private readonly whole = (() => { const t = new THREE.DataTexture(new Float32Array(4), 1, 1, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; })();
  fit(m: THREE.MeshLambertMaterial, stuff: Stuff, air?: Air): void {
    const before = m.onBeforeCompile, [rough, f0, metal, thin] = HOW[stuff], key = m.customProgramCacheKey();
    m.onBeforeCompile = (sh, r) => {
      before.call(m, sh, r);
      Object.assign(sh.uniforms, this.u, air ? { uAirOf: air, uUnder: air.under, uStar: air.star } : {});
      const h = m.userData.hull as { band: THREE.Vector4; ports: number[] } | undefined;
      if (h) { sh.uniforms.uBand = { value: h.band }; sh.uniforms.uPorts = { value: h.ports }; }
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt; varying vec3 vOwn;")
        .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\n vec4 fineAt = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n fineAt = instanceMatrix * fineAt;\n#endif\n vOwn = fineAt.xyz; vAt = (modelMatrix * fineAt).xyz;");
      if (stuff === "sail") {
        sh.vertexShader = sh.vertexShader.replace("varying vec3 vAt;", "attribute vec4 aSail; attribute vec2 aSize; attribute float aRow; varying float vRow; varying vec4 vSail; varying vec2 vSize; varying vec3 vAt;").replace("vOwn = fineAt.xyz;", "vOwn = fineAt.xyz; vSail = aSail; vSize = aSize; vRow = aRow;");
        sh.uniforms.uTorn = (m.userData.torn ??= { value: this.whole }) as { value: THREE.Texture };
        sh.fragmentShader = sh.fragmentShader.replace("#include <shadowmap_pars_fragment>", "varying vec4 vSail; varying vec2 vSize; varying float vRow; uniform sampler2D uTorn;\n#include <shadowmap_pars_fragment>");
      }
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <shadowmap_pars_fragment>", `#include <shadowmap_pars_fragment>\nvarying vec3 vAt; varying vec3 vOwn; uniform sampler2D uAO; uniform mat4 uAOWas; uniform float uAOOn, uWetness, uLamp, uWild; uniform vec4 uLampAt; uniform vec3 uLampWay; uniform sampler2D uEyeNow; uniform vec2 uStar; uniform vec4 uFlash, uRoom;${stuff === "folk" ? "varying vec3 vRest; varying float vStuff, vShut, vBeard; varying vec4 vTone, vFace, vSkin; varying vec3 vHair;" : ""}${stuff === "side" || stuff === "bulwark" ? "uniform vec4 uBand; uniform float uPorts[20];" : ""}\n${DAYLIGHT}\n${GRAIN}`)
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n vec3 fineN = inverseTransformDirection(normal, viewMatrix); vec3 fineGlow = vec3(0.0); float fineThick = 1.0, fineR = ${rough.toFixed(3)}, fineF = ${f0.toFixed(3)};\n if (uStar.y < 1.0 && h21(floor(gl_FragCoord.xy) + 17.0) >= uStar.y) discard; // thinned out into what is behind her\n ${WEAR[stuff] ?? ""}`)
        .replace("#include <lights_lambert_fragment>", "")
        .replace("#include <lights_fragment_begin>", lit(metal, thin))
        .replace("#include <fog_fragment>", "") // the haze is airBetween's, and not three.js's besides
        .replace("#include <lights_fragment_maps>", "").replace("#include <lights_fragment_end>", "").replace("#include <aomap_fragment>", "")
        .replace("vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;", "vec3 outgoingLight = airBetween(fineLight, vAt);");
    };
    m.customProgramCacheKey = () => `${key}|fine-${stuff}`;
    m.needsUpdate = true;
  }
}

/**
 * Small unevenness of a surface, and the shine of a rough one. `roughened` is Mikkelsen, "Bump Mapping Unparametrized Surfaces on the GPU" (2010), and is
 * in substance three.js's own `perturbNormalArb`, shortened (`bumpmap_pars_fragment`; MIT licence, copyright three.js authors: the
 * notice is in tools/deck/public/NOTICES.txt). `ggx` is Walter and others (2007); `vis` is Schlick's form of Smith's shadowing, as Karis gave it (2013).
 */
const GRAIN = /* glsl */ `
  vec3 roughened(vec3 n, vec3 p, float h) {
    vec3 dx = dFdx(p), dy = dFdy(p); vec3 r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1);
    vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
    vec3 m = abs(det) * n - g; float l = dot(m, m); return l > 1e-24 ? m * inversesqrt(l) : n; // nothing at all on a face seen exactly edge on
  }
  float ggx(float nh, float a) { float a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0; return a2 / (3.14159265 * d * d); }
  float vis(float nl, float nv, float a) { float k = a * 0.5; return 0.25 / ((nl * (1.0 - k) + k) * (nv * (1.0 - k) + k)); }
`;

/** The gun ports, cut through the side. */
const CUT = /* glsl */ `if (abs(vOwn.y - uBand.z - 0.01) < 0.41) for (int i = 0; i < int(uBand.w); i++) if (vOwn.x > uPorts[19] && abs(vOwn.x - uPorts[i]) < 0.39) discard;`;

const GROUND = /* glsl */ `
    { vec2 q = vOwn.xz; float px = length(fwidth(q)), steep = 1.0 - fineN.y, high = vOwn.y, a_1 = f2s(q * 0.0045), b_1 = f2s(q * 0.021 + 9.0), c_1 = f2s(q * 0.11 + 31.0), fine_ = smoothstep(30.0, 5.0, px);
      vec3 turf = mix(vec3(0.060, 0.082, 0.026), vec3(0.105, 0.100, 0.042), a_1), gorse = vec3(0.030, 0.040, 0.016), ling = vec3(0.070, 0.050, 0.040);
      // Heath: turf cropped short, ling and gorse in patches.
      vec3 heath = mix(turf, ling, smoothstep(0.42, 0.62, b_1)); heath = mix(heath, gorse, smoothstep(0.54, 0.62, f2s(q * 0.034 + 70.0)) * 0.85);
      // Wild land (T255): bracken, brown at the end of November, over the slopes.
      heath = mix(heath, vec3(0.115, 0.060, 0.026) * (0.75 + 0.5 * c_1), uWild * smoothstep(0.44, 0.58, f2s(q * 0.0085 + 51.0)) * 0.85);
      // Fields: crooked, each its own crop, a bank and a hedge of oak and thorn round it.
      vec2 w_ = q + 46.0 * vec2(n2s(q / 150.0), n2s(q / 150.0 + 40.0)), g_ = w_ / vec2(118.0, 86.0); g_.x += 0.5 * floor(g_.y) + 0.37 * h11(floor(g_.y)); vec2 i_ = floor(g_), e_ = min(fract(g_), 1.0 - fract(g_)) * vec2(118.0, 86.0);
      float crop = h11(i_.x * 7.3 + i_.y * 31.7), hedge = 1.0 - smoothstep(3.2 + 2.0 * c_1, 4.6 + 2.0 * c_1 + px, min(e_.x, e_.y));
      vec3 field = crop < 0.42 ? vec3(0.060, 0.092, 0.026) : crop < 0.62 ? vec3(0.125, 0.112, 0.048) : crop < 0.78 ? vec3(0.105, 0.075, 0.048) : vec3(0.078, 0.086, 0.032); field *= 0.86 + 0.28 * b_1;
      float wood = smoothstep(0.60, 0.64, f2s(q * 0.0031 + 17.0)); field = mix(field, vec3(0.022, 0.034, 0.013) * (0.7 + 0.7 * c_1), max(hedge * mix(0.55, 1.0, fine_), wood));
      float tilled = smoothstep(13.0, 24.0, high + 9.0 * (a_1 - 0.5)) * smoothstep(0.052, 0.020, steep) * smoothstep(0.34, 0.50, f2s(q * 0.0011 + 3.0) + 0.0016 * high) * (1.0 - uWild);
      vec3 c = mix(heath, field, tilled);
      // The rock in its beds, which dip a little; stained dark by weed and wet below the tide's mark, pale lichen above.
      float bed = high + 0.05 * q.x + 2.2 * n2s(q / 41.0), beds = n2(vec2(bed * 0.62, 3.0)) * 0.6 + n2(vec2(bed * 2.1, 9.0)) * 0.4, crack = smoothstep(0.46, 0.50, abs(fract((q.x + q.y) / 17.0 + 0.6 * c_1) - 0.5)) * fine_;
      vec3 rock = mix(vec3(0.115, 0.070, 0.054), vec3(0.265, 0.165, 0.125), beds) * (0.70 + 0.55 * c_1) * (1.0 - 0.45 * crack); rock = mix(rock, vec3(0.22, 0.20, 0.15), smoothstep(0.6, 0.8, b_1) * 0.4);
      c = mix(c, rock, smoothstep(0.055, 0.13, steep + 0.05 * (c_1 - 0.5)));
      float shore_ = vAt.y + 2.0 * (b_1 - 0.5); vec3 strand = steep < 0.012 ? vec3(0.30, 0.255, 0.18) : mix(rock * 0.8, vec3(0.27, 0.225, 0.16), smoothstep(0.03, 0.012, steep) * 0.8);
      c = mix(strand, c, smoothstep(4.5, 7.5, shore_)); c = mix(vec3(0.030, 0.030, 0.018), c, smoothstep(0.6, 2.2, shore_ + (c_1 - 0.5)));
      diffuseColor.rgb = c;
      // Tussocks, stones and ledges, where the eye can still part them.
      float near_ = smoothstep(5.0, 0.8, px), d_1 = f2s(q * 0.55 + 5.0), d_2 = n2(vec2((q.x + q.y) * 0.35, high * 1.7)); diffuseColor.rgb *= 1.0 + near_ * mix(1.1 * (d_1 - 0.5), 1.3 * (d_2 - 0.5), smoothstep(0.05, 0.12, steep));
      // Rough ground, reckoned on the ground itself and not from one point of the picture to the next, which hatches slopes seen edge on.
      float k_ = smoothstep(40.0, 8.0, px) * (0.25 + smoothstep(0.02, 0.10, steep));
      vec2 g1 = vec2(n2(q * 0.055 + vec2(0.1, 0.0)), n2(q * 0.055 + vec2(0.0, 0.1))) - n2(q * 0.055), g2 = vec2(n2(q * 0.17 + vec2(0.1, 0.0)), n2(q * 0.17 + vec2(0.0, 0.1))) - n2(q * 0.17);
      vec2 g_s = g1 * 4.6 * k_ + g2 * 3.6 * k_ * smoothstep(12.0, 2.0, px);
      fineN = normalize(fineN - vec3(g_s.x, 0.0, g_s.y)); }`;

/** The men and their clothes: `vRest` is a point of the man as he was made, `vStuff` what it is made of (tools/deck/fine/people/tailor.py). */
const FOLK = /* glsl */ `
    { float px = length(fwidth(vRest)), near_ = smoothstep(0.012, 0.0015, px), a_h = atan(vRest.z, vRest.x + 0.02), shut = vShut; int m_ = int(vStuff + 0.5); vec3 c = vTone.rgb; float grown = 0.0;
      if (m_ < 2 && vRest.y > 1.44) { // his hair's edge, over the brow, before the ear and down to the nape: drawn here, and finer than his shape is
        vec2 h_ = vRest.xy - vec2(0.0285, 1.5204); float fall = h_.x < -0.03 ? mix(-0.035, -0.015, clamp((h_.x + 0.09) / 0.06, 0.0, 1.0)) : h_.x < 0.005 ? mix(-0.015, 0.045, (h_.x + 0.03) / 0.035) : h_.x < 0.03 ? mix(0.045, 0.075, (h_.x - 0.005) / 0.025) : h_.x < 0.075 ? mix(0.075, 0.135, (h_.x - 0.03) / 0.045) : mix(0.135, 0.150, clamp((h_.x - 0.075) / 0.045, 0.0, 1.0));
        grown = smoothstep(-0.006, 0.012, h_.y - fall + 0.022 * (n2(vec2(a_h * 60.0, vRest.y * 60.0)) - 0.5) + 0.010 * (n2(vec2(a_h * 170.0, vRest.y * 90.0)) - 0.5)); if (abs(vRest.z) > 0.055) { float e_ = length((h_ - vec2(0.004, 0.043)) / vec2(0.026, 0.040)) + 0.22 * (n2(vec2(a_h * 150.0, vRest.y * 110.0)) - 0.5); grown *= mix(1.0, smoothstep(0.92, 1.16, e_), smoothstep(0.060, 0.071, abs(vRest.z))); } /* clear of the ear, in a round */ if (m_ == 1 && h_.x < -0.075) grown = 1.0; m_ = grown > 0.5 ? 1 : 0; }
      bool arm = abs(vRest.z) > 0.19 && vRest.y > 0.80 && vRest.y < 1.40;
      float u_ = arm ? atan(vRest.x - 0.05, abs(vRest.z) - 0.26) * 0.05 : vRest.y < 0.86 && m_ == 3 ? atan(vRest.x, abs(vRest.z) - 0.12) * 0.08 : a_h * 0.15, v_ = vRest.y; vec2 q = vec2(u_, v_);
      if (m_ == 0) { c = vSkin.rgb;
        // Skin: redder at cheek, nose and ear; brows, lips, and a beard two days old.
        vec2 round_ = vRest.y > 1.44 ? vec2(a_h * 0.085, vRest.y) : vRest.zy; float n_ = n2(round_ * 300.0); vec3 f_ = vRest - vec3(vFace.x, vFace.y, 0.0); float az = abs(f_.z) - vFace.z, front = smoothstep(0.0, 0.03, vRest.x - vFace.x + 0.045);
        c *= 0.93 + 0.10 * f2s(round_ * 90.0) + 0.05 * n_ * near_;
        if (vRest.y > 1.44) {
          float nose = vFace.w - vFace.y, cheek = exp(-(az * az * 1100.0 + pow(f_.y - nose * 0.75, 2.0) * 1400.0)), tip = exp(-(f_.z * f_.z * 5000.0 + pow(f_.y - nose, 2.0) * 4000.0)); c = mix(c, c * vec3(1.10, 0.74, 0.66), front * min(1.0, 0.65 * cheek + 0.22 * tip) * vSkin.a);
          float jaw = smoothstep(nose + 0.012, nose - 0.012, f_.y + 0.35 * max(0.0, abs(f_.z) - 0.035)) * smoothstep(-0.135, -0.10, f_.y) * smoothstep(-0.055, -0.02, f_.x); c = mix(c, c * 0.52 + vHair * 0.12, jaw * vBeard * (0.75 + 0.5 * n_));
          float brow = smoothstep(0.0062, 0.0030, abs(f_.y - 0.0205 + 14.0 * az * az)) * smoothstep(0.025, 0.017, abs(az)) * front; c = mix(c, vHair * 0.8, 0.85 * brow);
          float lip = smoothstep(0.0055, 0.0030, abs(f_.y - nose + 0.0325)) * smoothstep(0.027, 0.018, abs(f_.z)) * front; c = mix(c, c * vec3(0.82, 0.55, 0.52), 0.75 * lip); c *= 1.0 - 0.55 * smoothstep(0.0022, 0.0008, abs(f_.y - nose + 0.0322)) * smoothstep(0.026, 0.020, abs(f_.z)) * front;
          // Years and weather: hollows about the eye and beside the nose, lines across the brow, at the eye's corner and from the nose to the mouth, and a mottled red.
          float x_ = abs(f_.z), old = 0.35 + 0.65 * fract(vFace.w * 917.0 + vBeard * 7.3), socket = exp(-(pow(az * 0.85, 2.0) * 2600.0 + pow(f_.y + 0.002, 2.0) * 5200.0)) * front;
          c *= 1.0 - 0.30 * socket; c = mix(c, c * vec3(1.16, 0.76, 0.66), vSkin.a * 0.55 * front * smoothstep(0.48, 0.72, f2s(round_ * 46.0 + vFace.w * 60.0)));
          vec2 fold_ = vec2(x_ - 0.0175, f_.y - nose - 0.001) - vec2(0.0135, -0.036) * clamp(dot(vec2(x_ - 0.0175, f_.y - nose - 0.001), vec2(0.0135, -0.036)) / 0.001478, 0.0, 1.0);
          float fold = exp(-dot(fold_, fold_) * 90000.0) * front, wave = f_.y + 0.004 * n2s(vRest.zy * vec2(30.0, 12.0) + vFace.w * 90.0) - 10.0 * x_ * x_ * 0.12;
          float lines = pow(0.5 + 0.5 * cos(wave * 6.2832 / 0.0095), 6.0) * smoothstep(0.034, 0.042, f_.y) * smoothstep(0.072, 0.060, f_.y) * smoothstep(0.050, 0.030, x_) * front;
          vec2 crow_ = vec2(az - 0.019, f_.y); float crow = pow(0.5 + 0.5 * cos(atan(crow_.y, crow_.x + 0.004) * 11.0), 5.0) * smoothstep(0.0, 0.004, crow_.x) * smoothstep(0.020, 0.010, crow_.x) * smoothstep(0.014, 0.008, abs(crow_.y));
          float deep = old * (fold + 0.55 * lines + 0.45 * crow); c *= 1.0 - 0.26 * deep; fineN = roughened(fineN, vAt, near_ * (-0.0011 * deep + 0.00013 * n2(round_ * 620.0)));
          float lid = smoothstep(0.0042, 0.0018, abs(length(vec2(az * 0.62, f_.y)) - 0.0085)) * front; c *= 1.0 - 0.45 * lid;
        }
        c = mix(c, vHair * 0.8, smoothstep(0.0, 0.5, grown)); // the hair thins to nothing at its edge, and is not cut
        fineR = 0.60; fineF = 0.024; fineGlow = c * vec3(1.0, 0.30, 0.16) * skyIrr(vec3(0.0, 1.0, 0.0)) * 0.05; /* light that has gone in and comes out red */ }
      else if (m_ == 10) { vec2 e_ = vec2(abs(vRest.z) - vFace.z, vRest.y - vFace.y + 0.0005); float d_ = length(e_); c = mix(vec3(0.50, 0.47, 0.44), vec3(0.055, 0.045, 0.035), smoothstep(0.0068, 0.0058, d_)); c = mix(c, vec3(0.004), smoothstep(0.0030, 0.0022, d_)); c *= 0.75 + 0.25 * smoothstep(0.004, -0.002, e_.y); fineR = 0.16; fineF = 0.04; }
      else if (m_ == 1) { c = vHair; float s_ = n2(vec2(a_h * 90.0, v_ * 18.0)) * 0.6 + n2(vec2(a_h * 230.0, v_ * 40.0)) * 0.4; c *= mix(1.0, 0.45 + 1.1 * s_, near_); fineR = 0.74; fineF = 0.022; fineN = normalize(fineN + 0.45 * near_ * (s_ - 0.5) * vec3(cos(a_h), 0.0, sin(a_h))); }
      else {
        float w_ = vTone.a;
        if (w_ > 0.5 && w_ < 1.5) { vec2 g_ = abs(fract(q / 0.018) - 0.5) * 2.0; float k_ = 0.5 * (smoothstep(0.5 - 60.0 * px, 0.5 + 60.0 * px, g_.x) + smoothstep(0.5 - 60.0 * px, 0.5 + 60.0 * px, g_.y)); c = mix(vec3(0.50, 0.49, 0.46), c, mix(0.5, k_, smoothstep(0.012, 0.004, px))); }  // checked
        else if (w_ > 1.5 && w_ < 2.5) { float g_ = abs(fract(q.x / 0.026) - 0.5) * 2.0; c = mix(vec3(0.52, 0.50, 0.46), c, mix(0.42, smoothstep(0.58 - 60.0 * px, 0.58 + 60.0 * px, g_), smoothstep(0.016, 0.005, px))); }  // striped
        else if (w_ > 2.5 && w_ < 3.5) { vec2 g_ = fract(vec2(a_h * 0.15, v_) / 0.017 + vec2(0.5 * floor(v_ / 0.017), 0.0)) - 0.5; c = mix(c, vec3(0.55, 0.53, 0.48), smoothstep(0.22 + 40.0 * px, 0.20 - 10.0 * px, length(g_)) * smoothstep(0.012, 0.004, px)); }  // spotted
        else if (w_ > 3.5 && w_ < 4.5 && !arm) { float x_ = abs(abs(vRest.z) - max(0.0, abs(v_ - 1.235)) * 0.70), belt = smoothstep(0.029 + px, 0.027 - px, abs(vRest.z * sign(v_ - 1.235) * 1.0) < 9.0 ? x_ * 0.82 : 1.0) * step(0.98, v_) * step(v_, 1.475); c = mix(c, vec3(0.50, 0.47, 0.41), max(belt, step(1.478, v_))); }  // a marine's belts, and his white collar
        fineR = 0.95; fineF = 0.007;
        // Cloth: worn paler where it rubs, darker in its folds, and a little salt and tar.
        float g_ = f2s(q * 7.0 + vFace.x * 40.0), wv = n2(q * vec2(900.0, 700.0)); c *= (0.84 + 0.30 * g_) * mix(1.0, 0.95 + 0.10 * wv, smoothstep(0.0011, 0.0004, px));
        if (m_ == 3) c = mix(c, c * vec3(0.72, 0.68, 0.62), smoothstep(0.55, 0.85, f2s(vRest.xy * vec2(9.0, 6.0) + vFace.x * 70.0)) * 0.7 * smoothstep(0.9, 0.4, v_));
        if (m_ == 5 || m_ == 11) { fineR = 0.34; fineF = 0.045; } else if (m_ == 8 || m_ == 13) { fineR = 0.30; fineF = 0.40; } else if (m_ == 4) fineR = 0.62; else if (m_ == 12) fineR = 0.45;
        float cr = n2(q * vec2(34.0, 21.0) + 7.0) + 0.5 * n2(q * vec2(80.0, 52.0)); fineN = normalize(fineN + 0.22 * near_ * (cr - 0.75) * vec3(-sin(a_h), 0.8, cos(a_h))); }
      fineR = mix(fineR, 1.0, smoothstep(0.12, 0.60, length(fwidth(fineN)))); // a crease finer than a dot of the picture has no shine of its own
      diffuseColor.rgb = c * mix(0.42, 1.0, shut); if (!gl_FrontFacing && m_ != 0) fineGlow = c * skyIrr(vec3(0.0, 0.3, 0.0)) * 0.16; /* the inside of a garment, seen where it gapes: not a black hole */ }`;

const WEAR: Partial<Record<Stuff, string>> = {
  sail: /* glsl */ `
    { vec2 m_ = vec2(vSail.x * vSize.x, vSail.y * vSize.y); float px = length(fwidth(m_)), near_ = smoothstep(0.05, 0.006, px), fray = 0.0;
      // Shot holes: ragged, ripped a little down the cloth, their edges frayed.
      if (vRow > 0.5) for (int i = 0; i < 12; i++) {
        vec4 h = texelFetch(uTorn, ivec2(i, int(vRow + 0.5)), 0); if (h.z <= 0.0) break;
        vec2 d = m_ - h.xy; float r = length(d); if (r > 2.2) continue;
        float rag = h.z * (0.62 + 0.75 * n2(d / max(r, 1e-3) * 2.4 + h.w * 41.0)), rip = 0.35 + 1.1 * fract(h.w * 7.3), gape = 0.075 * (1.0 - d.y / rip) * step(0.0, d.y) * step(d.y, rip) * step(0.45, fract(h.w * 3.7));
        float into = min(r - rag, abs(d.x - 0.03 * n2(vec2(d.y * 9.0, h.w * 5.0))) - gape); if (gape <= 0.0) into = r - rag;
        if (into < 0.0) discard;
        fray = max(fray, 1.0 - smoothstep(0.0, 0.055 + px, into));
      }
      // Flax canvas, bleached: each cloth of it a little different from the next.
      float k_ = vSail.z / 0.61, cl = floor(k_), in_ = abs(fract(k_) - 0.5) * 2.0, wide = clamp(px / 0.30, 0.02, 0.5);
      float tint = h11(cl + 3.0 + vSize.x), stain = f2s(m_ * vec2(0.55, 0.32) + vSize), weave = n2(m_ * vec2(260.0, 70.0));
      vec3 cloth_ = mix(vec3(0.68, 0.60, 0.46), vec3(0.76, 0.69, 0.55), tint) * (0.86 + 0.24 * stain) * mix(1.0, 0.93 + 0.14 * weave, near_);
      // The seams doubled, the tabling round the edge, the bands across a topsail with their points.
      float seam = smoothstep(1.0 - 0.085 - wide, 1.0 - 0.085 + wide * 0.4, in_) * smoothstep(0.7, 0.05, px / 0.61);
      float edge = min(min(m_.x, vSize.x - m_.x), min(m_.y, vSize.y - m_.y)), tab = 1.0 - smoothstep(0.10, 0.10 + px, edge), rope = 1.0 - smoothstep(0.028, 0.028 + px, edge);
      float band = 0.0, pts = 0.0;
      if (vSail.w < 1.5) for (int i = 0; i < 3; i++) {
        if (vSail.w < 0.5 && i > 0) break;
        float y = vSize.y * (0.13 + 0.125 * float(i)), d = abs(m_.y - y); band = max(band, 1.0 - smoothstep(0.13, 0.13 + px, d));
        float q = abs(fract(k_ * 0.5) - 0.5) * 1.22, sway = 0.03 * sin(cl * 2.0); pts = max(pts, (1.0 - smoothstep(0.014, 0.014 + px, abs(q + sway * (m_.y - y)))) * step(-0.05, m_.y - y) * step(m_.y - y, 0.62));
      }
      float two = max(max(seam, tab), band);
      diffuseColor.rgb = cloth_ * (1.0 - 0.17 * two) * (1.0 - 0.55 * max(rope, pts * 0.8)); fineThick = 1.0 - 0.5 * two - 0.5 * rope; diffuseColor.rgb *= 1.0 - 0.38 * fray * (0.4 + 0.6 * n2(m_ * 90.0));
      // Creases drawn out from the corners that hold it, and the pucker of the seams.
      float h_ = 0.0; for (int i = 0; i < 4; i++) { vec2 c = m_ - vec2(i == 1 || i == 2 ? vSize.x : 0.0, i > 1 ? vSize.y : 0.0); float r = length(c), a = atan(c.y, c.x); h_ += 0.010 * n2(vec2(a * 11.0, r * 0.35 + float(i) * 9.0)) * exp(-r / 2.6) * smoothstep(0.0, 0.6, r); }
      h_ += 0.004 * smoothstep(0.55, 1.0, in_) * (0.6 + 0.8 * n2(vec2(floor(k_ + 0.5) * 5.0, m_.y * 2.6))) + 0.014 * f2s(m_ * vec2(0.8, 0.45));
      fineN = roughened(fineN, vAt, h_ * smoothstep(0.35, 0.02, px)); }`,
  deck: /* glsl */ `
    { float px = length(fwidth(vOwn)), near_ = smoothstep(0.03, 0.004, px);
      float g = n2(vOwn.xz * vec2(7.0, 160.0)) * 0.6 + n2(vOwn.xz * vec2(19.0, 420.0)) * 0.4, damp = smoothstep(0.52, 0.80, f2s(vOwn.xz * vec2(0.55, 0.8))) * uWetness * 2.2;
      // In a gale the seas come over her bow, and the deck forward does not dry.
      damp = max(damp, max(0.0, uWetness - 0.25) * 1.45 * smoothstep(-8.0, -3.0, vOwn.x + 7.0 * (f2s(vOwn.xz * vec2(0.35, 0.9)) - 0.5)));
      diffuseColor.rgb *= mix(1.0, 0.86 + 0.26 * g, near_) * (0.92 + 0.16 * f2s(vOwn.xz * 1.3));
      diffuseColor.rgb *= 1.0 - (0.38 + 0.34 * max(0.0, uWetness - 0.25)) * min(damp, 1.0); fineR = mix(fineR, 0.22, min(damp, 1.0) * 0.8);
      // The grain stands up a little where it is scrubbed; reckoned across the plank itself, not between points of the picture, which hatches.
      float g2_ = n2((vOwn.xz + vec2(0.0, 0.002)) * vec2(7.0, 160.0)) * 0.6 + n2((vOwn.xz + vec2(0.0, 0.002)) * vec2(19.0, 420.0)) * 0.4; fineN = normalize(fineN - vec3(0.0, 0.0, (g2_ - g) * 0.22 * smoothstep(0.004, 0.0012, px))); }`,
  wood: /* glsl */ `{ float px = length(fwidth(vOwn)), near_ = smoothstep(0.03, 0.003, px), g = n2(vOwn.xz * vec2(9.0, 90.0) + vOwn.y * 60.0); diffuseColor.rgb *= mix(1.0, 0.80 + 0.36 * g, near_); fineR *= 0.85 + 0.3 * g; }`,
  // The builder's paint was mixed for a duller light: truer earth pigments, and weather on them.
  paint: /* glsl */ `{ if (uGlass > 0.5 && uAirOf < 0.0 && distance(vAt, cameraPosition) < 14.0) discard; /* too near for the glass to be focused on: a blur wider than itself */ float px = length(fwidth(vOwn)), near_ = smoothstep(0.03, 0.004, px), run_ = vOwn.x + vOwn.z, g = f2s(vec2(run_ * 1.7, vOwn.y * 7.0)), s = n2(vec2(run_ * 11.0, vOwn.y * 0.9)); float l = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)); diffuseColor.rgb = mix(vec3(l), diffuseColor.rgb, 0.80) * 0.62; diffuseColor.rgb *= (0.84 + 0.24 * g) * (0.93 + 0.12 * s); fineR = mix(fineR, 0.66, g * 0.7); fineN = roughened(fineN, vAt, 0.0010 * n2(vec2(run_ * 6.0, vOwn.y * 34.0)) * near_); }`,
  // Her side: black, a yellow band along the ports, copper below, planked and caulked; the ports cut through it.
  side: /* glsl */ `
    { ${CUT} float al = vOwn.x < uPorts[19] ? vOwn.z : vOwn.x;
      float px = length(fwidth(vOwn)), near_ = smoothstep(0.10, 0.012, px), sh_ = vOwn.y;
      float st = vOwn.y / 0.26, row = floor(st), seam = 1.0 - smoothstep(0.0, 0.06 + px * 4.0, abs(fract(st) - 0.5) * 2.0 < 1.0 ? min(fract(st), 1.0 - fract(st)) : 1.0), butt = 1.0 - smoothstep(0.010, 0.010 + px, abs(fract(al / 5.2 + row * 0.37) - 0.5) * 5.2);
      float w = 0.012 + px, band = smoothstep(uBand.x - w, uBand.x + w, vOwn.y) * (1.0 - smoothstep(uBand.y - w, uBand.y + w, vOwn.y)), cu = 1.0 - smoothstep(0.12, 0.17 + px, vOwn.y);
      float g = f2s(vec2(al * 0.9, vOwn.y * 4.0)), run_ = f2s(vec2(al * 7.0, vOwn.y * 0.5)), salt = smoothstep(1.6, 0.2, vOwn.y) * f2s(vec2(al, vOwn.y) * vec2(1.4, 2.4));
      vec3 c = mix(vec3(0.0075, 0.0072, 0.0070), vec3(0.42, 0.245, 0.060), band); c *= 0.82 + 0.36 * g; c = mix(c, vec3(dot(c, vec3(0.33))) + 0.016, 0.35 * smoothstep(0.45, 0.8, run_)); c = mix(c, vec3(0.12, 0.125, 0.12), 0.22 * salt * (1.0 - cu));
      vec2 pl = vec2(al / 1.2 + 0.5 * mod(floor(vOwn.y / 0.36), 2.0), vOwn.y / 0.36); float lap = (1.0 - smoothstep(0.012, 0.016 + px, min(fract(pl.x) * 1.2, fract(pl.y) * 0.36))) * near_;
      vec3 copper = mix(vec3(0.17, 0.085, 0.045), vec3(0.10, 0.17, 0.14), 0.25 + 0.6 * smoothstep(0.35, 0.75, f2s(vec2(al, vOwn.y) * vec2(0.5, 1.6)))) * (0.92 + 0.16 * h11(floor(pl.x) * 3.1 + floor(pl.y) * 7.7)) * (1.0 - 0.3 * lap) * 0.8;
      diffuseColor.rgb = mix(c * (1.0 - 0.45 * max(seam, butt) * near_), copper, cu); fineR = mix(mix(0.42, 0.62, g), 0.5, cu);
      fineN = roughened(fineN, vAt, 0.002 * g * near_);
      // A plank's edges are eased. Reckoned here, and not from one point of the picture to the next, which draws the groove in steps.
      fineN = normalize(fineN + vec3(0.0, 0.5 * seam * near_ * (1.0 - cu) * (fract(st) - 0.5) * 2.0, 0.0)); }`,
  bulwark: /* glsl */ `
    { ${CUT} float al = vOwn.x < uPorts[19] ? vOwn.z : vOwn.x;
      float px = length(fwidth(vOwn)), near_ = smoothstep(0.05, 0.005, px), st = vOwn.y / 0.24, row = floor(st), f_ = fract(st), seam = 1.0 - smoothstep(0.012, 0.020 + px, min(f_, 1.0 - f_) * 0.24), butt = 1.0 - smoothstep(0.003, 0.004 + px, abs(fract(al / 4.6 + row * 0.41) - 0.5) * 4.6);
      float g = f2s(vec2(al * 1.6 + row, vOwn.y * 8.0)), s = n2(vec2(al * 40.0 + row * 9.0, vOwn.y * 240.0)), drip = f2s(vec2(al * 9.0, vOwn.y * 0.8)), worn = smoothstep(0.60, 0.78, f2s(vec2(al, vOwn.y) * vec2(3.0, 9.0) + row));
      vec3 c = vec3(0.105, 0.021, 0.012) * (0.80 + 0.34 * g) * (0.90 + 0.16 * h11(row + 2.0)); c = mix(c, vec3(0.20, 0.10, 0.06), 0.35 * worn); c *= 1.0 - 0.18 * smoothstep(0.5, 0.8, drip);
      // Nail heads, puttied over, at the timbers.
      vec2 nail = vec2((fract(al / 0.62) - 0.5) * 0.62, (abs(f_ - 0.5) - 0.28) * 0.24); float hd = 1.0 - smoothstep(0.008, 0.011 + px, length(nail));
      diffuseColor.rgb = c * (1.0 - 0.6 * max(seam, butt) * near_) * (1.0 - 0.18 * hd * near_); fineR = 0.40 + 0.25 * g;
      fineN = roughened(fineN, vAt, (0.0004 * s * smoothstep(0.0022, 0.0006, px) + 0.0012 * g) * near_); fineN = normalize(fineN + vec3(0.0, 0.5 * seam * near_ * (f_ - 0.5) * 2.0, 0.0)); }`,
  red: /* glsl */ `{ float px = length(fwidth(vOwn)), g = f2s(vec2((vOwn.x + vOwn.z) * 2.6, vOwn.y * 7.0)); diffuseColor.rgb = mix(vec3(0.105, 0.021, 0.012), vec3(0.16, 0.08, 0.05), 0.35 * smoothstep(0.6, 0.8, f2s(vOwn.xy * vec2(5.0, 9.0)))) * (0.80 + 0.36 * g); fineR = 0.48 + 0.2 * g; }`,
  // The hammocks under their cloth: canvas painted against the wet, dull and gone pale along its ridge, the netting drawn over it.
  hammock: /* glsl */ `
    { float px = length(fwidth(vOwn)), near_ = smoothstep(0.03, 0.004, px), i = floor(vOwn.x / 0.61), g = f2s(vOwn.xy * vec2(2.2, 5.0)), s = f2s(vec2(vOwn.x * 9.0, vOwn.y * 1.6));
      vec3 c = mix(vec3(0.100, 0.093, 0.074), vec3(0.150, 0.140, 0.112), g) * (0.93 + 0.12 * h11(i + 5.0)); c = mix(c, vec3(0.23, 0.215, 0.18), 0.55 * smoothstep(0.45, 0.95, fineN.y) * smoothstep(0.35, 0.7, s));
      float seam = 1.0 - smoothstep(0.004, 0.008 + px, abs(fract(vOwn.x / 0.61) - 0.5) * 0.61 - 0.297 + 0.297), run_ = vOwn.x, dg = 0.085, wy = 1.0 - smoothstep(0.55, 0.85, fineN.y);
      vec2 n_ = abs(fract(vec2(run_ + vOwn.y, run_ - vOwn.y) / dg) - 0.5) * dg; float net = (1.0 - smoothstep(0.0032, 0.0045 + px, min(n_.x, n_.y))) * wy * smoothstep(0.022, 0.006, px), shade_ = (1.0 - smoothstep(0.004, 0.016 + px, min(n_.x, n_.y))) * wy * smoothstep(0.03, 0.008, px);
      diffuseColor.rgb = mix(c * (1.0 - 0.35 * seam * near_) * (1.0 - 0.35 * shade_), vec3(0.19, 0.145, 0.085), net);
      float cr = n2(vOwn.xy * vec2(7.0, 24.0)), cx = n2((vOwn.xy + vec2(0.02, 0.0)) * vec2(7.0, 24.0)), cy = n2((vOwn.xy + vec2(0.0, 0.01)) * vec2(7.0, 24.0)); fineN = normalize(fineN - vec3((cx - cr) * 0.9, (cy - cr) * 1.1, 0.0) * near_); }`,
  // Horn and glass: dark by day, with the sky in it. And what the lamp lights, which is only seen to by night.
  pane: `{ diffuseColor.rgb = vec3(0.045, 0.040, 0.026); }`,
  lamp: /* glsl */ `{ vec2 q = vOwn.xz; diffuseColor.rgb = vec3(0.42, 0.39, 0.31) * (0.85 + 0.2 * n2(vOwn.xz * 160.0)); fineGlow = vec3(1.0, 0.50, 0.15) * uLamp / max(texelFetch(uEyeNow, ivec2(0), 0).r, 1e-4); }`,
  // Bunting is wool, dyed: its red is madder and its blue indigo, and it is thin enough to see the light through. Sewn of breadths.
  cloth: /* glsl */ `{ if (uGlass > 0.5 && uAirOf < 0.0 && distance(vAt, cameraPosition) < 14.0) discard; /* too near for the glass to be focused on: a blur wider than itself */ vec3 c = diffuseColor.rgb; float l = dot(c, vec3(0.25, 0.65, 0.10)); c = mix(vec3(l), c, 0.80); c = c.r > 2.2 * max(c.g, c.b) ? c * vec3(0.52, 0.8, 0.9) : c.b > 1.8 * c.r ? c * vec3(1.1, 1.0, 0.62) : c * vec3(0.80, 0.77, 0.68); diffuseColor.rgb = c * (0.90 + 0.16 * f2s(vOwn.xy * vec2(1.7, 2.9))); }`,
  folk: FOLK,
  // The coast of the Côtes du Nord: pink sandstone in beds where it is steep and by the water, heath on the capes, and inland small fields in thick hedges.
  land: `if (max(abs(vOwn.x - uRoom.x), abs(vOwn.z - uRoom.y)) < uRoom.z) discard;\n${GROUND}`,
  ground: GROUND,
  // Twigs and leaf: broken light and dark, coarser far off, and a ragged edge near at hand.
  leaf: /* glsl */ `{ float px = length(fwidth(vOwn)), l_ = f2s(vOwn.xz * 0.9 + vOwn.y * 0.7), m_ = f2s(vOwn.zx * 2.7 - vOwn.y * 2.1); diffuseColor.rgb *= 0.55 + 0.9 * mix(l_, m_, 0.45 * smoothstep(1.2, 0.2, px)); fineR = 0.98; }`,
  iron: /* glsl */ `{ if (uGlass > 0.5 && uAirOf < 0.0 && distance(vAt, cameraPosition) < 14.0) discard; /* too near for the glass to be focused on: a blur wider than itself */ float g = f2s(vOwn.xz * 14.0 + vOwn.y * 11.0); diffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)) * vec3(1.16, 1.0, 0.82), 0.85) * (0.52 + 0.3 * g); fineR = min(1.0, fineR * (0.94 + 0.12 * g)); }` /* blacking, brown where it is worn, and matt (T221): the guns were lacquered with lamp black and tar, not polished */,
};

/** How brightly a boat shows by starlight, judged from the pictures: told from the water at ten metres, and no more. */
const STARLIT = "0.15";

/** Sun, sky and haze on a surface; `thin` how much comes through from behind. */
function lit(metal: number, thin: number): string {
  return /* glsl */ `
    vec3 fineV = normalize(cameraPosition - vAt); float fineAO = 1.0;
    if (uAOOn > 0.5) { vec4 q = uAOWas * vec4(vAt, 1.0); vec2 s = q.xy / q.w * 0.5 + 0.5; if (s.x > 0.0 && s.x < 1.0 && s.y > 0.0 && s.y < 1.0) fineAO = texture2D(uAO, s).r; }
    float fineS = shadeOf(), nl = dot(fineN, uSun), nv = clamp(dot(fineN, fineV), 0.04, 1.0), a_ = fineR * fineR;
    vec3 alb = diffuseColor.rgb * ${(1 - metal).toFixed(1)}, spec0 = mix(vec3(fineF), diffuseColor.rgb, ${metal.toFixed(1)});
    vec3 fineLight = alb * (skyIrr(fineN) * fineAO + uSunE * max(nl, 0.0) * fineS) / PI;
    if (uFlash.w > 0.01) { vec3 f_ = uFlash.xyz - vAt; float d2 = dot(f_, f_); fineLight += alb * vec3(1.0, 0.62, 0.30) * uFlash.w * (0.15 + 0.85 * max(dot(fineN, f_) / sqrt(d2), 0.0)) / (d2 + 2.0) / PI; }
    // The binnacle's lamp, shut in on three sides: it lights the compass, and the hands and faces of the men at the wheel.
    if (uLampAt.w > 0.0) { vec3 f_ = uLampAt.xyz - vAt; float d2 = dot(f_, f_); if (d2 < 60.0) { vec3 w_ = f_ / sqrt(d2); fineLight += alb * vec3(1.0, 0.50, 0.17) * uLampAt.w / max(texelFetch(uEyeNow, ivec2(0), 0).r, 1e-4) * (0.1 + 0.9 * max(dot(fineN, w_), 0.0)) * smoothstep(0.05, 0.75, -dot(w_, uLampWay)) / (d2 + 0.12) / PI; } }
    vec3 h_ = normalize(uSun + fineV); float vh = clamp(dot(fineV, h_), 0.0, 1.0); vec3 F_ = spec0 + (1.0 - spec0) * pow(1.0 - vh, 5.0);
    fineLight += uSunE * max(nl, 0.0) * fineS * F_ * min(ggx(max(dot(fineN, h_), 0.0), max(a_, 0.03)) * vis(max(nl, 0.001), nv, a_), 40.0);
    vec3 r_ = reflect(-fineV, fineN); vec3 Fe = spec0 + (max(vec3(1.0 - fineR), spec0) - spec0) * pow(1.0 - nv, 5.0);
    vec3 env = mix(skyIrr(vec3(r_.x, -0.6, r_.z)) / PI, skySeen(vec3(r_.x, max(r_.y, 0.01), r_.z), 2.5 + 6.0 * fineR), smoothstep(-0.7 * fineR, 0.7 * fineR + 0.02, r_.y));
    fineLight += env * Fe * fineAO * fineAO;
    ${thin > 0 ? `{ vec3 through = diffuseColor.rgb * diffuseColor.rgb * vec3(1.0, 0.90, 0.72); fineLight = fineLight * ${(1 - thin * 0.45).toFixed(3)} + through * ${thin.toFixed(3)} * fineThick * (uSunE * max(-nl, 0.0) * fineBack + skyIrr(-fineN) * 0.8 * fineAO) / PI; }`.replace("fineBack", "fineS") : ""}
    // A boat by starlight, with black water behind her: a little of what falls on her given back, as bright whatever the eye's opening, and with no colour, as the eye sees none by it.
    if (uStar.x > 0.0) fineLight = max(fineLight, (dot(alb, vec3(0.15, 0.55, 0.30)) * 0.9 + 0.02) * vec3(0.85, 1.0, 1.15) * (0.65 + 0.35 * fineN.y) * uStar.x * ${STARLIT} / max(texelFetch(uEyeNow, ivec2(0), 0).r, 1e-4));
    fineLight += fineGlow;
  `;
}
