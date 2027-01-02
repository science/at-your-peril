/**
 * The people on deck drawn (docs/design/the-deck-drawn.md, model 8): simple figures of a few shapes in
 * the colours of the period, at their posts (crew.ts), swaying with the ship, and stepping out of the
 * captain's line of sight when his eye rests on one bearing.
 */
import * as THREE from "three";
import { boatmen, type InBoat, type Seated } from "./fine/boatmen.ts";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { ShipShape } from "../../../src/ship/shape.ts";
import { asideOf, clearOfCaptain, crewPosts, crouches, crouchStep, stepsAside, walk, CROUCH, DWELL, type Post, type Role } from "./crew.ts";

const SKIN = [0xd9a77e, 0xc98f68, 0xe2b48f, 0xa8704a, 0xd29a74];
const SHIRTS = [0x5b6f8c, 0xdedad0, 0x9a3b2e, 0x4d5a48, 0xc9c2ae, 0x7a8ca6];
const TROUSERS = [0xd8d2c0, 0x5a6270, 0xcfc8b4, 0x3f4656];

/** A small fixed hash of a post's id, for its colours: the same man looks the same every time. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function part(g: THREE.BufferGeometry, color: number, x: number, y: number, z: number): THREE.BufferGeometry {
  const n = g.index ? g.toNonIndexed() : g;
  if (n !== g) g.dispose();
  n.translate(x, y, z);
  const c = new THREE.Color(color), col = new Float32Array(n.getAttribute("position").count * 3);
  for (let i = 0; i < col.length; i += 3) { col[i] = c.r; col[i + 1] = c.g; col[i + 2] = c.b; }
  n.setAttribute("color", new THREE.BufferAttribute(col, 3));
  n.deleteAttribute("uv");
  return n;
}

/** The countrymen's undyed wool: white, grey and brown (fine/dress.ts). */
const UNDYED = [0x9d9484, 0x6b645a, 0x5a4636, 0x463a30];

/** One man: legs, body, arms, head and hat, facing local +x, his feet at the origin. Seated in a boat his legs are down in her, and are not drawn. */
export function figure(role: Role, id: string, seated = false): THREE.BufferGeometry {
  const h = hash(id);
  const skin = SKIN[h % SKIN.length]!;
  const officer = role === "officer" || role === "master" || role === "midshipman";
  const country = role === "countryman";
  const coat = country ? UNDYED[(h >>> 3) % UNDYED.length]! : officer ? 0x1c2541 : role === "marine" ? 0xa82420 : SHIRTS[(h >>> 3) % SHIRTS.length]!;
  const legs = country ? 0x4a3f33 : officer || role === "marine" ? 0xe6e1d3 : TROUSERS[(h >>> 7) % TROUSERS.length]!;
  const tall = 0.94 + ((h >>> 11) % 13) / 100;
  const parts: THREE.BufferGeometry[] = [];
  if (!seated) for (const z of [-0.1, 0.1]) parts.push(part(new THREE.CylinderGeometry(0.075, 0.065, 0.86, 6), legs, 0, 0.43, z));
  // The body: an officer's coat skirted below the waist.
  parts.push(part(new THREE.CylinderGeometry(0.19, officer ? 0.24 : 0.17, officer ? 0.78 : 0.62, 8), coat, 0, officer ? 1.13 : 1.16, 0));
  for (const z of [-0.25, 0.25]) parts.push(part(new THREE.CylinderGeometry(0.055, 0.05, 0.6, 6), officer || country || role === "marine" ? coat : skin, 0, 1.17, z));
  parts.push(part(new THREE.SphereGeometry(0.115, 10, 8), skin, 0.01, 1.6, 0));
  if (officer) {
    // A cocked hat, worn athwartships: a flattened disc standing on edge, its lower half in the head.
    const hat = new THREE.CylinderGeometry(0.2, 0.2, 0.07, 14);
    hat.rotateX(Math.PI / 2);
    hat.scale(1, 0.55, 1);
    hat.rotateY(Math.PI / 2);
    parts.push(part(hat, 0x141414, 0, 1.7, 0));
  } else if (role === "marine") {
    parts.push(part(new THREE.CylinderGeometry(0.12, 0.13, 0.16, 8), 0x141414, 0, 1.75, 0));
    // His musket, shouldered.
    const musket = new THREE.CylinderGeometry(0.02, 0.025, 1.5, 4);
    parts.push(part(musket, 0x3a2a1b, 0.05, 1.3, 0.29));
  } else if (country) {
    // A wide black hat.
    parts.push(part(new THREE.CylinderGeometry(0.105, 0.12, 0.1, 8), 0x1d1a17, 0, 1.7, 0)); parts.push(part(new THREE.CylinderGeometry(0.24, 0.24, 0.015, 12), 0x1d1a17, 0, 1.66, 0));
  } else if (h % 3 !== 0) {
    // A tarred round hat with its brim, or a kerchief.
    if (h % 2) { parts.push(part(new THREE.CylinderGeometry(0.115, 0.12, 0.1, 8), 0x1a1a1a, 0, 1.7, 0)); parts.push(part(new THREE.CylinderGeometry(0.17, 0.17, 0.015, 10), 0x1a1a1a, 0, 1.66, 0)); }
    else parts.push(part(new THREE.SphereGeometry(0.12, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), 0xa13028, 0, 1.63, 0));
  }
  const g = mergeGeometries(parts, false)!;
  for (const p of parts) p.dispose();
  g.scale(tall, tall, tall);
  g.computeVertexNormals();
  return g;
}

export interface CrewState {
  /** The weather side (+1 starboard), at quarters or not. */
  weather: 1 | -1;
  quarters: boolean;
  /** Wall seconds, and the seconds since the last picture. */
  time: number;
  dt: number;
  /** The captain's eye (body x, y) and where he looks (deg off the bow, + starboard), and whether he is on deck to look. */
  eye: { x: number; y: number };
  gaze: number;
  /** How long his gaze has rested there (s). */
  held: number;
  onDeck: boolean;
  /** A man whose place the captain has taken, and who is not drawn in front of his eye: the lookout at the main crosstrees (T312). */
  beside?: string;
  /** Men brought off a beach and aboard now (T252). Absent: none. */
  brought?: number;
  /** The guns whose crews are at work on them now, by id (T142): they stand to them. Absent: none. */
  working?: ReadonlySet<string>;
  /** There is a fight on deck (B9), and this is our ship in it or hers: the rest of her people are drawn by it. Absent: none. */
  fight?: "ours" | "hers";
}

export interface Crew {
  root: THREE.Group;
  update(s: CrewState): void;
  /** Where each man stands now (body x, y), by his post's id: for the browser test. */
  where(): Record<string, { x: number; y: number }>;
  /** Each man's post. */
  posts(): Post[];
  /** How far down each man is, by his post's id (0 standing, 1 crouched; T142): for the tests. */
  crouched(): Record<string, number>;
  fade(air: number, toward: THREE.Color): void;
  /** What an open boat's people are doing (the frame's `boat`), set before each update (T288). Absent or null: nobody is drawn in her. */
  boat?: InBoat | null;
  dispose(): void;
}

/** A seated man is drawn as a standing one let down so far (m), without his legs. */
const SITS = 0.54;

/** A man of hers: his post, where he stands now, whether out of his place, and how far down (0 standing, 1 crouched). */
export interface Man { post: Post; x: number; y: number; aside: boolean; fresh: boolean; low: number }

/** One man moved on by a picture's time: to his post, out of the captain's room and his gaze, and down by his gun or up to work it. Both views' people go by this. */
export function stepMan(shape: ShipShape, m: Man, s: CrewState): { z: number; turned: number; moving: boolean; working: boolean } {
  // His place: his post, out of the captain's room (T29); a man new to his post is there at once.
  const free = !m.post.fixed && s.onDeck;
  const p = free ? { ...m.post, ...clearOfCaptain(shape, m.post, s.eye.x, s.eye.y) } : m.post;
  if (m.fresh) { m.x = p.x; m.y = p.y; m.fresh = false; }
  let to: { x: number; y: number } = { x: p.x, y: p.y };
  const steps = free && stepsAside(m.post);
  if (steps && s.held >= DWELL) {
    const aside = asideOf(shape, p, s.eye.x, s.eye.y, s.gaze);
    if (aside) to = clearOfCaptain(shape, aside, s.eye.x, s.eye.y);
  } else if (steps && m.aside) {
    // Still in the way of a gaze that has not yet rested: he stays where he went until the captain looks elsewhere.
    const aside = asideOf(shape, p, s.eye.x, s.eye.y, s.gaze);
    if (aside) to = { x: m.x, y: m.y };
  }
  const w = walk({ x: m.x, y: m.y }, to, s.dt);
  m.aside = Math.hypot(w.x - p.x, w.y - p.y) > 0.05;
  const turned = w.moving ? Math.atan2(to.y - m.y, to.x - m.x) : (p.facing * Math.PI) / 180;
  m.x = w.x; m.y = w.y;
  // A gun's crew in his line of sight crouch by the gun while his eye rests there, and stand to work it (T142).
  const working = !!m.post.gun && !!s.working?.has(m.post.gun);
  m.low = crouchStep(m.low, !!m.post.sits || free && crouches(shape, p, s.eye.x, s.eye.y, s.gaze, s.held, working), s.dt);
  return { z: p.z, turned, moving: w.moving, working };
}

/**
 * The ship's people, for her shape: every man in one batched mesh (three's BatchedMesh), each his own
 * figure with his own place, drawn in one call, and one more for the shadows (T17, the page's speed:
 * a man a mesh was 111 draw calls at quarters in a frigate, and as many again in the shadow pass).
 */
export function buildCrew(shape: ShipShape, o: { shadows?: boolean } = {}): Crew {
  const root = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false });
  const base = mat.color.clone();
  const men = new Map<string, Man & { at: number }>();
  let batch: THREE.BatchedMesh | null = null;
  let key = "";
  let seated: Seated[] | null = null;
  const ensure = (weather: 1 | -1, quarters: boolean, brought = 0, fight?: "ours" | "hers") => {
    const k = seated ? `boat:${seated.map((p) => p.id + (p.stands ?? "")).join()}` : `${weather}:${quarters}:${brought}:${fight}`;
    if (k === key) return;
    key = k;
    const posts: Post[] = seated ? seated.map((p) => ({ id: p.id, role: p.role, x: p.x, y: p.y, z: p.z, facing: p.facing, fixed: true })) : crewPosts(shape, weather, quarters, brought, fight);
    // A new batch for the new posts; a man still at his post keeps where he stood.
    const was = new Map(men);
    men.clear();
    if (batch) { root.remove(batch); batch.dispose(); }
    const shapes = posts.map((p, i) => figure(p.role, p.id, !!seated && !seated[i]!.stands));
    const verts = shapes.reduce((n, g) => n + g.getAttribute("position").count, 0);
    batch = new THREE.BatchedMesh(Math.max(1, posts.length), Math.max(1, verts), 0, mat);
    batch.castShadow = !!o.shadows;
    batch.receiveShadow = false;
    posts.forEach((p, i) => {
      const at = batch!.addInstance(batch!.addGeometry(shapes[i]!));
      shapes[i]!.dispose();
      const m = was.get(p.id);
      men.set(p.id, { post: p, at, x: m?.x ?? p.x, y: m?.y ?? p.y, aside: m?.aside ?? false, fresh: !m, low: m?.low ?? 0 });
    });
    root.add(batch);
  };
  const place = new THREE.Matrix4(), turn = new THREE.Quaternion(), euler = new THREE.Euler(0, 0, 0, "YXZ"), where = new THREE.Vector3(), size = new THREE.Vector3(1, 1, 1);
  return {
    root,
    boat: null,
    update(s) {
      seated = shape.hull.open && this.boat ? boatmen(shape, this.boat.going, this.boat.oars, s.time, this.boat.sides, this.boat) : null;
      ensure(s.weather, s.quarters, s.brought, s.fight);
      let i = 0;
      for (const m of men.values()) {
        const seat = seated?.[i];
        if (seat) {
          m.x = seat.x; m.y = seat.y;
          euler.set(0, (-seat.facing * Math.PI) / 180, -seat.lean, "YXZ");
          batch!.setMatrixAt(m.at, place.compose(where.set(seat.x, seat.z - (seat.stands ? 0 : SITS), seat.y), turn.setFromEuler(euler), size.set(1, 1, 1)));
          i++;
          continue;
        }
        batch!.setVisibleAt(m.at, m.post.id !== s.beside);
        const { z, turned, moving } = stepMan(shape, m, s);
        const bob = moving ? 0.04 * Math.abs(Math.sin(s.time * 7 + i)) : 0;
        euler.set(0.025 * Math.sin(s.time * 0.6 + i * 1.7), -turned, 0.02 * Math.sin(s.time * 0.45 + i), "YXZ");
        size.set(1, 1 - (1 - CROUCH) * m.low, 1);
        batch!.setMatrixAt(m.at, place.compose(where.set(m.x, z + bob, m.y), turn.setFromEuler(euler), size));
        i++;
      }
    },
    posts() { return [...men.values()].map((m) => m.post); },
    crouched() { return Object.fromEntries([...men].map(([id, m]) => [id, m.low])); },
    where() {
      return Object.fromEntries([...men].map(([id, m]) => [id, { x: m.x, y: m.y }]));
    },
    fade(air, toward) { mat.color.copy(base).lerp(toward, 1 - Math.max(0, Math.min(1, air))); },
    dispose() { batch?.dispose(); mat.dispose(); },
  };
}
