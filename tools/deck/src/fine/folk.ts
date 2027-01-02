/**
 * The people of the new view (docs/design/the-naval-view.md, "The people"): real bodies in real clothes, made by the tailor
 * (tools/deck/fine/people), standing where the game's figures stand and moving by the same rule (figures.ts, `stepMan`). A man is one
 * line of a small texture: where his bones are, what colour each of his things is, and his face. Everyone in the same dress at the same
 * distance is drawn at once.
 */
import * as THREE from "three";
import { stands } from "./wreck.ts";
import type { ShipShape } from "../../../../src/ship/shape.ts";
import { crewPosts, type Post } from "../crew.ts";
import { buildCrew, stepMan, type Crew, type CrewState, type Man as Placed } from "../figures.ts";
import { capstanPlace } from "../ship3d.ts";
import { STUFFS, muster, type Man } from "./dress.ts";
import { BONES, Bones, pose, type Stance } from "./pose.ts";
import { rebound } from "./binding.ts";
import { Falls, fallLine } from "./fall.ts";
import { held } from "./spokes.ts";
import { boatmen, type InBoat, type Seated } from "./boatmen.ts";
import type { Sides } from "../oars.ts";

interface Made { stride: number; bones: { name: string; parent: number; at: [number, number, number] }[]; faces: Record<string, [number, number, number, number]>; pieces: Record<string, [number, number, number, number][]> }
/** Texels to a man: three to a bone, one to each stuff, his face, and his beard and hair. */
export const TONES = BONES * 3, WIDE = TONES + STUFFS.length + 2;
/** The height (m) from which a man's skin may be the shoulders his head was modelled with, and so under his clothes: hands and feet are lower. */
export const SHOULDERS = 1.24;
/** How far off (m) each making of him is good for. */
export const NEAR = 5.5, MIDDLE = 17;

/**
 * Which way each corner of the cloth faces (four numbers to a corner, of 127), put right where it says the opposite of the faces round it: when the cloth was thinned
 * a corner took its direction from the nearest point of the whole cloth, which in a fold may be the layer beneath, and it was lit as its own lining.
 */
export function righted(at: ArrayLike<number>, nor: Int8Array, idx: ArrayLike<number>): Int8Array {
  const sum = new Float32Array(at.length);
  for (let k = 0; k + 2 < idx.length; k += 3) {
    const a = idx[k]! * 3, b = idx[k + 1]! * 3, c = idx[k + 2]! * 3, [x, y, z] = [at[b]! - at[a]!, at[b + 1]! - at[a + 1]!, at[b + 2]! - at[a + 2]!], [u, v, w] = [at[c]! - at[a]!, at[c + 1]! - at[a + 1]!, at[c + 2]! - at[a + 2]!];
    for (const i of [a, b, c]) { sum[i]! += y * w - z * v; sum[i + 1]! += z * u - x * w; sum[i + 2]! += x * v - y * u; }
  }
  for (let i = 0; i < sum.length / 3; i++) {
    const [x, y, z] = [sum[i * 3]!, sum[i * 3 + 1]!, sum[i * 3 + 2]!]; if (x * nor[i * 4]! + y * nor[i * 4 + 1]! + z * nor[i * 4 + 2]! >= 0) continue;
    const l = 127 / Math.hypot(x, y, z); nor[i * 4] = Math.round(x * l); nor[i * 4 + 1] = Math.round(y * l); nor[i * 4 + 2] = Math.round(z * l);
  }
  return nor;
}

/** The tailor's work, fetched once for the page. */
export class Wardrobe {
  private made: Made | null = null; private bytes: ArrayBuffer | null = null; bones: Bones | null = null;
  private readonly cut = new Map<string, THREE.BufferGeometry>(); private readonly bound = new Map<string, { bone: Uint8Array; hold: Uint8Array; sleeve: Uint8Array }>();
  constructor(from = "people/") {
    void Promise.all([fetch(`${from}people.json`).then((r) => r.json()), fetch(`${from}people.bin`).then((r) => r.arrayBuffer())]).then(([m, b]) => { this.bones = new Bones((m as Made).bones); this.bytes = b as ArrayBuffer; this.made = m as Made; }).catch((e: unknown) => console.warn("the new view's people could not be fetched; the plain figures stand in for them", e));
  }
  get ready(): boolean { return this.made !== null; }
  face(head: string): [number, number, number, number] { return this.made!.faces[head]!; }

  /** Which bones a piece of his clothes goes by, reckoned once (binding.ts). */
  private binding(p: string, far: 0 | 1 | 2, l: readonly [number, number, number, number]): { bone: Uint8Array; hold: Uint8Array; sleeve: Uint8Array } {
    const key = `${far}:${p}`; let x = this.bound.get(key); if (x) return x;
    const n = l[1], d = new DataView(this.bytes!), stride = this.made!.stride, at = new Float32Array(n * 3), bone = new Uint8Array(n * 4), hold = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { const o = l[0] + i * stride; for (let c = 0; c < 3; c++) at[i * 3 + c] = d.getInt16(o + c * 2, true) / 16000; for (let c = 0; c < 4; c++) { bone[i * 4 + c] = d.getUint8(o + 10 + c); hold[i * 4 + c] = d.getUint8(o + 14 + c); } }
    const sleeve = rebound(p, at, bone, hold, new Uint16Array(this.bytes!, l[2], l[3]), this.made!.bones); this.bound.set(key, x = { bone, hold, sleeve }); return x;
  }
  /** One dress put together at one distance: a single mesh. */
  dress(pieces: readonly string[], far: 0 | 1 | 2): THREE.BufferGeometry {
    const key = `${far}:${pieces.join()}`, had = this.cut.get(key); if (had) return had;
    const parts = pieces.filter((p) => far < 2 || !["linen", "front", "telescope"].includes(p)).map((p) => ({ p, l: this.made!.pieces[p]![far]! })), n = parts.reduce((s, x) => s + x.l[1], 0), t = parts.reduce((s, x) => s + x.l[3], 0);
    const at = new Float32Array(n * 3), nor = new Int8Array(n * 4), bone = new Uint8Array(n * 4), hold = new Uint8Array(n * 4), of = new Uint8Array(n * 4), idx = new Uint32Array(t), d = new DataView(this.bytes!), stride = this.made!.stride;
    let v = 0, k = 0;
    for (const { p, l } of parts) {
      const ix = new Uint16Array(this.bytes!, l[2], l[3]); for (const i of ix) idx[k++] = v + i;
      const carried = p === "musket" || p === "telescope", by = this.binding(p, far, l);
      for (let i = 0; i < l[1]; i++, v++) {
        const o = l[0] + i * stride;
        for (let c = 0; c < 3; c++) { at[v * 3 + c] = d.getInt16(o + c * 2, true) / 16000; nor[v * 4 + c] = d.getInt8(o + 6 + c); }
        // What is worn under another thing lies closer than it was cut, so that it never shows through.
        const y = at[v * 3 + 1]!, x = at[v * 3]!, z = Math.abs(at[v * 3 + 2]!), over = pieces.includes("coat") || pieces.includes("redcoat") ? 2 : pieces.includes("jacket") ? 1 : 0;
        const under = p === "feet" ? (y > 0.13 && !pieces.includes("petticoat") ? 0.02 : 0) : ["trousers", "petticoat", "breeches", "gaiters"].includes(p) ? (over && y > (over === 2 && x > 0 ? (Math.abs(z) > 0.055 ? 0.60 : 0.95) : over === 2 ? 0.55 : 0.88) ? (y > 0.93 ? 0.035 : 0.022) : 0) : p === "vest" ? (z > 0.12 || x < 0.04 ? 0.035 : z > 0.085 || y < 1.0 ? 0.018 : 0) : (p === "shirt" || p === "rolled") && pieces.includes("waistcoat") && !by.sleeve[i] && y < 1.34 ? 0.012 : (p === "shirt" || p === "rolled") && z < 0.19 ? (pieces.includes("waistcoat") && y < 1.44 && z < 0.155 ? 0.016 : over && y < 1.06 ? 0.045 : y < 0.995 ? 0.026 : 0) : 0;
        // A full shirt is gathered in at his sides by a waistcoat.
        if (under === 0.012) { at[v * 3 + 2] = at[v * 3 + 2]! * (1 - 0.24 * Math.min(1, Math.max(0, (z - 0.06) / 0.08))); at[v * 3] = x * 0.93; }
        if (under) for (let c = 0; c < 3; c++) at[v * 3 + c] = at[v * 3 + c]! - (nor[v * 4 + c]! / 127) * under;
        of[v * 4] = d.getUint8(o + 9); of[v * 4 + 1] = d.getUint8(o + 18);
        for (let c = 0; c < 4; c++) { bone[v * 4 + c] = carried ? BONES - 1 : by.bone[i * 4 + c]!; hold[v * 4 + c] = carried ? (c ? 0 : 255) : by.hold[i * 4 + c]!; }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(at, 3)); g.setAttribute("normal", new THREE.BufferAttribute(righted(at, nor, idx), 4, true));
    g.setAttribute("aBone", new THREE.BufferAttribute(bone, 4)); g.setAttribute("aHold", new THREE.BufferAttribute(hold, 4, true)); g.setAttribute("aOf", new THREE.BufferAttribute(of, 4)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    this.cut.set(key, g); return g;
  }
}

const HEAD = /* glsl */ `
  uniform sampler2D uMen; uniform vec3 uBlow; uniform float uNow; attribute vec4 aBone, aHold, aOf; attribute float aMan;
  mat4 boneOf(int b) { int y = int(aMan + 0.5); vec4 p = texelFetch(uMen, ivec2(b * 3, y), 0), q = texelFetch(uMen, ivec2(b * 3 + 1, y), 0), r = texelFetch(uMen, ivec2(b * 3 + 2, y), 0); return transpose(mat4(p, q, r, vec4(0, 0, 0, 1))); }
  mat4 heldBy() { return aHold.x * boneOf(int(aBone.x)) + aHold.y * boneOf(int(aBone.y)) + aHold.z * boneOf(int(aBone.z)) + aHold.w * boneOf(int(aBone.w)); }
  // What the wind lifts: coat tails, loose trousers at the shin, the ends of a neckcloth, a pigtail.
  vec3 blown(vec3 at, vec3 out_) {
    float s = aOf.x, k = s == 2.0 ? 0.065 * smoothstep(0.98, 0.52, position.y) * smoothstep(0.05, -0.10, position.x) : s == 3.0 ? 0.022 * smoothstep(0.62, 0.15, position.y) : s == 6.0 ? 0.045 * smoothstep(1.47, 1.34, position.y) : s == 1.0 ? 0.05 * smoothstep(1.46, 1.30, position.y) : 0.0;
    if (k == 0.0) return at;
    float w = uNow * 5.2 + aMan * 2.4 + at.x * 3.0, flap = 0.55 + 0.30 * sin(w + position.y * 9.0) + 0.22 * sin(w * 1.83 + position.z * 14.0);
    // Off him, and never into him: cloth on the side the wind comes from lies against him.
    return at + uBlow * k * flap * smoothstep(-0.05, 0.55, dot(out_, uBlow) / max(length(uBlow), 1e-3));
  }`;
const PLACE = "mat4 held_ = heldBy(); transformed = blown((held_ * vec4(position, 1.0)).xyz, normalize(mat3(held_) * normal));";

/** What everyone is drawn with: the men's texture, the wind and the clock it reads, and the stuffs, for the picture and for the shadow. */
export function folkStuff() {
  const u = { uMen: { value: null as THREE.DataTexture | null }, uBlow: { value: new THREE.Vector3() }, uNow: { value: 0 } }, mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, fog: false }), shade = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  mat.userData.folk = true;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${HEAD}\nvarying vec3 vRest; varying float vStuff, vShut, vBeard; varying vec4 vTone, vFace, vSkin; varying vec3 vHair;`)
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal = normalize(mat3(heldBy()) * normal);")
      .replace("#include <begin_vertex>", `vec3 transformed; ${PLACE}\n { int y = int(aMan + 0.5); vRest = position; vStuff = aOf.x; vShut = aOf.y / 255.0; vTone = texelFetch(uMen, ivec2(${TONES} + int(aOf.x), y), 0); vFace = texelFetch(uMen, ivec2(${TONES + STUFFS.length}, y), 0); vec4 h_ = texelFetch(uMen, ivec2(${TONES + STUFFS.length + 1}, y), 0); vHair = h_.rgb; vSkin = texelFetch(uMen, ivec2(${TONES}, y), 0); vBeard = h_.a;
   // What is worn under a coat takes the coat's colour, but for the breast and the cuffs: a sleeve that gapes shows no white.
   if ((y >= 0) && (abs(aOf.x - ${STUFFS.indexOf("vest")}.0) < 0.5 || abs(aOf.x - ${STUFFS.indexOf("shirt")}.0) < 0.5) && texelFetch(uMen, ivec2(${TONES + STUFFS.indexOf("hose")}, y), 0).a > 0.5 && (position.x < 0.06 || abs(position.z) > 0.10) && position.y < 1.42 && (position.y > 1.0 || abs(position.z) < 0.19)) vTone = vec4(texelFetch(uMen, ivec2(${TONES + STUFFS.indexOf("top")}, y), 0).rgb, 0.0);
   // A head is modelled with its shoulders: under the cloth they take its colour, but for the breast where the shirt is open.
   // And a neckerchief where it goes round under the collar.
   if (y >= 0 && abs(aOf.x - ${STUFFS.indexOf("neck")}.0) < 0.5 && position.x < 0.045) vTone = texelFetch(uMen, ivec2(texelFetch(uMen, ivec2(${TONES + STUFFS.indexOf("hose")}, y), 0).a > 0.5 ? ${TONES + STUFFS.indexOf("top")} : ${TONES + STUFFS.indexOf("shirt")}, y), 0);
   // So does a forearm within a sleeve that is not rolled.
   bool sleeve = y >= 0 && aOf.x < 0.5 && position.y > 0.94 && position.y < 1.30 && abs(position.z) > 0.13 && texelFetch(uMen, ivec2(${TONES + STUFFS.indexOf("hose")}, y), 0).a > 0.1;
   if (sleeve || y >= 0 && aOf.x < 0.5 && position.y > ${SHOULDERS} && position.y < 1.46 && abs(position.z) < 0.2 && (abs(position.z) > 0.075 || position.x < -0.045 || (position.y < 1.40 && position.x < 0.07))) {
   bool coat = texelFetch(uMen, ivec2(${TONES + STUFFS.indexOf("hose")}, y), 0).a > 0.5; vStuff = coat ? ${STUFFS.indexOf("top")}.0 : ${STUFFS.indexOf("shirt")}.0; vTone = coat ? texelFetch(uMen, ivec2(${TONES + STUFFS.indexOf("top")}, y), 0) : texelFetch(uMen, ivec2(${TONES + STUFFS.indexOf("shirt")}, y), 0);
   } }`);
  };
  mat.customProgramCacheKey = () => "folk";
  shade.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${HEAD}`).replace("#include <begin_vertex>", `vec3 transformed; ${PLACE}`); };
  shade.customProgramCacheKey = () => "folk-shade";
  return { u, mat, shade };
}
/** A man's colours, his face and his hair, in his row of the men's texture. */
export function painted(data: Float32Array, row: number, m: Man, w: Wardrobe): void {
  const o = (row * WIDE + TONES) * 4, f = w.face(m.head); STUFFS.forEach((n, i) => data.set(m.tones[n], o + i * 4)); if (m.pieces.some((x) => x === "coat" || x === "redcoat" || x === "jacket")) data[o + STUFFS.indexOf("hose") * 4 + 3] = 1;
  else if (!m.pieces.includes("rolled")) data[o + STUFFS.indexOf("hose") * 4 + 3] = 0.25;
  data.set(f, o + STUFFS.length * 4); data.set([m.tones.hair[0], m.tones.hair[1], m.tones.hair[2], m.beard], o + STUFFS.length * 4 + 4);
}

/** A hand posted where the boat stands on her booms stands beside it instead. */
export function besideBoat(shape: ShipShape, p: Post): Post {
  const fore = shape.masts.find((m) => m.id === "fore"), main = shape.masts.find((m) => m.id === "main");
  if (p.role !== "hand" || p.gun || !fore || !main || !shape.boats.length || p.x < main.x + 0.8 || p.x > fore.x - 0.8 || Math.abs(p.y) > 1.75) return p;
  return { ...p, y: (p.y < 0 ? -1 : 1) * 1.95 };
}

/** Where a man stands who would stand in what is `r` about (`x`, `y`), the capstan or the captain: at its edge, on the side he was (body axes). */
export function roundAbout(at: { x: number; y: number }, x: number, r: number, y = 0): { x: number; y: number } {
  const dx = at.x - x, dy = at.y - y, d = Math.hypot(dx, dy);
  return d >= r ? { x: at.x, y: at.y } : d < 1e-3 ? { x, y: y + r } : { x: x + (dx / d) * r, y: y + (dy / d) * r };
}

/** No man is drawn nearer the captain's eye than this (m): nearer, all that is seen of him is the brim of his hat across the picture. */
const ELBOW = 0.9;

/** The ship's people in the new view: the same interface as the plain figures', which stand in until the tailor's work has come. */
export class Folk implements Crew {
  readonly root = new THREE.Group();
  private readonly stuff = folkStuff(); private readonly u = this.stuff.u; private readonly mat = this.stuff.mat; private readonly shade = this.stuff.shade;
  private men: (Placed & Man & { row: number; way: number; phase: number; stride: number; work: number; ready: number; look: number; was: { x: number; y: number }; hands: [THREE.Vector3, THREE.Vector3] | null })[] = [];
  private readonly meshes = new Map<string, { mesh: THREE.Mesh<THREE.InstancedBufferGeometry>; who: THREE.InstancedBufferAttribute }>();
  private data = new Float32Array(0); private key = ""; private plain: Crew | null; private readonly bone = new Float32Array(BONES * 12);
  /** Told by the page: the helm (deg), how far off she is to the eye (m, less the glass's gain) and the wind over the deck (m/s, the way it blows, her own axes). */
  private readonly drum: number | null;
  /** The sections of her masts shot away. */
  lost: readonly string[] = [];
  /** Which sides' guns are run out. */
  out: { larboard: boolean; starboard: boolean } = { larboard: false, starboard: false };
  private readonly falls = new Falls(new THREE.MeshLambertMaterial({ color: 0x6e5c40, fog: false }));
  helm = 0; away = 0; readonly wind = new THREE.Vector3();
  constructor(private readonly shape: ShipShape, private readonly o: { shadows?: boolean }, private readonly w: Wardrobe) {
    this.drum = capstanPlace(shape);
    this.root.add(this.falls.mesh);
    this.plain = w.ready ? null : buildCrew(shape, o); if (this.plain) this.root.add(this.plain.root);
  }

  /** What a boat's people are doing (the frame's `boat`): set for an open boat before each update. */
  boat: InBoat | null = null;
  private seated: Seated[] | null = null;

  private ensure(s: CrewState): void {
    this.seated = this.shape.hull.open && this.boat ? boatmen(this.shape, this.boat.going, this.boat.oars, s.time, this.boat.sides, this.boat) : null;
    const k = this.seated ? `boat:${this.seated.map((p) => p.id).join()}` : `${s.weather}:${s.quarters}:${s.brought ?? 0}:${s.fight}`; if (k === this.key) return; this.key = k;
    const posts: Post[] = this.seated ? this.seated.map((p) => ({ id: p.id, role: p.role, x: p.x, y: p.y, z: p.z, facing: p.facing, fixed: true })) : crewPosts(this.shape, s.weather, s.quarters, s.brought, s.fight).map((p) => besideBoat(this.shape, p)), dressed = muster(posts), had = new Map(this.men.map((m) => [m.post.id, m]));
    this.men = posts.map((p, i) => { const w = had.get(p.id), a = (p.facing * Math.PI) / 180; return { ...dressed[i]!, post: p, row: i, x: w?.x ?? p.x, y: w?.y ?? p.y, aside: w?.aside ?? false, fresh: !w, low: w?.low ?? 0, way: w?.way ?? a, phase: w?.phase ?? dressed[i]!.seed, stride: w?.stride ?? 0, work: 0, ready: 0, look: 0, was: { x: w?.x ?? p.x, y: w?.y ?? p.y }, hands: null }; });
    this.data = new Float32Array(WIDE * 4 * Math.max(1, this.men.length)); this.u.uMen.value?.dispose();
    const t = new THREE.DataTexture(this.data, WIDE, Math.max(1, this.men.length), THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; this.u.uMen.value = t;
    for (const m of this.men) painted(this.data, m.row, m, this.w);
    for (const x of this.meshes.values()) { this.root.remove(x.mesh); x.mesh.geometry.dispose(); } this.meshes.clear();
  }

  private mesh(m: Man, far: 0 | 1 | 2) {
    const key = `${far}:${m.dress}`; let x = this.meshes.get(key); if (x) return x;
    const from = this.w.dress(m.pieces, far), g = new THREE.InstancedBufferGeometry(); for (const n of ["position", "normal", "aBone", "aHold", "aOf"]) g.setAttribute(n, from.getAttribute(n)); g.setIndex(from.getIndex());
    const who = new THREE.InstancedBufferAttribute(new Float32Array(this.men.length), 1); who.setUsage(THREE.DynamicDrawUsage); g.setAttribute("aMan", who); g.instanceCount = 0;
    const mesh = new THREE.Mesh(g, this.mat); mesh.frustumCulled = false; mesh.castShadow = !!this.o.shadows; mesh.receiveShadow = true; mesh.customDepthMaterial = this.shade; this.root.add(mesh);
    this.meshes.set(key, x = { mesh, who }); return x;
  }

  update(s: CrewState): void {
    if (this.plain) { if (!this.w.ready) { this.plain.boat = this.boat; this.plain.update(s); return; } this.root.remove(this.plain.root); this.plain.dispose(); this.plain = null; }
    this.ensure(s); for (const x of this.meshes.values()) x.mesh.geometry.instanceCount = 0;
    this.falls.begin();
    const up = new THREE.Vector3(0, 1, 0); if (this.root.parent) up.applyQuaternion(this.root.parent.quaternion.clone().invert());
    this.u.uNow.value = s.time % 3600; this.u.uBlow.value.copy(this.wind).multiplyScalar(0.11).clampLength(0, 1.5);
    const place = new THREE.Matrix4(), size = new THREE.Vector3(), here = new THREE.Vector3(), turn = new THREE.Quaternion(), k = Math.min(1, s.dt * 6);
    for (const m of this.men) {
      // A lookout whose mast is shot away is not up there.
      if (this.lost.length && !stands(this.shape, this.lost, [m.post.x, m.post.y, m.post.z])) continue;
      if (m.post.id === s.beside) continue;
      const seat = this.seated?.[m.row]; if (seat) { m.x = seat.x; m.y = seat.y; }
      const { z, turned, moving, working } = seat ? { z: seat.z, turned: (seat.facing * Math.PI) / 180, moving: seat.stands === "walks", working: false } : stepMan(this.shape, m, s), gone = Math.hypot(m.x - m.was.x, m.y - m.was.y); m.was.x = m.x; m.was.y = m.y;
      // He turns as a man does, and not in an instant; his paces go with the ground he covers.
      const off = Math.atan2(Math.sin(turned - m.way), Math.cos(turned - m.way)); m.way += Math.sign(off) * Math.min(Math.abs(off), s.dt * 5.5);
      m.stride += ((moving ? 1 : 0) - m.stride) * Math.min(1, s.dt * 9); if (m.stride < 0.004) m.stride = 0; m.phase = (m.phase + gone / (1.4 * m.tall)) % 1; m.work += ((working ? 1 : 0) - m.work) * Math.min(1, s.dt * 3); m.ready += ((s.quarters && m.post.gun ? 1 : 0) - m.ready) * Math.min(1, s.dt * 2);
      const c = Math.cos(m.way), n = Math.sin(m.way), a = Math.sin(s.time * 0.11 + m.seed * 50) + Math.sin(s.time * 0.043 + m.seed * 90); // now and then he looks about him
      m.look += ((m.stride > 0.5 ? 0 : 0.65 * Math.sign(a) * Math.max(0, Math.abs(a) - 0.9) / 0.9) - m.look) * k * 0.5;
      const stance: Stance = { kind: m.kind, t: s.time, seed: m.seed, up: new THREE.Vector3(up.x * c + up.z * n, up.y, -up.x * n + up.z * c), stride: m.stride, phase: m.phase, low: m.low, work: m.work, ready: m.ready, look: m.look, hands: seat ? onOar(m, seat) : m.kind === "wheel" ? this.onWheel(m) : null, curl: 0.32 + 0.25 * m.seed, ...(seat && !seat.stands ? { sit: { height: 0.54, lean: seat.lean } } : {}) };
      pose(this.w.bones!, stance, this.bone, 0);
      const free = !m.post.fixed && z <= this.shape.hull.deck + 3, off_ = free && this.drum !== null ? roundAbout(m, this.drum, 1.05) : m;
      const spot = free && s.onDeck ? roundAbout(off_, s.eye.x, ELBOW, s.eye.y) : off_;
      place.compose(here.set(spot.x, z, spot.y), turn.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, -m.way), size.set(m.tall * m.stout, m.tall, m.tall * m.stout));
      const p = place.elements, o = m.row * WIDE * 4, q = this.bone, d = this.data;
      for (let i = 0; i < BONES * 12; i += 12) for (let r = 0; r < 3; r++) for (let j = 0; j < 4; j++) d[o + i + r * 4 + j] = p[r]! * q[i + j]! + p[r + 4]! * q[i + 4 + j]! + p[r + 8]! * q[i + 8 + j]! + (j === 3 ? p[r + 12]! : 0);
      const dist = this.away || Math.hypot(m.x - s.eye.x, m.y - s.eye.y);
      if (m.post.gun && dist < MIDDLE && Math.max(m.work, m.ready) * (1 - m.low) > 0.5 && m.stride < 0.5) this.haul(m, o);
      const x = this.mesh(m, dist < NEAR ? 0 : dist < MIDDLE ? 1 : 2), g = x.mesh.geometry; x.who.array[g.instanceCount++] = m.row; x.who.needsUpdate = true;
    }
    this.falls.end();
    for (const x of this.meshes.values()) x.mesh.visible = x.mesh.geometry.instanceCount > 0;
    this.u.uMen.value!.needsUpdate = true;
  }

  /** The rope in a gunner's hands: from the inner block of the side tackle on his side of the gun (where hull.ts has it), by way of his palms as he was just posed. */
  private haul(m: Placed, o: number): void {
    const g = this.shape.guns.find((x) => x.id === m.post.gun); if (!g || !this.w.bones) return;
    const s = g.y >= 0 ? 1 : -1, k = m.post.x >= g.x ? 1 : -1, y = g.y + ((s > 0 ? this.out.starboard : this.out.larboard) ? s * Math.min(0.55, 0.3 * g.length) : 0), b = this.w.bones;
    const [left, right] = (["handL", "handR"] as const).map((n, i) => { const e = this.data.subarray(o + b.of(n) * 12), p = b.palm[i]!; return new THREE.Vector3(...([0, 4, 8] as const).map((r) => e[r]! * p.x + e[r + 1]! * p.y + e[r + 2]! * p.z + e[r + 3]!) as [number, number, number]); }) as [THREE.Vector3, THREE.Vector3];
    const block = new THREE.Vector3(g.x + k * 0.32, g.deck + Math.min(0.4, (g.z - g.deck) * 0.5) + 0.1, y - s * 0.15 * g.length), near = left.distanceTo(block) < right.distanceTo(block);
    this.falls.add(fallLine(block, near ? left : right, near ? right : left, m.post.z));
  }

  /** The helmsman's hands: each on a spoke, which goes round with the helm until it is out of his reach and he takes the next. */
  private onWheel(m: Placed & { way: number; tall: number; stout: number; hands: [THREE.Vector3, THREE.Vector3] | null }): [THREE.Vector3, THREE.Vector3] {
    // The after wheel stands 0.3 m before him, square across her; its handles run out past the rim, and his palms come to them from abaft.
    const h = this.shape.hull, big = Math.min(0.85, 0.09 * h.beam + 0.1), grip = big * 0.92, hub = big + 0.15, side = m.post.y < 0 ? -1 : 1;
    const [inner, outer] = held((this.helm * 22 * Math.PI) / 180, side).map((a) => new THREE.Vector3((m.post.x + 0.75 - 0.45 - 0.035 - m.x) / (m.tall * m.stout), (hub + Math.sin(a) * grip - 0.02) / m.tall, (Math.cos(a) * grip - m.y) / (m.tall * m.stout))) as [THREE.Vector3, THREE.Vector3];
    const want: [THREE.Vector3, THREE.Vector3] = side > 0 ? [inner, outer] : [outer, inner];
    if (!m.hands) return (m.hands = want); m.hands[0].lerp(want[0], 0.22); m.hands[1].lerp(want[1], 0.22); return [m.hands[0], m.hands[1]];
  }

  where(): Record<string, { x: number; y: number }> { return this.plain ? this.plain.where() : Object.fromEntries(this.men.map((m) => [m.post.id, { x: m.x, y: m.y }])); }
  posts() { return this.plain ? this.plain.posts() : this.men.map((m) => m.post); }
  crouched(): Record<string, number> { return this.plain ? this.plain.crouched() : Object.fromEntries(this.men.map((m) => [m.post.id, m.low])); }
  fade(air: number, toward: THREE.Color): void { this.plain?.fade(air, toward); }
  dispose(): void { this.falls.dispose(); this.plain?.dispose(); for (const x of this.meshes.values()) x.mesh.geometry.dispose(); this.u.uMen.value?.dispose(); this.mat.dispose(); this.shade.dispose(); }
}

/** Where a seated man's hands are, in his own axes. */
function onOar(m: { x: number; y: number; way: number; tall: number; stout: number }, seat: Seated): [THREE.Vector3, THREE.Vector3] | null {
  if (!seat.hands) return null;
  const c = Math.cos(m.way), n = Math.sin(m.way), w = m.tall * m.stout;
  return seat.hands.map(([x, y, z]) => new THREE.Vector3(((x - m.x) * c + (y - m.y) * n) / w, (z - seat.z) / m.tall, (-(x - m.x) * n + (y - m.y) * c) / w)) as [THREE.Vector3, THREE.Vector3];
}
