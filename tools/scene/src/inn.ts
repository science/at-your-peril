/// <reference types="vite/client" />
/**
 * What the inn has that the cabin has not (T208): a window with a harbour alive in it, seen through old glass, and an afternoon that goes on
 * to the night while they talk. The room's one picture has each light by itself (sky, sun, candle, fire), so the hour is only how strong each is.
 */
import * as THREE from "three";
import { UNFILM } from "./film.ts";
import type { SceneFrame } from "./frame.ts";
import { hourAfter } from "./frame.ts";
import type { Heard } from "./sound.ts";

/** The opening in the wall (m, in the room's own measure), and the glass in it. */
export const OPENING = { x0: -1.35, x1: 1.05, z0: 0.86, z1: 2.25, y: 2.20 };

type Word = NonNullable<SceneFrame["harbour"]>;
interface HarbourLight { sky: [number, number, number]; sun: [number, number, number]; way: [number, number, number] }
export interface HarbourLike { set(w: Word): void; draw(c: THREE.PerspectiveCamera, seconds: number, hour: number, dt: number, w: number, h: number): THREE.Texture; light(hour: number): HarbourLight; sounds?(from: number, to: number, hour: number): Heard[] }
/** Until there is a harbour, if it will not open, and where the paintings are shown alone: a pale sky, so that the talk can be played all the same. */
export const nothing: HarbourLike = {
  set() {}, draw: (() => { const t = new THREE.DataTexture(new Float32Array([0.55, 0.62, 0.68, 1]), 1, 1, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return () => t; })(),
  light: (h) => { const d = Math.max(0, Math.min(1, (18 - h) / 2)); return { sky: [0.7 * d, 0.82 * d, d], sun: [Math.min(1, d), 0.6 * d, 0.3 * d], way: [0.3, -0.95, -0.1] }; },
};
const files = import.meta.glob<{ Harbour: { load(r: THREE.WebGLRenderer, base?: string, roofs?: string): Promise<HarbourLike> } }>("./harbour/harbour.ts");
export async function harbour(r: THREE.WebGLRenderer, roofs?: string): Promise<HarbourLike> {
  const f = Object.values(files)[0];
  if (!f) return nothing;
  return f().then((m) => m.Harbour.load(r, undefined, roofs)).catch((e: unknown) => { console.warn(`no harbour: ${String(e)}`); return nothing; });
}

/** How far on it is: towards the hour he is told, and a little on with each thing said, so that he who is quick sees the sun go down as well. */
export class Clock {
  hour = 15.5;
  private to = 15.5;
  set(f: SceneFrame, now = false): void { this.to = hourAfter(now ? null : this.to, f.hour); if (now || this.to < this.hour) this.hour = this.to; }
  /** It is the hour he was told, without waiting for it. */
  arrive(): void { this.hour = this.to; }
  /** What came of it is told of the days after: from this hour, and the night coming on as it is read. */
  pass(from: number): void { this.hour = Math.max(this.to, from); this.to = 19.4; this.steady = 0.022; }
  private steady = 0;
  tick(dt: number): number { if (this.steady) { this.hour = Math.min(this.to, this.hour + dt * this.steady); return this.hour; } this.hour += Math.min(this.to - this.hour, dt * Math.max(0.006, (this.to - this.hour) * 0.13)); return this.hour; }
}

/** The glass: what lies outside, a little bent by each pane's own waves, dulled by dust and salt. */
export function glass(): { mesh: THREE.Mesh; u: Record<string, THREE.IUniform> } {
  const { x0, x1, z0, z1, y } = OPENING, u = { tOut: { value: null as THREE.Texture | null }, uSize: { value: new THREE.Vector2(1, 1) }, uDust: { value: new THREE.Vector3() }, uBend: { value: 1 }, uGain: { value: 1 } };
  const g = new THREE.PlaneGeometry(x1 - x0 + 0.5, z1 - z0 + 0.5);
  g.rotateX(Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: "varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec3 vAt; uniform sampler2D tOut; uniform vec2 uSize; uniform vec3 uDust; uniform float uBend, uGain;
      ${UNFILM}
      // Hoskins's hash (film.ts), and a smooth noise of it.
      float hash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      float wave(vec2 p, float s) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(vec3(i, s)), hash(vec3(i + vec2(1, 0), s)), f.x), mix(hash(vec3(i + vec2(0, 1), s)), hash(vec3(i + 1.0, s)), f.x), f.y) - 0.5; }
      void main() {
        // Crown glass: each pane was cut from its own place in the disc, and is waved its own way.
        vec2 q = vec2(vAt.x, vAt.z);
        // The panes, by the sashes' own measures (blender/innroom.py): two, four and two across, two rows in the lower sash and one in the upper.
        vec3 l = q.x < -0.7525 ? vec3(-1.269, -0.836, 2.0) : q.x < 0.4525 ? vec3(-0.669, 0.369, 4.0) : vec3(0.536, 0.969, 2.0), v = q.y < 1.775 ? vec3(0.977, 1.759, 2.0) : vec3(1.791, 2.160, 1.0);
        vec2 on = vec2((q.x - l.x) / (l.y - l.x) * l.z, (q.y - v.x) / (v.y - v.x) * v.z), cell = floor(on) + vec2(l.x * 40.0, v.x * 40.0); float s = hash(vec3(cell, 4.0)) * 60.0, a = hash(vec3(cell, 9.0)) * 3.0 - 1.5;
        vec2 r = mat2(cos(a), -sin(a), sin(a), cos(a)) * q;
        vec2 b = vec2(wave(r * vec2(5.0, 15.0), s) + 0.5 * wave(r * vec2(13.0, 40.0), s + 3.0), wave(r * vec2(6.0, 17.0), s + 7.0) + 0.5 * wave(r * vec2(15.0, 38.0), s + 11.0));
        vec2 uv = gl_FragCoord.xy / uSize + b * uBend * vec2(0.0016, 0.0024) * (0.5 + 0.9 * hash(vec3(cell, 2.0)));
        vec3 c = texture2D(tOut, clamp(uv, 0.001, 0.999)).rgb;
        // Dust lies in the corners of a pane, and salt in runs down it.
        vec2 e = abs(fract(on) - 0.5) * 2.0;
        float d = 0.30 + 1.3 * pow(max(e.x, e.y), 14.0) + 0.55 * max(0.0, wave(q * vec2(30.0, 5.0), s) + 0.1) + 0.5 * wave(q * 9.0, s) + 0.35 * wave(q * 160.0, 3.0);
        c = unfilm(c * uGain) * (1.0 - 0.06 * d) + uDust * max(0.0, d);
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  mesh.renderOrder = -1; mesh.frustumCulled = false;
  return { mesh, u };
}
