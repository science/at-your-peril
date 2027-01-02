/**
 * The pilot's marks on the land (docs/design/the-pilots-channel.md, PC5) in plain shapes, each to be told from the others through
 * the glass at two miles: a ruined spire, a lone tree bent by the wind, a white rock, a windmill. Stood on the land by their feet
 * and as high as the game gives them.
 */
import * as THREE from "three";
import { CHANCE } from "./chance.ts";
import { curvatureDrop } from "../../../src/core/horizon.ts";
import type { LandPlace } from "../../../src/present/land.ts";
import type { LandmarkSeen } from "../../../src/present/landmarks.ts";
import { offsetToScene, yawOf } from "./geometry.ts";
import { ashoreParts } from "./ashore3d.ts";
import type { ShipModel } from "./ship3d.ts";

export interface LandmarkModel {
  root: THREE.Group;
  height: number;
  /** Thinned by the air toward its colour; and what shines of a white thing by day goes with the daylight (0 to 1). `glimpse`: how plainly the light on its top shows by night (0 to 1); `trace`: how pale all of it is then (linear). */
  fade(air: number, toward: THREE.Color, day?: number, glimpse?: number, trace?: number): void;
  dispose(): void;
}

const lambert = (color: number) => new THREE.MeshLambertMaterial({ color, fog: false });

/** A rough lump of leaf, `r` metres in half-breadth. */
function ragged(r: number, own: number): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, 2), p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = r * (0.92 + 0.16 * Math.sin(x * 5.3 + own) * Math.sin(y * 4.7 + own * 2) + 0.10 * Math.sin(z * 9.1 + x * 7.3 + own)); p.setXYZ(i, x * k, y * k, z * k); }
  g.computeVertexNormals();
  return g;
}

/** The top of the white rock by starlight at its plainest: a grey with next to no colour, as the eye sees none by it. Judged from the pictures of both views. */
const STARLIT = new THREE.Color(0.036, 0.039, 0.043);
/** All of it in the glass at all times of the night: next to nothing, and told from the shore about it by one who knows where to look. The older view's; the new view's light leaves as much. */
const TRACE = 0.0007;
/**
 * What the starlight shows of the rock (2026-12-29): the crown of it and no more, mottled, and no hard edge to it. Laid over the rock itself, in
 * its shape, and added to what is there. Of a plain colour, which the new view keeps to whatever its eye is opened to (`plain`, fine/view.ts).
 * The user has passed how faint it is. The mottling begins 32 squares along, where our chance leaves the crown as much light as it had then (from the first square it is an eighth brighter).
 */
function starlitTop(rock: THREE.Mesh, h: number): THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> {
  const m = new THREE.MeshBasicMaterial({ color: 0, fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vRock, vOut, vTo;")
      .replace("#include <project_vertex>", `#include <project_vertex>\n vRock = position; vOut = normalMatrix * normalize(vec3(position.x, (position.y - ${(h * 0.45).toFixed(2)}) * 1.6, position.z)); vTo = -mvPosition.xyz;`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vRock, vOut, vTo;
      ${CHANCE}
      float mott(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(chance_(i), chance_(i + vec2(1.0, 0.0)), f.x), mix(chance_(i + vec2(0.0, 1.0)), chance_(i + vec2(1.0, 1.0)), f.x), f.y); }`)
      .replace("#include <opaque_fragment>", `{ vec2 q = vec2(vRock.x + 0.4 * vRock.z, vRock.y - 0.6 * vRock.z); float worn = 0.6 * mott(q * 0.28 + vec2(32.0, 0.0)) + 0.4 * mott(q * 0.75 + vec2(39.0, 7.0)), up = vRock.y / ${h.toFixed(2)} + 0.20 * (worn - 0.5);
        outgoingLight *= smoothstep(0.62, 0.95, up) * (0.55 + 0.75 * worn) * smoothstep(-0.15, 0.40, dot(normalize(vOut), normalize(vTo))); }
      #include <opaque_fragment>`);
  };
  const o = new THREE.Mesh(rock.geometry.clone(), m);
  o.name = "starlit";
  return o;
}
/**
 * How plainly the light on a mark shows in the dark (0 to 1), as he looks at it now: only the white rock has any (src/orders/rock-glimpse.ts). Through the
 * glass the faint is drawn less faint than it is reckoned, or it could not be seen on the screen from the bar.
 */
export const glimpseShown = (m: Pick<LandmarkSeen, "glimpse">, glass: boolean): number => (m.glimpse ? (glass ? m.glimpse.glass ** 0.6 : m.glimpse.eye) : 0);

/** So far astern of one another lie the vessels of a row (m). */
const ROW = 45;
/** A vessel in a harbour looked into, or a row of them, from a model of her class: at rest, no sail set, and no people to be told at that distance. */
function buildVessels(make: (shape: string) => ShipModel | null, m: Pick<LandmarkSeen, "shape" | "many" | "heading">, h: number): LandmarkModel | null {
  const root = new THREE.Group(), ships: ShipModel[] = [];
  for (let i = 0; i < (m.many ?? 1); i++) {
    const s = make(m.shape ?? ""); if (!s) return null;
    s.update({ braces: {}, sails: Object.fromEntries(s.shape.sails.map((x) => [x.id, { shown: false, reef: 0, gear: false, flogging: false }])), lost: [], windFrom: 0, windSpeed: 4, time: 0 });
    s.detail(400); s.root.position.set(-ROW * i, 0, 0); root.add(s.root); ships.push(s);
  }
  root.rotation.y = yawOf(m.heading ?? 0);
  return { root, height: h, fade(air, toward) { for (const s of ships) s.fade(air, toward); }, dispose() { for (const s of ships) s.dispose(); } };
}

/** A mark by its kind, `h` metres from its foot to its top. */
export function buildLandmark(kind: LandmarkSeen["kind"], h: number, m: Pick<LandmarkSeen, "many" | "heading"> = {}): LandmarkModel {
  const root = new THREE.Group(), mats: { m: THREE.MeshLambertMaterial; base: THREE.Color; glow: THREE.Color }[] = [];
  const mesh = (g: THREE.BufferGeometry, m: THREE.MeshLambertMaterial, x = 0, y = 0, z = 0) => {
    if (!mats.some((e) => e.m === m)) mats.push({ m, base: m.color.clone(), glow: m.emissive.clone() });
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    root.add(o);
    return o;
  };
  switch (kind) {
    case "spire": {
      // The tower stands with its spire; of the nave there are two broken walls.
      const stone = lambert(0x5d5852), w = h * 0.16;
      mesh(new THREE.BoxGeometry(w, h * 0.55, w), stone, 0, h * 0.275);
      mesh(new THREE.ConeGeometry(w * 0.62, h * 0.45, 4).rotateY(Math.PI / 4), stone, 0, h * 0.775);
      mesh(new THREE.BoxGeometry(w * 2.4, h * 0.22, w * 0.2), stone, w * 1.6, h * 0.11, w * 0.4);
      mesh(new THREE.BoxGeometry(w * 1.1, h * 0.3, w * 0.2), stone, w * 2.4, h * 0.15, -w * 0.4);
      break;
    }
    case "tree": {
      // Bent to the eastward by the wind that blows there.
      const bark = lambert(0x2e261d), leaf = lambert(0x28311f);
      // A long bare trunk laid over, and the crown all on its lee side: no tree of the woods has that shape.
      mesh(new THREE.CylinderGeometry(h * 0.022, h * 0.045, h * 0.66, 7).translate(0, h * 0.33, 0).rotateZ(-0.16), bark, 0, 0);
      for (const [x, y, z, r, wide] of [[0.10, 0.83, 0, 0.19, 1.25], [0.30, 0.72, 0.06, 0.17, 1.4], [0.20, 0.66, -0.10, 0.15, 1.3], [0.48, 0.64, -0.02, 0.12, 1.5], [0.02, 0.70, 0.08, 0.13, 1.1]] as const) mesh(ragged(r * h, x * 31 + y * 17).scale(wide, 0.92, 1.1), leaf, x * h, y * h, z * h);
      break;
    }
    case "rock": {
      // Whitened by the birds.
      const white = new THREE.MeshLambertMaterial({ color: 0xf4f1e6, emissive: 0x6a6860, fog: false }), g = new THREE.DodecahedronGeometry(1, 0);
      g.computeBoundingBox();
      const b = g.boundingBox!;
      g.translate(0, -b.min.y, 0).scale(h * 0.8, h / (b.max.y - b.min.y), h * 0.6);
      mesh(g, white);
      break;
    }
    case "mill": {
      const wall = lambert(0x6e675c), cap = lambert(0x2f2a24), sail = lambert(0x3a332a), tower = h * 0.62, arm = h * 0.4;
      mesh(new THREE.CylinderGeometry(h * 0.13, h * 0.17, tower, 12), wall, 0, tower / 2);
      mesh(new THREE.ConeGeometry(h * 0.15, h * 0.13, 12), cap, 0, tower + h * 0.065);
      // Left to the weather these ten years: two of the four arms are broken off short, and their faces are to the sea.
      for (const [i, whole] of [1, 0.45, 0.9, 0.28].entries()) {
        const long = arm * whole, g = new THREE.BoxGeometry(h * 0.055, long, h * 0.012).translate(0, long / 2, 0).rotateZ((i * Math.PI) / 2);
        mesh(g, sail, 0, h - arm, -h * 0.18);
      }
    }
  }
  // What is ashore in a harbour looked into, turned the way it looks.
  for (const p of ashoreParts({ kind, many: m.many })) mesh(p.g, lambert(p.color));
  if (m.heading !== undefined) root.rotation.y = yawOf(m.heading);
  let shine: ReturnType<typeof starlitTop> | null = null;
  return {
    root, height: h,
    fade(air, toward, day = 1, glimpse = 0, trace = 0) {
      for (const { m, base, glow } of mats) { m.color.copy(base).lerp(toward, 1 - Math.max(0, Math.min(1, air))); m.emissive.copy(glow).multiplyScalar(day); if (trace > 0) m.emissive.addScalar(trace * (1 - day)); }
      if (glimpse > 0 && !shine && kind === "rock") root.add(shine = starlitTop(root.children[0] as THREE.Mesh, h));
      if (shine) { shine.visible = glimpse > 0; shine.material.color.copy(STARLIT).multiplyScalar(glimpse); }
    },
    dispose() { root.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); for (const { m } of mats) m.dispose(); shine?.material.dispose(); },
  };
}

/**
 * The marks whose names are written over them, and shown at the edge of the picture: those the captain has found, by the glass held on them or a
 * bearing asked for (T255). Till then he looks for them on the shore himself, by what the pilot has said of them.
 */
export const foundMarks = (list: readonly LandmarkSeen[] | undefined): LandmarkSeen[] => (list ?? []).filter((m) => m.found);

/** Points up a mark, from its foot to its top, for the glass to find: offsets from her and heights above the water (m). */
export const landmarkGrid = (m: Pick<LandmarkSeen, "dx" | "dy" | "foot" | "top">): { dx: number; dy: number; up: number }[] =>
  [0, 0.25, 0.5, 0.75, 1].map((k) => ({ dx: m.dx, dy: m.dy, up: m.foot + k * (m.top - m.foot) }));

/** The height of the ground as the page draws it, at a place from her (m east, m north), above the water and with the curve of the sea taken off. */
export type DrawnGround = (dx: number, dy: number) => number;
export const drawnGround = (height: (x: number, y: number) => number, at: LandPlace): DrawnGround =>
  (dx, dy) => height(dx - at.dx, dy - at.dy) - at.tide - curvatureDrop(Math.hypot(dx, dy));

/** So far out from its middle it stands on the ground (m), and so far into it. */
const FOOTING = 8, SUNK = 0.4;
/**
 * Where a mark's foot and top are in the picture (m): its foot in the ground as it is drawn, which the new view smooths and roughens by three metres, and not at the hill's true height, or
 * the spire hung over the land with the sky under it (the user, 2026-12-29). Its top stays where the game has it, for angles are read by it.
 */
export function stoodOn(m: Pick<LandmarkSeen, "dx" | "dy" | "foot" | "top">, ground: DrawnGround | null): { foot: number; top: number } {
  if (!ground) return { foot: m.foot, top: m.top };
  const round = [[0, 0], [FOOTING, 0], [-FOOTING, 0], [0, FOOTING], [0, -FOOTING]] as const;
  return { foot: Math.min(m.foot, ...round.map(([e, n]) => ground(m.dx + e, m.dy + n))) - SUNK, top: m.top - curvatureDrop(Math.hypot(m.dx, m.dy)) };
}

/** How long ago a bearing was taken (s): the picture may be a moment behind the word of it. */
export const takenAgo = (s: number): string => s < 1.5 ? "just now" : `${s < 90 ? `${Math.round(s)} s` : `${Math.round(s / 60)} min`} ago`;

/** The marks in the scene, one model each, built when first seen. */
export class LandmarksView {
  private models = new Map<string, LandmarkModel>();
  private readonly scene: THREE.Scene;
  private readonly make: (shape: string) => ShipModel | null;
  /** `make`: a ship's model by her class, for a vessel in a harbour looked into. */
  constructor(scene: THREE.Scene, make: (shape: string) => ShipModel | null = () => null) { this.scene = scene; this.make = make; }
  /** How strongly the rock's starlight is to be drawn, for it to come to the same on the screen: the new view holds a plain colour down by night. */
  starlight = 1;
  /** The rock is to be given its trace by night (the older view), or has it of the light already. */
  traced = true;

  /** The vessels in a harbour are given their haze by the new view's own light, as other ships are, and not here besides: twice over, she was lost against the land (2027-01-01). */
  lit = false;

  /** Each stood where this frame says, faded by the air; those not seen now taken away. */
  place(list: readonly LandmarkSeen[] | undefined, toward: THREE.Color, day = 1, ground: DrawnGround | null = null, glass = false): void {
    const seen = new Set<string>();
    for (const m of list ?? []) {
      seen.add(m.id);
      const afloat = m.kind === "vessel", { foot, top } = stoodOn(m, afloat ? null : ground), h = afloat ? m.top - m.foot : top - foot;
      let v = this.models.get(m.id);
      if (!v || Math.abs(v.height - h) > 1) {
        if (v) { this.scene.remove(v.root); v.dispose(); }
        v = (afloat ? buildVessels(this.make, m, h) : null) ?? buildLandmark(m.kind, h, m);
        this.models.set(m.id, v);
        this.scene.add(v.root);
      }
      const [x, y, z] = offsetToScene(m.dx, m.dy);
      v.root.position.set(x, y + foot, z);
      v.fade(afloat && this.lit ? 1 : Math.sqrt(m.air), toward, day, this.starlight * glimpseShown(m, glass), this.traced && glass && m.kind === "rock" ? TRACE : 0);
    }
    for (const [id, v] of this.models) if (!seen.has(id)) { this.scene.remove(v.root); v.dispose(); this.models.delete(id); }
  }

  get roots(): [string, THREE.Group][] { return [...this.models].map(([id, v]) => [id, v.root]); }
}
