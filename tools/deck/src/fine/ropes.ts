/**
 * Ropes with a thickness (docs/design/the-naval-view.md). The ship builder gives each as a line between two points; here each is a round
 * rope, turned to the eye, lit by the sun and sky. One too far off to fill a pixel is drawn a pixel wide and so much the fainter, so
 * that it neither crawls nor breaks into dots.
 */
import * as THREE from "three";
import { DAYLIGHT, type Light } from "./light.ts";

const VERTEX = /* glsl */ `
  #include <common>
  #include <shadowmap_pars_vertex>
  #include <logdepthbuf_pars_vertex>
  attribute vec3 aFrom, aTo; uniform float uThick, uPixel, uGlass; varying float vBlur;
  varying vec3 vAt, vAlong; varying vec2 vOn; varying float vFaint;
  void main() {
    vec3 a = (modelMatrix * vec4(aFrom, 1.0)).xyz, b = (modelMatrix * vec4(aTo, 1.0)).xyz, p = mix(a, b, position.y), along = normalize(b - a + 1e-6);
    #ifdef CASTING
      vec3 V = normalize((inverse(viewMatrix) * vec4(0.0, 0.0, 1.0, 0.0)).xyz); float px = 0.0;
    #else
      vec3 V = normalize(cameraPosition - p); float px = uPixel * max(0.05, -(viewMatrix * vec4(p, 1.0)).z);
    #endif
    vec3 across = normalize(cross(along, V)); float r = max(uThick, 0.62 * px);
    vFaint = min(1.0, uThick / r); vBlur = 0.0;
    #ifndef CASTING
    // The glass is focused far off: what is near is spread by the breadth of the glass's own front lens, and so much the thinner.
    if (uGlass > 0.5) { float spread = 0.024 * clamp(1.0 - distance(cameraPosition, p) / 180.0, 0.0, 1.0); if (spread > 0.8 * px) { vFaint = min(1.0, 0.8 * uThick / spread); r = uThick + spread; vBlur = min(1.0, spread / uThick); } }
    #endif
    vOn = vec2(position.x, length(b - a) * position.y); vAlong = along;
    vAt = p + across * position.x * (r + px * 0.35);
    vec4 worldPosition = vec4(vAt, 1.0), mvPosition = viewMatrix * worldPosition;
    gl_Position = projectionMatrix * mvPosition;
    vec3 transformedNormal = (viewMatrix * vec4(V, 0.0)).xyz;
    #define HAS_NORMAL
    #include <shadowmap_vertex>
    #include <logdepthbuf_vertex>
  }`;

const FRAGMENT = /* glsl */ `
  #include <common>
  #include <packing>
  #include <lights_pars_begin>
  #include <shadowmap_pars_fragment>
  #include <logdepthbuf_pars_fragment>
  ${DAYLIGHT}
  uniform vec3 uColour; uniform float uThick, uOpacity; varying float vBlur;
  varying vec3 vAt, vAlong; varying vec2 vOn; varying float vFaint;
  void main() {
    #include <logdepthbuf_fragment>
    float x = clamp(vOn.x, -1.0, 1.0); vec3 V = normalize(cameraPosition - vAt), side = normalize(cross(vAlong, V)), n = normalize(side * x + normalize(cross(side, vAlong)) * sqrt(1.0 - x * x * 0.98));
    if (dot(n, V) < 0.0) n = -n;
    // The lay of the rope, where it is near enough to be seen.
    float turn = fwidth(vOn.y) / (uThick * 2.2), lay = 0.5 + 0.5 * sin(6.2831853 * (vOn.y / (uThick * 2.2) + x * 0.6)); lay = mix(lay, 0.6, smoothstep(0.12, 0.45, turn));
    // Three strands laid up right-handed: each stands out round, with a dark score between.
    float ph = 6.2831853 * (vOn.y / (uThick * 2.2) + x * 0.6), seen_ = 1.0 - smoothstep(0.12, 0.45, turn); n = normalize(n + vAlong * cos(ph) * 0.75 * seen_);
    vec3 c = uColour * (0.35 + 0.95 * lay);
    float sun = shadeOf(), nl = max(dot(n, uSun), 0.0); vec3 h = normalize(uSun + V);
    vec3 l = c * (skyIrr(n) + uSunE * nl * sun) / PI + uSunE * nl * sun * 0.018 * pow(max(dot(n, h), 0.0), 18.0) + 0.012 * skyIrr(n);
    gl_FragColor = vec4(airBetween(l, vAt), uOpacity * vFaint * mix(1.0, pow(max(0.0, 1.0 - vOn.x * vOn.x), 1.3), vBlur));
  }`;

interface Rope { from: THREE.LineSegments; mesh: THREE.Mesh; buffer: THREE.InstancedInterleavedBuffer; version: number; m: THREE.ShaderMaterial; colour: THREE.Color; cast: THREE.ShaderMaterial }

export class Ropes {
  private readonly all: Rope[] = [];
  private readonly done = new WeakSet<THREE.Object3D>();
  private readonly pixel = { value: 0.001 };
  constructor(private readonly light: Light) {}

  /** Make ropes of the lines under a root. `thick` gives the half-thickness (m) of each. */
  make(root: THREE.Object3D, thick: (l: THREE.LineSegments, k: number) => number, shadows: boolean, air?: { value: number; under: { value: number } }): void {
    const lines: THREE.LineSegments[] = [];
    root.traverse((o) => { if (o instanceof THREE.LineSegments && !this.done.has(o)) lines.push(o); });
    lines.forEach((l, k) => {
      this.done.add(l);
      const at = l.geometry.getAttribute("position") as THREE.BufferAttribute, buffer = new THREE.InstancedInterleavedBuffer(at.array as Float32Array, 6);
      buffer.setUsage(THREE.DynamicDrawUsage);
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      g.setAttribute("aFrom", new THREE.InterleavedBufferAttribute(buffer, 3, 0)); g.setAttribute("aTo", new THREE.InterleavedBufferAttribute(buffer, 3, 3));
      const from = l.material as THREE.LineBasicMaterial, t = { value: thick(l, k) }, colour = new THREE.Color();
      const m = new THREE.ShaderMaterial({ uniforms: { ...THREE.UniformsUtils.merge([THREE.UniformsLib.lights]), ...this.light.u, ...(air ? { uAirOf: air, uUnder: air.under } : {}), uThick: t, uPixel: this.pixel, uColour: { value: colour }, uOpacity: { value: 1 } }, lights: true, transparent: true, side: THREE.DoubleSide, vertexShader: VERTEX, fragmentShader: FRAGMENT });
      const cast = new THREE.ShaderMaterial({ uniforms: { uThick: t, uPixel: this.pixel, uGlass: this.light.u.uGlass! }, side: THREE.DoubleSide, vertexShader: `#define CASTING\n${VERTEX.replace("#include <shadowmap_pars_vertex>", "").replace("#include <shadowmap_vertex>", "")}`, fragmentShader: "void main() { gl_FragColor = vec4(1.0); }" });
      const mesh = new THREE.Mesh(g, m);
      mesh.customDepthMaterial = cast; mesh.castShadow = shadows; mesh.receiveShadow = shadows; mesh.frustumCulled = false; mesh.renderOrder = shadows ? 2 : 1; // other ships' ropes before our own sails are laid over them (ship3d.ts, the glass)
      // The line itself stays, its place in the ship and its own going with it, but is not drawn.
      l.layers.set(31);
      l.add(mesh);
      colour.copy(from.color);
      this.all.push({ from: l, mesh, buffer, version: -1, m, colour, cast });
    });
  }

  update(camera: THREE.PerspectiveCamera, height: number): void {
    this.pixel.value = 2 / (camera.projectionMatrix.elements[5]! * height);
    for (let i = this.all.length - 1; i >= 0; i--) {
      const r = this.all[i]!, at = r.from.geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
      let top: THREE.Object3D = r.from; while (top.parent) top = top.parent;
      if (!at || !(top instanceof THREE.Scene)) { r.mesh.geometry.dispose(); r.m.dispose(); r.cast.dispose(); this.all.splice(i, 1); this.done.delete(r.from); r.from.remove(r.mesh); continue; }
      r.m.depthWrite = (this.light.u.uGlass!.value as number) < 0.5; // out of focus it is nearly clear at its edges, and must not hide the rope behind it
      if (r.version !== at.version || r.buffer.array !== at.array) { r.version = at.version; r.buffer.array = at.array as Float32Array; r.buffer.needsUpdate = true; }
      const n = r.from.geometry.drawRange.count, all = at.count;
      (r.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = Math.floor(Math.min(n, all) / 2);
      r.m.uniforms.uOpacity!.value = Math.min(1, ((r.from.material as THREE.LineBasicMaterial).opacity ?? 1) * 1.25); // whole: a hundredth of the sun's glitter let through would show
    }
  }
}
