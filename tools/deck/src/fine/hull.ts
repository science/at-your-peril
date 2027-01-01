/**
 * The ship's own work, finer (docs/design/the-naval-view.md): used by the ship builder in place of its plain parts when the new view asks.
 * Everything stands where the builder had it, and by the game's own shape: the rail no higher, the ports where the guns are. It adds
 * what a ship has at those places: ports cut through her side, wales, a flat rail, hammocks in their nettings, channels and deadeyes,
 * sails stowed with their gaskets, anchors at the bows, and guns with their breechings.
 */
import * as THREE from "three";
import type { GunShape, ShipShape } from "../../../../src/ship/shape.ts";
import { halfBreadthAt } from "../../../../src/core/shapes.ts";
import type { P3 } from "../geometry.ts";
import { boatSize, box, rod, type Kit, type Stuff } from "../fittings.ts";
import { HAMMOCKS, nettingAt } from "../rail.ts";
import { mastAt, levelsOf, shroudsOf, sideAt } from "../rigging.ts";

/** A deadeye: a block of elm turned with a round face and a score about its edge, three holes in it, and its strop of rope or iron. */
function deadeye(kit: Kit, at: P3, upper: boolean): void {
  const face = [[0, 0.052], [0.045, 0.051], [0.078, 0.042], [0.097, 0.026], [0.092, 0.012], [0.090, 0]] as const, half = [...face, ...face.slice(0, -1).reverse().map(([r, y]) => [r, -y] as const)];
  const g = new THREE.LatheGeometry(half.map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 28); g.rotateX(Math.PI / 2); kit.add("darkWood", g, at[0], at[1], at[2]);
  const strop = new THREE.TorusGeometry(0.099, upper ? 0.019 : 0.012, 8, 28); kit.add(upper ? "tar" : "iron", strop, at[0], at[1], at[2]);
  for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + (upper ? Math.PI : 0) + (i * 2 * Math.PI) / 3, h = new THREE.CylinderGeometry(0.0155, 0.0155, 0.1025, 12); h.rotateX(Math.PI / 2); kit.add("tar", h, at[0] + 0.045 * Math.cos(a), at[1], at[2] + 0.040 * Math.sin(a)); }
}

export interface Form { sheer(x: number): number; top: number; tumble(z: number): number; rake(x: number, z: number): number; bandLo: number; bandHi: number; /** The middle of the main wale. */ wale: number }
export interface HullMaker {
  side(shape: ShipShape, outline: readonly (readonly [number, number])[], f: Form): THREE.BufferGeometry;
  /** What the side's materials need to know: its band and its ports. */
  tell(m: THREE.Material, shape: ShipShape, f: Form, inside: boolean): void;
  fit(kit: Kit, shape: ShipShape, outline: readonly (readonly [number, number])[], f: Form, own: boolean): void;
  gun(kit: Kit, g: GunShape, out: boolean): void;
  furl(length: number, r: number): THREE.BufferGeometry;
  woolding(r0: number, r1: number, len: number): THREE.BufferGeometry | null;
  /** A boat, her keel's lowest at `bz`; on chocks from `on` up to her if she is stowed on the booms. */
  boat(kit: Kit, length: number, bx: number, by: number, bz: number, on: number | null): void;
  binnacle(kit: Kit, bx: number, by: number, bz: number): void;
  lantern(kit: Kit, bx: number, by: number, bz: number, size?: number): void;
}

export const PORT = { half: 0.39, low: 0.40, high: 0.42 } as const;
// The sine hash: its author is not known (smoke.ts).
const chance = (i: number) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };

/** A squared timber from one body point to another, `w` thick across and `h` up and down. */
function beam(kit: Kit, stuff: Parameters<Kit["add"]>[0], w: number, h: number, a: P3, b: P3): void {
  const x = new THREE.Vector3(b[0] - a[0], b[2] - a[2], b[1] - a[1]), l = x.length(); if (l < 1e-6) return;
  x.divideScalar(l); const z = new THREE.Vector3().crossVectors(x, new THREE.Vector3(0, 1, 0)).normalize(), y = new THREE.Vector3().crossVectors(z, x);
  const g = new THREE.BoxGeometry(l, h, w); g.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, z).setPosition((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, (a[1] + b[1]) / 2)); kit.add(stuff, g);
}

/** Her half breadth where, raked, she stands at `x` along her and `z` up (0 before her stem). */
export function sideRaked(outline: readonly (readonly [number, number])[], f: Pick<Form, "tumble" | "rake">, x: number, z: number): number {
  let q = x; for (let i = 0; i < 12; i++) q = x - f.rake(q, z);
  return halfBreadthAt(outline, q) * f.tumble(z);
}

/** The two rails of her head on one side, from the bow to under the figure: each a line of body points, and half its thickness. */
export function headRails(shape: ShipShape, outline: readonly (readonly [number, number])[], f: Pick<Form, "top" | "tumble" | "rake">, s: 1 | -1): { path: P3[]; half: number }[] {
  const L = shape.hull.lwl, z = f.top - 0.35, from = 0.425 * L + 1.2, to = L / 2 + 0.075 * L * 0.9;
  return ([[0.95, 1.03, 0.06], [0.70, 0.86, 0.05]] as const).map(([a, b, half]) => {
    const start = sideRaked(outline, f, from, z * a) + half * 0.8;
    return { half, path: Array.from({ length: 9 }, (_, i): P3 => {
      const t = i / 8, x = from + (to - from) * t, up = z * (a + (b - a) * t) - Math.sin(t * Math.PI) * 0.22;
      // It sweeps in toward the figure, but follows her bow where that is fuller: a rail inside her planking is seen on deck.
      return [x, s * Math.max((start - 0.1) * (1 - t) ** 1.3 + 0.1, sideRaked(outline, f, x, up) + half * 1.3), up];
    }) };
  });
}

export interface Cathead { /** The rail's place along her that it crosses, before the stem's rake (m). */ plan: number; size: number; thick: number; /** From the rail to its head (m). */ reach: number; tail: P3; onRail: P3; head: P3; post: { foot: number; head: number }; /** Up from her side to its underside. */ knee: P3[]; /** Where the anchor's ring hangs. */ ring: P3 }
/**
 * The cathead (docs/references/anchors.md: "the beam at the bow", at which the bower hangs by its stopper): a squared timber lying on
 * the rail at the bow (`outline` as she is drawn, which is fuller than the shape's own) and looking forward and out, its tail carried inboard to a post on the deck, a knee under it from her side.
 * It had been a tarred bar with its end in the air (T221, the user's UAT, 2026-12-25).
 */
export function cathead(shape: ShipShape, outline: readonly (readonly [number, number])[], f: Pick<Form, "sheer" | "top" | "tumble" | "rake">, s: 1 | -1): Cathead {
  // Where the bow begins to turn in, or as little forward of that as puts the post clear of the guns there.
  const at = [0, 0.3, 0.6, 0.9, 1.2].map((on) => catheadAt(shape, outline, f, s, 0.425 * shape.hull.lwl - 0.3 + on));
  return at.find((c) => shape.guns.every((g) => Math.abs(g.deck - c.post.foot) > 0.3 || Math.abs(g.x - c.tail[0]) > 0.55 || Math.abs(g.y - c.tail[1]) > g.length / 2 + 0.25)) ?? at[0]!;
}
function catheadAt(shape: ShipShape, outline: readonly (readonly [number, number])[], f: Pick<Form, "sheer" | "top" | "tumble" | "rake">, s: 1 | -1, plan: number): Cathead {
  const h = shape.hull, size = Math.max(0.55, Math.min(1.2, h.lwl / 30)), thick = 0.24 * size, reach = 1.2 * size, inboard = 0.75 * size;
  const half = (x: number) => halfBreadthAt(outline, x), z = f.top + f.sheer(plan) + 0.10, on: P3 = [plan + f.rake(plan, z), s * (half(plan) * f.tumble(z) - 0.05), z + thick / 2];
  // Forward and out, and rising a little to its head.
  const way = [0.52, s * 0.854, 0.17] as const, go = (t: number): P3 => [on[0] + way[0] * t, on[1] + way[1] * t, on[2] + way[2] * t];
  const tail = go(-inboard), head = go(reach), deck = h.raised && tail[0] > h.raised.foreOf ? h.raised.deck : h.deck;
  // The knee: from her side under the rail, curving out to the underside of the beam.
  const kx = plan + 0.1 * size, kz = z - 0.75 * size, foot: P3 = [kx + f.rake(kx, kz), s * (half(kx) * f.tumble(kz) + thick * 0.45), kz], to = go(0.72 * reach), end: P3 = [to[0], to[1], to[2] - thick * 0.6], turn: P3 = [foot[0] + (end[0] - foot[0]) * 0.1, foot[1] + (end[1] - foot[1]) * 0.1, foot[2] + (end[2] - foot[2]) * 0.75];
  const knee = Array.from({ length: 7 }, (_, i) => { const t = i / 6; return [0, 1, 2].map((q) => (1 - t) ** 2 * foot[q]! + 2 * t * (1 - t) * turn[q]! + t * t * end[q]!) as P3; });
  return { plan, size, thick, reach, tail, onRail: on, head, post: { foot: deck, head: tail[2] - thick * 0.4 }, knee, ring: [head[0] - 0.10, head[1] - s * 0.10, head[2] - 0.85 * size] };
}

/** A section (out, up) carried along a path of body points; `up` and `out` may swell with the distance run. */
export function sweep(path: readonly P3[], section: readonly (readonly [number, number])[], swell: (run: number, k: number) => [number, number] = () => [1, 1], closed = true): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], m = section.length;
  let run = 0;
  path.forEach((p, i) => {
    const a = path[Math.max(0, i - 1)]!, b = path[Math.min(path.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    if (i) run += Math.hypot(p[0] - path[i - 1]![0], p[1] - path[i - 1]![1]);
    const ox = -(b[1] - a[1]) / l, oy = (b[0] - a[0]) / l;
    section.forEach(([o, u], k) => { const [so, su] = swell(run, k); pos.push(p[0] + ox * o * so, p[2] + u * su, p[1] + oy * o * so); uv.push(run, k / m); });
  });
  for (let i = 0; i + 1 < path.length; i++) for (let k = 0; k < (closed ? m : m - 1); k++) { const a = i * m + k, b = i * m + ((k + 1) % m), c = a + m, d = b + m; idx.push(a, b, c, b, d, c); }
  // Its two ends closed, with corners of their own so that they stay flat.
  if (closed) for (const e of [0, path.length - 1]) { const o = pos.length / 3; for (let k = 0; k < m; k++) { const a = (e * m + k) * 3; pos.push(pos[a]!, pos[a + 1]!, pos[a + 2]!); uv.push(0, 0); } for (let k = 1; k + 1 < m; k++) e ? idx.push(o, o + k, o + k + 1) : idx.push(o, o + k + 1, o + k); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
/** A flat board's section, its edges eased. */
const board = (half: number, low: number, high: number, e = 0.025): [number, number][] => [[-half, low + e], [-half, high - e], [-half + e, high], [half - e, high], [half, high - e], [half, low + e], [half - e, low], [-half + e, low]];

/** The outline as one line down each side from the stern to the stem, evenly stepped: [starboard, larboard]. */
function sides(outline: readonly (readonly [number, number])[], step: number, from: number, to: number): P3[][] {
  const pts = outline.map((p) => [p[0], p[1]] as [number, number]);
  return [1, -1].map((s) => { const n = Math.max(2, Math.round((to - from) / step)); return Array.from({ length: n + 1 }, (_, i) => { const x = from + ((to - from) * i) / n; return [x, s * halfBreadthAt(pts, x), 0] as P3; }); });
}

export const hullMaker: HullMaker = {
  side(shape, outline, f) {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [], bottom = -1.15 * shape.hull.draught, rows = 26, n = outline.length;
    let run = 0;
    // The two corners of the stern are sharp: the side is laid in runs between them.
    const L = shape.hull.lwl, corner = (p: readonly [number, number]) => p[0] < -L / 2 + 0.05 && Math.abs(p[1]) > 0.3;
    let start = 0;
    for (let i = 0; i <= n; i++) {
      const p = outline[i % n]!, q = outline[(i + n - 1) % n]!;
      if (i) run += Math.hypot(p[0] - q[0], p[1] - q[1]);
      const put = () => { const t = f.top + f.sheer(p[0]); for (let j = 0; j <= rows; j++) { const z = bottom + ((t - bottom) * j) / rows; pos.push(p[0] + f.rake(p[0], z), z, p[1] * f.tumble(z)); uv.push(run, z - f.sheer(p[0])); } };
      put();
      if (i) { const w = rows + 1, b = pos.length / 3 - w, a = b - w; for (let j = 0; j < rows; j++) idx.push(a + j, b + j, b + j + 1, a + j, b + j + 1, a + j + 1); }
      if (corner(p) && i > 0 && i < n) { put(); start = i; }
    }
    void start;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  },

  tell(m, shape, f, inside) {
    const xs = [...new Set(shape.guns.filter((g) => g.deckId === "upper").map((g) => g.x))].slice(0, 19), z = shape.guns.find((g) => g.deckId === "upper")?.z ?? 0;
    m.userData.hull = { inside, band: new THREE.Vector4(f.bandLo, f.bandHi, z, xs.length), ports: Array.from({ length: 20 }, (_, i) => (i === 19 ? 0.12 - shape.hull.lwl / 2 : xs[i] === undefined ? 0 : xs[i]! + f.rake(xs[i]!, z))) };
  },

  fit(kit, shape, outline, f, own) {
    const h = shape.hull, L = h.lwl, at = (p: P3, z: number, out = 0): P3 => [p[0] + f.rake(p[0], z), p[1] * f.tumble(z) + Math.sign(p[1]) * out, z];
    const both = (step: number, from: number, to: number, z: (x: number) => number, section: [number, number][], stuff: Stuff, out = 0, swell?: (run: number, k: number) => [number, number]) => {
      for (const line of sides(outline, step, from, to)) { const g = sweep(line.map((p) => at(p, z(p[0]), out)), section, swell); kit.add(stuff, g); }
    };
    const aft = -0.497 * L, fore = 0.497 * L, rail = (x: number) => f.top + f.sheer(x);
    // The main wale, and the mouldings above and below the band and under the rail.
    both(0.5, aft, fore, (x) => f.wale + f.sheer(x) * 0.3, board(0.07, -0.24, 0.24, 0.03), "tar", 0.09);
    both(0.5, aft, fore, () => f.bandLo, board(0.05, -0.05, 0.05), "tar", 0.06);
    both(0.5, aft, fore, () => f.bandHi, board(0.05, -0.05, 0.05), "tar", 0.06);
    // The rail: a flat plank with eased edges on the heads of the timbers, and one across the stern.
    both(0.35, aft, fore, rail, board(0.17, -0.05, 0.10, 0.03), "darkWood", -0.05);
    { const y = halfBreadthAt(outline.map((p) => [p[0], p[1]] as [number, number]), aft) * f.tumble(rail(aft)), x = aft + f.rake(aft, rail(aft)); kit.add("darkWood", sweep([[x, -y - 0.1, rail(aft)], [x, 0, rail(aft)], [x, y + 0.1, rail(aft)]], board(0.17, 0.0, 0.10, 0.03))); }
    // Hammocks, each rolled and lashed and set on end, side by side in the nettings.
    const n0 = -0.3 * L + 0.05, n1 = 0.28 * L - 0.05, top = HAMMOCKS.rise + HAMMOCKS.radius;
    if (nettingAt(L, n0 + 0.1)) {
      const w = 0.29, sec: [number, number][] = [[-0.15, 0.10], [-0.165, 0.24], [-0.14, 0.34], [-0.07, 0.405], [0, 1.0 * top], [0.07, 0.405], [0.14, 0.34], [0.165, 0.24], [0.15, 0.10]];
      both(own ? 0.045 : 0.15, n0, n1, rail, sec, "canvas", -0.05, (run, k) => { const i = Math.floor(run / w), t = run / w - i, bump = Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)); const hi = k > 0 && k < 8 ? 0.80 + 0.20 * bump - 0.10 * chance(i) * (k > 1 && k < 7 ? 1 : 0) : 1; return [0.90 + 0.10 * bump, 0.5 + 0.5 * hi]; });
      // The iron cranes that hold them, and the lines through their heads.
      for (const line of sides(outline, 1.45, n0, n1)) line.forEach((p) => { const q = at(p, rail(p[0]), -0.05); for (const o of [-0.19, 0.19]) rod(kit, "iron", 0.012, [q[0], q[1] + o, q[2] + 0.08], [q[0], q[1] + o, q[2] + 0.40], 5); });
      for (const line of sides(outline, 0.7, n0, n1)) for (const o of [-0.19, 0.19]) for (const up of [0.22, 0.39]) kit.add("rope", sweep(line.map((p) => { const q = at(p, rail(p[0]), -0.05); return [q[0], q[1] + o, q[2] + up] as P3; }), [[-0.008, -0.008], [-0.008, 0.008], [0.008, 0.008], [0.008, -0.008]]));
    }
    // The ports: lined with timber within, a sill and a lintel.
    for (const g of shape.guns.filter((x) => x.deckId === "upper")) {
      const s = Math.sign(g.y), y = halfBreadthAt(outline.map((p) => [p[0], p[1]] as [number, number]), g.x) * f.tumble(g.z), x = g.x + f.rake(g.x, g.z), mid = y - 0.07;
      // Another ship's are closed round the gun by their half-ports, as they were at sea: one does not look in at one side of her and out at the other.
      if (!own) box(kit, "tar", 2 * PORT.half, 0.03, PORT.low + PORT.high, x, s * (mid - 0.02), g.z - PORT.low);
      for (const k of [-1, 1]) box(kit, "ochre", 0.10, 0.20, PORT.low + PORT.high + 0.16, x + k * (PORT.half + 0.03), s * mid, g.z - PORT.low - 0.08);
      box(kit, "ochre", 2 * PORT.half + 0.16, 0.22, 0.10, x, s * mid, g.z - PORT.low - 0.08); box(kit, "ochre", 2 * PORT.half + 0.16, 0.22, 0.10, x, s * mid, g.z + PORT.high - 0.02);
    }
    // The waterway along the deck's edge, and the timbers of the bulwark between the ports.
    if (!h.raised) {
      both(0.6, aft + 0.1, fore - 0.6, () => h.deck, board(0.11, 0, 0.16, 0.05), "ochre", -0.20);
      if (own) for (const line of sides(outline, 1.0, aft + 0.6, fore - 2)) line.forEach((p) => { if (shape.guns.some((g) => Math.abs(g.x - p[0]) < 0.65)) return; const q = at(p, rail(p[0]) - 0.1), b = at(p, h.deck); kit.add("ochre", sweep([[b[0] - 0.055, (b[1] + q[1]) / 2, b[2]], [b[0] + 0.055, (b[1] + q[1]) / 2, b[2]]].map((e) => e as P3), [[-0.05, 0], [-0.05, q[2] - b[2]], [0.05, q[2] - b[2]], [0.05, 0]].map(([o, u]) => [o! - Math.sign(b[1]) * 0.05, u!] as [number, number]))); });
    }
    // The channels, their chains, and the deadeyes that set up the shrouds.
    const channel = f.top - 0.5;
    for (const m of shape.masts) {
      const lv = levelsOf(shape, m), n = lv.top === null ? 2 : shroudsOf(m);
      if (lv.top === null) continue;
      const x0 = m.x + 0.4, x1 = x0 - (n - 1) * 0.75 - 2.4, head: P3 = [mastAt(shape, m, lv.top - 0.4), 0.35, lv.top - 0.4];
      both(0.4, x1 - 0.3, x0 + 0.3, () => channel, board(0.27, -0.05, 0.04, 0.02), "tar", 0.36);
      for (const s of [1, -1]) {
        for (let k = 0; k < n; k++) {
          const x = x0 - k * 0.75, y = s * sideAt(shape, x), to: P3 = [head[0] - x, s * head[1] - y, head[2] - channel], l = Math.hypot(...to), on = (d: number): P3 => [x + (to[0] / l) * d, y + (to[1] / l) * d, channel + (to[2] / l) * d];
          for (const d of [0.17, 0.82]) deadeye(kit, on(d), d > 0.5);
          // The shroud comes round the upper one and up beside itself, seized in three places.
          for (const o of [0.045]) { const a = on(0.90), b = on(1.75); rod(kit, "tar", 0.019, [a[0] + o, a[1], a[2]], [b[0] + o, b[1], b[2]], 7); for (const d of [1.02, 1.34, 1.66]) { const p = on(d), q = on(d + 0.075); rod(kit, "rope", 0.043, [p[0] + o / 2, p[1], p[2]], [q[0] + o / 2, q[1], q[2]], 10); } }
          for (const side of [-0.048, 0.048]) for (const o of [-0.039, 0, 0.039]) { const a = on(0.17), b = on(0.82); rod(kit, "rope", 0.011, [a[0] + o, a[1] + side, a[2] + (o ? -0.020 : 0.040)], [b[0] + o, b[1] + side, b[2] + (o ? 0.020 : -0.040)], 6); }
          const b = at([x, s * halfBreadthAt(outline.map((p) => [p[0], p[1]] as [number, number]), x), 0], f.wale + 0.12, 0.08); rod(kit, "iron", 0.022, [x, y, channel], b, 4);
        }
      }
    }
    // The stem's knee and the rails of the head, the catheads and the anchors.
    if (shape.bowsprit) {
      const x = L / 2, z = f.top - 0.35, len = 0.075 * L, knee = new THREE.Shape([[x - 0.4, -0.3], [x + 0.15, -0.3], [x + 0.45, z * 0.45], [x + len * 0.75, z * 0.80], [x + len, z * 0.98], [x + len * 0.92, z * 1.06], [x + 0.2, z * 0.92]].map(([a, b]) => new THREE.Vector2(a, b)));
      // A lugger, a chasse-marée or a hoy has a plain stem, and no figure or rails before it.
      const plain = L < 20;
      if (plain) rod(kit, "tar", 0.13, [x + 0.02, 0, -0.4], [x + 0.16, 0, f.top + 0.16], 6);
      else { const g = new THREE.ExtrudeGeometry(knee, { depth: 0.22, bevelEnabled: false }); g.translate(0, 0, -0.11); kit.add("tar", g); }
      const carve = new THREE.SphereGeometry(0.2, 10, 8); carve.scale(0.8, 1.5, 0.75); if (!plain) kit.add("ochreYellow", carve, x + len * 0.98, 0, z * 1.1);
      const bx = 0.425 * L, by = halfBreadthAt(outline.map((p) => [p[0], p[1]] as [number, number]), bx) * f.tumble(z);
      for (const s of [1, -1] as const) {
        if (!plain) for (const r of headRails(shape, outline, f, s)) kit.add("ochreYellow", sweep(r.path, board(r.half, -r.half, r.half, 0.02)));
        const c = cathead(shape, outline, f, s), w = c.thick;
        // The cathead lies across the rail, strapped down to it, its tail bolted on the head of a post that stands on the deck.
        const along = (t: number): P3 => [0, 1, 2].map((i) => c.onRail[i]! + ((c.head[i]! - c.tail[i]!) / Math.hypot(...c.head.map((v, k) => v - c.tail[k]!))) * t) as P3;
        beam(kit, "wood", w, w, along(-0.75 * c.size - w * 0.55), c.head);
        for (const t of [-0.10, 0.10]) beam(kit, "iron", w + 0.025, w + 0.025, along(t - 0.03), along(t + 0.03));
        box(kit, "wood", w * 0.95, w * 0.95, c.post.head - c.post.foot, c.tail[0], c.tail[1], c.post.foot, Math.atan2(-(c.head[1] - c.tail[1]), c.head[0] - c.tail[0]));
        // Its head: the sheaves' slots, and a painted cap on the end.
        beam(kit, "ochreYellow", w * 0.8, w * 0.8, along(c.reach - 0.01), along(c.reach + 0.025));
        // The knee that holds it up from her side.
        for (let i = 1; i < c.knee.length; i++) beam(kit, "wood", w * 0.55, w * 0.6, c.knee[i - 1]!, c.knee[i]!);
        // The anchor hung from its head by the stopper, through its ring, and its shank held up to her side by the painter.
        const k = c.size, [ax, ay, az] = c.ring, ex = ax - 3.1 * k, side = (q: number) => s * (halfBreadthAt(outline.map((p) => [p[0], p[1]] as [number, number]), q) + 0.32), ez = f.bandLo + 0.20;
        for (const o of [-0.045, 0.045]) rod(kit, "rope", 0.02, [c.head[0] - 0.08 + o, c.head[1] - s * 0.06, c.head[2] - w * 0.4], [ax + o * 0.6, ay, az + 0.02], 6);
        { const ring = new THREE.TorusGeometry(0.12 * k, 0.022 * k, 8, 20); kit.add("iron", ring, ax, ay, az - 0.10 * k); }
        const crown: P3 = [ex, side(ex), ez], top: P3 = [ax, ay, az - 0.20 * k];
        rod(kit, "iron", 0.075 * k, top, crown, 8);
        rod(kit, "darkWood", 0.11 * k, [ax - 0.12, ay + s * 0.10, az + 0.55 * k], [ax - 0.17, ay - s * 0.10, az - 1.35 * k], 6);
        for (const e of [1, -1]) { const tip: P3 = [ex + 0.75 * k, side(ex) + s * 0.05, ez + e * 0.95 * k]; rod(kit, "iron", 0.07 * k, crown, tip, 6); box(kit, "iron", 0.42 * k, 0.05, 0.36 * k, tip[0] - 0.1, tip[1], tip[2] - 0.18 * k, 0); }
        const px = ex + 0.5 * k, u = (px - ex) / (ax - ex), hook = at([px, s * halfBreadthAt(outline, px), 0], rail(px) + 0.02, 0.02);
        for (const o of [-0.03, 0.03]) rod(kit, "rope", 0.018, [hook[0] + o, hook[1], hook[2]], [px + o, side(ex) + (ay - side(ex)) * u + s * 0.08, ez + (top[2] - ez) * u], 6);
      }
    }
    // Her stern lights, where there is height for a cabin above the water (a gun-brig's is lit from the deck), and the rudder.
    if (!h.raised) {
      const x = -L / 2, z = h.deck - 0.95, w = halfBreadthAt(outline.map((p) => [p[0], p[1]] as [number, number]), aft) * f.tumble(z) * 0.86, n = z < 0.95 ? 0 : Math.max(3, Math.round((2 * w) / 0.75));
      for (let i = 0; i < n; i++) { const y = -w + ((i + 0.5) * 2 * w) / n, a = x + f.rake(x, z) - 0.03; box(kit, "glass", 0.05, 0.50, 0.68, a, y, z - 0.1); for (const k of [-0.29, 0, 0.29]) box(kit, "paint", 0.07, 0.05, 0.76, a - 0.02, y + k, z - 0.14); for (const u of [-0.14, 0.2, 0.56]) box(kit, "paint", 0.07, 0.6, 0.05, a - 0.02, y, z + u); }
      box(kit, "tar", 0.75, 0.2, 0.85 * h.draught + 1.1, x - 0.45, 0, -0.85 * h.draught);
    }
  },

  gun(kit, g, out) {
    const s = g.y >= 0 ? 1 : -1, y = g.y + (out ? s * Math.min(0.55, 0.3 * g.length) : 0), b = g.bore, l = g.length, height = g.z - g.deck;
    // The barrel turned as it was cast: cascabel, breech, reinforce rings, the taper, the swell of the muzzle and the bore.
    const long: [number, number][] = [[0, -0.09], [0.45, -0.085], [0.6, -0.055], [0.42, -0.028], [0.7, -0.018], [1.35, 0], [1.5, 0.012], [1.5, 0.03], [1.42, 0.04], [1.36, 0.27], [1.45, 0.28], [1.45, 0.30], [1.28, 0.31], [1.2, 0.46], [1.28, 0.47], [1.28, 0.485], [1.12, 0.50], [0.88, 0.93], [0.95, 0.94], [1.12, 0.985], [1.08, 1.0], [0.55, 1.0], [0.5, 0.97], [0, 0.95]];
    const short: [number, number][] = [[0, -0.13], [0.4, -0.12], [0.5, -0.08], [0.35, -0.04], [0.8, -0.02], [1.15, 0], [1.22, 0.03], [1.22, 0.07], [1.12, 0.09], [1.06, 0.45], [1.12, 0.46], [1.12, 0.50], [0.98, 0.52], [0.86, 0.86], [0.96, 0.88], [1.02, 0.97], [0.98, 1.0], [0.62, 1.0], [0.55, 0.95], [0, 0.93]];
    const barrel = new THREE.LatheGeometry((g.carronade ? short : long).map(([r, z]) => new THREE.Vector2(Math.max(0.0001, r * b), (z - 0.5) * l)), 26);
    barrel.rotateX((s * Math.PI) / 2); kit.add("iron", barrel, g.x, y, g.z);
    const breech = y - (s * l) / 2;
    if (g.carronade) {
      // The slide pivoted at the port's sill, the bed on it, the screw under the breech.
      const long_ = l * 1.45, sy = g.y - s * 0.05, zs = Math.max(0.16, height - 0.52);
      box(kit, "darkWood", 0.50, long_, 0.15, g.x, sy, g.deck + zs); box(kit, "darkWood", 0.12, long_ * 0.9, zs, g.x, sy + s * 0.1, g.deck);
      for (const k of [-1, 1]) { const t = new THREE.CylinderGeometry(0.11, 0.11, 0.09, 14); t.rotateX(Math.PI / 2); kit.add("iron", t, g.x + k * 0.2, sy - s * long_ * 0.42, g.deck + 0.11); }
      box(kit, "wood", 0.40, l * 0.85, 0.17, g.x, y - s * 0.03, g.deck + zs + 0.15); box(kit, "iron", 0.16, 0.18, Math.max(0.05, g.z - b * 0.9 - g.deck - zs - 0.3), g.x, y, g.deck + zs + 0.31);
      rod(kit, "brass", 0.028, [g.x, breech + s * 0.02, g.deck + zs + 0.3], [g.x, breech + s * 0.02, g.z - b * 0.5], 8);
    } else {
      const c = 0.58 * l, cy = y - s * 0.1 * l;
      // Stepped cheeks, axles and trucks, the quoin under the breech.
      for (const k of [-1, 1]) [[1, 0.45, 0.62], [0.80, 0.62, 0.42], [0.60, 0.80, 0.22], [0.42, 1.0, 0]].forEach(([len, h_, ]) => box(kit, "wood", 0.10, c * len!, Math.max(0.1, (height - 0.16) * h_!), g.x + k * 0.27, cy + (s * c * (1 - len!)) / 2, g.deck + 0.14));
      for (const e of [-0.36, 0.36]) { box(kit, "darkWood", 0.86, 0.13, 0.13, g.x, cy + e * c, g.deck + 0.11); for (const k of [-1, 1]) { const t = new THREE.CylinderGeometry(0.175, 0.175, 0.11, 18); t.rotateZ(Math.PI / 2); kit.add("darkWood", t, g.x + k * 0.41, cy + e * c, g.deck + 0.175); } }
      box(kit, "paleWood", 0.2, 0.42, 0.13, g.x, breech + s * 0.25, g.z - b * 1.5 - 0.13);
    }
    // The breeching: a stout rope through the cascabel to a ring on each side of the port; and the side tackles.
    const wall = g.y + s * (g.carronade ? 0.62 * l : 0.52 * l), drop = Math.min(0.4, height * 0.5);
    for (const k of [-1, 1]) {
      const a: P3 = [g.x, breech - s * 0.03, g.z], e: P3 = [g.x + k * 0.62, wall, g.z - 0.12], slack = out ? 0.06 : 0.3, pts: P3[] = Array.from({ length: 11 }, (_, i) => { const t = i / 10, w = Math.sin(t * Math.PI); return [a[0] + (e[0] - a[0]) * Math.sin((t * Math.PI) / 2), a[1] + (e[1] - a[1]) * (1 - Math.cos((t * Math.PI) / 2)), a[2] + (e[2] - a[2]) * t - w * slack * (drop + 0.2)]; });
      for (let i = 0; i < 10; i++) rod(kit, "rope", 0.03, pts[i]!, pts[i + 1]!, 7);
      const t0: P3 = [g.x + k * 0.32, breech + s * 0.35 * l, g.deck + drop + 0.1], t1: P3 = [g.x + k * 0.58, wall, g.z - 0.3]; for (const o of [-0.03, 0.03]) rod(kit, "rope", 0.011, [t0[0], t0[1], t0[2] + o], [t1[0], t1[1], t1[2] + o], 4); for (const q of [t0, t1]) { const bl = new THREE.SphereGeometry(0.065, 8, 6); bl.scale(0.7, 1, 1.2); kit.add("darkWood", bl, q[0], q[1], q[2]); }
    }
  },

  /** A sail stowed along its yard: fuller in the bunt, gathered in by its gaskets. */
  furl(length, r) {
    const n = 96, m = 12, w = length * 0.9, gap = 0.95, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, z = (u - 0.5) * w, e = Math.abs(2 * u - 1), k = z / gap, tie = 1 - 0.24 * Math.exp(-(((k - Math.round(k)) * gap) ** 2) / 0.006), full = r * (1.35 + 0.95 * Math.exp(-((e / 0.16) ** 2)) + 0.55 * (1 - e)) * (1 - 0.35 * Math.max(0, e - 0.85) / 0.15) * tie * (0.93 + 0.14 * chance(Math.round(k * 2) + 40));
      for (let j = 0; j < m; j++) { const a = (j / m) * Math.PI * 2, wob = 1 + 0.10 * Math.sin(3 * a + k * 2.1) + 0.05 * Math.sin(5 * a - k * 3.7); pos.push(Math.cos(a) * full * wob * 0.95 + r * 0.45, Math.sin(a) * full * wob * 0.9 + r * 1.2, z); uv.push(u * w, j / m); }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m); idx.push(a, b, a + m, b, b + m, a + m); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  },

  /** The rope bands round a made mast. */
  woolding(r0, r1, len) {
    const pos: number[] = [], idx: number[] = [], m = 20;
    for (let y = 1.6; y < len - 1.2; y += 1.5) {
      const r = (r0 + ((r1 - r0) * y) / len) * 1.0, base = pos.length / 3, prof: [number, number][] = [[0, -0.16], [0.02, -0.145], ...Array.from({ length: 9 }, (_, i) => [0.022 + (i % 2) * 0.008, -0.13 + i * 0.0325] as [number, number]), [0.02, 0.145], [0, 0.16]];
      for (const [o, z] of prof) for (let j = 0; j <= m; j++) { const a = (j / m) * Math.PI * 2; pos.push(Math.cos(a) * (r + o), y - len / 2 + z, Math.sin(a) * (r + o)); }
      for (let i = 0; i + 1 < prof.length; i++) for (let j = 0; j < m; j++) { const a = base + i * (m + 1) + j; idx.push(a, a + m + 1, a + 1, a + 1, a + m + 1, a + m + 2); }
    }
    if (!idx.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  },

  /** A ship's boat, clinker built: eight strakes a side, each lapping the one below, a raked transom, thwarts, gunwale, and her oars stowed along them. */
  boat(kit, length, bx, by, bz, on) {
    const { beam, depth } = boatSize(length), N = 28, K = 8, smooth = (t: number) => t * t * (3 - 2 * t);
    /** A point of her side: `s` from stern to stem, `t` from the keel round the bilge to the gunwale. */
    const at = (s: number, t: number, out = 0): P3 => {
      const half = (beam / 2) * (s < 0.5 ? 0.66 + 0.34 * smooth(Math.min(1, s / 0.45)) : Math.sqrt(Math.max(0, 1 - ((s - 0.5) / 0.5) ** 2.6))), sharp = Math.max(0, (s - 0.45) / 0.55), a = (t * Math.PI) / 2, y = half * Math.sin(a) ** (0.80 + 0.75 * sharp) + 0.025;
      const keel = 0.16 * depth * (1 - Math.min(1, s / 0.3)) ** 2 + 0.55 * depth * Math.max(0, (s - 0.88) / 0.12) ** 2.4, high = depth * (1.0 + 0.22 * (2 * s - 0.95) ** 2);
      const up = 1 - Math.cos(a) ** (1.05 - 0.2 * sharp), z = keel + (high - keel) * up, n = Math.cos(a * 0.8); return [(s - 0.5) * length - (1 - s) ** 8 * 0.10 * length * (1 - up), y + out * Math.sin(a * 0.9 + 0.2), z - out * n * 0.6];
    };
    const sheet = (rows: P3[][], flip: boolean): THREE.BufferGeometry => {
      const pos: number[] = [], idx: number[] = [], w = rows[0]!.length; for (const r of rows) for (const p of r) pos.push(p[0], p[2], p[1]);
      for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < w; j++) { const a = i * w + j, b = a + w; if (flip) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
    };
    const steps = Array.from({ length: N + 1 }, (_, i) => i / N), side = (p: P3, s: number): P3 => [p[0], p[1] * s, p[2]];
    for (const s of [1, -1]) {
      for (let k = 0; k < K; k++) {
        const t0 = k / K, t1 = (k + 1) / K, stuff: Stuff = k === K - 1 ? "ochreYellow" : k > K - 4 ? "tar" : "paint";
        kit.add(stuff, sheet([t0, (t0 + t1) / 2, t1].map((t, j) => steps.map((u) => side(at(u, t, 0.018 * (1 - j / 2)), s))), s > 0), bx, by, bz);
        kit.add(stuff, sheet([steps.map((u) => side(at(u, t0, -0.004), s)), steps.map((u) => side(at(u, t0, 0.018), s))], s > 0), bx, by, bz);
        kit.add("wood", sheet([t0, (t0 + t1) / 2, t1].map((t) => steps.map((u) => side(at(u, t, -0.02), s))), s < 0), bx, by, bz);
      }
      // The gunwale, and her timbers within.
      kit.add("wood", sweep(steps.map((u) => { const p = side(at(u, 1), s); return p; }), [[-0.045, -0.03], [-0.045, 0.035], [0.035, 0.035], [0.035, -0.03]]), bx, by, bz);
      for (let i = 1; i < 14; i++) { const u = 0.05 + (i / 14) * 0.86, pts = Array.from({ length: 7 }, (_, j) => side(at(u, j / 6, -0.055), s)); for (let j = 0; j < 6; j++) { const a = pts[j]!, b = pts[j + 1]!; rod(kit, "wood", 0.018, [a[0] + bx, a[1] + by, a[2] + bz], [b[0] + bx, b[1] + by, b[2] + bz], 4); } }
    }
    // The transom, shaped as her last section is; the stem; the keel.
    const T = [...Array.from({ length: 9 }, (_, j) => side(at(0, 1 - j / 8), -1)), ...Array.from({ length: 9 }, (_, j) => at(0, j / 8)), [at(0, 1)[0], 0, at(0, 1)[2] + 0.07] as P3, side(at(0, 1), -1)], rakeOf = (z: number) => at(0, 0)[0] + ((at(0, 1)[0] - at(0, 0)[0]) * (z - at(0, 0)[2])) / (at(0, 1)[2] - at(0, 0)[2]), mz = at(0, 0.6)[2], mid: P3 = [rakeOf(mz), 0, mz]; // flat, and raked as her side ends
    for (const [back, stuff] of [[0, "wood"], [0.05, "wood"]] as const) kit.add(stuff, sheet([T.map((p) => [rakeOf(p[2]) + back, p[1], p[2]] as P3), T.map(() => [mid[0] + back, 0, mid[2]] as P3)], back === 0), bx, by, bz);
    kit.add("wood", sweep([side(at(0, 1), -1), [at(0, 1)[0], 0, at(0, 1)[2] + 0.07], at(0, 1)], [[-0.03, -0.03], [-0.03, 0.03], [0.03, 0.03], [0.03, -0.03]]), bx, by, bz);
    for (let i = 0; i < 9; i++) { const a = at(0.86 + i * 0.0155, 0), b = at(0.86 + (i + 1) * 0.0155, 0); rod(kit, "darkWood", 0.05, [a[0] + bx, by, a[2] + bz], [b[0] + bx, by, b[2] + bz], 6); }
    { const a = at(1, 0), b = at(1, 1); rod(kit, "darkWood", 0.05, [a[0] + bx, by, a[2] + bz], [b[0] + bx + 0.03, by, b[2] + bz + 0.09], 6); const c = at(0.02, 0), d = at(0.86, 0); box(kit, "darkWood", (d[0] - c[0]) * 0.94, 0.07, 0.12, bx + (c[0] + d[0]) / 2 + 0.1, by, bz - 0.09); }
    // Thwarts and the stern sheets; oars and a boathook along them.
    for (let k = 1; k <= 5; k++) { const u = 0.16 + 0.70 * (k / 6), w = 2 * at(u, 0.72)[1]; box(kit, "paleWood", 0.22, w, 0.035, bx + (u - 0.5) * length, by, bz + at(u, 0.72)[2]); }
    { const w = 2 * at(0.09, 0.62)[1]; box(kit, "paleWood", 0.15 * length, w, 0.03, bx + (0.095 - 0.5) * length, by, bz + at(0.09, 0.62)[2]); }
    if (on !== null) for (let i = 0; i < 6; i++) { const y = (i - 2.5) * 0.085 + (i > 2 ? 0.22 : -0.22), z = bz + at(0.5, 0.72)[2] + 0.075 + (i % 2) * 0.05, a = -0.33 * length + 0.12 * (i % 3), e = 0.27 * length + 0.1 * (i % 2); rod(kit, "paleWood", 0.027, [bx + a, by + y, z], [bx + e, by + y * 0.8, z], 7); box(kit, "paleWood", 0.75, 0.035, 0.13, bx + e + 0.3, by + y * 0.8, z - 0.065); }
    if (on === null) return;
    // On the booms: a skid across under her at three places, a chock cut to her shape on each side, and the gripes that hold her down.
    for (const u of [0.2, 0.52, 0.8]) {
      const x = bx + (u - 0.5) * length; box(kit, "darkWood", 0.20, 2.35, 0.16, x, by, on);
      for (const s of [1, -1]) {
        for (let j = 0; j < 4; j++) { const p = at(u, 0.18 + j * 0.11, 0.02), h = Math.max(0.03, bz + p[2] - on - 0.16); box(kit, "wood", 0.13, 0.14, h, x, by + s * p[1], on + 0.16); }
        const g = at(u, 1, 0.03), low: P3 = [x, by + s * 1.05, on + 0.12], top_: P3 = [x, by + s * g[1], bz + g[2] + 0.04]; rod(kit, "rope", 0.022, low, top_, 6); rod(kit, "rope", 0.022, top_, [x, by, bz + g[2] + 0.02], 6);
        kit.add("iron", new THREE.TorusGeometry(0.05, 0.012, 6, 12), low[0], low[1], low[2]);
      }
    }
  },

  /** The binnacle: a plain cupboard of oak before the wheel, three glazed lights toward the helmsmen, a compass each side and the lamp between. */
  binnacle(kit, bx, by, bz) {
    const l = 0.46, w = 1.24, h = 0.98, t = 0.035, back = bx - l / 2;
    box(kit, "wood", l + 0.08, w + 0.08, 0.07, bx, by, bz); box(kit, "wood", l, w, 0.42, bx, by, bz + 0.07);                    // plinth and locker
    box(kit, "wood", t, w, h - 0.49, bx + l / 2 - t / 2, by, bz + 0.49); for (const s of [-1, 1]) box(kit, "wood", l, t, h - 0.49, bx, by + s * (w / 2 - t / 2), bz + 0.49);
    box(kit, "wood", l + 0.12, w + 0.12, 0.045, bx, by, bz + h); box(kit, "wood", l + 0.05, w + 0.05, 0.03, bx, by, bz + h - 0.03); // the lid and its moulding
    for (const y of [-1, 1]) box(kit, "wood", l, t, h - 0.49, bx, by + y * 0.17, bz + 0.49);                                     // the partitions
    // The doors below, panelled; the lights above, each in its frame.
    for (const s of [-1, 1]) { box(kit, "darkWood", 0.012, w / 2 - 0.09, 0.32, back - 0.004, by + s * (w / 4), bz + 0.12); box(kit, "wood", 0.02, w / 2 - 0.18, 0.23, back - 0.010, by + s * (w / 4), bz + 0.165); const k = new THREE.SphereGeometry(0.016, 8, 6); kit.add("brass", k, back - 0.03, by + s * 0.05, bz + 0.29); }
    for (const [y, wide] of [[-0.395, 0.40], [0, 0.29], [0.395, 0.40]] as const) {
      for (const s of [-1, 1]) box(kit, "wood", 0.03, 0.035, 0.44, back, by + y + s * (wide / 2 - 0.012), bz + 0.51);
      for (const z of [0.505, 0.925]) box(kit, "wood", 0.03, wide, 0.035, back, by + y, bz + z);
      const pane = new THREE.PlaneGeometry(wide - 0.05, 0.40); pane.rotateY(-Math.PI / 2); kit.add(y === 0 ? "lamp" : "glass", pane, back + (y === 0 ? 0.10 : 0.16), by + y, bz + 0.72);
      if (y === 0) { const f = new THREE.CylinderGeometry(0.045, 0.055, 0.12, 12); kit.add("brass", f, back + 0.06, by, bz + 0.58); continue; }
      // The compass in its brass ring, the card tilted to be read from the wheel.
      const ring = new THREE.TorusGeometry(0.125, 0.014, 8, 28); ring.rotateX(Math.PI / 2); ring.rotateZ(-0.5); kit.add("brass", ring, back + 0.11, by + y, bz + 0.66);
      const card = new THREE.CylinderGeometry(0.118, 0.118, 0.008, 28); card.rotateZ(-0.5); kit.add("lamp", card, back + 0.11, by + y, bz + 0.66);
      const bowl = new THREE.SphereGeometry(0.125, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); bowl.rotateZ(-0.5); kit.add("brass", bowl, back + 0.11, by + y, bz + 0.655);
    }
    kit.add("iron", new THREE.LatheGeometry([[0.034, 0], [0.034, 0.055], [0.062, 0.060], [0.066, 0.068], [0.056, 0.086], [0.030, 0.102], [0.010, 0.108], [0.0001, 0.109]].map(([r, y]) => new THREE.Vector2(r, y)), 20), bx, by, bz + h + 0.04); // the lamp's vent, a low cap over a pipe, japanned black
    for (const s of [-1, 1]) { const r = new THREE.TorusGeometry(0.045, 0.010, 6, 16); r.rotateY(Math.PI / 2); r.rotateZ(Math.PI / 2); kit.add("iron", r, bx, by + s * (w / 2 + 0.02), bz + 0.25); }
  },

  /** The stern lantern: six lights of horn in a tapering frame, a domed cap with its vent, on an iron crank. */
  lantern(kit, bx, by, bz, size = 1) {
    const s = size, n = 6, r0 = 0.17 * s, r1 = 0.25 * s, z0 = bz + 0.62 * s, z1 = z0 + 0.62 * s, on = (i: number, r: number, z: number): P3 => [bx + r * Math.cos((i / n) * 2 * Math.PI), by + r * Math.sin((i / n) * 2 * Math.PI), z];
    rod(kit, "iron", 0.032 * s, [bx + 0.18 * s, by, bz - 0.1], [bx + 0.05 * s, by, z0 - 0.06 * s], 8);
    const pane = new THREE.CylinderGeometry(r1 * 0.97, r0 * 0.97, z1 - z0, n); pane.rotateY(Math.PI / 2); kit.add("glass", pane, bx, by, (z0 + z1) / 2);
    for (let i = 0; i < n; i++) { rod(kit, "darkWood", 0.017 * s, on(i, r0, z0), on(i, r1, z1), 6); for (const f of [0.34, 0.67]) rod(kit, "darkWood", 0.008 * s, on(i, r0 + (r1 - r0) * f, z0 + (z1 - z0) * f), on(i + 1, r0 + (r1 - r0) * f, z0 + (z1 - z0) * f), 5); }
    const turned = (p: readonly (readonly [number, number])[], stuff: Stuff) => kit.add(stuff, new THREE.LatheGeometry(p.map(([r, z]) => new THREE.Vector2(Math.max(0.0001, r * s), z * s)), 24), bx, by, bz);
    turned([[0, 0.55], [0.07, 0.55], [0.10, 0.58], [0.20, 0.60], [0.205, 0.64], [0.17, 0.65]], "darkWood");
    turned([[0.24, 1.22], [0.30, 1.23], [0.305, 1.26], [0.27, 1.29], [0.23, 1.36], [0.14, 1.43], [0.075, 1.45], [0.07, 1.50], [0.10, 1.515], [0.075, 1.55], [0.02, 1.575], [0.028, 1.60], [0, 1.625]], "darkWood");
  },
};
