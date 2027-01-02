/**
 * The new view of the deck (docs/design/the-naval-view.md), asked for with `?view=new`. The page goes on placing the ships, the people
 * and the eye exactly as it did; this gives them a reckoned sky, a true sea and the light of both, and finishes the picture.
 */
import * as THREE from "three";
import type { LandPlace, LandSheet } from "../../../../src/present/land.ts";
import { Shore } from "./shore.ts";
import { Finish } from "./finish.ts";
import { farSail } from "./far.ts";
import { GRADES, LOOKS, judge, type Grade } from "./grade.ts";
import { Light, type Air, type Stuff } from "./light.ts";
import { Ocean, type HullIn } from "./ocean.ts";
import { nightDim, nightfall, opened } from "./nightfall.ts";
import { Ropes } from "./ropes.ts";
import { Sky } from "./sky.ts";
import { Smoke } from "./smoke.ts";

export interface Moment { sun: THREE.Vector3; sunAltitude: number; moon: THREE.Vector3 | null; day: number; force: number; windFrom: number; t: number; seen: number; density: number; fogginess: number; hulls: HullIn[]; /** The binnacle's lamp, and the way it shines. */ lamp: { x: number; y: number; z: number; way: THREE.Vector3 }; /** Where the glass looks, when it is up. */ glass: { x: number; z: number } | null; eye: THREE.Vector3; seaTime: number; shift: { x: number; z: number }; wind: { x: number; z: number } }

/** Where the light is taken to come from when there is neither sun nor moon. */
const STARLIGHT = new THREE.Vector3(0.25, 0.9, -0.35).normalize();

export class FineView {
  readonly sky: Sky; readonly light: Light; readonly ocean: Ocean; readonly finish: Finish; readonly ropes: Ropes; readonly smoke: Smoke;
  private last = 0;
  /** The game's moment last drawn. */
  now = 0;
  private readonly shore = new Shore();
  private readonly timer: Timer; private lastSky = -1; private night = false; private count = 0;
  private readonly airs = new WeakMap<THREE.Object3D, Air>(); private readonly seen = new WeakSet<THREE.Material>(); private readonly bare = { uEye: { value: null as THREE.Texture | null }, uDim: { value: 1 } };
  constructor(private readonly r: THREE.WebGLRenderer, private readonly lamp: THREE.DirectionalLight, private readonly asked: Grade | null = null) {
    this.sky = new Sky(r, asked === "plain"); this.light = new Light(r, this.sky); this.ocean = new Ocean(r, this.sky, this.light); this.finish = new Finish(r, this.light); this.ropes = new Ropes(this.light); this.smoke = new Smoke(this.light, this.sky.stuff.texture);
    this.timer = new Timer(r.getContext() as WebGL2RenderingContext);
    r.shadowMap.type = THREE.PCFShadowMap;
    const c = lamp.shadow.camera; c.left = -30; c.right = 30; c.top = 30; c.bottom = -30; c.near = 20; c.far = 240;
    this.set(asked ?? "full"); lamp.shadow.radius = 2.4; lamp.shadow.bias = -0.0004; lamp.shadow.normalBias = 0.02;
  }

  grade: Grade = "full"; private gaps: number[] = [];
  /** Draw at this grade from now on. */
  set(g: Grade): void {
    this.grade = g; const q = GRADES[g], s = this.lamp.shadow;
    this.finish.scale = q.scale; this.finish.samples = q.samples; this.finish.aoOn = q.corners;
    s.mapSize.set(q.shadow, q.shadow); s.map?.dispose(); s.map = null;
  }

  /** Before the picture: the sky and its light, the foam, and the lamp that casts the shadows. */
  prepare(m: Moment, dt: number): void {
    this.now = m.t;
    if (!this.asked) { this.gaps.push(dt); if (this.gaps.length >= LOOKS) { const g = judge(this.grade, this.gaps); this.gaps = []; if (g !== this.grade) this.set(g); } }
    this.timer.mark("sky");
    // By night the moon's light does what the sun's does by day, and the sky is as blue by it: only the eye is darker. With neither, starlight.
    // The last of the sun's light is left to fade: the night's own sky takes over where the two are as dark as each other, sooner under a moon.
    const up = m.moon && m.moon.y > 0.035 ? m.moon : null, turn = nightfall(!!up), night = m.sunAltitude < turn, dark = night && !up;
    const from = !night ? m.sun : up ?? STARLIGHT, su = this.sky.u;
    if (night !== this.night) { this.night = night; if (this.lastSky >= 0 && Math.abs(m.sunAltitude - turn) < 1) { this.sky.melt(); this.finish.hold(); } else { this.sky.afresh(); this.finish.begin(); } }
    const u = this.light.u, made = this.sky.update({ sun: from, cover: Math.min(0.9, 0.22 + 0.075 * m.force + 0.05 * Math.max(0, m.force - 6.5)), haze: 1.6 + 5 * m.fogginess, windFrom: m.windFrom, t: m.seaTime }, m.seaTime);
    if (made || this.lastSky < 0) { this.light.refresh(); this.lastSky = m.seaTime; }
    u.uHazeK!.value = m.density; u.uFoggy!.value = Math.min(1, m.fogginess * 1.15);
    const e = su.uSkyE.value, s = su.uSunE.value, rise = Math.max(0, from.y) * 0.6;
    this.finish.balance(s, night ? 0 : 0.38 * (1 - THREE.MathUtils.smoothstep(m.sunAltitude, 4, 22)));
    if (dark) s.multiplyScalar(0.02);
    s.multiplyScalar(this.sky.melted ** 2.5); // the moon's light comes with her sky
    (u.uFogLight!.value as THREE.Vector3).set(e.x + s.x * rise, e.y + s.y * rise, e.z * 0.8 + s.z * rise).multiplyScalar(0.2);
    // Fog is white water in white light: it has next to no colour of its own.
    { const w = u.uFogLight!.value as THREE.Vector3, l = (w.x + w.y + w.z) / 3 * (m.sunAltitude > 3 || night ? 1 : 0.9), k = m.sunAltitude > 3 || night ? 1 : 0.35; w.lerp(new THREE.Vector3(l * 0.97, l, l * 1.04), k); }
    // Fog lets little of the sun itself through, and hides the sky.
    const foggy = u.uFoggy!.value as number; s.multiplyScalar(1 - 0.93 * foggy);
    su.uFogOver.value = foggy; su.uFogLight.value.copy(u.uFogLight!.value as THREE.Vector3);
    su.uDisc.value = night ? (dark ? 0 : 9) : 900 * (1 - foggy); su.uStars.value = night ? 2.2 * (1 - foggy) * (up ? 1 : 3) : 0; su.uShineFrom.value.copy(m.sun);
    // The night is as dark as the game's own light for it: under a full moon one sees one's own deck; with no moon, the sails against the sky and little else.
    // In the twilight the eye opens to the deck, and lets the west be bright.
    this.finish.melting(this.sky.melted, su.uSkyWas.value);
    const dim = night ? nightDim(m.day, !!up) : (0.020 + 0.980 * m.day ** 0.5) * opened(m.sunAltitude); this.finish.dark(dim, 0.72 * (1 - Math.min(1, m.day * 2.2)));
    this.smoke.glow = Math.min(6, dim ** -0.8); {
      // A lamp is as bright by night as by day; it is the eye that opens to it, and the exposure is held down for the dark.
      const lit = Math.max(0, 1 - m.day * 2.5), l = m.lamp; u.uLamp!.value = lit * 0.6; u.uEyeNow!.value = this.finish.eyeNow; (u.uLampAt!.value as THREE.Vector4).set(l.x, l.y, l.z, u.uLamp!.value as number * 6); (u.uLampWay!.value as THREE.Vector3).copy(l.way);
    }
    this.bare.uEye.value = this.finish.eyeNow; this.bare.uDim.value = 0.35 + 0.65 * dim;
    this.lamp.position.copy(from).multiplyScalar(120); this.lamp.target.position.set(0, 9, 0); this.lamp.position.y += 9; this.lamp.intensity = 1;
    this.lamp.castShadow = from.y > 0.01 && !dark;
    this.timer.mark("sea");
    this.ocean.settle(m.eye, m.hulls, this.smoke.churned, m.glass); u.uGlass!.value = m.glass ? 1 : 0; su.uGlassUp.value = m.glass ? 1 : 0;
    if (this.last < m.t) for (const h of m.hulls) if (Math.hypot(h.x, h.z) < 900 && h.length > 8) { const a = (h.heading * Math.PI) / 180; this.smoke.wash({ x: h.x - m.shift.x, z: h.z - m.shift.z }, { x: Math.sin(a), z: -Math.cos(a) }, h.length, h.beam, h.speed, (x, z) => this.ocean.heightAt(x, z), m.shift, m.t, Math.min(0.2, m.t - this.last)); }
    this.light.u.uWetness!.value = 0.25 + 0.75 * Math.min(1, Math.max(0, (m.force - 5.5) / 2));
    if (this.last < m.t && m.hulls[0]) this.smoke.weather(m.t, m.hulls[0], m.shift, m.wind, m.force, m.eye, (x, z) => this.ocean.heightAt(x, z));
    this.last = m.t;
    this.smoke.update(m.t, m.shift, m.wind, m.eye);
    this.timer.mark("");
  }

  /** Dress what the page has built and not yet been dressed: ships, people, marks. */
  dress(root: THREE.Object3D, own = false, clear?: number, small?: { lift: number; seen: number }, under = 0): void {
    let air = this.airs.get(root);
    if (clear !== undefined) { if (!air) this.airs.set(root, air = { value: 1, star: { value: new THREE.Vector2(0, 1) }, under: { value: 0 } }); air.value = clear; air.under.value = under; if (small) air.star.value.set(small.lift, small.seen); }
    this.light.dress(root, madeOf, air);
    // The shadows fall on her sails too.
    if (own) root.traverse((o) => { if (o instanceof THREE.Mesh && !(o.material instanceof THREE.ShaderMaterial)) o.receiveShadow = true; });
    this.ropes.make(root, (l) => (l.geometry.drawRange.count < Infinity ? 0.011 : l.parent === root ? 0.021 : 0.0075), own, air);
  }

  /** A sail not made out: one soft patch in place of the model's own parts. */
  unknown(root: THREE.Object3D, tall: number, clear: number): void {
    let air = this.airs.get(root); if (!air) this.airs.set(root, air = { value: 1, star: { value: new THREE.Vector2(0, 1) }, under: { value: 0 } }); air.value = clear;
    let far = root.children.find((c) => c.name === "far sail"); if (!far) root.add(far = farSail(tall, this.light, air));
    for (const c of root.children) c.visible = c === far;
  }

  /** The land: the game's blocks far off, and ground of our own near at hand. */
  land(wide: THREE.Mesh | null, rocks: THREE.Mesh | null, sheet: LandSheet | null, at: LandPlace | undefined, scene: THREE.Scene, woods: THREE.Object3D): void {
    this.light.dress(woods, () => "leaf"); this.light.u.uWild!.value = sheet?.trees ? 1 : 0;
    if (wide) this.light.dress(wide, () => "land"); if (rocks) this.light.dress(rocks, () => "ground");
    if (!this.shore.mesh.parent) { scene.add(this.shore.mesh); this.light.dress(this.shore.mesh, () => "ground"); }
    this.shore.update(sheet, at); (this.light.u.uRoom!.value as THREE.Vector4).copy(this.shore.hole);
  }

  /** Things the page draws in their own plain colour (shot, marks, lights): kept at that colour whatever the light. A light is brighter than any thing lit. */
  private plain(scene: THREE.Scene): void {
    scene.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (!m || this.seen.has(m) || !(m instanceof THREE.MeshBasicMaterial || m instanceof THREE.PointsMaterial || m instanceof THREE.LineBasicMaterial)) return;
      this.seen.add(m);
      const before = m.onBeforeCompile, light = m instanceof THREE.PointsMaterial;
      m.onBeforeCompile = (sh, r) => { before.call(m, sh, r); Object.assign(sh.uniforms, this.bare); sh.fragmentShader = `uniform sampler2D uEye; uniform float uDim;\n${sh.fragmentShader}`.replace("#include <opaque_fragment>", `#include <opaque_fragment>\n gl_FragColor.rgb *= ${light ? "7.0" : "0.9 * uDim"} / max(texelFetch(uEye, ivec2(0), 0).r, 1e-4);`); };
      m.needsUpdate = true;
    });
  }

  draw(scene: THREE.Scene, camera: THREE.PerspectiveCamera, dt: number, t: number): void {
    if (this.count++ % 20 === 0) this.plain(scene);
    // The dome is of no size: it goes with the eye.
    this.sky.dome.position.copy(camera.position);
    this.ropes.update(camera, this.r.getDrawingBufferSize(new THREE.Vector2()).y);
    this.finish.draw(scene, camera, dt, t, (n) => this.timer.mark(n));
    this.timer.turn();
  }

  gpu(): Promise<Record<string, number>> { return this.timer.read(); }
}

/** What a material of the ship builder's is made of, by its colour there (ship3d.ts, fittings.ts). */
const MADE: Record<number, Stuff> = {
  0x86653f: "wood", 0x2e2419: "paint", 0x8c3b26: "red", 0x1c1b19: "paint", 0xe2dac6: "cloth", 0x3b2a1b: "wood", 0x7d5c38: "wood", 0xa88d66: "wood",
  0x37373b: "iron", 0xcfc5ad: "hammock", 0xb8913f: "brass", 0xe3ddcf: "paint", 0x6e5c40: "cloth", 0x1b1a18: "paint", 0xc39a45: "paint", 0xffe2a0: "pane", 0xffe2a1: "lamp",
};
export function madeOf(m: THREE.MeshLambertMaterial, mesh: THREE.Mesh): Stuff {
  if (m.userData.folk) return "folk";
  if (m.userData.hull) return m.userData.hull.inside ? "bulwark" : "side";
  if (m.emissive.getHex() === 0x3a362c) return "sail";
  if (m.side === THREE.DoubleSide && m.map) return "cloth";
  if (m.map && m.side === THREE.BackSide) return "paint";
  if (m.map && m.color.getHex() === 0xffffff && !m.vertexColors && !m.alphaTest) return "deck";
  if (m.vertexColors) return (mesh as THREE.InstancedMesh).isInstancedMesh ? "people" : "plain";
  return MADE[m.color.getHex()] ?? "plain";
}

/** What each part of the picture costs the card (ms), where the browser will say. */
class Timer {
  private readonly ext: { TIME_ELAPSED_EXT: number } | null; private on: { name: string; q: WebGLQuery } | null = null; private waiting: { name: string; q: WebGLQuery }[] = [];
  private readonly sums = new Map<string, number[]>(); private want = false;
  constructor(private readonly gl: WebGL2RenderingContext) { this.ext = gl.getExtension("EXT_disjoint_timer_query_webgl2") as never; }
  mark(name: string): void {
    if (!this.ext) return;
    if (this.on) { this.gl.endQuery(this.ext.TIME_ELAPSED_EXT); this.waiting.push(this.on); this.on = null; }
    if (!name || !this.want) return;
    const q = this.gl.createQuery()!; this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, q); this.on = { name, q };
  }
  turn(): void {
    this.waiting = this.waiting.filter((w) => {
      if (!this.gl.getQueryParameter(w.q, this.gl.QUERY_RESULT_AVAILABLE)) return true;
      const l = this.sums.get(w.name) ?? []; l.push(this.gl.getQueryParameter(w.q, this.gl.QUERY_RESULT) as number / 1e6); this.sums.set(w.name, l);
      this.gl.deleteQuery(w.q); return false;
    });
  }
  async read(): Promise<Record<string, number>> {
    this.sums.clear(); this.want = true;
    await new Promise((ok) => setTimeout(ok, 1500));
    this.want = false;
    const out: Record<string, number> = {}; let all = 0;
    for (const [n, l] of this.sums) { l.sort((a, b) => a - b); out[n] = Math.round(l[l.length >> 1]! * 100) / 100; all += out[n]!; }
    return { ...out, all: Math.round(all * 100) / 100 };
  }
}
