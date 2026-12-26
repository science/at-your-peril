/**
 * The water by night. The crests are those of the rules (src/exercise/cutter/seas.ts), handed to the graphics card each frame, and raised there by the same
 * sums as `surfaceAt`: what is seen coming is what she will feel. The small waves and the foam's pattern are the picture's own.
 * In the picture x is along the beach, to the right as one looks at the land; z is to seaward; y is up.
 */
import * as THREE from "three";
import { depthOff, slant, widths, type Seas } from "../../../src/exercise/cutter/seas.ts";

const MOST = 16;

export interface Water { mesh: THREE.Mesh; update(seas: Seas, x: number, z: number, t: number, her: Her): void }
/** Where she lies in the picture, and how much of a sea may be drawn over her gunwale: none, but when one is coming aboard, or she is lost. */
export interface Her { x: number; z: number; up: number; heading: number; pitch: number; heel: number; aboard: number; afloat: boolean }

export function makeWater(sky: { low: THREE.Color; high: THREE.Color }): Water {
  const ripe = new Float32Array(MOST), a = Array.from({ length: MOST }, () => new THREE.Vector4()), b = Array.from({ length: MOST }, () => new THREE.Vector4());
  const uniforms = { a: { value: a }, b: { value: b }, ripe: { value: ripe }, count: { value: 0 }, t: { value: 0 }, low: { value: sky.low }, high: { value: sky.high }, eye: { value: new THREE.Vector3() }, her: { value: new THREE.Vector4() }, lies: { value: new THREE.Vector4() } };
  // Fine near her and coarse far off: a sheet whose squares grow with their distance.
  const N = 230, position = new Float32Array((N + 1) * (N + 1) * 3), index: number[] = [];
  const spread = (i: number): number => { const s = (i / N) * 2 - 1; return Math.sign(s) * (26 * Math.abs(s) + 234 * Math.abs(s) ** 3.2); };
  for (let i = 0, k = 0; i <= N; i++) for (let j = 0; j <= N; j++, k += 3) { position[k] = spread(j); position[k + 1] = 0; position[k + 2] = spread(i); }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const k = i * (N + 1) + j; index.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2); }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setIndex(index);
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      uniform vec4 a[${MOST}]; uniform vec4 b[${MOST}]; uniform int count; uniform float t;
      varying vec3 at; varying vec2 slope; varying float foam; varying float roller; varying float crest; varying float lip; varying float film;
      uniform vec4 her; uniform vec4 lies;
      float along(float x) { return sin(x * 0.31) * 0.5 + sin(x * 0.83 + 1.7) * 0.3 + sin(x * 1.9 + 0.6) * 0.2; }
      uniform float ripe[${MOST}];
      void main() {
        vec3 p = (modelMatrix * vec4(position, 1.0)).xyz;
        float up = 0.0; slope = vec2(0.0); foam = 0.0; roller = 0.0; crest = 0.0; lip = 0.0; film = 0.0;
        for (int i = 0; i < ${MOST}; i++) {
          if (i >= count) break;
          float from = (p.z - a[i].x) * b[i].x - p.x * b[i].y, w = from > 0.0 ? a[i].z : a[i].w;
          if (abs(from) < 5.0 * w) {
            float c = 1.0 / cosh(from / w), q = c * c, h = a[i].y * q, s = -2.0 * h * tanh(from / w) / w;
            up += h; slope += vec2(-s * b[i].y, s * b[i].x);
            crest = max(crest, q * smoothstep(0.2, 0.9, a[i].y));
            lip = max(lip, ripe[i] * smoothstep(0.80, 0.985, q));
            roller = max(roller, b[i].z * smoothstep(0.35, 0.95, q) * (from < 0.6 ? 1.0 : exp(-(from - 0.6) * 0.8)));
          }
          // On the sand a sea that is done runs up as a thin sheet, all of it from its edge back to the water, and its edge is not straight.
          // It stops some way up, and drains from its upper edge down to the water, losing its white as it goes: when the crest is done with (14 m up) none of it is left.
          if (a[i].x < 3.0) {
            float u = clamp((-4.0 - a[i].x) / 10.0, 0.0, 1.0), edge = max(a[i].x, -4.0) - 10.0 * (u - 1.45 * u * u), in1 = p.z - edge + 1.3 * (1.0 - u) * along(p.x + edge * 0.2);
            film = max(film, smoothstep(0.03, 0.14, a[i].y) * smoothstep(0.0, 0.5, in1) * mix(1.0, 0.3, smoothstep(0.1, 0.6, u)));
          }
          // White water lies where a broken sea has been, and fades.
          if (from > 0.0) foam = max(foam, b[i].z * exp(-from / b[i].w));
        }
        p.y = up + 0.05 * sin(p.x * 0.9 + t * 1.3) * sin(p.z * 0.7 - t * 1.1) + 0.03 * sin(p.x * 2.3 - p.z * 1.7 + t * 2.1);
        float sand = -p.z / 40.0;
        if (p.z < 1.0) p.y = mix(p.y, mix(sand - 0.08, sand + 0.05, smoothstep(0.02, 0.2, film)), smoothstep(1.0, -1.5, p.z));
        // Her own sides keep the sea out of her: within her gunwale, and a little way outside of it, it is drawn no higher than that.
        vec2 d = p.xz - her.xy;
        float ch = cos(lies.x), sh = sin(lies.x), lx = ch * d.x + sh * d.y, lz = -sh * d.x + ch * d.y, s = clamp(-lz / 3.81, -1.0, 1.0);
        float hw = s < -0.86 ? 0.85 : 1.04 * sqrt(max(0.0, 1.0 - pow(max(0.0, (s + 0.1) / 1.1), 2.4))), out1 = max(abs(lx) - hw, abs(lz) - 3.85);
        float ex = clamp(lx, -hw, hw), ez = clamp(lz, -3.85, 3.85), rail = 0.5 + 0.2 * max(0.0, s) * max(0.0, s) + 0.1 * max(0.0, -s) * max(0.0, -s);
        float top = her.z + cos(lies.y) * (-sin(lies.z) * ex + cos(lies.z) * rail) - sin(lies.y) * ez - 0.07 + lies.w;
        p.y = mix(p.y, min(p.y, top), her.w * smoothstep(2.4, 0.5, out1));
        at = p;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 low; uniform vec3 high; uniform vec3 eye; uniform float t;
      varying vec3 at; varying vec2 slope; varying float foam; varying float roller; varying float crest; varying float lip; varying float film;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        float far = distance(at, eye);
        vec2 q = at.xz;
        vec2 ripple = vec2(noise(q * 1.7 + t * 0.6) - 0.5, noise(q * 1.7 + 40.0 - t * 0.5) - 0.5) * 0.5 / (1.0 + far * 0.03);
        vec3 n = normalize(vec3(-slope.x - ripple.x, 1.0, -slope.y - ripple.y)), v = normalize(eye - at);
        float grazing = pow(1.0 - max(0.0, dot(n, v)), 4.0);
        vec3 r = reflect(-v, n);
        vec3 sky = mix(low, high, smoothstep(0.0, 0.5, max(0.0, r.y)));
        // A wall of water stands dark against the sky behind it; its thin top lets a little of that sky through.
        vec3 c = mix(vec3(0.012, 0.022, 0.034), sky, 0.10 + 0.80 * grazing);
        c *= mix(1.0, 0.30, smoothstep(0.04, 0.32, length(slope)) * smoothstep(2.0, 7.0, far));
        c *= mix(1.0, 0.50, smoothstep(0.35, 0.95, crest));
        float broken = noise(q * vec2(1.1, 1.5) + vec2(0.0, t * 0.25)) * 0.6 + noise(q * 4.1 - t * 0.3) * 0.4;
        float white = clamp(roller * (0.75 + 0.5 * broken), 0.0, 1.0);
        // About to break, it feathers along the top.
        white = max(white, lip * smoothstep(0.62 - 0.4 * lip, 0.8, broken + 0.12));
        white = max(white, foam * smoothstep(0.62 - 0.45 * foam, 0.86 - 0.2 * foam, broken) * 0.62);
        // The first of the sand, where the water is a film.
        white = max(white, smoothstep(2.0, -1.0, at.z) * smoothstep(0.15, 0.9, film) * smoothstep(0.35, 0.75, broken) * 0.55);
        c = mix(c, vec3(0.50, 0.59, 0.63) * (0.62 + 0.45 * noise(q * 2.6 + vec2(t * 0.4, -t * 0.7))) * mix(0.75, 1.0, smoothstep(1.0, 8.0, far)), white);
        // What is far off goes into the dark.
        c = mix(c, low * 0.8, smoothstep(70.0, 230.0, far) * (1.0 - 0.55 * white) * (1.0 - 0.75 * smoothstep(0.3, 0.9, crest)));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  const trail = new WeakMap<object, number>();
  return {
    mesh,
    update(seas, x, z, t, h) {
      uniforms.her.value.set(h.x, h.z, h.up, h.afloat ? Math.min(1, Math.max(0, (0.95 - Math.abs(h.heel)) / 0.25)) : 0); uniforms.lies.value.set(h.heading, h.pitch, h.heel, 0.4 * h.aboard);
      const near = seas.crests.filter((c) => c.x > z - 190 && c.x < z + 215).slice(0, MOST);
      near.forEach((c, i) => {
        const w = widths(c), s = slant(c), was = trail.get(c) ?? 0, now = c.broken ? Math.min(1, was + 0.06) : was * 0.985;
        trail.set(c, now);
        a[i]!.set(c.x, c.height, w.back, w.face);
        ripe[i] = c.broken ? 0 : Math.min(1, Math.max(0, (c.height / Math.max(0.3, depthOff(c.x)) - 0.52) / 0.22));
        b[i]!.set(Math.cos(s), Math.sin(s), now * Math.min(1, 0.35 + c.height), 5 + 9 * Math.min(1, c.height) * Math.min(1, depthOff(c.x) + 0.3));
      });
      uniforms.count.value = near.length; uniforms.t.value = t;
      mesh.position.set(Math.round(x), 0, Math.round(z));
    },
  };
}
export const setEye = (w: Water, eye: THREE.Vector3): void => { ((w.mesh.material as THREE.ShaderMaterial).uniforms["eye"]!.value as THREE.Vector3).copy(eye); };
