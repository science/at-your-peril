/**
 * The last step: the light gathered at full depth, the glow about bright things, the film's curve, the grain and the edges.
 *
 * `hash` is David Hoskins's "Hash without Sine" (https://www.shadertoy.com/view/4djSRW), MIT licence, copyright 2014: his notice is in
 * tools/scene/public/NOTICES.txt. `curve` is Krzysztof Narkowicz's fit to the ACES film curve (2016), given out under CC0 or MIT.
 */
import * as THREE from "three";

/** The film's curve undone, and its exposure: what light would come out of it as this colour, for a picture that is finished already. */
export const EXPOSURE = 1.25;
export const UNFILM = /* glsl */ `
vec3 unfilm(vec3 y) {
  y = clamp(y, 0.0, 0.985);
  vec3 a = 2.51 - 2.43 * y, b = 0.03 - 0.59 * y;
  return (-b + sqrt(max(b * b + 4.0 * a * 0.14 * y, 0.0))) / (2.0 * a) / ${EXPOSURE.toFixed(3)};
}`;

export class Film {
  readonly u = { tL: { value: null as THREE.Texture | null }, uExposure: { value: EXPOSURE }, uGlow: { value: 1 }, uDark: { value: 0 }, uTime: { value: 0 }, uSize: { value: new THREE.Vector2() }, uSoft: { value: 0 }, uWarm: { value: 1 }, /** 1 while he looks through a telescope: a round field, and dark about it. */ uSpy: { value: 0 } };
  private readonly target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true });
  private readonly scene = new THREE.Scene();
  private readonly cam = new THREE.Camera();
  constructor(private readonly r: THREE.WebGLRenderer) {
    this.u.tL.value = this.target.texture;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, uniforms: this.u,
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: /* glsl */ `
        varying vec2 vUv; uniform sampler2D tL; uniform float uExposure, uGlow, uDark, uTime, uSoft, uSpy; uniform vec2 uSize;
        float hash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
        // A smooth look-up in a small level of the picture, or the glow would come out in squares.
        vec3 level(vec2 uv, float l) {
          vec2 s = floor(uSize / exp2(l)), p = uv * s - 0.5, i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f);
          vec3 a = textureLod(tL, (i + vec2(0.5, 0.5)) / s, l).rgb, b = textureLod(tL, (i + vec2(1.5, 0.5)) / s, l).rgb, c = textureLod(tL, (i + vec2(0.5, 1.5)) / s, l).rgb, d = textureLod(tL, (i + vec2(1.5, 1.5)) / s, l).rgb;
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }
        vec3 curve(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
        void main() {
          vec2 q = vUv - 0.5;
          vec3 c = textureLod(tL, vUv, 0.0).rgb;
          if (uSoft > 0.0) c = mix(c, level(vUv, 1.0 + 3.2 * uSoft), min(1.0, uSoft * 3.0));
          vec3 g = level(vUv, 3.0) * 0.4 + level(vUv, 4.0) * 0.3 + level(vUv, 5.0) * 0.2 + level(vUv, 6.0) * 0.12;
          c += (g - c * 0.6) * 0.055 * uGlow;
          c *= uExposure * (1.0 - 0.42 * dot(q, q) * 1.6);
          c = curve(max(c, 0.0));
          c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
          // The field of a telescope: dim toward its edge, a thread of light on the brass, and nothing beyond.
          if (uSpy > 0.0) { float r = length(q * vec2(uSize.x / uSize.y, 1.0)) / 0.44; c = c * (1.0 - smoothstep(0.985, 1.01, r)) * (1.0 - 0.45 * smoothstep(0.62, 1.0, r)) + vec3(0.16, 0.10, 0.045) * exp(-pow((r - 1.022) / 0.010, 2.0)) * (0.35 + 0.65 * smoothstep(-0.6, 0.9, dot(normalize(q), vec2(-0.6, 0.8)))); }
          float n = hash(vec3(gl_FragCoord.xy, floor(uTime * 18.0))) + hash(vec3(gl_FragCoord.yx + 7.7, floor(uTime * 18.0) + 3.0)) - 1.0;
          c += n * 0.020 * (0.35 + 0.65 * (1.0 - abs(2.0 * dot(c, vec3(0.33)) - 1.0)));
          gl_FragColor = vec4(c * (1.0 - uDark), 1.0);
        }`,
    }));
    m.frustumCulled = false;
    this.scene.add(m);
  }
  size(w: number, h: number): void { this.target.setSize(w, h); this.u.uSize.value.set(w, h); }
  begin(): void { this.r.setRenderTarget(this.target); this.r.setClearColor(0, 1); this.r.clear(); }
  end(): void { this.r.setRenderTarget(null); this.r.clear(); this.r.render(this.scene, this.cam); }
}
