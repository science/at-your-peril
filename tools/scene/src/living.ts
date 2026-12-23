/** What moves of itself in the room, drawn by the page over the still pictures: the flames, the lantern, and the sea outside. */
import * as THREE from "three";
import { lamps, Plate } from "./plate.ts";

// The hash is David Hoskins's "Hash without Sine" (https://www.shadertoy.com/view/4djSRW), MIT licence, copyright 2014: his notice is in
// tools/scene/public/NOTICES.txt.
const NOISE = /* glsl */ `
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int k = 0; k < 5; k++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }`;

/** A tallow flame: stands on its wick, leans a little to the air, drawn facing the eye. */
export class Flame {
  readonly mesh: THREE.Mesh;
  readonly u = { uTime: { value: 0 }, uLean: { value: 0 }, uTall: { value: 1 }, uPower: { value: 1 }, uSize: { value: 0.034 } };
  constructor(readonly at: THREE.Vector3, size = 0.034) {
    this.u.uSize.value = size;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.u,
      vertexShader: /* glsl */ `
        uniform float uSize; varying vec2 vP;
        void main() {
          vP = position.xy * vec2(1.6, 1.6);
          vec4 c = viewMatrix * modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          vec3 up = normalize((viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz), side = normalize(cross(up, vec3(0.0, 0.0, 1.0)));
          c.xyz += (side * vP.x + up * (vP.y + 0.62)) * uSize * 0.62;
          gl_Position = projectionMatrix * c;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime, uLean, uTall, uPower; varying vec2 vP;
        ${NOISE}
        void main() {
          vec2 p = vP; float y = (p.y + 0.62) / (1.42 * uTall);
          p.x -= uLean * y * y * 0.55 + (noise(vec2(y * 2.4 - uTime * 2.3, uTime * 0.7)) - 0.5) * 0.16 * y;
          // A teardrop: full low down, drawn out to a point.
          float w = 0.335 * sqrt(clamp(y * 3.4, 0.0, 1.0)) * pow(clamp(1.0 - y, 0.0, 1.0), 0.62);
          float in_ = smoothstep(w, w * 0.45, abs(p.x)) * step(0.0, y) * step(y, 1.0);
          float dark = exp(-pow(length((p - vec2(0.0, -0.48)) * vec2(1.0, 0.65)) / 0.17, 2.0));
          vec3 hot = mix(vec3(1.0, 0.50, 0.12), vec3(1.0, 0.80, 0.42), smoothstep(0.0, 0.5, in_));
          vec3 c = hot * in_ * mix(0.25, 1.0, smoothstep(0.05, 0.42, y)) * (1.0 - 0.72 * dark);
          c += vec3(0.06, 0.12, 0.36) * exp(-pow(length((p - vec2(0.0, -0.53)) * vec2(1.0, 1.7)) / 0.17, 2.0)) * 0.16;
          float glow = exp(-dot(vP, vP) * 1.7) - 0.02;
          c += vec3(1.0, 0.48, 0.15) * max(glow, 0.0) * 0.020;
          gl_FragColor = vec4(c * uPower, 1.0);
        }`,
    }));
    this.mesh.position.copy(at);
    this.mesh.frustumCulled = false;
  }
}

/** The lantern, a picture of its own on nothing, hung from its ring and swung about it. */
export class Lantern {
  readonly group = new THREE.Group();
  readonly flame: Flame;
  private readonly mat: THREE.ShaderMaterial;
  private constructor(p: Plate, t: { own: THREE.Texture; room: THREE.Texture; alpha: THREE.Texture }, scale: { own: number; room: number }) {
    const ring = new THREE.Vector3(...p.layout.places.lantern!), fl = new THREE.Vector3(...p.layout.places.flame!), far = ring.distanceTo(p.eye);
    const span = (far * p.layout.camera.sensor) / p.layout.camera.lens;
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { uOwn: { value: t.own }, uRoom: { value: t.room }, uA: { value: t.alpha }, uTint: lamps.uTint, uS: { value: new THREE.Vector2(scale.own, scale.room) }, uFade: { value: 1 } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: /* glsl */ `
        varying vec2 vUv; uniform sampler2D uOwn, uRoom, uA; uniform vec3 uTint[7]; uniform vec2 uS; uniform float uFade;
        void main() { vec2 p = vec2(vUv.x, 1.0 - vUv.y); float a = texture2D(uA, p).r;
          vec3 c = pow(texture2D(uOwn, p).rgb, vec3(2.2)) * uS.x * uTint[2] * vec3(0.075, 0.060, 0.045) + pow(texture2D(uRoom, p).rgb, vec3(2.2)) * uS.y * uTint[0] * 3.0;
          gl_FragColor = vec4(c, a) * uFade; }`,
    });
    // The picture's plane stands where the lantern hangs, facing the eye it was taken from; the group turns about the ring.
    const m = new THREE.Mesh(new THREE.PlaneGeometry(span, span), this.mat), mid = p.eye.clone().addScaledVector(p.ahead, far * p.ahead.dot(ring.clone().sub(p.eye).normalize()));
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().set(...(p.layout.camera.matrix.flat() as Parameters<THREE.Matrix4["set"]>)));
    m.position.copy(mid.sub(ring));
    this.group.position.copy(ring);
    this.flame = new Flame(fl.sub(ring), 0.026);
    this.group.add(m, this.flame.mesh);
  }
  static async load(url: string): Promise<Lantern> {
    const p = await Plate.load(url), t = ((p.scene.children[0] as THREE.Mesh).material as THREE.ShaderMaterial).uniforms, s = t.uScale!.value as number[];
    return new Lantern(p, { own: t.t2!.value, room: t.t0!.value, alpha: t.uAlpha!.value }, { own: s[2]!, room: s[0]! });
  }
  /** `a` is the angle from the plumb (radians), athwartships. */
  swing(a: number, fade: number): void { this.group.rotation.set(0, a, 0); this.mat.uniforms.uFade!.value = fade; }
}

/** What is outside, seen where a picture has nothing: the last of the light on a slow grey sea, and the fog upon it. */
export class Sea {
  readonly mesh: THREE.Mesh;
  /** `uOver`: laid over what is drawn already, and only in the way out to it. */
  readonly u = { uOver: { value: 0 }, uTime: { value: 0 }, uTilt: { value: new THREE.Vector2() }, uLight: { value: new THREE.Vector3() }, uInvPV: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uWay: { value: new THREE.Vector4(0, 1, 0, 0) } };
  constructor() {
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, transparent: true, uniforms: this.u,
      vertexShader: "varying vec2 vP; void main() { vP = position.xy; gl_Position = vec4(position.xy, 0.9999, 1.0); }",
      fragmentShader: /* glsl */ `
        varying vec2 vP; uniform float uTime, uOver; uniform vec2 uTilt; uniform vec3 uLight, uEye; uniform vec4 uWay; uniform mat4 uInvPV;
        ${NOISE}
        void main() {
          vec4 q = uInvPV * vec4(vP, 1.0, 1.0); vec3 d = normalize(q.xyz / q.w - uEye);
          // She rolls and pitches: the horizon does, seen from in her.
          float e = d.z + d.x * uTilt.x + uTilt.y - 0.010, az = d.x;
          float bank = fbm(vec2(az * 5.0 + uTime * 0.006, e * 34.0));
            // The last of the day low down under the cloud, and the bank of fog lying on the horizon.
            vec3 fog = uLight * (vec3(0.52, 0.60, 0.68) * (0.62 + 0.55 * bank) + vec3(1.30, 1.02, 0.66) * exp(-pow((e - 0.018) / 0.016, 2.0)) * (0.45 + 0.75 * bank));
          vec3 c = fog;
          if (e < 0.0) {
            // About two metres above the water; the swell comes up astern.
            float far = 2.1 / max(-e, 0.0015);
            vec2 w = vec2(az * far, far);
            float swell = sin(w.y * 0.115 - uTime * 0.72 + 2.2 * noise(w * 0.045)), chop = fbm(w * vec2(0.45, 0.80) + vec2(uTime * 0.22, -uTime * 0.60));
            float s = 0.26 + 0.20 * swell + 1.25 * (chop - 0.46);
            vec3 sea = uLight * vec3(0.50, 0.60, 0.61) * clamp(s, 0.03, 1.0);
            // The bright band again, broken up on the backs of the seas.
            sea += uLight * vec3(1.05, 0.82, 0.52) * smoothstep(0.50, 0.72, chop) * smoothstep(-0.10, 0.0, e) * 0.55;
            sea += uLight * 0.50 * smoothstep(0.66, 0.80, chop) * smoothstep(-0.1, 0.8, swell) * exp(-far / 60.0);
            c = mix(sea, fog * 0.86, 1.0 - exp(-far / 520.0));
          }
          // Only where there is a way out to it: every other chink in the room is dark.
          float out_ = smoothstep(uWay.w, uWay.w * 0.9, acos(clamp(dot(d, uWay.xyz), -1.0, 1.0)));
          gl_FragColor = uOver > 0.0 ? vec4(c, out_ * uOver) : vec4(c * out_, 1.0);
        }`,
    }));
    this.mesh.frustumCulled = false;
  }
}
