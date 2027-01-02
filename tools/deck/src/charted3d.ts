/**
 * The charted shore in the picture (charted.ts says what it is and where): a thin line along the shore as the chart and
 * the reckoning lay it, dashed along the drying edge, and hatching over it as tall as the master's doubt.
 *
 * T221, the user's UAT, 2026-12-25: it had been a soft white band over everything, and was taken for fog. Now it is
 * strokes of a pencil, each pale with a dark edge so that it is made out on a bright sky and on a black one, and as bright
 * at midnight as at dusk (the new view opens its eye in the dark, and what is drawn in the scene's own light glowed). It
 * is drawn where it is seen but held to be only `chartedReach` off, so our own ship and the vessels in sight hide it.
 */
import * as THREE from "three";
import { CHANCE } from "./chance.ts";

/** When in the picture it is drawn; the lights at night come after it (main.ts). */
export const CHARTED_ORDER = 0.5;

const VERTEX = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  uniform float uReach; attribute float aUp; varying float vUp; varying vec3 vTo;
  void main() {
    vUp = aUp; vec3 to = (modelMatrix * vec4(position, 1.0)).xyz - cameraPosition;
    vTo = to * min(1.0, uReach / max(length(to), 1.0)); // drawn nearer along the line of sight: the same place in the picture
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * vTo, 1.0);
    #include <logdepthbuf_vertex>
  }`;
const FRAGMENT = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform vec3 uPale, uDark; uniform float uOpacity, uPx, uGap, uDash; uniform bool uEyed; uniform sampler2D uEyeNow;
  varying float vUp; varying vec3 vTo;
  ${CHANCE}
  float h1(float i) { return chance_(vec2(i, 0.0)); }
  void main() {
    #include <logdepthbuf_fragment>
    float az = atan(vTo.x, -vTo.z), el = atan(vTo.y, length(vTo.xz)), pale = 1.0, dark = 0.0;
    #ifdef HATCHED
      // Slanting strokes, a set angle apart round the horizon, so that they stay where they are as he turns his head.
      float s = (az + el * 0.75) / uGap, i = floor(s + 0.5), off = abs(s - i) * uGap / 1.25 / uPx;
      off += 0.35 * (h1(floor(vUp * 9.0) + i * 17.0) - 0.5);
      float top = mix(0.6, 1.0, h1(i)), ends = 1.0 - smoothstep(top - 0.22, top, vUp), press = 0.75 + 0.25 * h1(i + 91.0);
      pale = (1.0 - smoothstep(0.45, 1.15, off)) * ends * press; dark = (1.0 - smoothstep(1.3, 2.4, off)) * ends * press * 0.95; // the dark edge shows it on a bright sky, the pale core on a dark one
    #else
      if (uDash > 0.0 && fract(az / uGap) > uDash) discard;
    #endif
    float a = max(pale, dark); if (a < 0.01) discard;
    vec3 c = mix(uDark, uPale, pale / a);
    // The eye's opening is undone, so that the pencil is as bright by night as by day.
    if (uEyed) { float eye = texelFetch(uEyeNow, ivec2(0), 0).r; c /= eye > 0.0 ? eye : 1.0; }
    gl_FragColor = vec4(c, a * uOpacity);
  }`;

export interface ChartedLook { /** Whether it is drawn, and how plain the line and the hatching are (0 to 1). */ shown: boolean; line: number; hatching: number; /** How far off it is held to be (m; `chartedReach`). */ reach: number; /** The picture's height as an angle (deg) and in the page's pixels. */ fov: number; height: number; /** Whether the glass is up. */ glass: boolean }

export class ChartedShore {
  private readonly shared: Record<string, THREE.IUniform> = { uReach: { value: 600 }, uPx: { value: 0.001 }, uGap: { value: 0.01 } };
  private readonly parts: { shore: THREE.LineSegments; dry: THREE.LineSegments; hatching: THREE.Mesh };
  /** `eye` the new view's opening (one pixel), or null in the older view, which draws straight to the screen. */
  constructor(scene: THREE.Scene, eye: THREE.IUniform | null) {
    // In the new view the light is brought down to the screen's range afterwards; in the older these are the screen's own colours.
    const [pale, dark] = eye ? [new THREE.Vector3(1.5, 1.55, 1.5), new THREE.Vector3(0.012, 0.016, 0.02)] : [new THREE.Vector3(0.90, 0.92, 0.90), new THREE.Vector3(0.09, 0.11, 0.13)];
    const of = (dash: number, hatched: boolean) => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, vertexShader: VERTEX, fragmentShader: FRAGMENT, defines: hatched ? { HATCHED: "" } : {},
      uniforms: { ...this.shared, uPale: { value: pale }, uDark: { value: dark }, uOpacity: { value: 0 }, uDash: { value: dash }, uEyed: { value: !!eye }, uEyeNow: eye ?? { value: null } },
    });
    this.parts = { shore: new THREE.LineSegments(new THREE.BufferGeometry(), of(0, false)), dry: new THREE.LineSegments(new THREE.BufferGeometry(), of(0.55, false)), hatching: new THREE.Mesh(new THREE.BufferGeometry(), of(0, true)) };
    for (const o of Object.values(this.parts)) {
      // Before her ropes, which the new view draws over it soft at their edges, and before the lights: a lantern is seen, and no stroke hides it.
      o.frustumCulled = false; o.visible = false; o.renderOrder = CHARTED_ORDER; scene.add(o);
    }
  }
  /** Lay it: the shore's and the drying edge's points, and the hatching's quads (`bandQuads`). */
  lay(shore: number[], dry: number[], band: { positions: number[]; ups: number[] }): void {
    const set = (g: THREE.BufferGeometry, at: number[], ups: number[]) => { g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); g.setAttribute("aUp", new THREE.Float32BufferAttribute(ups, 1)); };
    set(this.parts.shore.geometry, shore, new Array<number>(shore.length / 3).fill(0)); set(this.parts.dry.geometry, dry, new Array<number>(dry.length / 3).fill(0)); set(this.parts.hatching.geometry, band.positions, band.ups);
  }
  show(l: ChartedLook): void {
    const { shore, dry, hatching } = this.parts, plain = (o: THREE.Mesh | THREE.LineSegments, v: number) => { (o.material as THREE.ShaderMaterial).uniforms.uOpacity!.value = v; };
    shore.visible = dry.visible = l.shown; hatching.visible = l.shown && l.hatching > 0;
    plain(shore, l.line); plain(dry, l.line * 0.7); plain(hatching, l.hatching * (l.glass ? 0.6 : 1));
    const rad = (l.fov * Math.PI) / 180;
    this.shared.uReach!.value = l.reach; this.shared.uPx!.value = rad / l.height; this.shared.uGap!.value = rad / (l.glass ? 40 : 110); // open in the glass, which is for looking through
  }
  /** How many points each part has now, for the browser test. */
  get points(): { shore: number; dry: number; hatching: number } { const n = (o: THREE.Mesh | THREE.LineSegments) => o.geometry.getAttribute("position")?.count ?? 0; return { shore: n(this.parts.shore), dry: n(this.parts.dry), hatching: this.parts.hatching.visible ? n(this.parts.hatching) : 0 }; }
}
