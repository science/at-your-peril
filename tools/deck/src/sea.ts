/**
 * The sea and the sky round the captain's ship (docs/design/the-deck-drawn.md, models 1 and 2).
 *
 * The sea is a disc centred on her, its surface lowered by the curve of the earth (`curvatureDrop`,
 * the rule of sight's own function), so the horizon falls where the lookout's sums put it and a far
 * ship's hull goes under it. Near her it runs in Gerstner waves (waves.ts) moved on the graphics
 * card; further out the waves are only in the light on it, and toward the horizon it is the sky's
 * reflection and the haze. It is grey-green, as the Channel is, with the sky in it by Fresnel's
 * law, the sun's glitter, light through the thin crests and white water where they break.
 *
 * The sky is a dome with the haze at its foot, a sun, and clouds drifting with the wind. In fog
 * both are the fog's colour.
 */
import * as THREE from "three";
import { curvatureDrop } from "../../../src/core/horizon.ts";
import { halfBreadthAt } from "../../../src/core/shapes.ts";
import { heightAt as waveHeightAt, phasesAt, rippleSet, waveSet, WAVE_COUNT, RIPPLES, type Wave } from "./waves.ts";

/** Out to here (m): past where the tallest truck shows over the horizon from the masthead. */
export const SEA_RADIUS = 60_000;
/** The first ring (m from her centre) lies under any hull she may be: the sea inside it is never seen. */
const SEGMENTS = 256, FIRST = 3;
/** The waves move the surface fully inside the first radius (m), and not at all past the second: where the rings are close enough to carry them. */
const LIFT_FULL = 160, LIFT_NONE = 480;
/**
 * Each ring this much further out than the last: finely inside `FINE_TO` m, a little past where the waves
 * lift the surface, coarser beyond, where they only light it (T17: out to 2 km before, 26,000 triangles
 * more for no change in the picture).
 */
const NEAR_STEP = 0.03, FAR_STEP = 0.08, FINE_TO = 1.25 * LIFT_NONE;
/** The waves' light on the surface fades out between these (m). */
const LIGHT_FULL = 2500, LIGHT_NONE = 14_000;
/** The white water's pattern repeats every so many metres of sea (its noise is periodic, so it never jumps). */
const FOAM_PERIOD = 512;
/** Toward the sun: east-south-east and a third of the way up the sky, as in a forenoon. */
export const SUN = new THREE.Vector3(0.62, 0.55, 0.56).normalize();
const RIPPLE_COUNT = RIPPLES.length;

/**
 * The sea kept out of the hulls near the eye (T29: a brig's deck stands a metre above her waterline,
 * and the waves rose through it in her waist). For each of up to `DRY_MAX` hulls the shader is given
 * her place, her axes and a table of her half-breadths at `DRY_SAMPLES` stations from stern to stem,
 * a little inside her side so that no gap shows where she meets the water; it leaves out the water
 * inside. `dryAt` is the same test, for the tests.
 */
export const DRY_SAMPLES = 24, DRY_MAX = 4;
const DRY_INSIDE = 0.95;
export interface DryHull { aft: number; fore: number; half: number[] }

export function dryHull(outline: readonly (readonly [number, number])[]): DryHull {
  const xs = outline.map((p) => p[0]), aft = Math.min(...xs), fore = Math.max(...xs);
  const half = Array.from({ length: DRY_SAMPLES }, (_, i) => DRY_INSIDE * halfBreadthAt(outline, aft + ((fore - aft) * i) / (DRY_SAMPLES - 1)));
  return { aft, fore, half };
}

/** Whether the water at a place in her own axes (m forward of her middle, m to starboard) is inside her hull. */
export function dryAt(h: DryHull, along: number, across: number): boolean {
  if (along <= h.aft || along >= h.fore) return false;
  const u = ((along - h.aft) / (h.fore - h.aft)) * (DRY_SAMPLES - 1), k = Math.floor(u), f = u - k;
  const half = h.half[k]! + (h.half[Math.min(k + 1, DRY_SAMPLES - 1)]! - h.half[k]!) * f;
  return Math.abs(across) < half;
}

/** A hull in the scene for the sea to keep out of: her middle at the waterline, her forward and starboard axes on the water (unit vectors divided by her drawing's scale), and her table. */
export interface DryPlace { x: number; z: number; fx: number; fz: number; sx: number; sz: number; hull: DryHull }

export interface Sea {
  mesh: THREE.Mesh;
  sky: THREE.Mesh;
  /** Move the waves on: `t` game seconds, the sea's height (m), period (s) and the way it runs from (deg true), and how far the ship has run east and north through it (m); the wind's force (Beaufort) for the white water and the clouds. */
  update(t: number, height: number, period: number, from: number, east: number, north: number, force?: number): void;
  /** The colours of the air: the horizon, the zenith, and how much of it is fog (0 to 1). */
  colour(horizon: THREE.Color, zenith: THREE.Color, water: THREE.Color, fogginess?: number): void;
  /** The scene's fog, as the sea and sky must follow it (their shaders do their own). */
  fog(colour: THREE.Color, density: number): void;
  /** Toward the sun (a unit vector in the scene), and how much of the day's light there is (0 to 1). */
  sun(toward: THREE.Vector3, day?: number): void;
  /** Toward the moon (a unit vector in the scene), or null for none: drawn lit from the sun (night.ts, `moonLit`). */
  moon(toward: THREE.Vector3 | null): void;
  /** The sea's height (m, from her waterline's level) at a place in the scene, for things floating on it. */
  heightAt(x: number, z: number): number;
  /** The hulls to keep the water out of, nearest first; past `DRY_MAX` they are left out. */
  dry(places: readonly DryPlace[]): void;
}

const COMMON = /* glsl */ `
  uniform vec3 uSun;
  uniform vec3 uHorizon;
  uniform vec3 uZenith;
  uniform float uFog;
  uniform vec3 uFogColour;
  uniform float uFogDensity;
  // How much of the day's light there is (1 by day, 0 on a dark night): the sun's haze, the clouds, the glitter,
  // the light through the crests and the white water are all lit by it.
  uniform float uDay;
  vec3 skyAt(vec3 d) {
    float up = clamp(d.y, 0.0, 1.0);
    vec3 c = mix(uHorizon, uZenith, clamp(pow(up, 0.5) * 1.15, 0.0, 1.0));
    // A brighter haze toward the sun.
    float toSun = max(dot(d, uSun), 0.0);
    c += vec3(1.0, 0.93, 0.8) * (0.25 * pow(toSun, 8.0) + 0.15 * pow(toSun, 2.0)) * (1.0 - uFog) * uDay;
    return mix(c, uFogColour, uFog);
  }
  float hash(vec2 p, float period) {
    p = mod(p, period);
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float vnoise(vec2 p, float period) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i, period), hash(i + vec2(1.0, 0.0), period), u.x),
               mix(hash(i + vec2(0.0, 1.0), period), hash(i + vec2(1.0, 1.0), period), u.x), u.y);
  }
`;

const SEA_VERTEX = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  uniform vec4 uWaveA[${WAVE_COUNT}];
  uniform vec2 uWaveB[${WAVE_COUNT}];
  varying vec3 vWorld;
  varying vec2 vRest;
  void main() {
    vec3 p = position;
    float r = length(p.xz);
    float lift = 1.0 - smoothstep(${LIFT_FULL.toFixed(1)}, ${LIFT_NONE.toFixed(1)}, r);
    vec3 d = vec3(0.0);
    for (int i = 0; i < ${WAVE_COUNT}; i++) {
      vec4 a = uWaveA[i]; vec2 b = uWaveB[i];
      float th = a.z * dot(a.xy, p.xz) + b.y;
      float c = cos(th), s = sin(th);
      d.x += b.x * a.w * a.x * c;
      d.z += b.x * a.w * a.y * c;
      d.y += a.w * s;
    }
    p += d * lift;
    vRest = position.xz;
    vec4 world = modelMatrix * vec4(p, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
    #include <logdepthbuf_vertex>
  }
`;

const SEA_FRAGMENT = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  ${COMMON}
  uniform vec4 uWaveA[${WAVE_COUNT}];
  uniform vec2 uWaveB[${WAVE_COUNT}];
  uniform vec4 uRipA[${RIPPLE_COUNT}];
  uniform float uRipC[${RIPPLE_COUNT}];
  uniform vec3 uDeep;
  uniform vec3 uThin;
  uniform float uFoam;
  uniform float uAmp;
  uniform vec2 uFoamShift;
  uniform int uDryCount;
  uniform vec4 uDryAt[${DRY_MAX}];
  uniform vec2 uDryS[${DRY_MAX}];
  uniform vec2 uDryEnds[${DRY_MAX}];
  uniform float uDryHalf[${DRY_MAX * DRY_SAMPLES}];
  varying vec3 vWorld;
  varying vec2 vRest;
  void main() {
    // No water inside a hull (dryAt in sea.ts).
    for (int i = 0; i < ${DRY_MAX}; i++) {
      if (i >= uDryCount) break;
      vec2 d = vWorld.xz - uDryAt[i].xy;
      float along = dot(d, uDryAt[i].zw), across = dot(d, uDryS[i]);
      vec2 e = uDryEnds[i];
      if (along <= e.x || along >= e.y) continue;
      float u = (along - e.x) / (e.y - e.x) * ${(DRY_SAMPLES - 1).toFixed(1)};
      int k = int(floor(u));
      int base = i * ${DRY_SAMPLES};
      float hb = mix(uDryHalf[base + k], uDryHalf[base + min(k + 1, ${DRY_SAMPLES - 1})], u - float(k));
      if (abs(across) < hb) discard;
    }
    #include <logdepthbuf_fragment>
    vec3 toEye = cameraPosition - vWorld;
    float dist = length(toEye);
    vec3 v = toEye / dist;
    float r = length(vRest);
    float light = 1.0 - smoothstep(${LIGHT_FULL.toFixed(1)}, ${LIGHT_NONE.toFixed(1)}, r);
    float lift = 1.0 - smoothstep(${LIFT_FULL.toFixed(1)}, ${LIFT_NONE.toFixed(1)}, r);
    // The waves' slope, and how far the surface is squeezed (the Jacobian: under one where a crest sharpens).
    vec3 n = vec3(0.0, 1.0, 0.0);
    float jxx = 1.0, jzz = 1.0, jxz = 0.0, crest = 0.0;
    // Past where the waves light the surface nothing below changes it: skip the work (T17).
    if (light > 0.0) for (int i = 0; i < ${WAVE_COUNT}; i++) {
      vec4 a = uWaveA[i]; vec2 b = uWaveB[i];
      float th = a.z * dot(a.xy, vRest) + b.y;
      float c = cos(th), s = sin(th), ka = a.z * a.w;
      n.x -= a.x * ka * c * light;
      n.z -= a.y * ka * c * light;
      n.y -= b.x * ka * s * light;
      jxx -= b.x * ka * a.x * a.x * s * lift;
      jzz -= b.x * ka * a.y * a.y * s * lift;
      jxz -= b.x * ka * a.x * a.y * s * lift;
      crest += a.w * s;
    }
    // The ruffle on it, each fading out before it is too fine for the pixels.
    for (int i = 0; i < ${RIPPLE_COUNT}; i++) {
      vec4 a = uRipA[i];
      float len = 6.2831853 / a.z;
      if (dist >= len * 120.0) continue; // faded out entirely
      float fade = 1.0 - smoothstep(len * 25.0, len * 120.0, dist);
      float th = a.z * dot(a.xy, vRest) + uRipC[i];
      float c = cos(th);
      n.x -= a.x * a.w * c * fade * (0.4 + 0.6 * uFoam);
      n.z -= a.y * a.w * c * fade * (0.4 + 0.6 * uFoam);
    }
    n = normalize(n);
    float facing = max(dot(n, v), 0.0);
    // Fresnel's law, held down a little: a rough sea scatters some of the sky away.
    float fresnel = (0.02 + 0.98 * pow(1.0 - facing, 5.0)) * 0.75;
    vec3 rd = reflect(-v, n);
    rd.y = abs(rd.y);
    // The sky in the water: the faces turned toward the eye show more of the sky above the haze.
    vec3 sky = mix(skyAt(rd), mix(uZenith, uFogColour, uFog), 0.25) * 0.88;
    // The water itself: dark grey-green, lit by the sky, greener where the light comes through a crest.
    float sunUp = max(uSun.y, 0.0);
    vec3 body = uDeep * (0.55 + 0.45 * sunUp);
    float h = clamp(crest / max(uAmp, 0.05) * 0.5 + 0.5, 0.0, 1.0);
    float through = pow(max(dot(-v, uSun) * 0.5 + 0.5, 0.0), 2.0) * 0.6 + 0.4;
    body += uThin * h * h * through * (1.0 - fresnel) * lift * uDay;
    vec3 col = mix(body, sky, fresnel);
    // The sun on it: the glitter path and a broader sheen.
    float toSun = max(dot(rd, uSun), 0.0);
    col += vec3(1.0, 0.95, 0.85) * (pow(toSun, 900.0) * 9.0 + pow(toSun, 90.0) * 0.35) * (1.0 - uFog) * uDay;
    // White water where the crests are squeezed sharpest, broken up; more of it as the wind rises.
    float j = jxx * jzz - jxz * jxz;
    // Its noise is worked out only where there can be white water: near, or far with wind and light (T17).
    float foam = 0.0;
    bool near = lift > 0.0, far = uFoam > 0.0 && lift < 1.0 && light > 0.0;
    if (near || far) {
      vec2 q = (vRest + uFoamShift) * 0.45;
      float breakup = vnoise(q, ${(FOAM_PERIOD * 0.45).toFixed(2)}) * 0.6 + vnoise(q * 2.7, ${(FOAM_PERIOD * 0.45 * 2.7).toFixed(2)}) * 0.4;
      float edge = mix(0.12, 0.55, uFoam);
      if (near) foam = smoothstep(edge, edge - 0.22, j) * smoothstep(0.35, 0.75, breakup) * lift;
      // A few white horses scattered over the far sea, by the wind.
      if (far) {
        float horses = smoothstep(0.82 - 0.2 * uFoam, 0.95, vnoise(q * 0.12, ${(FOAM_PERIOD * 0.45 * 0.12).toFixed(2)})) * smoothstep(0.55, 0.9, breakup) * uFoam * (1.0 - lift) * light;
        foam = max(foam, horses * 0.7);
      }
    }
    col = mix(col, vec3(0.92, 0.95, 0.95) * (0.6 + 0.4 * sunUp) * (0.05 + 0.95 * uDay), foam * 0.85);
    // The haze or the fog, as the scene's fog has it.
    float f = 1.0 - exp(-pow(uFogDensity * dist, 2.0));
    col = mix(col, uFogColour, f);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const SKY_VERTEX = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    #include <logdepthbuf_vertex>
  }
`;

const SKY_FRAGMENT = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  ${COMMON}
  uniform vec2 uCloudShift;
  uniform float uCloud;
  uniform vec3 uMoon;
  uniform float uMoonUp;
  varying vec3 vDir;
  float fbm(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { s += a * vnoise(p, 4096.0); p = p * 2.03 + vec2(17.3, 9.1); a *= 0.5; }
    return s;
  }
  void main() {
    #include <logdepthbuf_fragment>
    vec3 d = normalize(vDir);
    vec3 col = skyAt(d);
    float toSun = max(dot(d, uSun), 0.0);
    // The sun, and the clouds over it.
    float disc = smoothstep(0.99985, 0.99993, toSun);
    if (d.y > 0.0) {
      vec2 uv = d.xz / (d.y + 0.12) * 1.6 + uCloudShift;
      float c = fbm(uv);
      // The weather keeps no cloud cover: by night no clouds are drawn, only the dark sky (the coordinator, 2026-12-18).
      float cover = smoothstep(0.62 - 0.22 * uCloud, 0.9 - 0.15 * uCloud, c) * smoothstep(0.05, 0.35, uDay);
      float shade = smoothstep(0.4, 0.95, fbm(uv * 1.7 + 3.1));
      vec3 lit = vec3(1.0, 0.98, 0.95) * (0.9 + 0.3 * pow(toSun, 6.0));
      vec3 under = mix(uHorizon, vec3(0.55, 0.58, 0.62), 0.6);
      vec3 cloud = mix(lit, under, shade * 0.7) * (0.03 + 0.97 * uDay);
      float low = smoothstep(0.0, 0.25, d.y);
      cover *= low * (1.0 - uFog);
      col = mix(col, mix(uHorizon, cloud, low), cover * 0.9);
      disc *= 1.0 - cover;
    }
    col += vec3(1.0, 0.96, 0.88) * disc * 6.0 * (1.0 - uFog);
    // The moon: her face lit where her sphere faces the sun (night.ts, moonLit), pale by day, plain by night.
    float toMoon = dot(d, uMoon);
    if (uMoonUp > 0.5 && d.y > 0.0 && toMoon > 0.99997) {
      vec3 right = normalize(vec3(-uMoon.z, 0.0, uMoon.x));
      vec3 upw = cross(right, uMoon);
      vec3 off = d - uMoon * toMoon;
      float R = 0.0065;
      float x = dot(off, right) / R, y = dot(off, upw) / R, r2 = x * x + y * y;
      if (r2 < 1.0) {
        vec3 n = x * right + y * upw - sqrt(1.0 - r2) * uMoon;
        float lit = smoothstep(-0.04, 0.04, dot(n, uSun));
        float edge = 1.0 - smoothstep(0.85, 1.0, r2);
        col = mix(col, max(col, vec3(0.93, 0.92, 0.86)), lit * edge * (1.0 - uFog) * (0.35 + 0.65 * (1.0 - uDay)));
      }
    }
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function buildSea(): Sea {
  // Rings spaced wider as they go out: fine near the ship, coarse at the horizon.
  const radii: number[] = [0];
  for (let r = FIRST; r < SEA_RADIUS; r *= 1 + (r < FINE_TO ? NEAR_STEP : FAR_STEP)) radii.push(r);
  radii.push(SEA_RADIUS);
  const pos: number[] = [], idx: number[] = [];
  pos.push(0, 0, 0);
  for (let i = 1; i < radii.length; i++) {
    for (let j = 0; j < SEGMENTS; j++) {
      const a = (j / SEGMENTS) * Math.PI * 2, r = radii[i]!;
      pos.push(Math.cos(a) * r, -curvatureDrop(r), Math.sin(a) * r);
    }
  }
  const at = (ring: number, seg: number) => (ring === 0 ? 0 : 1 + (ring - 1) * SEGMENTS + (seg % SEGMENTS));
  for (let j = 0; j < SEGMENTS; j++) idx.push(at(0, 0), at(1, j + 1), at(1, j));
  for (let i = 1; i < radii.length - 1; i++) for (let j = 0; j < SEGMENTS; j++) {
    const a = at(i, j), b = at(i, j + 1), c = at(i + 1, j), d = at(i + 1, j + 1);
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  // The waves move it on the graphics card: never cull it by its resting bounds.
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), SEA_RADIUS);

  const shared = {
    uSun: { value: SUN.clone() },
    uDay: { value: 1 },
    uHorizon: { value: new THREE.Color(0xbac8d1) },
    uZenith: { value: new THREE.Color(0x5b87b0) },
    uFog: { value: 0 },
    uFogColour: { value: new THREE.Color(0xbac8d1) },
    uFogDensity: { value: 0 },
  };
  const water = new THREE.ShaderMaterial({
    vertexShader: SEA_VERTEX,
    fragmentShader: SEA_FRAGMENT,
    uniforms: {
      ...shared,
      uWaveA: { value: Array.from({ length: WAVE_COUNT }, () => new THREE.Vector4()) },
      uWaveB: { value: Array.from({ length: WAVE_COUNT }, () => new THREE.Vector2()) },
      uRipA: { value: Array.from({ length: RIPPLE_COUNT }, () => new THREE.Vector4()) },
      uRipC: { value: new Array<number>(RIPPLE_COUNT).fill(0) },
      uDeep: { value: new THREE.Color(0x14332f) },
      uThin: { value: new THREE.Color(0x2f7a68) },
      uFoam: { value: 0.3 },
      uAmp: { value: 1 },
      uFoamShift: { value: new THREE.Vector2() },
      uDryCount: { value: 0 },
      uDryAt: { value: Array.from({ length: DRY_MAX }, () => new THREE.Vector4()) },
      uDryS: { value: Array.from({ length: DRY_MAX }, () => new THREE.Vector2()) },
      uDryEnds: { value: Array.from({ length: DRY_MAX }, () => new THREE.Vector2()) },
      uDryHalf: { value: new Array<number>(DRY_MAX * DRY_SAMPLES).fill(0) },
    },
  });
  // Both faces: where a steep crest leans over, its back must not open a hole to the sky.
  water.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(g, water);
  mesh.frustumCulled = false;

  const skyGeo = new THREE.SphereGeometry(SEA_RADIUS * 1.2, 48, 24);
  const skyMat = new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX,
    fragmentShader: SKY_FRAGMENT,
    uniforms: { ...shared, uCloudShift: { value: new THREE.Vector2() }, uCloud: { value: 0.4 }, uMoon: { value: new THREE.Vector3(0, 1, 0) }, uMoonUp: { value: 0 } },
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.renderOrder = -1;
  sky.frustumCulled = false;

  let waves: Wave[] = waveSet(0, 6, 0), phases: number[] = phasesAt(waves, 0, 0, 0);
  let key = "";
  let lastT = -1;
  const cloud = { x: 0, z: 0 };
  return {
    mesh, sky,
    update(t, height, period, from, east, north, force = 4) {
      const k = `${height.toFixed(3)}:${period.toFixed(3)}:${from.toFixed(2)}`;
      if (k !== key) { waves = waveSet(height, period, from); key = k; }
      // The ship's run east and south (scene x, z).
      phases = phasesAt(waves, t, east, -north);
      const u = water.uniforms;
      waves.forEach((w, i) => {
        (u.uWaveA!.value as THREE.Vector4[])[i]!.set(w.dx, w.dz, w.k, w.amp);
        (u.uWaveB!.value as THREE.Vector2[])[i]!.set(w.q, phases[i]!);
      });
      const ripples = rippleSet(from), rc = phasesAt(ripples, t, east, -north);
      ripples.forEach((rp, i) => {
        (u.uRipA!.value as THREE.Vector4[])[i]!.set(rp.dx, rp.dz, rp.k, rp.slope);
        (u.uRipC!.value as number[])[i] = rc[i]!;
      });
      u.uAmp!.value = Math.max(0.05, height / 2);
      u.uFoam!.value = Math.max(0, Math.min(1, (force - 2.5) / 5));
      const m = (v: number) => ((v % FOAM_PERIOD) + FOAM_PERIOD) % FOAM_PERIOD;
      (u.uFoamShift!.value as THREE.Vector2).set(m(east), m(-north));
      // The clouds drift downwind, a little faster than the sea is run through.
      if (lastT >= 0 && t > lastT && t - lastT < 600) {
        const dt = t - lastT, run = ((from + 180) * Math.PI) / 180, speed = 0.00004 * (2 + force);
        cloud.x += Math.sin(run) * speed * dt;
        cloud.z += -Math.cos(run) * speed * dt;
      }
      lastT = t;
      (skyMat.uniforms.uCloudShift!.value as THREE.Vector2).set(cloud.x, cloud.z);
      skyMat.uniforms.uCloud!.value = Math.max(0, Math.min(1, (force - 1) / 6));
    },
    colour(horizon, zenith, sea, fogginess = 0) {
      shared.uHorizon.value.copy(horizon);
      shared.uZenith.value.copy(zenith);
      shared.uFog.value = fogginess;
      water.uniforms.uDeep!.value.copy(sea);
    },
    fog(colour, density) {
      shared.uFogColour.value.copy(colour);
      shared.uFogDensity.value = density;
    },
    moon(toward) {
      skyMat.uniforms.uMoonUp!.value = toward ? 1 : 0;
      if (toward) (skyMat.uniforms.uMoon!.value as THREE.Vector3).copy(toward);
    },
    sun(toward, day = 1) {
      shared.uSun.value.copy(toward);
      shared.uDay.value = day;
    },
    heightAt(x, z) {
      const r = Math.hypot(x, z);
      const lift = 1 - smooth(LIFT_FULL, LIFT_NONE, r);
      return -curvatureDrop(r) + (lift > 0 ? waveHeightAt(waves, phases, x, z) * lift : 0);
    },
    dry(places) {
      const u = water.uniforms, n = Math.min(DRY_MAX, places.length), half = u.uDryHalf!.value as number[];
      u.uDryCount!.value = n;
      for (let i = 0; i < n; i++) {
        const p = places[i]!;
        (u.uDryAt!.value as THREE.Vector4[])[i]!.set(p.x, p.z, p.fx, p.fz);
        (u.uDryS!.value as THREE.Vector2[])[i]!.set(p.sx, p.sz);
        (u.uDryEnds!.value as THREE.Vector2[])[i]!.set(p.hull.aft, p.hull.fore);
        for (let k = 0; k < DRY_SAMPLES; k++) half[i * DRY_SAMPLES + k] = p.hull.half[k]!;
      }
    },
  };
}

/** GLSL's smoothstep. */
function smooth(a: number, b: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
