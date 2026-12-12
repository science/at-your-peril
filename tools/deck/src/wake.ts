/**
 * Wakes (docs/design/the-deck-drawn.md, model 3): each ship's track through the water, kept as points
 * fixed in the water (so a wake stays where she made it as she sails on), and drawn as a ribbon of
 * foam as broad as her beam at her stern, widening and fading behind her, whiter the faster she went.
 *
 * The track is pure (`Track`, tested); `WakeMesh` draws it.
 *
 * Water axes: x east, z south (m), from where the captain's ship was when the page began; a point in
 * the scene is its water position less her run since then.
 */
import * as THREE from "three";
import { halfBreadthAt } from "../../../src/core/shapes.ts";

export interface TrackPoint { x: number; z: number; t: number; speed: number }

/** How long foam lasts (s), and how often a point is laid (m run, or s). */
export const WAKE_LIFE = 150;
const EVERY_M = 3, EVERY_S = 2;

export class Track {
  readonly points: TrackPoint[] = [];
  /** Lay a point where her stern is (water m) at game time `t`, if she has moved on or time has passed; drop the old. */
  add(x: number, z: number, t: number): void {
    const last = this.points.at(-1);
    if (last && t < last.t) this.points.length = 0; // the game went back: start again
    const prev = this.points.at(-1);
    if (prev) {
      const d = Math.hypot(x - prev.x, z - prev.z), dt = t - prev.t;
      if (d < EVERY_M && dt < EVERY_S) return;
      const speed = dt > 0 ? d / dt : prev.speed;
      // A jump too far to have sailed (a new level, a replay): start again.
      if (d > 200 && speed > 30) this.points.length = 0;
      this.points.push({ x, z, t, speed: this.points.length ? speed : 0 });
    } else this.points.push({ x, z, t, speed: 0 });
    while (this.points.length && t - this.points[0]!.t > WAKE_LIFE) this.points.shift();
  }
  /** Her speed through the water by the last few points (m/s). */
  speed(): number {
    const p = this.points;
    if (p.length < 2) return 0;
    const a = p[Math.max(0, p.length - 4)]!, b = p.at(-1)!;
    return b.t > a.t ? Math.hypot(b.x - a.x, b.z - a.z) / (b.t - a.t) : 0;
  }
}

/** The foam at a point of the wake: its half-breadth (m) and how white it is (0 to 1), by its age (s), her beam and the speed she made there. */
export function foamAt(age: number, beam: number, speed: number): { half: number; white: number } {
  const half = 0.45 * beam + 0.06 * age * Math.min(1, speed / 3) + 0.1 * age ** 0.5;
  const white = Math.min(1, speed / 4.5) ** 1.2 * Math.exp(-age / 45) * (1 - Math.exp(-age / 2));
  return { half, white: Math.max(0, Math.min(1, white)) };
}

/** The Kelvin half-angle (deg): a ship's waves spread from her stem at this angle to her track, at any speed. */
export const KELVIN = 19.47;

/**
 * Her bow wave, in her body axes (x forward, y starboard), for one side (`side` +1 starboard): a
 * strip of white water from her stem, along her side and spreading out at the Kelvin angle, as
 * far aft as the wave lasts at her speed. Each point carries its inner and outer edge and how white
 * it is. None when she has no way on.
 */
export function bowWave(outline: readonly (readonly [number, number])[], lwl: number, speed: number, side: 1 | -1, n = 10): { x: number; inner: number; outer: number; white: number }[] {
  if (speed < 0.5) return [];
  const half = (x: number) => halfBreadthAt(outline, x);
  const reach = Math.min(0.55, 0.15 + 0.06 * speed) * lwl;
  const stem = lwl / 2, spread = Math.tan((KELVIN * Math.PI) / 180);
  const strength = Math.min(1, (speed - 0.5) / 4);
  const out: { x: number; inner: number; outer: number; white: number }[] = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n, x = stem - f * reach;
    const hull = half(Math.max(-lwl / 2, Math.min(lwl / 2, x)));
    // The wave stands off the hull as it runs aft, at the Kelvin angle from the stem.
    const off = f * reach * spread * 0.35;
    const width = 0.3 + 0.9 * f * Math.min(1, speed / 4);
    out.push({ x, inner: side * (hull + off), outer: side * (hull + off + width), white: strength * (1 - f) ** 1.3 * (f < 0.08 ? f / 0.08 : 1) });
  }
  return out;
}

/**
 * Her quarter wave (T17), in her body axes, for one side: where her run narrows aft the water closes in
 * and heaps up along her quarter, breaking white at speed, and runs on past her stern spreading at the
 * Kelvin angle, into her wake. It begins a quarter of her length forward of the stern and runs a third
 * of her length past it. Its whiteness goes with her speed for her length (the Froude number
 * v/√(g·L)): a slow ship hardly raises one; it is always less white than her bow wave. None under a
 * knot and a half.
 */
export function quarterWave(outline: readonly (readonly [number, number])[], lwl: number, speed: number, side: 1 | -1, n = 10): { x: number; inner: number; outer: number; white: number }[] {
  if (speed < 0.8) return [];
  const half = (x: number) => halfBreadthAt(outline, x);
  const stern = -lwl / 2, from = stern + 0.25 * lwl, to = stern - (0.2 + 0.03 * Math.min(speed, 5)) * lwl;
  const spread = Math.tan((KELVIN * Math.PI) / 180);
  const froude = speed / Math.sqrt(9.81 * lwl);
  const strength = 0.75 * Math.min(1, Math.max(0, (froude - 0.05) / 0.25)) * Math.min(1, (speed - 0.5) / 4);
  const out: { x: number; inner: number; outer: number; white: number }[] = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n, x = from + f * (to - from);
    const hull = half(Math.max(stern, Math.min(lwl / 2, x)));
    // Along her quarter it lies against the hull; past the stern it stands off and spreads.
    const past = Math.max(0, stern - x);
    const off = past * spread * 0.6;
    const width = 0.25 + 0.8 * f * Math.min(1, speed / 4);
    // White rising along the quarter to the stern, thinning beyond it.
    const rise = Math.min(1, (x > stern ? (from - x) / (from - stern) : 1));
    const fall = x > stern ? 1 : 1 - past / (stern - to);
    out.push({ x, inner: side * (hull + off), outer: side * (hull + off + width), white: strength * rise ** 1.5 * fall ** 1.2 });
  }
  return out;
}

/**
 * Her bow and quarter waves drawn: four strips of white water in her own axes (local x forward, y up,
 * z starboard), one mesh and one draw call, to go in her model.
 */
export class BowMesh {
  readonly mesh: THREE.Mesh;
  private readonly pos: Float32Array;
  private readonly alpha: Float32Array;
  private readonly uv: Float32Array;
  private readonly n = 10;
  constructor(material: THREE.Material, private readonly outline: readonly (readonly [number, number])[], private readonly lwl: number) {
    const per = (this.n + 1) * 2, g = new THREE.BufferGeometry();
    this.pos = new Float32Array(per * 4 * 3);
    this.alpha = new Float32Array(per * 4);
    this.uv = new Float32Array(per * 4 * 2);
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute("alpha", new THREE.BufferAttribute(this.alpha, 1));
    g.setAttribute("uv", new THREE.BufferAttribute(this.uv, 2));
    const idx: number[] = [];
    for (let s = 0; s < 4; s++) for (let i = 0; i < this.n; i++) { const a = s * per + 2 * i, b = a + 1, c = a + 2, d = a + 3; idx.push(a, c, b, b, c, d); }
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
  }
  /** Lay it for her speed through the water (m/s). */
  update(speed: number): void {
    const per = (this.n + 1) * 2;
    ([[1, bowWave], [-1, bowWave], [1, quarterWave], [-1, quarterWave]] as const).forEach(([side, wave], s) => {
      const strip = wave(this.outline, this.lwl, speed, side, this.n);
      for (let i = 0; i <= this.n; i++) {
        const p = strip[i];
        for (let k = 0; k < 2; k++) {
          const v = s * per + 2 * i + k;
          this.pos.set(p ? [p.x, 0.12, k ? p.outer : p.inner] : [0, -5, 0], v * 3);
          this.alpha[v] = p ? p.white : 0;
          this.uv.set([k, i / 3], v * 2);
        }
      }
    });
    const g = this.mesh.geometry;
    g.getAttribute("position").needsUpdate = true;
    g.getAttribute("alpha").needsUpdate = true;
    g.getAttribute("uv").needsUpdate = true;
  }
  dispose(): void { this.mesh.geometry.dispose(); }
}

const MAX = 120;

/** The ribbon of foam behind one ship. */
export class WakeMesh {
  readonly mesh: THREE.Mesh;
  private readonly pos: Float32Array;
  private readonly alpha: Float32Array;
  private readonly uv: Float32Array;
  constructor(material: THREE.Material) {
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(MAX * 2 * 3);
    this.alpha = new Float32Array(MAX * 2);
    this.uv = new Float32Array(MAX * 2 * 2);
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute("alpha", new THREE.BufferAttribute(this.alpha, 1));
    g.setAttribute("uv", new THREE.BufferAttribute(this.uv, 2));
    const idx: number[] = [];
    for (let i = 0; i < MAX - 1; i++) { const a = 2 * i, b = a + 1, c = a + 2, d = a + 3; idx.push(a, c, b, b, c, d); }
    g.setIndex(idx);
    g.setDrawRange(0, 0);
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
  }
  /**
   * Lay the ribbon along the track, newest at her stern (`stern`, water m), through the scene: `run`
   * the captain's ship's run (water m), `t` game time, `height(x, z)` the sea's height in the scene.
   */
  update(track: Track, stern: { x: number; z: number }, beam: number, t: number, run: { x: number; z: number }, height: (x: number, z: number) => number): void {
    const pts = [...track.points.slice(-(MAX - 1)), { x: stern.x, z: stern.z, t, speed: track.speed() }].reverse();
    const n = Math.min(MAX, pts.length);
    let along = 0;
    for (let i = 0; i < n; i++) {
      const p = pts[i]!, q = pts[Math.min(n - 1, i + 1)]!, o = pts[Math.max(0, i - 1)]!;
      let dx = o.x - q.x, dz = o.z - q.z;
      const len = Math.hypot(dx, dz) || 1;
      dx /= len; dz /= len;
      const { half, white } = foamAt(Math.max(0, t - p.t), beam, p.speed);
      const sx = p.x - run.x, sz = p.z - run.z;
      for (const [k, s] of [[0, 1], [1, -1]] as const) {
        const x = sx - dz * half * s, z = sz + dx * half * s;
        this.pos.set([x, height(x, z) + 0.12, z], (2 * i + k) * 3);
        this.alpha[2 * i + k] = white * (i === n - 1 ? 0 : 1);
        this.uv.set([k, along / 14], (2 * i + k) * 2);
      }
      if (i + 1 < n) along += Math.hypot(pts[i + 1]!.x - p.x, pts[i + 1]!.z - p.z);
    }
    const g = this.mesh.geometry;
    g.getAttribute("position").needsUpdate = true;
    g.getAttribute("alpha").needsUpdate = true;
    g.getAttribute("uv").needsUpdate = true;
    g.setDrawRange(0, Math.max(0, n - 1) * 6);
  }
  dispose(): void { this.mesh.geometry.dispose(); }
}

/** The foam's look: white, broken into streaks by a noise drawn once, faded by each point's whiteness and the fog. */
export function wakeMaterial(): THREE.ShaderMaterial {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 256;
  const g = c.getContext("2d")!;
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = "#000";
  g.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 900; i++) {
    const x = r() * 64, y = r() * 256, w = 1 + r() * 4, hgt = 4 + r() * 22, a = 0.15 + r() * 0.5;
    g.fillStyle = `rgba(255,255,255,${a})`;
    g.fillRect(x, y, w, hgt);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uFoam: { value: tex }, uFogColour: { value: new THREE.Color() }, uFogDensity: { value: 0 }, uLight: { value: 1 } },
    vertexShader: /* glsl */ `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      attribute float alpha;
      varying float vAlpha;
      varying vec2 vUv;
      varying float vDist;
      void main() {
        vAlpha = alpha; vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vDist = length(mv.xyz);
        gl_Position = projectionMatrix * mv;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <logdepthbuf_pars_fragment>
      uniform sampler2D uFoam;
      uniform vec3 uFogColour;
      uniform float uFogDensity;
      uniform float uLight;
      varying float vAlpha;
      varying vec2 vUv;
      varying float vDist;
      void main() {
        #include <logdepthbuf_fragment>
        float edge = 1.0 - pow(abs(vUv.x * 2.0 - 1.0), 2.0);
        float streak = texture2D(uFoam, vec2(vUv.x, vUv.y)).r;
        float a = vAlpha * edge * (0.35 + 0.65 * streak);
        float f = 1.0 - exp(-pow(uFogDensity * vDist, 2.0));
        vec3 col = mix(vec3(0.93, 0.96, 0.96) * uLight, uFogColour, f);
        gl_FragColor = vec4(col, a * (1.0 - f) * 0.85);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
